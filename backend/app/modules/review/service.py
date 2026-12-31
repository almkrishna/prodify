from collections import Counter
from datetime import date, timedelta

from fastapi import HTTPException, status

from app.modules.activities.models import Activity, ActivityReview, ActivityType
from app.modules.auth.models import User
from app.modules.review.repository import ReviewRepository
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
from app.shared.dates import today_in_timezone, week_bounds

REVIEW_STAGES: tuple[int, ...] = (3, 7, 30)
PROMPT_GRACE_DAYS = 14  # stop nagging about a stage this long after it was due
MAX_PROMPTS = 8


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
        best_start_hour = self._best_start_hour(recent_activities)

        suggestions = self._build_suggestions(
            current=current,
            previous=previous,
            current_activities=current_activities,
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
        if len(activities) < 3:
            return None
        hours = Counter(a.start_time.hour for a in activities)
        return hours.most_common(1)[0][0]

    def _build_suggestions(
        self,
        *,
        current: PeriodStats,
        previous: PeriodStats,
        current_activities: list[Activity],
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
                        f"You have {days_remaining} days left this week. "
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

        if previous.total_hours > 0 and current.total_hours < previous.total_hours * 0.7:
            drop = round((1 - current.total_hours / previous.total_hours) * 100)
            suggestions.append(
                Suggestion(
                    kind="trend",
                    title=f"Hours are down {drop}% from last week",
                    description=(
                        "That is information, not a verdict. One session today restores the "
                        "habit faster than planning a big catch-up block."
                    ),
                )
            )
        elif previous.total_hours > 0 and current.total_hours > previous.total_hours * 1.3:
            suggestions.append(
                Suggestion(
                    kind="trend",
                    title="Strong week compared to last",
                    description=(
                        "Hours are up noticeably. Protect the routine that produced it rather "
                        "than pushing even harder."
                    ),
                )
            )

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
                        "Your week is built on a few long sessions. Research on self-taught "
                        "learners is consistent: 25 to 45 minute sessions survive busy weeks, "
                        "two-hour blocks disappear."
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
        earliest = today - timedelta(days=max(REVIEW_STAGES) + PROMPT_GRACE_DAYS)
        latest = today - timedelta(days=min(REVIEW_STAGES))
        activities = self.repository.list_takeaway_activities(
            user_id=user.id, start_date=earliest, end_date=latest
        )

        prompts: list[ReviewPrompt] = []
        for activity in activities:
            reviewed_stages = {review.stage_days for review in activity.reviews}
            for stage in REVIEW_STAGES:
                due_date = activity.activity_date + timedelta(days=stage)
                if due_date > today or stage in reviewed_stages:
                    continue
                if (today - due_date).days > PROMPT_GRACE_DAYS:
                    continue
                prompts.append(
                    ReviewPrompt(
                        activity_id=activity.id,
                        activity_name=activity.activity_name,
                        subject=activity.subject,
                        topic=activity.topic,
                        takeaway=activity.takeaway or "",
                        activity_date=activity.activity_date,
                        stage_days=stage,  # type: ignore[arg-type]
                        due_date=due_date,
                    )
                )
                break  # one stage per activity at a time, earliest first

        prompts.sort(key=lambda prompt: prompt.due_date)
        return prompts

    def get_prompts(self, *, user: User) -> ReviewPromptsResponse:
        prompts = self.list_due_prompts(user=user)
        return ReviewPromptsResponse(items=prompts[:MAX_PROMPTS], total_due=len(prompts))

    def record_review(self, *, user: User, payload: RecordReviewRequest) -> ReviewRecordResponse:
        activity = self.repository.get_owned_activity(
            activity_id=payload.activity_id, user_id=user.id
        )
        if activity is None or not activity.takeaway:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Activity with a takeaway not found.",
            )

        if self.repository.get_review(activity_id=activity.id, stage_days=payload.stage_days):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This review stage has already been recorded.",
            )

        review = ActivityReview(
            user_id=user.id,
            activity_id=activity.id,
            stage_days=payload.stage_days,
            recall_rating=payload.recall_rating,
        )
        created = self.repository.create_review(review)
        return ReviewRecordResponse.model_validate(created)
