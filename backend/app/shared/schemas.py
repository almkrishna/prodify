from typing import TypeVar

from pydantic import BaseModel

TData = TypeVar("TData")


class ApiSuccessResponse[TData](BaseModel):
    success: bool = True
    data: TData


class ApiErrorResponse(BaseModel):
    success: bool = False
    message: str
    errors: dict[str, str] | None = None
