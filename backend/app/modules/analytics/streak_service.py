from datetime import date, timedelta


class StreakService:
    @staticmethod
    def calculate_streaks(*, activity_dates: list[date], today: date) -> tuple[int, int]:
        if not activity_dates:
            return 0, 0

        unique_dates = sorted(set(activity_dates))
        longest = 1
        current_run = 1

        for index in range(1, len(unique_dates)):
            if unique_dates[index] == unique_dates[index - 1] + timedelta(days=1):
                current_run += 1
            else:
                current_run = 1

            longest = max(longest, current_run)

        activity_date_set = set(unique_dates)
        current = 0
        cursor = today

        while cursor in activity_date_set:
            current += 1
            cursor -= timedelta(days=1)

        return current, longest

    @staticmethod
    def get_most_productive_day(
        *, activity_dates: list[date], date_minutes: dict[date, int]
    ) -> date | None:
        if not activity_dates:
            return None

        return max(activity_dates, key=lambda d: date_minutes.get(d, 0), default=None)
