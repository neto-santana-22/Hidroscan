from pathlib import Path
from django.conf import settings
from django.http import HttpResponse, Http404
from django.shortcuts import render


def index(request, *args, **kwargs):
    dist_index = settings.BASE_DIR / "frontend" / "dist" / "index.html"
    if dist_index.exists():
        with open(dist_index, "r", encoding="utf-8") as f:
            return HttpResponse(f.read(), content_type="text/html; charset=utf-8")

    template_index = settings.BASE_DIR / "templates" / "hidroscan" / "index.html"
    if template_index.exists():
        return render(request, "hidroscan/index.html")

    raise Http404("Página inicial da aplicação não encontrada.")
