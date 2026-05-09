import pytest
from channels.testing import WebsocketCommunicator
from core.asgi import application
from chat.models import ChatGroup
from django.contrib.auth.models import User
from channels.db import database_sync_to_async

# Opredelyayem vspomogatel'nyye funktsii dlya raboty s BD
@database_sync_to_async
def create_test_user():
    return User.objects.create_user(username="tester", password="123")

@database_sync_to_async
def create_test_group():
    return ChatGroup.objects.create(name="Test Group")

@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True) # Vazhno ispol'zovat' transaction dlya WebSockets
async def test_chat_consumer():
    # 1. Podgotovka dannykh cherez asinkhronnyye obertki
    user = await create_test_user()
    group = await create_test_group()

    # 2. Initsializiruem kommunikator
    # Ubedis', chto URL sovpadaet s tem, chto v routing.py
    communicator = WebsocketCommunicator(application, f"/ws/chat/testroom/")

    connected, _ = await communicator.connect()
    assert connected

    # 3. Otpravlyaem soobshcheniye
    test_data = {
        "message": "Hello World!",
        "username": "tester",
        "group_id": group.id
    }
    await communicator.send_json_to(test_data)

    # 4. Poluchaem otvet
    response = await communicator.receive_json_from()
    assert response["message"] == "Hello World!"
    assert response["username"] == "tester"

    # 5. Otkluchayemsya
    await communicator.disconnect()
