"""When to ask about a takeaway again.

The ladder is 3, 7 and 30 days after the session. The answer decides the next step:

- remembered: move up to the next stage. After a late answer the full gap between the two
              stages still applies, so the same question never comes straight back.
- partly:     same stage once more, at most a week later.
- forgot:     start the ladder again from today.

A check nobody answered within PROMPT_GRACE_DAYS is dropped in favour of the next stage,
so a holiday does not leave a pile of old prompts.
"""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, timedelta

REVIEW_STAGES: tuple[int, ...] = (3, 7, 30)
PROMPT_GRACE_DAYS = 14
LOOKBACK_DAYS = max(REVIEW_STAGES) + PROMPT_GRACE_DAYS

FORGOT, PARTLY, REMEMBERED = 1, 2, 3


@dataclass(frozen=True)
class RecallAnswer:
    stage_days: int
    rating: int
    answered_on: date


@dataclass(frozen=True)
class ScheduledCheck:
    stage_days: int
    due_date: date


def next_check(
    *, learned_on: date, answers: Iterable[RecallAnswer], today: date
) -> ScheduledCheck | None:
    """The next recall check, due or upcoming; None once the ladder is finished.

    `answers` must be in the order they were given.
    """
    anchor = learned_on
    step = 0
    due = anchor + timedelta(days=REVIEW_STAGES[0])

    for answer in answers:
        step = REVIEW_STAGES.index(answer.stage_days)
        if answer.rating == FORGOT:
            anchor = answer.answered_on
            step = 0
            due = anchor + timedelta(days=REVIEW_STAGES[0])
        elif answer.rating == PARTLY:
            due = answer.answered_on + timedelta(days=min(answer.stage_days, 7))
        else:
            step += 1
            if step < len(REVIEW_STAGES):
                gap = REVIEW_STAGES[step] - REVIEW_STAGES[step - 1]
                due = max(
                    anchor + timedelta(days=REVIEW_STAGES[step]),
                    answer.answered_on + timedelta(days=gap),
                )

    while step < len(REVIEW_STAGES):
        if (today - due).days <= PROMPT_GRACE_DAYS:
            return ScheduledCheck(REVIEW_STAGES[step], due)
        step += 1
        if step < len(REVIEW_STAGES):
            due = anchor + timedelta(days=REVIEW_STAGES[step])
    return None
