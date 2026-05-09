import json
import logging
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError

logger = logging.getLogger(__name__)


class ChatConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer with JWT authentication, typing indicators,
    and online status tracking.
    """

    async def connect(self):
        """Authenticate and join the WebSocket group."""
        self.group_id = self.scope['url_route']['kwargs']['group_id']
        self.group_name = f'chat_{self.group_id}'
        self.user = None

        # Attempt to authenticate via JWT token in query parameters
        try:
            token = self.scope['query_string'].decode().split('token=')[1]
            await self.authenticate_token(token)
        except (IndexError, InvalidToken, TokenError) as e:
            logger.warning(f"WebSocket authentication failed: {e}")
            await self.close(code=4001)  # Custom code for auth failure
            return

        # Add to channel group
        await self.channel_layer.group_add(self.group_name, self.channel_name)

        # Set user online status
        await self.set_user_online(True)

        # Notify group that user joined
        await self.channel_layer.group_send(
            self.group_name,
            {
                'type': 'user_join',
                'username': self.user.username,
                'user_id': self.user.id,
            }
        )

        await self.accept()
        logger.info(f"User {self.user.username} connected to group {self.group_id}")

    async def disconnect(self, close_code):
        """Clean up: remove from group, set user offline, clear typing status."""
        if self.user:
            await self.set_user_online(False)

            # Remove typing indicator if exists
            await self.clear_typing_indicator()

            # Notify group that user left
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'user_leave',
                    'username': self.user.username,
                    'user_id': self.user.id,
                }
            )

            logger.info(f"User {self.user.username} disconnected from group {self.group_id}")

        await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data=None):
        """Handle incoming WebSocket messages."""
        try:
            data = json.loads(text_data)
            message_type = data.get('type')

            if message_type == 'chat_message':
                await self.handle_chat_message(data)
            elif message_type == 'typing_start':
                await self.handle_typing_start()
            elif message_type == 'typing_stop':
                await self.handle_typing_stop()
            else:
                logger.warning(f"Unknown message type: {message_type}")
        except json.JSONDecodeError:
            logger.error("Invalid JSON received")

    async def handle_chat_message(self, data):
        """Process and broadcast a chat message."""
        content = data.get('message', '').strip()
        if not content:
            return

        # Save message to database
        message_id = await self.save_message(content)
        message_data = await self.get_message_data(message_id)

        # Clear typing indicator when message sent
        await self.clear_typing_indicator()

        # Broadcast to group
        await self.channel_layer.group_send(
            self.group_name,
            {
                'type': 'chat_message',
                'id': message_data['id'],
                'message': message_data['content'],
                'username': self.user.username,
                'user_id': self.user.id,
                'timestamp': message_data.get('timestamp', ''),
            }
        )

    async def handle_typing_start(self):
        """Notify group that user started typing."""
        await self.add_typing_indicator()
        await self.channel_layer.group_send(
            self.group_name,
            {
                'type': 'typing_start',
                'username': self.user.username,
                'user_id': self.user.id,
            }
        )

    async def handle_typing_stop(self):
        """Notify group that user stopped typing."""
        await self.clear_typing_indicator()
        await self.channel_layer.group_send(
            self.group_name,
            {
                'type': 'typing_stop',
                'username': self.user.username,
                'user_id': self.user.id,
            }
        )

    # WebSocket message handlers (called by group_send)

    async def chat_message(self, event):
        """Handle incoming chat message event."""
        await self.send(text_data=json.dumps({
            'type': 'chat_message',
            'id': event['id'],
            'message': event['message'],
            'username': event['username'],
            'user_id': event['user_id'],
            'timestamp': event.get('timestamp', ''),
        }))

    async def typing_start(self, event):
        """Handle typing start event."""
        if event['user_id'] != self.user.id:  # Don't send to sender
            await self.send(text_data=json.dumps({
                'type': 'typing_start',
                'username': event['username'],
                'user_id': event['user_id'],
            }))

    async def typing_stop(self, event):
        """Handle typing stop event."""
        if event['user_id'] != self.user.id:  # Don't send to sender
            await self.send(text_data=json.dumps({
                'type': 'typing_stop',
                'username': event['username'],
                'user_id': event['user_id'],
            }))

    async def user_join(self, event):
        """Handle user join event."""
        if event['user_id'] != self.user.id:  # Don't notify self
            await self.send(text_data=json.dumps({
                'type': 'user_join',
                'username': event['username'],
                'user_id': event['user_id'],
            }))

    async def user_leave(self, event):
        """Handle user leave event."""
        if event['user_id'] != self.user.id:  # Don't notify self
            await self.send(text_data=json.dumps({
                'type': 'user_leave',
                'username': event['username'],
                'user_id': event['user_id'],
            }))

    # Database operations

    @database_sync_to_async
    def authenticate_token(self, token):
        """Authenticate user from JWT token."""
        try:
            access_token = AccessToken(token)
            user_id = access_token['user_id']
            self.user = User.objects.get(id=user_id)
        except (InvalidToken, TokenError, User.DoesNotExist) as e:
            raise InvalidToken(f"Token authentication failed: {e}")

    @database_sync_to_async
    def save_message(self, content):
        """Save message to database."""
        from .models import Message, ChatGroup

        group = ChatGroup.objects.get(id=self.group_id)
        message = Message.objects.create(
            author=self.user,
            group=group,
            content=content
        )
        return message.id

    @database_sync_to_async
    def set_user_online(self, is_online):
        """Update user's online status."""
        from .models import UserStatus

        status, _ = UserStatus.objects.get_or_create(user=self.user)
        status.is_online = is_online
        status.save()

    @database_sync_to_async
    def get_message_data(self, message_id):
        from .models import Message
        message = Message.objects.get(id=message_id)
        return {
            'id': message.id,
            'content': message.content,
            'created_at': message.created_at.isoformat(),
        }

    @database_sync_to_async
    def add_typing_indicator(self):
        """Add typing indicator for user."""
        from .models import TypingIndicator, ChatGroup

        group = ChatGroup.objects.get(id=self.group_id)
        TypingIndicator.objects.update_or_create(
            group=group,
            user=self.user
        )

    @database_sync_to_async
    def clear_typing_indicator(self):
        """Remove typing indicator for user."""
        from .models import TypingIndicator, ChatGroup

        group = ChatGroup.objects.get(id=self.group_id)
        TypingIndicator.objects.filter(group=group, user=self.user).delete()

