"""Serve the compiled group dashboard on the same origin as the API."""

from uuid import UUID

from django.conf import settings
from django.http import HttpRequest, HttpResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_safe


@require_safe
@never_cache
def dashboard(request: HttpRequest, public_id: UUID | None = None) -> HttpResponse:
    index = settings.BASE_DIR / "static" / "dashboard" / "index.html"
    try:
        return HttpResponse(index.read_bytes(), content_type="text/html; charset=utf-8")
    except FileNotFoundError:
        return HttpResponse(
            "The IHWEZA dashboard is currently unavailable.",
            status=503,
            content_type="text/plain; charset=utf-8",
        )
