from datetime import date

from pydantic import BaseModel


class GitHubSuggestion(BaseModel):
    external_ref: str
    repository: str
    repository_url: str
    activity_date: date
    push_count: int
    commit_count: int  # 0 when GitHub leaves the commits out of the event
    messages: list[str]
    first_commit_time: str | None
    last_commit_time: str | None


class GitHubSuggestionsResponse(BaseModel):
    username: str
    items: list[GitHubSuggestion]
    checked_days: int
