from collections import Counter
from collections.abc import Iterable


def total_by_name(entries: Iterable[tuple[str | None, int]]) -> list[tuple[str, int]]:
    """Totals per name, largest first. "SQL" and "sql" are one; the bigger spelling is shown."""
    totals: Counter[str] = Counter()
    spellings: dict[str, Counter[str]] = {}
    for name, amount in entries:
        if name:
            key = name.lower()
            totals[key] += amount
            spellings.setdefault(key, Counter())[name] += amount
    return [(spellings[key].most_common(1)[0][0], total) for key, total in totals.most_common()]
