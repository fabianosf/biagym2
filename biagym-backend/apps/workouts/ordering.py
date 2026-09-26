import re

from django.db.models import Max

from .models import Workout


def order_for_title(title, exclude_pk=None):
    """Posição pelo primeiro número do título. Sem número, vai para o fim."""
    match = re.search(r'(\d+)', title or '')
    if match:
        return int(match.group(1))
    qs = Workout.objects.all()
    if exclude_pk:
        qs = qs.exclude(pk=exclude_pk)
    current_max = qs.aggregate(highest=Max('order'))['highest']
    return (current_max or 0) + 1
