# chat/signals.py
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .models import ChatGroup

@receiver(post_save, sender=User)
def add_user_to_public_groups(sender, instance, created, **kwargs):
    """When a new user registers, add them to all public chat groups."""
    if created:
        # Get all public (non-private) chat groups
        public_groups = ChatGroup.objects.filter(is_private=False, is_active=True)
        for group in public_groups:
            group.members.add(instance)
        print(f"✅ Added user {instance.username} to {public_groups.count()} public groups")
