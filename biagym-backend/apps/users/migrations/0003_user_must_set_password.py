from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0002_alter_user_options_alter_accesscode_code_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='must_set_password',
            field=models.BooleanField(default=False),
        ),
    ]
