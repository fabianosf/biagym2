import os, sys
sys.path.insert(0, '.')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()
from django.db import connection

with connection.cursor() as c:
    c.execute(
        """
        SELECT table_name FROM information_schema.tables
        WHERE table_schema='public' AND table_type='BASE TABLE'
          AND table_name ~ '^(users_|programs_|workouts_|assignments_|progress_|notifications_)'
        ORDER BY table_name
        """
    )
    print('TABLES:')
    for r in c.fetchall():
        print(' ', r[0])
    c.execute(
        """
        SELECT indexname FROM pg_indexes
        WHERE schemaname='public'
          AND (indexname LIKE '%%_idx' OR indexname LIKE '%%trgm%%')
        ORDER BY indexname
        """
    )
    print('INDEXES:')
    for r in c.fetchall():
        print(' ', r[0])
    c.execute('SELECT * FROM biagym_admin_stats')
    print('STATS:', c.fetchone())
