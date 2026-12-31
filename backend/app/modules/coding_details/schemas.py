from pydantic import BaseModel, Field, field_validator

from app.modules.activities.schemas import CodingDetailsResponse
from app.shared.validation import http_url, single_line

__all__ = ["CodingDetailsRequest", "CodingDetailsResponse"]


class CodingDetailsRequest(BaseModel):
    language: str | None = Field(default=None, max_length=100)
    platform: str | None = Field(default=None, max_length=100)
    project_name: str | None = Field(default=None, max_length=255)
    problem_name: str | None = Field(default=None, max_length=255)
    problems_solved: int = Field(default=0, ge=0, le=1000)
    repository_url: str | None = Field(default=None, max_length=2048)

    _single_line = field_validator(
        "language",
        "platform",
        "project_name",
        "problem_name",
        "repository_url",
        mode="before",
    )(single_line)
    _http_url = field_validator("repository_url")(http_url)
