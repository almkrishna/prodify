from collections import defaultdict
from datetime import date, timedelta


class StreakService:
    @staticmethod
    def calculate_streaks(*, activity_dates: list[date], today: date) -> tuple[int, int]:
        """Return (current, longest).

        A streak that reached yesterday is still alive: today is not over, so an
        unlogged today must not read as a broken streak.
        """
        unique_dates = set(activity_dates)
        if not unique_dates:
            return 0, 0

        longest = run = 0
        previous: date | None = None
        for day in sorted(unique_dates):
            run = run + 1 if previous == day - timedelta(days=1) else 1
            longest = max(longest, run)
            previous = day

        cursor = today if today in unique_dates else today - timedelta(days=1)
        current = 0
        while cursor in unique_dates:
            current += 1
            cursor -= timedelta(days=1)

        return current, longest

    @staticmethod
    def best_weekday(date_minutes: dict[date, int]) -> int | None:
        """Weekday (0 = Monday) with the most logged time in total."""
        totals: defaultdict[int, int] = defaultdict(int)
        for day, minutes in date_minutes.items():
            totals[day.weekday()] += minutes
        if not totals:
            return None
        return max(sorted(totals), key=lambda weekday: totals[weekday])
