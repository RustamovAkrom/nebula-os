from django.db import models
from django.contrib.auth.models import User
from django.db.models import Q


class TimestampedBaseModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class ChatGroup(TimestampedBaseModel):
    """
    Supports both private (DM) and group chats.
    For DMs: is_private=True and exactly 2 members.
    """
    name = models.CharField(max_length=255)
    is_private = models.BooleanField(default=False)
    members = models.ManyToManyField(User, related_name="chat_groups")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['is_private', '-updated_at']),
        ]

    def __str__(self):
        return self.name

    @classmethod
    def get_or_create_dm(cls, user1: User, user2: User):
        """Get or create a private chat between two users."""
        # Ensure consistent ordering for DM lookup
        if user1.id > user2.id:
            user1, user2 = user2, user1

        dm_name = f"dm_{user1.id}_{user2.id}"
        group, created = cls.objects.get_or_create(
            name=dm_name,
            is_private=True,
            defaults={'name': dm_name}
        )

        # Ensure both users are members
        group.members.add(user1, user2)
        return group


class Message(TimestampedBaseModel):
    group = models.ForeignKey(ChatGroup, on_delete=models.CASCADE, related_name="messages")
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="user_messages")
    content = models.TextField()
    is_edited = models.BooleanField(default=False)

    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['group', '-created_at']),
            models.Index(fields=['author', '-created_at']),
        ]

    def __str__(self):
        return f"{self.author.username}: {self.content[:20]}"


class UserStatus(models.Model):
    """Track user's online/offline status in real-time."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="status")
    is_online = models.BooleanField(default=False)
    last_seen = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "User Statuses"

    def __str__(self):
        return f"{self.user.username} - {'Online' if self.is_online else 'Offline'}"


class TypingIndicator(models.Model):
    """Temporary model to track who's typing in which chat."""
    group = models.ForeignKey(ChatGroup, on_delete=models.CASCADE, related_name="typing_indicators")
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('group', 'user')
        indexes = [
            models.Index(fields=['group', 'created_at']),
        ]

    def __str__(self):
        return f"{self.user.username} typing in {self.group.name}"

