from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import APP_VERSION, get_settings
from app.core.dependencies import database_session
from app.core.logging import configure_logging, get_logger
from app.core.middleware import (
    AuthRateLimitMiddleware,
    SecurityHeadersMiddleware,
    SlidingWindowRateLimiter,
    UnhandledErrorMiddleware,
)
from app.modules.activities.router import router as activities_router
from app.modules.analytics.router import router as analytics_router
from app.modules.auth.router import router as auth_router
from app.modules.coding_details.router import router as coding_details_router
from app.modules.dashboard.router import router as dashboard_router
from app.modules.goals.router import router as goals_router
from app.modules.integrations.router import router as integrations_router
from app.modules.review.router import router as review_router
from app.modules.settings.router import router as settings_router

logger = get_logger(__name__)


VALUE_ERROR_PREFIX = "Value error, "


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging()

    if settings.is_production and settings.uses_default_secret:
        raise RuntimeError(
            "Refusing to start in production with the default or a short JWT_SECRET_KEY. "
            "Set a random secret of at least 32 characters."
        )
    if settings.uses_default_secret:
        logger.warning("JWT_SECRET_KEY is the default value. Do not use this in production.")

    app = FastAPI(
        title=settings.app_name,
        version=APP_VERSION,
        debug=settings.debug_enabled,
        openapi_url=f"{settings.api_v1_prefix}/openapi.json" if settings.debug_enabled else None,
        docs_url="/docs" if settings.debug_enabled else None,
        redoc_url="/redoc" if settings.debug_enabled else None,
    )

    rate_limiter = SlidingWindowRateLimiter(
        limit=settings.auth_rate_limit_attempts,
        window_seconds=settings.auth_rate_limit_window_seconds,
    )
    app.state.rate_limiter = rate_limiter

    # Middleware added last runs outermost. CORS is added last so that even
    # 429/4xx/5xx responses carry CORS headers for the browser.
    app.add_middleware(UnhandledErrorMiddleware)
    app.add_middleware(SecurityHeadersMiddleware, enable_hsts=settings.is_production)
    app.add_middleware(AuthRateLimitMiddleware, settings=settings, limiter=rate_limiter)
    if settings.allowed_hosts:
        app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["Content-Disposition", "Retry-After"],
    )

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"success": False, "message": str(exc.detail)},
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        errors: dict[str, str] = {}
        for error in exc.errors():
            location = [str(part) for part in error.get("loc", []) if part != "body"]
            message = str(error.get("msg", "Invalid value.")).removeprefix(VALUE_ERROR_PREFIX)
            errors[".".join(location) or "request"] = message
        return JSONResponse(
            status_code=422,
            content={"success": False, "message": "Validation failed.", "errors": errors},
        )

    @app.get("/health", tags=["Health"])
    def health() -> dict[str, str]:
        """Liveness. The service name lets tooling tell Prodify from another app on the port."""
        return {"status": "ok", "service": "prodify", "version": APP_VERSION}

    @app.get("/health/ready", tags=["Health"])
    def ready(db: Annotated[Session, Depends(database_session)]) -> JSONResponse:
        """Readiness: also proves the database answers."""
        try:
            db.execute(text("SELECT 1"))
        except SQLAlchemyError:
            logger.exception("Readiness check failed")
            return JSONResponse(status_code=503, content={"status": "database unavailable"})
        return JSONResponse(content={"status": "ready"})

    app.include_router(auth_router, prefix=settings.api_v1_prefix)
    app.include_router(activities_router, prefix=settings.api_v1_prefix)
    app.include_router(coding_details_router, prefix=settings.api_v1_prefix)
    app.include_router(dashboard_router, prefix=settings.api_v1_prefix)
    app.include_router(goals_router, prefix=settings.api_v1_prefix)
    app.include_router(analytics_router, prefix=settings.api_v1_prefix)
    app.include_router(review_router, prefix=settings.api_v1_prefix)
    app.include_router(integrations_router, prefix=settings.api_v1_prefix)
    app.include_router(settings_router, prefix=settings.api_v1_prefix)

    return app


app = create_app()
