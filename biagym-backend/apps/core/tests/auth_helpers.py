from pathlib import Path

from apps.core.tests.factories import create_admin, create_student


def access_token(response):
    """Access JWT from cookie or DEBUG body (tests)."""
    for name in ('biagym-access', 'biagym-student-access'):
        cookie = response.cookies.get(name)
        if cookie and cookie.value:
            return cookie.value
    data = response.json()
    if isinstance(data, dict) and data.get('access'):
        return data['access']
    raise AssertionError(f'No access token in response cookies/body: {getattr(response, "content", response)}')


def auth_client_as_admin(client, email='admin@test.com', password='adminpass123'):
    create_admin(email=email, password=password)
    login = client.post(
        '/api/auth/login/',
        {'email': email, 'password': password},
        format='json',
    )
    assert login.status_code == 200, login.content
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')
    return login


def auth_client_as_student(client, email='student@test.com', password='studentpass123', **kwargs):
    create_student(email=email, password=password, **kwargs)
    login = client.post(
        '/api/users/login_with_password/',
        {'email': email, 'password': password},
        format='json',
    )
    assert login.status_code == 200, login.content
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token(login)}')
    return login
