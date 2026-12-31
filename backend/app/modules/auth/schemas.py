from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=72)
    timezone: str | None = Field(default=None, max_length=64)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        normalized = " ".join(value.split())
        if len(normalized) < 2:
            raise ValueError("Name must contain at least 2 characters.")

        return normalized

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if value.strip() != value:
            raise ValueError("Password cannot start or end with spaces.")
        if value.isdigit() or value.isalpha():
            raise ValueError("Password must mix letters with numbers or symbols.")

        return value


class LoginRequest(BaseModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=1, max_length=72)


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    theme_preference: str
    timezone: str
    weekly_target_days: int
    github_username: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuthUserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    theme_preference: str
    timezone: str
    weekly_target_days: int
    github_username: str | None

    model_config = ConfigDict(from_attributes=True)


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int
    user: AuthUserResponse
