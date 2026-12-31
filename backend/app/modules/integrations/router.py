from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.activities.repository import ActivityRepository
from app.modules.auth.models import User
from app.modules.integrations.schemas import GitHubSuggestionsResponse
from app.modules.integrations.service import GitHubIntegrationService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/integrations", tags=["Integrations"])


def get_github_service(
    db: Annotated[Session, Depends(database_session)],
) -> GitHubIntegrationService:
    return GitHubIntegrationService(ActivityRepository(db))


@router.get("/github/suggestions", response_model=ApiSuccessResponse[GitHubSuggestionsResponse])
def get_github_suggestions(
    current_user: Annotated[User, Depends(get_current_user)],
    github_service: Annotated[GitHubIntegrationService, Depends(get_github_service)],
) -> ApiSuccessResponse[GitHubSuggestionsResponse]:
    return ApiSuccessResponse(data=github_service.get_suggestions(user=current_user))
