import pytest
from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework.test import APIClient

@pytest.mark.django_db
def test_user_registration():
    client = APIClient()
    url = reverse('auth_register')
    data = {
        "username": "testuser",
        "password": "testpassword123",
        "email": "test@example.com"
    }
    response = client.post(url, data, format='json')
    assert response.status_code == 201
    assert User.objects.filter(username="testuser").exists()

@pytest.mark.django_db
def test_user_login():
    # Snachala sozdadim pol'zovatelya
    User.objects.create_user(username="testuser", password="testpassword123")

    client = APIClient()
    url = reverse('token_obtain_pair')
    data = {
        "username": "testuser",
        "password": "testpassword123"
    }
    response = client.post(url, data, format='json')
    assert response.status_code == 200
    assert "access" in response.data
    assert "refresh" in response.data
