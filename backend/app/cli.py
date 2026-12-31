"""Maintenance commands: python -m app.cli <command>

seed-demo        create (or reset) a demo account with twelve weeks of sessions
reset-password   set a new password for an account, since the app sends no email
backup           copy the SQLite database to backend/backups/
"""

import argparse
import getpass
import random
import sqlite3
import sys
from contextlib import closing
from datetime import UTC, date, datetime, time, timedelta
from pathlib import Path

from sqlalchemy import delete, select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR, get_settings
from app.core.database import SessionLocal
from app.core.security import hash_password, validate_password_strength
from app.modules.activities.models import Activity, ActivityType, CodingDetails
from app.modules.auth.models import User
from app.modules.goals.models import Goal, GoalType
from app.shared.dates import is_valid_timezone, today_in_timezone

DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "demo-pass-123"  # a local sample account, refused in production
KEEP_BACKUPS = 10

STUDY_SESSIONS = [
    ("SQL", "Window functions", "ROW_NUMBER keeps ties apart, RANK leaves gaps after them."),
    ("SQL", "Query plans", "An index only helps when the filter matches its leftmost column."),
    ("Docker", "Networking", "Containers on one bridge network reach each other by name."),
    ("Docker", "Image layers", "Copy the lockfile first so dependency layers stay cached."),
    ("System design", "Caching", "Decide how a cache entry dies before deciding to add it."),
    ("System design", "Queues", "Consumers must be idempotent, because redelivery is normal."),
    ("Networking", "TCP handshake", "Keep-alive saves one round trip on every request."),
]
CODING_SESSIONS = [
    ("Two pointers", "Python", "LeetCode", 3),
    ("Binary search variants", "Python", "LeetCode", 2),
    ("Portfolio API", "TypeScript", "GitHub", 0),
    ("CLI log parser", "Go", "GitHub", 0),
    ("Graph traversal", "Python", "HackerRank", 2),
]


def seed_demo(db: Session, *, timezone: str = "UTC") -> User:
    """Create the demo account from scratch. Only ever touches DEMO_EMAIL."""
    db.execute(delete(User).where(User.email == DEMO_EMAIL))
    user = User(
        name="Demo Learner",
        email=DEMO_EMAIL,
        password_hash=hash_password(DEMO_PASSWORD),
        timezone=timezone if is_valid_timezone(timezone) else "UTC",
        weekly_target_days=4,
    )
    db.add(user)
    db.flush()

    today = today_in_timezone(user.timezone)
    rng = random.Random(7)  # the same history every time
    for days_back in range(84, 0, -1):
        # Busy, uneven weeks with weekends off more often than not.
        day = today - timedelta(days=days_back)
        if days_back > 3 and rng.random() > (0.35 if day.weekday() >= 5 else 0.72):
            continue
        db.add(_study_session(user.id, day, rng))
        if rng.random() < 0.55:
            db.add(_coding_session(user.id, day, rng))

    month_ago = today - timedelta(days=30)
    db.add_all(
        [
            Goal(
                user_id=user.id,
                title="40 hours of SQL",
                goal_type=GoalType.HOURS,
                target_value=40,
                subject="SQL",
                deadline=today + timedelta(days=45),
            ),
            Goal(
                user_id=user.id,
                title="Solve 60 problems",
                goal_type=GoalType.PROBLEMS,
                target_value=60,
                start_date=month_ago,
                deadline=today + timedelta(days=30),
            ),
            Goal(
                user_id=user.id,
                title="Ten sessions on Docker",
                goal_type=GoalType.SESSIONS,
                target_value=10,
                subject="Docker",
            ),
        ]
    )
    db.commit()
    return user


def _study_session(user_id: int, day: date, rng: random.Random) -> Activity:
    subject, topic, takeaway = rng.choice(STUDY_SESSIONS)
    minutes = rng.choice([25, 30, 45, 50, 60, 75])
    start = time(rng.choice([7, 7, 8]), rng.choice([0, 15, 30]))
    return Activity(
        user_id=user_id,
        activity_type=ActivityType.STUDY,
        activity_name=f"{subject}: {topic.lower()}",
        subject=subject,
        topic=topic,
        takeaway=takeaway if rng.random() < 0.6 else None,
        focus_rating=rng.choice([3, 4, 4, 5]),
        difficulty=rng.choice([2, 3, 3, 4]),
        **_slot(day, start, minutes),
    )


def _coding_session(user_id: int, day: date, rng: random.Random) -> Activity:
    name, language, platform, problems = rng.choice(CODING_SESSIONS)
    start = time(rng.choice([18, 19, 20]), rng.choice([0, 30]))
    return Activity(
        user_id=user_id,
        activity_type=ActivityType.CODING,
        activity_name=name,
        subject=language,
        focus_rating=rng.choice([3, 4, 5]),
        coding_details=CodingDetails(
            language=language, platform=platform, problems_solved=problems
        ),
        **_slot(day, start, rng.choice([40, 60, 75, 90])),
    )


def _slot(day: date, start: time, minutes: int) -> dict:
    end = (datetime.combine(day, start) + timedelta(minutes=minutes)).time()
    return {
        "activity_date": day,
        "start_time": start,
        "end_time": end,
        "duration_minutes": minutes,
    }


def reset_password(db: Session, *, email: str, password: str) -> None:
    validate_password_strength(password)
    user = db.scalar(select(User).where(User.email == email.strip().lower()))
    if user is None:
        raise ValueError(f"No account uses {email}.")
    user.password_hash = hash_password(password)  # also signs out every device
    db.commit()


def backup_database(destination: Path | None = None) -> Path | None:
    """Copy the SQLite file safely, even while the server runs. None when there is no file."""
    url = make_url(get_settings().database_url)
    if url.get_backend_name() != "sqlite" or not url.database or url.database == ":memory:":
        return None
    source = Path(url.database)
    if not source.exists() or source.stat().st_size == 0:
        return None

    folder = destination or BACKEND_DIR / "backups"
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"{source.stem}-{datetime.now(UTC):%Y%m%d-%H%M%S-%f}.db"
    with closing(sqlite3.connect(source)) as live, closing(sqlite3.connect(target)) as copy:
        live.backup(copy)
    for outdated in sorted(folder.glob(f"{source.stem}-*.db"))[:-KEEP_BACKUPS]:
        outdated.unlink()
    return target


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli",
        description=__doc__,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    commands = parser.add_subparsers(dest="command", required=True)
    seed = commands.add_parser("seed-demo", help="create or reset the demo account")
    seed.add_argument("--timezone", default="UTC", help="IANA zone, e.g. Asia/Kolkata")
    reset = commands.add_parser("reset-password", help="set a new password for an account")
    reset.add_argument("email")
    commands.add_parser("backup", help="copy the SQLite database to backend/backups/")
    args = parser.parse_args(argv)

    try:
        if args.command == "backup":
            target = backup_database()
            print(f"Backup written to {target}" if target else "No SQLite database to back up.")
        elif args.command == "seed-demo":
            if get_settings().is_production:
                raise ValueError("The demo account has a public password; not in production.")
            with SessionLocal() as db:
                seed_demo(db, timezone=args.timezone)
            print(f"Demo account ready: {DEMO_EMAIL} / {DEMO_PASSWORD}")
        else:
            password = getpass.getpass("New password: ")
            if password != getpass.getpass("Repeat it: "):
                raise ValueError("The passwords do not match.")
            with SessionLocal() as db:
                reset_password(db, email=args.email, password=password)
            print("Password changed. Every device has been signed out.")
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
