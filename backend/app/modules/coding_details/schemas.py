from pydantic import BaseModel, ConfigDict, Field, field_validator


class CodingDetailsRequest(BaseModel):
    language: str | None = Field(default=None, max_length=100)
    platform: str | None = Field(default=None, max_length=100)
    project_name: str | None = Field(default=None, max_length=255)
    problem_name: str | None = Field(default=None, max_length=255)
    problems_solved: int = Field(default=0, ge=0, le=1000)
    repository_url: str | None = Field(default=None, max_length=2048)

    @field_validator(
        "language",
        "platform",
        "project_name",
        "problem_name",
        "repository_url",
        mode="before",
    )
    @classmethod
    def normalize_text(cls, value: object) -> object:
        if isinstance(value, str):
            normalized = value.strip()
            return normalized or None

        return value


class CodingDetailsResponse(BaseModel):
    id: int
    activity_id: int
    language: str | None
    platform: str | None
    project_name: str | None
    problem_name: str | None
    problems_solved: int
    repository_url: str | None

    model_config = ConfigDict(from_attributes=True)
