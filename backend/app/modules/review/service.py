from collections import Counter
from datetime import UTC, date, datetime, timedelta

from fastapi import HTTPException, status

from app.modules.activities.models import Activity, ActivityReview, ActivityType
from app.modules.auth.models import User
from app.modules.review.repository import ReviewRepository
from app.modules.review.schedule import (
    LOOKBACK_DAYS,
    RecallAnswer,
    ScheduledCheck,
    next_check,
)
from app.modules.review.schemas import (
    PeriodStats,
    RecordReviewRequest,
    ReviewPrompt,
    ReviewPromptsResponse,
    ReviewRecordResponse,
    Suggestion,
    TakeawayItem,
    WeeklyReviewResponse,
)
from app.shared.consistency import calculate_weekly_consistency
from app.shared.dates import local_date, today_in_timezone, week_bounds

MAX_PROMPTS = 8
MIN_DAYS_FOR_TREND = 2  # full days of the week needed before judging it against the last


class ReviewService:
    def __init__(self, review_repository: ReviewRepository) -> None:
        self.repository = review_repository

    # ----- Weekly review -------------------------------------------------

    def get_weekly_review(self, *, user: User) -> WeeklyReviewResponse:
        today = today_in_timezone(user.timezone)
        week_start, week_end = week_bounds(today)
        prev_start, prev_end = week_start - timedelta(days=7), week_start - timedelta(days=1)

        current_activities = self.repository.list_activities_between(
            user_id=user.id, start_date=week_start, end_date=today
        )
        previous_activities = self.repository.list_activities_between(
            user_id=user.id, start_date=prev_start, end_date=prev_end
        )
        recent_activities = self.repository.list_activities_between(
            user_id=user.id, start_date=today - timedelta(days=29), end_date=today
        )
        activity_dates = self.repository.list_activity_dates(user_id=user.id)
        consistency = calculate_weekly_consistency(
            activity_dates=activity_dates, today=today, target_days=user.weekly_target_days
        )

        current = self._period_stats(current_activities, week_start, week_end)
        previous = self._period_stats(previous_activities, prev_start, prev_end)
        same_day_last_week = today - timedelta(days=7)
        previous_to_date = self._period_stats(
            [a for a in previous_activities if a.activity_date <= same_day_last_week],
            prev_start,
            same_day_last_week,
        )
        best_start_hour = self._best_start_hour(recent_activities)

        suggestions = self._build_suggestions(
            current=current,
            previous=previous,
            current_activities=current_activities,
            previous_activities=previous_activities,
            recent_activities=recent_activities,
            consistency_status=consistency.status,
            days_active=consistency.days_active,
            days_remaining=consistency.days_remaining,
            target_days=consistency.target_days,
            best_start_hour=best_start_hour,
            today=today,
        )

        takeaways = [
            TakeawayItem(
                activity_id=activity.id,
                activity_date=activity.activity_date,
                activity_name=activity.activity_name,
                subject=activity.subject,
                takeaway=activity.takeaway,
            )
            for activity in reversed(current_activities)
            if activity.takeaway
        ]

        return WeeklyReviewResponse(
            generated_for=today,
            current=current,
            previous=previous,
            previous_to_date=previous_to_date,
            consistency_status=consistency.status,
            target_days=consistency.target_days,
            weeks_streak=consistency.weeks_streak,
            best_start_hour=best_start_hour,
            suggestions=suggestions,
            takeaways=takeaways,
        )

    @staticmethod
    def _period_stats(activities: list[Activity], start: date, end: date) -> PeriodStats:
        study_minutes = sum(
            a.duration_minutes for a in activities if a.activity_type == ActivityType.STUDY
        )
        coding_minutes = sum(
            a.duration_minutes for a in activities if a.activity_type == ActivityType.CODING
        )
        focus_values = [a.focus_rating for a in activities if a.focus_rating is not None]
        subject_minutes: Counter[str] = Counter()
        for activity in activities:
            if activity.subject:
                subject_minutes[activity.subject] += activity.duration_minutes

        return PeriodStats(
            start_date=start,
            end_date=end,
            total_hours=round((study_minutes + coding_minutes) / 60, 2),
            study_hours=round(study_minutes / 60, 2),
            coding_hours=round(coding_minutes / 60, 2),
            sessions=len(activities),
            days_active=len({a.activity_date for a in activities}),
            problems_solved=sum(
                a.coding_details.problems_solved for a in activities if a.coding_details
            ),
            average_focus=round(sum(focus_values) / len(focus_values), 1) if focus_values else None,
            top_subject=subject_minutes.most_common(1)[0][0] if subject_minutes else None,
            takeaways_written=sum(1 for a in activities if a.takeaway),
        )

    @staticmethod
    def _best_start_hour(activities: list[Activity]) -> int | None:
        """The usual start hour, only when there really is one."""
        hours = Counter(a.start_time.hour for a in activities)
        if not hours:
            return None
        hour, count = hours.most_common(1)[0]
        return hour if count >= 3 and count / len(activities) >= 0.3 else None

    @staticmethod
    def _trend_suggestion(
        current_activities: list[Activity], previous_activities: list[Activity], today: date
    ) -> Suggestion | None:
        """Compare finished days only: a week is not behind because today is Tuesday."""
        full_days = today.weekday()
        if full_days < MIN_DAYS_FOR_TREND:
            return None

        def minutes_so_far(activities: list[Activity]) -> int:
            return sum(
                a.duration_minutes for a in activities if a.activity_date.weekday() < full_days
            )

        current = minutes_so_far(current_activities)
        previous = minutes_so_far(previous_activities)
        if previous == 0:
            return None
        if current < previous * 0.7:
            drop = round((1 - current / previous) * 100)
            return Suggestion(
                kind="trend",
                title=f"Hours are down {drop}% on this point last week",
                description=(
                    "That is information, not a verdict. One session today restores the "
                    "habit faster than planning a big catch-up block."
                ),
            )
        if current > previous * 1.3:
            return Suggestion(
                kind="trend",
                title="Ahead of last week",
                description=(
                    "You have logged more than at this point last week. Protect the routine "
                    "that produced it rather than pushing even harder."
                ),
            )
        return None

    def _build_suggestions(
        self,
        *,
        current: PeriodStats,
        previous: PeriodStats,
        current_activities: list[Activity],
        previous_activities: list[Activity],
        recent_activities: list[Activity],
        consistency_status: str,
        days_active: int,
        days_remaining: int,
        target_days: int,
        best_start_hour: int | None,
        today: date,
    ) -> list[Suggestion]:
        suggestions: list[Suggestion] = []
        needed = target_days - days_active

        if consistency_status == "achieved":
            suggestions.append(
                Suggestion(
                    kind="consistency",
                    title="Weekly target hit",
                    description=(
                        f"{days_active} active days this week against a target of {target_days}. "
                        "Anything extra is a bonus, not a debt for next week."
                    ),
                )
            )
        elif consistency_status == "on_track":
            suggestions.append(
                Suggestion(
                    kind="consistency",
                    title=f"{needed} more {'day' if needed == 1 else 'days'} to hit your target",
                    description=(
                        f"You have {days_remaining} "
                        f"{'day' if days_remaining == 1 else 'days'} left this week. "
                        "A focused 20-minute session counts as a day."
                    ),
                    action_label="Log a session",
                    action_path="/activities",
                )
            )
        elif consistency_status == "at_risk":
            suggestions.append(
                Suggestion(
                    kind="consistency",
                    title="Every remaining day counts",
                    description=(
                        "The target is still reachable, but only if you log something on each "
                        "remaining day. Keep sessions short so they actually happen."
                    ),
                    action_label="Start a timer",
                    action_path="/activities",
                )
            )
        else:
            suggestions.append(
                Suggestion(
                    kind="consistency",
                    title="This week got away. Next week starts clean.",
                    description=(
                        "Busy weeks happen. Lower the target in Settings if this keeps "
                        "repeating, or plan two short sessions for Monday and Tuesday."
                    ),
                    action_label="Adjust weekly target",
                    action_path="/settings",
                )
            )

        trend = self._trend_suggestion(current_activities, previous_activities, today)
        if trend is not None:
            suggestions.append(trend)

        display_names: dict[str, str] = {}
        study_counts: Counter[str] = Counter()
        for activity in recent_activities:
            if activity.activity_type == ActivityType.STUDY and activity.subject:
                key = activity.subject.lower()
                display_names.setdefault(key, activity.subject)
                study_counts[key] += 1
        practised = {
            (a.subject or "").lower()
            for a in recent_activities
            if a.activity_type == ActivityType.CODING
        } | {
            (a.coding_details.language or "").lower() for a in recent_activities if a.coding_details
        }
        for subject, count in study_counts.most_common():
            if subject in practised or count < 3:
                continue
            name = display_names[subject]
            suggestions.append(
                Suggestion(
                    kind="practice",
                    title=f"Practise {name}",
                    description=(
                        f"You have studied {name} {count} times in the last 30 days without a "
                        "coding session on it. Knowledge sticks when you apply it. Try one small "
                        "problem or script."
                    ),
                    action_label="Log a coding session",
                    action_path="/activities",
                )
            )
            break

        long_sessions = [a for a in current_activities if a.duration_minutes >= 120]
        if long_sessions and current.days_active < target_days and current.sessions <= 3:
            suggestions.append(
                Suggestion(
                    kind="rhythm",
                    title="Fewer marathons, more days",
                    description=(
                        "Your week is built on a few long sessions. Splitting one of them "
                        "into 30-minute sessions on different days gets you closer to your "
                        "target for the same time."
                    ),
                )
            )

        if current.average_focus is not None and current.average_focus < 3:
            suggestions.append(
                Suggestion(
                    kind="focus",
                    title="Focus ratings are low this week",
                    description=(
                        f"Average focus is {current.average_focus} out of 5. Try a shorter "
                        "session at your best hour, with notifications off."
                    ),
                )
            )

        if best_start_hour is not None:
            suggestions.append(
                Suggestion(
                    kind="timing",
                    title=f"You usually start around {best_start_hour:02d}:00",
                    description=(
                        "Most of your recent sessions begin at this hour. Block it tomorrow "
                        "before anything else claims it."
                    ),
                )
            )

        if current.sessions > 0 and current.takeaways_written == 0:
            suggestions.append(
                Suggestion(
                    kind="retention",
                    title="Write one-line takeaways",
                    description=(
                        "None of this week's sessions have a takeaway. One sentence on what "
                        "you learned lets Prodify check your recall after 3, 7 and 30 days."
                    ),
                    action_label="Open activities",
                    action_path="/activities",
                )
            )

        coding_without_problems = [
            a
            for a in current_activities
            if a.activity_type == ActivityType.CODING
            and (a.coding_details is None or a.coding_details.problems_solved == 0)
        ]
        if len(coding_without_problems) >= 2 and current.problems_solved == 0:
            suggestions.append(
                Suggestion(
                    kind="detail",
                    title="Add coding details",
                    description=(
                        "Your coding sessions have no language, platform or problem counts. "
                        "Adding them unlocks the language breakdown and problem trends."
                    ),
                    action_label="Open activities",
                    action_path="/activities",
                )
            )

        if not current_activities and not previous.sessions:
            suggestions.append(
                Suggestion(
                    kind="start",
                    title="Log your first session",
                    description=(
                        "Insights appear once there is real data. Start a timer or log "
                        "something you already did today."
                    ),
                    action_label="Go to activities",
                    action_path="/activities",
                )
            )

        return suggestions[:6]

    # ----- Spaced review prompts ----------------------------------------

    def list_due_prompts(self, *, user: User, today: date | None = None) -> list[ReviewPrompt]:
        today = today or today_in_timezone(user.timezone)
        return [
            self._to_prompt(activity, check)
            for activity, check in self._schedule(user=user, today=today)
            if check.due_date <= today
        ]

    def get_prompts(self, *, user: User) -> ReviewPromptsResponse:
        today = today_in_timezone(user.timezone)
        schedule = self._schedule(user=user, today=today)
        due = [
            self._to_prompt(activity, check)
            for activity, check in schedule
            if check.due_date <= today
        ]
        upcoming = [check.due_date for _, check in schedule if check.due_date > today]
        return ReviewPromptsResponse(
            items=due[:MAX_PROMPTS],
            total_due=len(due),
            next_due_date=min(upcoming, default=None),
        )

    def record_review(self, *, user: User, payload: RecordReviewRequest) -> ReviewRecordResponse:
        activity = self.repository.get_owned_activity(
            activity_id=payload.activity_id, user_id=user.id
        )
        if activity is None or not activity.takeaway:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Activity with a takeaway not found.",
            )

        today = today_in_timezone(user.timezone)
        check = self._next_check(activity, user=user, today=today)
        if check is None or check.due_date > today or check.stage_days != payload.stage_days:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This recall check has already been answered.",
            )

        review = ActivityReview(
            user_id=user.id,
            activity_id=activity.id,
            stage_days=payload.stage_days,
            recall_rating=payload.recall_rating,
        )
        created = self.repository.create_review(review)
        return ReviewRecordResponse.model_validate(created)

    def _schedule(self, *, user: User, today: date) -> list[tuple[Activity, ScheduledCheck]]:
        """Every takeaway with a check due or coming up, soonest first."""
        activities = self.repository.list_takeaway_activities(
            user_id=user.id,
            learned_since=today - timedelta(days=LOOKBACK_DAYS),
            # One spare day covers the gap between UTC timestamps and local dates.
            reviewed_since=datetime.now(UTC) - timedelta(days=LOOKBACK_DAYS + 1),
        )
        schedule = [
            (activity, check)
            for activity in activities
            if (check := self._next_check(activity, user=user, today=today)) is not None
        ]
        return sorted(schedule, key=lambda item: (item[1].due_date, item[0].id))

    @staticmethod
    def _next_check(activity: Activity, *, user: User, today: date) -> ScheduledCheck | None:
        answers = [
            RecallAnswer(
                stage_days=review.stage_days,
                rating=review.recall_rating,
                answered_on=local_date(review.reviewed_at, user.timezone),
            )
            for review in sorted(activity.reviews, key=lambda r: (r.reviewed_at, r.id))
        ]
        return next_check(learned_on=activity.activity_date, answers=answers, today=today)

    @staticmethod
    def _to_prompt(activity: Activity, check: ScheduledCheck) -> ReviewPrompt:
        return ReviewPrompt(
            activity_id=activity.id,
            activity_name=activity.activity_name,
            subject=activity.subject,
            topic=activity.topic,
            takeaway=activity.takeaway or "",
            activity_date=activity.activity_date,
            stage_days=check.stage_days,  # type: ignore[arg-type]
            due_date=check.due_date,
        )
