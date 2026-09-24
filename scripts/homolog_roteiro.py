#!/usr/bin/env python3
"""Roteiro de homologação: admin cria aluno, sobe vídeo, atribui; aluno conclui."""
import json
import os
import shutil
import subprocess
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CRED = ROOT / '.homolog-credentials'


def load_creds():
    data = {}
    for line in CRED.read_text().splitlines():
        if '=' in line:
            key, value = line.split('=', 1)
            data[key.strip()] = value.strip()
    return data


def request(method, url, payload=None, token=None, raw=None, headers=None):
    hdrs = dict(headers or {})
    body = raw
    if payload is not None:
        body = json.dumps(payload).encode()
        hdrs.setdefault('Content-Type', 'application/json')
    if token:
        hdrs['Authorization'] = f'Bearer {token}'
    req = urllib.request.Request(url, data=body, headers=hdrs, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw_body = resp.read()
            return resp.status, json.loads(raw_body.decode() or 'null')
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode()
        raise SystemExit(f'{method} {url} -> {exc.code} {detail}') from exc


def _ffmpeg():
    found = shutil.which('ffmpeg')
    if found:
        return found
    bundled = list((ROOT / 'biagym-backend' / 'venv').glob('lib/python*/site-packages/imageio_ffmpeg/binaries/ffmpeg-*'))
    return str(bundled[0]) if bundled else None


def tiny_mp4():
    ffmpeg = _ffmpeg()
    if not ffmpeg:
        raise SystemExit('Instale o ffmpeg para gerar o vídeo do roteiro.')
    path = Path(tempfile.gettempdir()) / 'biagym-homolog.mp4'
    subprocess.run(
        [
            ffmpeg, '-y', '-f', 'lavfi', '-i', 'color=c=black:s=160x90:d=1',
            '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(path),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return path


def multipart(path: Path):
    boundary = '----biagymhomolog'
    file_bytes = path.read_bytes()
    parts = [
        f'--{boundary}\r\n'.encode(),
        b'Content-Disposition: form-data; name="folder"\r\n\r\nvideos\r\n',
        f'--{boundary}\r\n'.encode(),
        b'Content-Disposition: form-data; name="file"; filename="homolog.mp4"\r\n',
        b'Content-Type: video/mp4\r\n\r\n',
        file_bytes,
        b'\r\n',
        f'--{boundary}--\r\n'.encode(),
    ]
    body = b''.join(parts)
    return body, f'multipart/form-data; boundary={boundary}'


def main():
    if not CRED.exists():
        raise SystemExit('Falta .homolog-credentials. Rode scripts/up-homolog.sh')
    creds = load_creds()
    api = creds['api'].rstrip('/') + '/api'
    email = creds['admin_email']
    password = creds['admin_password']

    _, login = request('POST', f'{api}/auth/login/', {'email': email, 'password': password})
    admin = login['access']
    print('admin entrou')

    _, codes = request(
        'POST', f'{api}/users/access-codes/generate/',
        {'quantity': 1, 'expires_days': 30}, token=admin,
    )
    code = codes[0]['code']
    student_email = os.environ.get('HOMOLOG_STUDENT_EMAIL', 'aluno.homolog@biagym.local')
    request(
        'POST', f'{api}/users/',
        {
            'email': student_email,
            'name': 'Aluno Homolog',
            'password': 'HomologAluno1!',
            'password_confirm': 'HomologAluno1!',
            'access_code': code,
        },
        token=admin,
    )
    _, users = request('GET', f'{api}/users/?search={student_email}', token=admin)
    rows = users['results'] if isinstance(users, dict) else users
    student = next(row for row in rows if row['email'].lower() == student_email.lower())
    if student['status'] != 'active':
        request('PATCH', f"{api}/users/{student['id']}/status/", {'status': 'active'}, token=admin)
    print(f'aluno {student_email} código {code}')

    video = tiny_mp4()
    body, content_type = multipart(video)
    _, uploaded = request(
        'POST', f'{api}/media/upload/',
        token=admin, raw=body, headers={'Content-Type': content_type},
    )
    _, workout = request(
        'POST', f'{api}/workouts/',
        {
            'title': 'Treino homologação',
            'description': 'Vídeo de teste da homologação',
            'video_url': uploaded['url'],
            'duration_minutes': 1,
            'level': 'iniciante',
            'type': 'casa',
            'calories_estimate': 20,
        },
        token=admin,
    )
    request(
        'POST', f'{api}/assignments/',
        {'user': student['id'], 'workout': workout['id'], 'status': 'active'},
        token=admin,
    )
    print(f"treino {workout['id']} atribuído")

    _, student_login = request(
        'POST', f'{api}/users/login_with_code/',
        {'email': student_email, 'access_code': code},
    )
    _, visible = request(
        'GET', f"{api}/workouts/{workout['id']}/",
        token=student_login['access'],
    )
    if visible.get('id') != workout['id']:
        raise SystemExit('o aluno não enxergou o treino atribuído')
    print('aluno vê o treino; a conclusão fica na tela /aluno')

    out = ROOT / '.homolog-roteiro'
    out.write_text(
        f"student_email={student_email}\n"
        f"access_code={code}\n"
        f"workout_id={workout['id']}\n"
        f"web={creds['web']}\n"
    )
    print(f'pronto: {student_email} / {code}')


if __name__ == '__main__':
    main()
