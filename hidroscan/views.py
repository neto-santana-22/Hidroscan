from django.conf import settings
from django.http import Http404, HttpResponse, HttpResponsePermanentRedirect, JsonResponse
from django.shortcuts import render
from django.urls import is_valid_path


def api_route_not_found(request):
    if settings.APPEND_SLASH and not request.path_info.endswith("/"):
        match = is_valid_path(f"{request.path_info}/", getattr(request, "urlconf", None))
        if match and match.func is not api_route_not_found and getattr(match.func, "should_append_slash", True):
            return HttpResponsePermanentRedirect(
                request.get_full_path(force_append_slash=True),
                preserve_request=request.method not in {"GET", "HEAD"},
            )
    return JsonResponse({"detail": "Recurso não encontrado."}, status=404)


def index(request, *args, **kwargs):
    dist_index = settings.BASE_DIR / "frontend" / "dist" / "index.html"
    if dist_index.exists():
        with open(dist_index, "r", encoding="utf-8") as f:
            return HttpResponse(f.read(), content_type="text/html; charset=utf-8")

    template_index = settings.BASE_DIR / "templates" / "hidroscan" / "index.html"
    if template_index.exists():
        return render(request, "hidroscan/index.html")

    raise Http404("Página inicial da aplicação não encontrada.")
