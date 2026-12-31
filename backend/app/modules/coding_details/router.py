from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.dependencies import database_session, get_current_user
from app.modules.auth.models import User
from app.modules.coding_details.repository import CodingDetailsRepository
from app.modules.coding_details.schemas import CodingDetailsRequest, CodingDetailsResponse
from app.modules.coding_details.service import CodingDetailsService
from app.shared.schemas import ApiSuccessResponse

router = APIRouter(prefix="/activities/{activity_id}/coding", tags=["Coding Details"])


def get_coding_details_service(
    db: Annotated[Session, Depends(database_session)],
) -> CodingDetailsService:
    return CodingDetailsService(CodingDetailsRepository(db))


@router.post(
    "",
    response_model=ApiSuccessResponse[CodingDetailsResponse],
    status_code=status.HTTP_201_CREATED,
)
def create_coding_details(
    activity_id: int,
    payload: CodingDetailsRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    coding_details_service: Annotated[
        CodingDetailsService,
        Depends(get_coding_details_service),
    ],
) -> ApiSuccessResponse[CodingDetailsResponse]:
    coding_details = coding_details_service.create(
        activity_id=activity_id,
        user_id=current_user.id,
        payload=payload,
    )
    return ApiSuccessResponse(data=CodingDetailsResponse.model_validate(coding_details))


@router.put("", response_model=ApiSuccessResponse[CodingDetailsResponse])
def update_coding_details(
    activity_id: int,
    payload: CodingDetailsRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    coding_details_service: Annotated[
        CodingDetailsService,
        Depends(get_coding_details_service),
    ],
) -> ApiSuccessResponse[CodingDetailsResponse]:
    coding_details = coding_details_service.update(
        activity_id=activity_id,
        user_id=current_user.id,
        payload=payload,
    )
    return ApiSuccessResponse(data=CodingDetailsResponse.model_validate(coding_details))


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def delete_coding_details(
    activity_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    coding_details_service: Annotated[
        CodingDetailsService,
        Depends(get_coding_details_service),
    ],
) -> Response:
    coding_details_service.delete(activity_id=activity_id, user_id=current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
