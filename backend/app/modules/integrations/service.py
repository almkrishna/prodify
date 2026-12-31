import re
from collections import defaultdict
from datetime import datetime, timedelta

import httpx
from fastapi import HTTPException, status

from app.core.config import get_settings
from app.modules.activities.repository import ActivityRepository
from app.modules.auth.models import User
from app.modules.integrations.schemas import GitHubSuggestion, GitHubSuggestionsResponse
from app.shared.dates import resolve_timezone, today_in_timezone

GITHUB_USERNAME_PATTERN = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$")
LOOKBACK_DAYS = 14
MAX_MESSAGES = 5


class GitHubIntegrationService:
    """Reads a user's *public* GitHub activity and proposes sessions to log.

    Durations are never invented: the user confirms start and end time in the
    quick-log form. Only the fixed GitHub API host is ever contacted.
    """

    def __init__(self, activity_repository: ActivityRepository) -> None:
        self.activity_repository = activity_repository
        self.base_url = get_settings().github_api_base_url.rstrip("/")

    def get_suggestions(self, *, user: User) -> GitHubSuggestionsResponse:
        username = (user.github_username or "").strip()
        if not username or not GITHUB_USERNAME_PATTERN.match(username):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Add a valid GitHub username in Settings first.",
            )

        events = self._fetch_public_events(username)
        zone = resolve_timezone(user.timezone)
        today = today_in_timezone(user.timezone)
        cutoff = today - timedelta(days=LOOKBACK_DAYS)

        grouped: dict[tuple[str, str], dict] = defaultdict(
            lambda: {"count": 0, "messages": [], "times": []}
        )
        for event in events:
            if event.get("type") != "PushEvent":
                continue
            repo_name = (event.get("repo") or {}).get("name")
            created_raw = event.get("created_at")
            if not repo_name or not created_raw:
                continue
            created_at = datetime.fromisoformat(created_raw.replace("Z", "+00:00")).astimezone(zone)
            local_date = created_at.date()
            if local_date < cutoff:
                continue
            payload = event.get("payload") or {}
            commits = payload.get("commits") or []
            bucket = grouped[(repo_name, local_date.isoformat())]
            bucket["count"] += max(len(commits), 1)
            bucket["times"].append(created_at.strftime("%H:%M"))
            for commit in commits:
                message = (commit.get("message") or "").splitlines()[0].strip()
                if message and len(bucket["messages"]) < MAX_MESSAGES:
                    bucket["messages"].append(message[:120])

        items: list[GitHubSuggestion] = []
        for (repo_name, iso_date), bucket in grouped.items():
            external_ref = f"github:{repo_name}@{iso_date}"
            if self.activity_repository.get_by_external_ref(
                user_id=user.id, external_ref=external_ref
            ):
                continue
            times = sorted(bucket["times"])
            items.append(
                GitHubSuggestion(
                    external_ref=external_ref,
                    repository=repo_name,
                    repository_url=f"https://github.com/{repo_name}",
                    activity_date=datetime.fromisoformat(iso_date).date(),
                    commit_count=bucket["count"],
                    messages=bucket["messages"],
                    first_commit_time=times[0] if times else None,
                    last_commit_time=times[-1] if times else None,
                )
            )

        items.sort(key=lambda item: (item.activity_date, item.repository), reverse=True)
        return GitHubSuggestionsResponse(username=username, items=items, checked_days=LOOKBACK_DAYS)

    def _fetch_public_events(self, username: str) -> list[dict]:
        url = f"{self.base_url}/users/{username}/events/public"
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "Prodify-Learning-Tracker",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        try:
            response = httpx.get(
                url,
                params={"per_page": 100},
                headers=headers,
                timeout=httpx.Timeout(10.0),
                follow_redirects=False,
            )
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GitHub is not reachable right now. Try again in a minute.",
            ) from exc

        if response.status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="GitHub user not found. Check the username in Settings.",
            )
        if response.status_code in {403, 429}:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GitHub rate limit reached. Try again later.",
            )
        if response.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GitHub returned an unexpected response.",
            )

        data = response.json()
        return data if isinstance(data, list) else []
