#!/usr/bin/env bash
# Suite de testes do backend (auth, permissões, assignments, workouts, mídia, LAN)
set -euo pipefail
cd "$(dirname "$0")"
source venv/bin/activate
DEBUG=True python manage.py test \
  apps.users.tests \
  apps.assignments.tests \
  apps.workouts.tests \
  apps.core.tests \
  apps.programs.tests \
  apps.progress.tests \
  apps.notifications.tests \
  apps.commercial.tests \
  --settings=config.settings_test \
  "$@"
