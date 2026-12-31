from datetime import date

from fastapi import HTTPException, status

from app.modules.goals.models import Goal, GoalStatus
from app.modules.goals.repository import GoalRepository
from app.modules.goals.schemas import (
    GoalCreateRequest,
    GoalListResponse,
    GoalResponse,
    GoalUpdateRequest,
)
from app.shared.progress import ProgressCalculator


class GoalService:
    def __init__(self, goal_repository: GoalRepository) -> None:
        self.goal_repository = goal_repository

    def create(self, *, user_id: int, payload: GoalCreateRequest) -> GoalResponse:
        goal = Goal(user_id=user_id, **payload.model_dump())
        created_goal = self.goal_repository.create(goal)
        return self._to_response(goal=created_goal, user_id=user_id)

    def list_goals(
        self,
        *,
        user_id: int,
        status_filter: GoalStatus | None = None,
    ) -> GoalListResponse:
        goals = self.goal_repository.list_owned(user_id=user_id, status=status_filter)
        activity_totals = self.goal_repository.get_activity_totals(user_id=user_id)
        responses = [
            self._to_response(goal=goal, user_id=user_id, activity_totals=activity_totals)
            for goal in goals
        ]

        return GoalListResponse(
            items=responses,
            active_count=sum(1 for goal in responses if goal.status == GoalStatus.ACTIVE),
            completed_count=sum(1 for goal in responses if goal.status == GoalStatus.COMPLETED),
            archived_count=sum(1 for goal in responses if goal.status == GoalStatus.ARCHIVED),
            overdue_count=sum(1 for goal in responses if goal.is_overdue),
        )

    def update(self, *, goal_id: int, user_id: int, payload: GoalUpdateRequest) -> GoalResponse:
        goal = self._get_owned_or_404(goal_id=goal_id, user_id=user_id)
        update_data = payload.model_dump(exclude_unset=True)

        for field, value in update_data.items():
            setattr(goal, field, value)

        updated_goal = self.goal_repository.update(goal)
        return self._to_response(goal=updated_goal, user_id=user_id)

    def delete(self, *, goal_id: int, user_id: int) -> None:
        goal = self._get_owned_or_404(goal_id=goal_id, user_id=user_id)
        self.goal_repository.delete(goal)

    def get_dashboard_progress(self, *, user_id: int) -> float | None:
        goals = self.goal_repository.list_owned(user_id=user_id, status=GoalStatus.ACTIVE)
        if not goals:
            return None

        total_minutes, total_problems, total_sessions = self.goal_repository.get_activity_totals(
            user_id=user_id
        )

        return ProgressCalculator.calculate_average_completion(
            goals=goals,
            total_minutes=total_minutes,
            total_problems=total_problems,
            total_sessions=total_sessions,
        )

    def _get_owned_or_404(self, *, goal_id: int, user_id: int) -> Goal:
        goal = self.goal_repository.get_owned(goal_id=goal_id, user_id=user_id)
        if goal is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found.")

        return goal

    def _to_response(
        self,
        *,
        goal: Goal,
        user_id: int,
        activity_totals: tuple[int, int, int] | None = None,
    ) -> GoalResponse:
        progress_value, completion_percentage = self._calculate_goal_progress(
            goal=goal, user_id=user_id, activity_totals=activity_totals
        )
        effective_status = self._resolve_status(
            stored_status=goal.status,
            completion_percentage=completion_percentage,
        )
        remaining_value = max(goal.target_value - progress_value, 0)
        is_overdue = (
            goal.deadline is not None
            and goal.deadline < date.today()
            and effective_status == GoalStatus.ACTIVE
        )

        return GoalResponse(
            id=goal.id,
            user_id=goal.user_id,
            title=goal.title,
            description=goal.description,
            goal_type=goal.goal_type,
            target_value=goal.target_value,
            progress_value=progress_value,
            completion_percentage=completion_percentage,
            remaining_value=round(remaining_value, 2),
            deadline=goal.deadline,
            status=effective_status,
            is_overdue=is_overdue,
            created_at=goal.created_at,
            updated_at=goal.updated_at,
        )

    def _calculate_goal_progress(
        self,
        *,
        goal: Goal,
        user_id: int,
        activity_totals: tuple[int, int, int] | None = None,
    ) -> tuple[float, float]:
        total_minutes, total_problems, total_sessions = activity_totals or (
            self.goal_repository.get_activity_totals(user_id=user_id)
        )
        return ProgressCalculator.calculate_completion(
            goal=goal,
            total_minutes=total_minutes,
            total_problems=total_problems,
            total_sessions=total_sessions,
        )

    @staticmethod
    def _resolve_status(
        *,
        stored_status: GoalStatus,
        completion_percentage: float,
    ) -> GoalStatus:
        if stored_status == GoalStatus.ARCHIVED:
            return GoalStatus.ARCHIVED

        if completion_percentage >= 100:
            return GoalStatus.COMPLETED

        return stored_status
