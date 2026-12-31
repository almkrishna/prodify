"""Pure date logic: the recall ladder and the analytics windows."""

from datetime import date, timedelta

import pytest
from app.modules.analytics.periods import Period, previous_period, resolve_period
from app.modules.analytics.streak_service import StreakService
from app.modules.review.schedule import (
    FORGOT,
    PARTLY,
    REMEMBERED,
    RecallAnswer,
    ScheduledCheck,
    next_check,
)

LEARNED = date(2026, 3, 1)


def _day(offset: int) -> date:
    return LEARNED + timedelta(days=offset)


def _next(answers: list[tuple[int, int, int]], today: int) -> ScheduledCheck | None:
    return next_check(
        learned_on=LEARNED,
        answers=[RecallAnswer(stage, rating, _day(on)) for stage, rating, on in answers],
        today=_day(today),
    )


@pytest.mark.parametrize(
    ("answers", "today", "expected"),
    [
        ([], 0, (3, 3)),
        ([(3, REMEMBERED, 3)], 3, (7, 7)),
        ([(3, REMEMBERED, 3), (7, REMEMBERED, 7)], 7, (30, 30)),
        ([(3, REMEMBERED, 3), (7, REMEMBERED, 7), (30, REMEMBERED, 30)], 30, None),
        # Partly: the same stage again, at most a week later.
        ([(3, PARTLY, 3)], 3, (3, 6)),
        ([(3, REMEMBERED, 3), (7, REMEMBERED, 7), (30, PARTLY, 30)], 30, (30, 37)),
        # Forgot: the ladder restarts from the day of the answer.
        ([(3, REMEMBERED, 3), (7, FORGOT, 8)], 8, (3, 11)),
        ([(3, REMEMBERED, 3), (7, FORGOT, 8), (3, REMEMBERED, 11)], 11, (7, 15)),
        # Nobody answered for two weeks: move on instead of piling up.
        ([], 17, (3, 3)),
        ([], 18, (7, 7)),
        ([], 22, (30, 30)),
        ([], 45, None),
        # After a late answer the full gap between two stages still applies.
        ([(3, REMEMBERED, 12)], 12, (7, 16)),
        ([(3, REMEMBERED, 12), (7, REMEMBERED, 20)], 20, (30, 43)),
        ([(3, REMEMBERED, 12), (7, REMEMBERED, 20)], 57, (30, 43)),
    ],
)
def test_recall_ladder(
    answers: list[tuple[int, int, int]], today: int, expected: tuple[int, int] | None
) -> None:
    result = _next(answers, today)
    assert result == (ScheduledCheck(expected[0], _day(expected[1])) if expected else None)


TODAY = date(2026, 5, 14)  # a Thursday


@pytest.mark.parametrize(
    ("range_name", "start", "granularity", "bucket_count", "previous"),
    [
        ("7d", date(2026, 5, 8), "day", 7, (date(2026, 5, 1), date(2026, 5, 7))),
        ("30d", date(2026, 4, 15), "day", 30, (date(2026, 3, 16), date(2026, 4, 14))),
        ("90d", date(2026, 2, 16), "week", 13, (date(2025, 11, 17), date(2026, 2, 12))),
        ("12m", date(2025, 6, 1), "month", 12, (date(2024, 6, 1), date(2025, 5, 14))),
        ("year", date(2026, 1, 1), "month", 5, (date(2025, 1, 1), date(2025, 5, 14))),
    ],
)
def test_ranges(range_name, start, granularity, bucket_count, previous) -> None:  # noqa: ANN001
    period = resolve_period(range_name, today=TODAY, first_day=None)
    assert (period.start, period.end) == (start, TODAY)
    assert period.granularity == granularity
    assert len(period.buckets()) == bucket_count
    assert period.bucket_of(TODAY) in period.buckets()
    assert previous_period(range_name, period) == Period(*previous)


def test_range_all_starts_with_the_first_session() -> None:
    assert resolve_period("all", today=TODAY, first_day=date(2025, 11, 20)).start == date(
        2025, 11, 20
    )
    empty = resolve_period("all", today=TODAY, first_day=None)
    assert empty == Period(TODAY, TODAY)
    assert previous_period("all", empty) is None


def test_previous_year_survives_a_leap_day() -> None:
    leap = Period(date(2028, 1, 1), date(2028, 2, 29))
    assert previous_period("year", leap) == Period(date(2027, 1, 1), date(2027, 2, 28))


def test_streaks() -> None:
    def streaks(*offsets: int) -> tuple[int, int]:
        days = [TODAY - timedelta(days=offset) for offset in offsets]
        return StreakService.calculate_streaks(activity_dates=days, today=TODAY)

    assert streaks() == (0, 0)
    assert streaks(0) == (1, 1)
    assert streaks(1, 2) == (2, 2)
    assert streaks(2, 3, 4) == (0, 3)
    assert streaks(0, 1, 5, 6, 7, 8) == (2, 4)
