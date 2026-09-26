import re

from django.db import migrations


def order_existing_workouts(apps, schema_editor):
    Workout = apps.get_model('workouts', 'Workout')
    numbered = []
    plain = []
    for workout in Workout.objects.all().order_by('created_at'):
        match = re.search(r'(\d+)', workout.title or '')
        if match:
            numbered.append((int(match.group(1)), workout))
        else:
            plain.append(workout)

    for number, workout in numbered:
        if workout.order != number:
            workout.order = number
            workout.save(update_fields=['order'])

    start = max((number for number, _workout in numbered), default=0)
    for offset, workout in enumerate(plain, start=1):
        new_order = start + offset
        if workout.order != new_order:
            workout.order = new_order
            workout.save(update_fields=['order'])


class Migration(migrations.Migration):

    dependencies = [
        ('workouts', '0002_alter_workout_calories_estimate_and_more'),
    ]

    operations = [
        migrations.RunPython(order_existing_workouts, migrations.RunPython.noop),
    ]
