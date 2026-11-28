from django.contrib import admin
from django.urls import path, include, re_path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from hidroscan.views import api_route_not_found, index

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='docs'),
    path('api/', include('accounts.urls')),
    path('api/', include('hidroscan.api_urls')),
    path('api/', include('monitoring.urls')),
    path('api/', include('alerts.urls')),
    path('api/', include('occurrences.urls')),
    path('api/', include('workorders.urls')),
    path('api/', include('resident_requests.urls')),
    path('api/', include('control.urls')),
    path('api/', include('reports.urls')),
    re_path(r'^api(?:/.*)?$', api_route_not_found),
    re_path(r'^(?!(?:api|admin|static)(?:/|$)).*$', index, name='spa_fallback'),
]
