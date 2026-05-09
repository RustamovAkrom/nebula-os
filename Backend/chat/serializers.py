from django.contrib.auth.models import User
from rest_framework import serializers
from .models import ChatGroup, Message, UserStatus, TypingIndicator


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'password', 'email', 'first_name', 'last_name']

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        # Create user status
        UserStatus.objects.create(user=user)
        return user


class UserDetailSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'status']

    def get_status(self, obj):
        try:
            status = obj.status
            return {
                'is_online': status.is_online,
                'last_seen': status.last_seen,
            }
        except UserStatus.DoesNotExist:
            return None


class UserShortSerializer(serializers.ModelSerializer):
    is_online = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'is_online']

    def get_is_online(self, obj):
        try:
            return obj.status.is_online
        except UserStatus.DoesNotExist:
            return False


class MessageSerializer(serializers.ModelSerializer):
    author = UserShortSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'author', 'content', 'is_edited', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']


class MessageDetailSerializer(serializers.ModelSerializer):
    author = UserDetailSerializer(read_only=True)

    class Meta:
        model = Message
        fields = ['id', 'author', 'content', 'is_edited', 'created_at', 'updated_at']


class TypingIndicatorSerializer(serializers.ModelSerializer):
    user = UserShortSerializer(read_only=True)

    class Meta:
        model = TypingIndicator
        fields = ['user', 'created_at']


class ChatGroupSerializer(serializers.ModelSerializer):
    members = UserShortSerializer(many=True, read_only=True)
    last_message = serializers.SerializerMethodField()
    typing_users = serializers.SerializerMethodField()

    class Meta:
        model = ChatGroup
        fields = ['id', 'name', 'is_private', 'is_active', 'members', 'last_message', 'typing_users', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']

    def get_last_message(self, obj):
        last_msg = obj.messages.select_related('author').order_by('-created_at').first()
        if last_msg:
            return MessageSerializer(last_msg).data
        return None

    def get_typing_users(self, obj):
        typing = obj.typing_indicators.select_related('user').all()
        return TypingIndicatorSerializer(typing, many=True).data


class ChatGroupDetailSerializer(serializers.ModelSerializer):
    members = UserDetailSerializer(many=True, read_only=True)
    messages = serializers.SerializerMethodField()
    typing_users = serializers.SerializerMethodField()

    class Meta:
        model = ChatGroup
        fields = ['id', 'name', 'is_private', 'is_active', 'members', 'messages', 'typing_users', 'created_at', 'updated_at']

    def get_messages(self, obj):
        # Get last 50 messages
        messages = obj.messages.select_related('author').order_by('-created_at')[:50]
        return MessageDetailSerializer(messages, many=True).data

    def get_typing_users(self, obj):
        typing = obj.typing_indicators.select_related('user').all()
        return TypingIndicatorSerializer(typing, many=True).data

