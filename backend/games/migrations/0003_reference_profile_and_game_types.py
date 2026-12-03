import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models
import games.models


class Migration(migrations.Migration):

    dependencies = [
        ("games", "0002_gamesession"),
        ("patients", "0006_mriscan_analyzed_at_mriscan_analyzed_by_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name="gamesession",
            name="game_type",
            field=models.CharField(
                choices=[
                    ("memory_pairs", "Paires de cartes"),
                    ("sequence_recall", "Rappel de séquence"),
                    ("word_recall", "Rappel de mots"),
                    ("sudoku", "Sudoku"),
                    ("personal_questionnaire", "Questionnaire d’orientation personnelle"),
                ],
                max_length=32,
            ),
        ),
        migrations.CreateModel(
            name="PersonalReferenceProfile",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("first_name", games.models.EncryptedTextField(blank=True, default="")),
                ("last_name", games.models.EncryptedTextField(blank=True, default="")),
                ("age", games.models.EncryptedTextField(blank=True, default="")),
                ("birth_date", games.models.EncryptedTextField(blank=True, default="")),
                ("birth_city", games.models.EncryptedTextField(blank=True, default="")),
                ("marital_status", games.models.EncryptedTextField(blank=True, default="")),
                ("spouse_name", games.models.EncryptedTextField(blank=True, default="")),
                ("children_count", games.models.EncryptedTextField(blank=True, default="")),
                ("children_names", games.models.EncryptedTextField(blank=True, default="")),
                ("grandchildren_count", games.models.EncryptedTextField(blank=True, default="")),
                ("sibling_name", games.models.EncryptedTextField(blank=True, default="")),
                ("current_city", games.models.EncryptedTextField(blank=True, default="")),
                ("housing_type", games.models.EncryptedTextField(blank=True, default="")),
                ("country", games.models.EncryptedTextField(blank=True, default="")),
                ("former_occupation", games.models.EncryptedTextField(blank=True, default="")),
                ("notable_school", games.models.EncryptedTextField(blank=True, default="")),
                ("favorite_dish", games.models.EncryptedTextField(blank=True, default="")),
                ("favorite_hobby", games.models.EncryptedTextField(blank=True, default="")),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "filled_by",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="filled_reference_profiles",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "patient",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="reference_profile",
                        to="patients.patientprofile",
                    ),
                ),
            ],
        ),
    ]
