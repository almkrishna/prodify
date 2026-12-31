from datetime import date

from pydantic import BaseModel


class GitHubSuggestion(BaseModel):
    external_ref: str
    repository: str
    repository_url: str
    activity_date: date
    commit_count: int
    messages: list[str]
    first_commit_time: str | None
    last_commit_time: str | None


class GitHubSuggestionsResponse(BaseModel):
    username: str
    items: list[GitHubSuggestion]
    checked_days: int
