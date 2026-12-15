# Backend image — build context is repo root (see docker-compose.yml)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev \
    gcc \
    gosu \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 1000 biagym \
    && useradd --system --uid 1000 --gid biagym --home /app --shell /usr/sbin/nologin biagym

COPY biagym-backend/requirements.lock /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

COPY biagym-backend/ /app/
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh \
    && mkdir -p /app/media /app/staticfiles \
    && chown -R biagym:biagym /app

EXPOSE 8000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
