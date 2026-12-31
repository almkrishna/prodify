"""Small reusable validators for request schemas."""

import re
from datetime import date, time

from app.shared.dates import is_future_date

GITHUB_USERNAME_PATTERN = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$")


def single_line(value: object) -> object:
    """Collapse whitespace in one-line fields; blank becomes None."""
    if isinstance(value, str):
        return " ".join(value.split()) or None
    return value


def multi_line(value: object) -> object:
    """Trim free text but keep its line breaks; blank becomes None."""
    if isinstance(value, str):
        lines = value.replace("\r\n", "\n").replace("\r", "\n").split("\n")
        return "\n".join(line.rstrip() for line in lines).strip() or None
    return value


def not_null(value: object) -> object:
    """For partial updates: a required column may be left out, but not set to null."""
    if value is None:
        raise ValueError("This field cannot be empty.")
    return value


def not_in_future(value: date | None) -> date | None:
    if value is not None and is_future_date(value):
        raise ValueError("Activity date cannot be in the future.")
    return value


def wall_clock(value: time | None) -> time | None:
    """Sessions use the user's wall clock, so an offset would be ambiguous."""
    if value is not None and value.tzinfo is not None:
        raise ValueError("Send a plain local time such as 09:30, without a UTC offset.")
    return value


def http_url(value: str | None) -> str | None:
    if value is not None and not re.match(r"^https?://[^\s/]+", value, re.IGNORECASE):
        raise ValueError("Enter a full link starting with https://.")
    return value
