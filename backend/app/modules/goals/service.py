from fastapi import HTTPException, status

from app.modules.auth.models import User
from app.modules.goals.models import Goal, GoalStatus
from app.modules.goals.repository import GoalRepository
from app.modules.goals.schemas import (
    START_AFTER_DEADLINE,
    GoalCreateRequest,
    GoalListResponse,
    GoalProgressSummary,
    GoalResponse,
    GoalUpdateRequest,
)
from app.shared.dates import today_in_timezone
from app.shared.progress import ProgressCalculator

STATUS_ORDER = {GoalStatus.ACTIVE: 0, GoalStatus.COMPLETED: 1, GoalStatus.ARCHIVED: 2}


class GoalService:
    def __init__(self, goal_repository: GoalRepository) -> None:
        self.goal_repository = goal_repository

    def create(self, *, user: User, payload: GoalCreateRequest) -> GoalResponse:
        goal = self.goal_repository.create(Goal(user_id=user.id, **payload.model_dump()))
        return self._to_responses(goals=[goal], user=user)[0]

    def list_goals(
        self, *, user: User, status_filter: GoalStatus | None = None
    ) -> GoalListResponse:
        goals = self._list_all(user=user)
        # Filter on the status shown: a goal reaches "Completed" through logged work,
        # which the stored column does not know about. Counts always cover every goal.
        counts = {value: sum(1 for goal in goals if goal.status == value) for value in GoalStatus}
        return GoalListResponse(
            items=[goal for goal in goals if status_filter in (None, goal.status)],
            active_count=counts[GoalStatus.ACTIVE],
            completed_count=counts[GoalStatus.COMPLETED],
            archived_count=counts[GoalStatus.ARCHIVED],
            overdue_count=sum(1 for goal in goals if goal.is_overdue),
        )

    def update(self, *, goal_id: int, user: User, payload: GoalUpdateRequest) -> GoalResponse:
        goal = self._get_owned_or_404(goal_id=goal_id, user_id=user.id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(goal, field, value)

        if goal.start_date and goal.deadline and goal.start_date > goal.deadline:
            raise HTTPException(status_code=422, detail=START_AFTER_DEADLINE)

        updated_goal = self.goal_repository.update(goal)
        return self._to_responses(goals=[updated_goal], user=user)[0]

    def delete(self, *, goal_id: int, user_id: int) -> None:
        goal = self._get_owned_or_404(goal_id=goal_id, user_id=user_id)
        self.goal_repository.delete(goal)

    def summarize_active(self, *, user: User) -> GoalProgressSummary | None:
        """Average completion of the goals still in progress; shared by every summary."""
        active = [goal for goal in self._list_all(user=user) if goal.status == GoalStatus.ACTIVE]
        if not active:
            return None
        average = sum(goal.completion_percentage for goal in active) / len(active)
        return GoalProgressSummary(completed=round(average, 2), active_goals=len(active))

    def _list_all(self, *, user: User) -> list[GoalResponse]:
        goals = self._to_responses(
            goals=self.goal_repository.list_owned(user_id=user.id), user=user
        )
        return sorted(goals, key=lambda goal: STATUS_ORDER[goal.status])

    def _get_owned_or_404(self, *, goal_id: int, user_id: int) -> Goal:
        goal = self.goal_repository.get_owned(goal_id=goal_id, user_id=user_id)
        if goal is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")

        return goal

    def _to_responses(self, *, goals: list[Goal], user: User) -> list[GoalResponse]:
        if not goals:
            return []
        today = today_in_timezone(user.timezone)
        totals = self.goal_repository.list_day_subject_totals(user_id=user.id)
        responses = []
        for goal in goals:
            progress = ProgressCalculator.evaluate(goal=goal, totals=totals, today=today)
            responses.append(
                GoalResponse(
                    id=goal.id,
                    user_id=goal.user_id,
                    title=goal.title,
                    description=goal.description,
                    goal_type=goal.goal_type,
                    target_value=goal.target_value,
                    subject=goal.subject,
                    start_date=goal.start_date,
                    progress_value=progress.value,
                    completion_percentage=progress.percentage,
                    remaining_value=round(max(goal.target_value - progress.value, 0), 2),
                    deadline=goal.deadline,
                    status=progress.status,
                    is_overdue=progress.is_overdue,
                    days_left=progress.days_left,
                    required_per_week=progress.required_per_week,
                    current_per_week=progress.current_per_week,
                    created_at=goal.created_at,
                    updated_at=goal.updated_at,
                )
            )
        return responses
