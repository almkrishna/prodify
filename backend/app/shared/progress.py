from app.modules.goals.models import Goal, GoalType


class ProgressCalculator:
    """Shared goal progress calculation logic."""

    @staticmethod
    def calculate_completion(
        *,
        goal: Goal,
        total_minutes: int,
        total_problems: int,
        total_sessions: int,
    ) -> tuple[float, float]:
        """Calculate progress value and completion percentage for a goal."""
        if goal.goal_type == GoalType.HOURS:
            progress = round(total_minutes / 60, 2)
        elif goal.goal_type == GoalType.PROBLEMS:
            progress = float(total_problems)
        else:
            progress = float(total_sessions)

        completion = min((progress / goal.target_value) * 100, 100)
        return progress, round(completion, 2)

    @staticmethod
    def calculate_average_completion(
        *,
        goals: list[Goal],
        total_minutes: int,
        total_problems: int,
        total_sessions: int,
    ) -> float | None:
        """Calculate average completion percentage across active goals."""
        if not goals:
            return None

        percentages = [
            ProgressCalculator.calculate_completion(
                goal=goal,
                total_minutes=total_minutes,
                total_problems=total_problems,
                total_sessions=total_sessions,
            )[1]
            for goal in goals
        ]

        return round(sum(percentages) / len(percentages), 2)
