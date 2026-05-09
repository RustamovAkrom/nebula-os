from django.contrib import admin
from .models import ChatGroup, Message, UserStatus


admin.site.register([ChatGroup, Message, UserStatus])
