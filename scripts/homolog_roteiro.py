#!/usr/bin/env python3
"""Exercita o gateway local de homologação. Cria uma aluna, treino e sessão fictícios."""
import os
import secrets
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://127.0.0.1:3010'


def client():
    session = requests.Session()
    session.trust_env = False
    call(session, 'GET', 'auth/csrf/')
    return session


def call(session, method, route, **kwargs):
    headers = {'Origin': ORIGIN}
    if method != 'GET':
        headers['X-CSRFToken'] = session.cookies['csrftoken']
    response = session.request(method, f'{ORIGIN}/api/{route}', headers=headers,
                               timeout=60, allow_redirects=False, **kwargs)
    if not 200 <= response.status_code < 300:
        raise SystemExit(f'{method} {route}: HTTP {response.status_code}')
    return response.json() if response.content else None


def main():
    path = ROOT / '.homolog-credentials'
    if not path.is_file():
        raise SystemExit('Rode scripts/up-homolog.sh no host da homologação.')
    creds = dict(line.split('=', 1) for line in path.read_text().splitlines() if '=' in line)
    admin = client()
    call(admin, 'POST', 'auth/login/', json={
        'email': creds['admin_email'], 'password': creds['admin_password'],
    })
    email = f'aluna-{secrets.token_hex(5)}@example.test'
    account = call(admin, 'POST', 'users/', json={'name': 'Aluna Homolog', 'email': email})
    with (ROOT / 'biagym-backend/demo_assets/marcha.mp4').open('rb') as video:
        uploaded = call(admin, 'POST', 'media/upload/', data={'folder': 'workouts'},
                        files={'file': ('marcha.mp4', video, 'video/mp4')})
    workout = call(admin, 'POST', 'workouts/', json={
        'title': 'Marcha leve (homologação)', 'description': 'Vídeo de teste',
        'video_url': uploaded['url'], 'duration_minutes': 1, 'level': 'iniciante', 'type': 'casa',
    })
    call(admin, 'POST', 'assignments/', json={'user': account['id'], 'workout': workout['id']})
    call(admin, 'POST', 'auth/logout/')
    student = client()
    code = {'email': email, 'access_code': account['issued_code']}
    call(student, 'POST', 'users/login_with_code/', json=code)
    password = secrets.token_urlsafe(24) + 'Aa9!'
    call(student, 'POST', 'users/set_password_with_code/',
         json={**code, 'password': password, 'password_confirm': password})
    route = f"workouts/{workout['id']}/"
    visible = call(student, 'GET', route)
    if visible.get('id') != workout['id']:
        raise SystemExit('O treino atribuído não apareceu.')
    call(student, 'POST', route + 'complete/', json={'duration_seconds': 60})
    call(student, 'POST', 'auth/logout/')
    out = ROOT / '.homolog-roteiro'
    with os.fdopen(os.open(out, os.O_CREAT | os.O_TRUNC | os.O_WRONLY, 0o600), 'w') as stream:
        os.fchmod(stream.fileno(), 0o600)
        stream.write(f"student_email={email}\nstudent_password={password}\nweb={creds['web']}\n")
    print('Cadastro, upload, atribuição, primeiro acesso e conclusão OK. Conta em .homolog-roteiro.')


if __name__ == '__main__':
    main()
