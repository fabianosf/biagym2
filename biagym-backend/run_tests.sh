#!/usr/bin/env bash
# Suite de testes do backend (auth, permissões, assignments, workouts, mídia, LAN)
set -euo pipefail
cd "$(dirname "$0")"
source venv/bin/activate
python manage.py test \
  apps.users.tests \
  apps.assignments.tests \
  apps.workouts.tests \
  apps.core.tests \
  apps.billing.tests \
  apps.programs.tests \
  apps.progress.tests \
  apps.notifications.tests \
  --settings=config.settings_test \
  "$@"
