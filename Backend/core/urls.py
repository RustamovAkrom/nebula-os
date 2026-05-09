"""
URL configuration for core project.
"""

from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from rest_framework.routers import DefaultRouter

from chat.views import (
    RegisterView, LoginView, RefreshTokenView, UserDetailView, UserListView,
    ChatGroupViewSet, MessageListView, TypingIndicatorView
)

# Router for ViewSets
router = DefaultRouter()
router.register(r'chats', ChatGroupViewSet, basename='chat-group')

def health_check(request):
    return JsonResponse({"status": "ok"}, status=200)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health", health_check),
    path("health/", health_check),

    # Authentication endpoints
    path('api/auth/register/', RegisterView.as_view(), name='auth_register'),
    path('api/auth/login', LoginView.as_view(), name='token_obtain_pair'),
    path('api/auth/refresh/', RefreshTokenView.as_view(), name='token_refresh'),
    path('api/auth/me/', UserDetailView.as_view(), name='user_detail'),

    # User endpoints
    path('api/users/', UserListView.as_view(), name='user_list'),

    # Chat endpoints (ViewSet routes)
    path('api/', include(router.urls)),

    # Message endpoints
    path('api/chats/<int:group_id>/messages/', MessageListView.as_view(), name='message_list_create'),

    # Typing indicator endpoints
    path('api/chats/<int:group_id>/typing/', TypingIndicatorView.as_view(), name='typing_indicator'),
]
