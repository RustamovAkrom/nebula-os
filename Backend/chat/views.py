from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from django.db.models import Q, Prefetch
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import ChatGroup, Message, TypingIndicator
from .serializers import (
    UserSerializer, UserDetailSerializer, ChatGroupSerializer,
    ChatGroupDetailSerializer, MessageSerializer, MessageDetailSerializer
)


class RegisterView(generics.CreateAPIView):
    """Register a new user."""
    queryset = User.objects.all()
    permission_classes = (permissions.AllowAny,)
    serializer_class = UserSerializer


class LoginView(TokenObtainPairView):
    """Login endpoint using SimpleJWT."""
    permission_classes = (permissions.AllowAny,)


class RefreshTokenView(TokenRefreshView):
    """Refresh access token."""
    permission_classes = (permissions.AllowAny,)


class UserDetailView(generics.RetrieveUpdateAPIView):
    """Get/Update current user details."""
    serializer_class = UserDetailSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user


class UserListView(generics.ListAPIView):
    """List all users (for searching)."""
    queryset = User.objects.all().prefetch_related('status')
    serializer_class = UserDetailSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        """Filter by username search query if provided."""
        queryset = super().get_queryset()
        search = self.request.query_params.get('search', '')
        if search:
            queryset = queryset.filter(Q(username__icontains=search) | Q(first_name__icontains=search))
        # Exclude current user
        return queryset.exclude(id=self.request.user.id)[:20]  # Limit to 20 results


class ChatGroupViewSet(viewsets.ModelViewSet):
    """
    ViewSet for ChatGroup with list, retrieve, create, and destroy actions.
    Supports both group chats and private DMs.
    """
    serializer_class = ChatGroupSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        """Get only groups where current user is a member."""
        user = self.request.user
        return (ChatGroup.objects
                .filter(members=user, is_active=True)
                .prefetch_related('members', 'messages__author')
                .order_by('-updated_at'))

    def get_serializer_class(self):
        """Use detailed serializer for retrieve action."""
        if self.action == 'retrieve':
            return ChatGroupDetailSerializer
        return ChatGroupSerializer

    def perform_create(self, serializer):
        """Add current user as member when creating a group."""
        group = serializer.save()
        group.members.add(self.request.user)

    @action(detail=False, methods=['post'])
    def get_or_create_dm(self, request):
        """Get or create a private DM chat with another user."""
        target_user_id = request.data.get('user_id')
        if not target_user_id:
            return Response({'error': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            target_user = User.objects.get(id=target_user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        # Use model method to get or create DM
        group = ChatGroup.get_or_create_dm(request.user, target_user)
        serializer = ChatGroupDetailSerializer(group)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def messages(self, request, pk=None):
        """Get paginated messages for a chat group."""
        group = self.get_object()

        # Check if user is a member
        if not group.members.filter(id=request.user.id).exists():
            return Response({'error': 'Not a member of this group'}, status=status.HTTP_403_FORBIDDEN)

        messages = (group.messages
                    .select_related('author')
                    .order_by('-created_at')[:50])  # Get last 50 messages
        serializer = MessageDetailSerializer(reversed(messages), many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def add_member(self, request, pk=None):
        """Add a member to a group chat."""
        group = self.get_object()
        user_id = request.data.get('user_id')

        if not user_id:
            return Response({'error': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        group.members.add(user)
        return Response(ChatGroupSerializer(group).data)

    @action(detail=True, methods=['post'])
    def remove_member(self, request, pk=None):
        """Remove a member from a group chat."""
        group = self.get_object()
        user_id = request.data.get('user_id')

        if not user_id:
            return Response({'error': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        group.members.remove(user_id)
        return Response(ChatGroupSerializer(group).data)


class MessageListView(generics.ListCreateAPIView):
    """List and create messages for a chat group."""
    serializer_class = MessageDetailSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        group_id = self.kwargs.get('group_id')
        group = get_object_or_404(ChatGroup, id=group_id)

        if not group.members.filter(id=self.request.user.id).exists():
            return Message.objects.none()

        return (Message.objects
                .filter(group_id=group_id)
                .select_related('author')
                .order_by('created_at')[:100])

    def perform_create(self, serializer):
        """Create message for current user in the specified group."""
        group_id = self.kwargs.get('group_id')
        group = get_object_or_404(ChatGroup, id=group_id)

        # Verify user is a member
        if not group.members.filter(id=self.request.user.id).exists():
            raise PermissionError("Not a member of this group")

        serializer.save(author=self.request.user, group=group)


class TypingIndicatorView(APIView):
    """Real-time typing indicator management."""
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, group_id):
        """Set/update typing indicator for current user."""
        group = get_object_or_404(ChatGroup, id=group_id)

        if not group.members.filter(id=request.user.id).exists():
            return Response({'error': 'Not a member of this group'}, status=status.HTTP_403_FORBIDDEN)

        TypingIndicator.objects.update_or_create(
            group=group,
            user=request.user,
        )
        return Response({'status': 'typing'})

    def delete(self, request, group_id):
        """Remove typing indicator for current user."""
        TypingIndicator.objects.filter(group_id=group_id, user=request.user).delete()
        return Response({'status': 'stopped_typing'})

