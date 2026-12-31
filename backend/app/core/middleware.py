import threading
import time
import uuid
from collections import deque

from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

from app.core.config import Settings
from app.core.logging import get_logger

logger = get_logger(__name__)


class UnhandledErrorMiddleware(BaseHTTPMiddleware):
    """Turns an unexpected exception into the usual JSON error.

    Starlette's own fallback runs outside the CORS middleware, so browsers saw a
    failed request with no readable response. The reference in the message is the
    one in the log, and nothing about the failure itself is exposed.
    """

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        try:
            return await call_next(request)
        except Exception:
            reference = uuid.uuid4().hex[:8]
            logger.exception(
                "Unhandled error %s on %s %s", reference, request.method, request.url.path
            )
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "message": f"Something went wrong on our side. Reference: {reference}",
                },
            )


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Adds defensive HTTP headers to every API response."""

    def __init__(self, app: FastAPI, *, enable_hsts: bool) -> None:
        super().__init__(app)
        self.enable_hsts = enable_hsts

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        response = await call_next(request)
        headers = response.headers
        headers.setdefault("X-Content-Type-Options", "nosniff")
        headers.setdefault("X-Frame-Options", "DENY")
        headers.setdefault("Referrer-Policy", "no-referrer")
        headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        headers.setdefault("Cache-Control", "no-store")
        if not request.url.path.startswith(("/docs", "/redoc")):
            headers.setdefault(
                "Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"
            )
        if self.enable_hsts:
            headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        return response


class SlidingWindowRateLimiter:
    """In-process sliding-window limiter keyed by an arbitrary string.

    Suitable for a single-process deployment. For multi-instance deployments,
    swap for a shared store (Redis) behind the same interface.
    """

    def __init__(self, *, limit: int, window_seconds: int) -> None:
        self.limit = limit
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = {}
        self._lock = threading.Lock()

    def is_allowed(self, key: str) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits.setdefault(key, deque())
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.limit:
                retry_after = int(bucket[0] + self.window_seconds - now) + 1
                return False, max(retry_after, 1)
            bucket.append(now)
            if len(self._hits) > 10_000:
                self._evict_idle(cutoff)
        return True, 0

    def _evict_idle(self, cutoff: float) -> None:
        idle_keys = [key for key, bucket in self._hits.items() if not bucket or bucket[-1] < cutoff]
        for key in idle_keys:
            del self._hits[key]

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


class AuthRateLimitMiddleware(BaseHTTPMiddleware):
    """Throttles credential endpoints per client IP to slow brute-force attempts."""

    def __init__(
        self, app: FastAPI, *, settings: Settings, limiter: SlidingWindowRateLimiter
    ) -> None:
        super().__init__(app)
        self.limiter = limiter
        prefix = settings.api_v1_prefix.rstrip("/")
        self.protected_paths = {
            f"{prefix}/auth/login",
            f"{prefix}/auth/register",
            f"{prefix}/settings/password",
            f"{prefix}/settings/account",
        }

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        if request.method in {"POST", "PUT", "DELETE"} and request.url.path in self.protected_paths:
            client_ip = request.client.host if request.client else "unknown"
            allowed, retry_after = self.limiter.is_allowed(f"{client_ip}:{request.url.path}")
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={
                        "success": False,
                        "message": "Too many attempts. Please wait before trying again.",
                    },
                    headers={"Retry-After": str(retry_after)},
                )
        return await call_next(request)
