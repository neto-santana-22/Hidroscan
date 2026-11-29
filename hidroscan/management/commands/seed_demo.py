from datetime import timedelta
from decimal import Decimal
from os import environ
from uuid import uuid4

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from hidroscan.models import Device, Property, Region, RegionAccess
from monitoring.models import Reading
from monitoring.services import registrar_leitura


DEMO_CREDENTIALS = (
    "DEMO_ADMIN_PASSWORD",
    "DEMO_OPERATOR_PASSWORD",
    "DEMO_TECHNICIAN_PASSWORD",
    "DEMO_RESIDENT_PASSWORD",
    "DEMO_DEVICE_KEY",
)


def demo_credential_hash(name):
    value = environ.get(name, "")
    if len(value) < 20 or any(character.isspace() for character in value):
        raise CommandError(f"Defina {name} com pelo menos 20 caracteres e sem espaços.")
    if any(value == environ.get(other) for other in DEMO_CREDENTIALS if other != name):
        raise CommandError("Use valores diferentes para as senhas e a chave de demonstração.")
    try:
        validate_password(value)
    except ValidationError:
        raise CommandError(f"Defina um valor mais forte para {name}.") from None
    return make_password(value)


class Command(BaseCommand):
    help = "Inicializa a base local com dados de demonstração (usuários, região, imóvel, dispositivo e leituras)."

    def handle(self, *args, **options):
        if not settings.DEMO_SEED_ENABLED:
            raise CommandError("seed_demo só está disponível nas configurações de desenvolvimento.")

        with transaction.atomic():
            # 1. Usuários
            User.objects.get_or_create(
                email="admin@hidroscan.local",
                defaults={
                    "first_name": "Administrador",
                    "last_name": "Sistema",
                    "role": User.Role.ADMINISTRADOR,
                    "email_verificado": True,
                    "is_staff": True,
                    "is_superuser": True,
                    "password": lambda: demo_credential_hash("DEMO_ADMIN_PASSWORD"),
                },
            )

            operador, _ = User.objects.get_or_create(
                email="operador@hidroscan.local",
                defaults={
                    "first_name": "Operador",
                    "last_name": "Central",
                    "role": User.Role.OPERADOR,
                    "email_verificado": True,
                    "password": lambda: demo_credential_hash("DEMO_OPERATOR_PASSWORD"),
                },
            )

            tecnico, _ = User.objects.get_or_create(
                email="tecnico@hidroscan.local",
                defaults={
                    "first_name": "Técnico",
                    "last_name": "Campo",
                    "role": User.Role.TECNICO,
                    "email_verificado": True,
                    "password": lambda: demo_credential_hash("DEMO_TECHNICIAN_PASSWORD"),
                },
            )

            morador, _ = User.objects.get_or_create(
                email="morador@hidroscan.local",
                defaults={
                    "first_name": "Morador",
                    "last_name": "Exemplo",
                    "role": User.Role.MORADOR,
                    "email_verificado": True,
                    "password": lambda: demo_credential_hash("DEMO_RESIDENT_PASSWORD"),
                },
            )

            # 2. Região
            region, _ = Region.objects.get_or_create(
                code="central",
                defaults={
                    "name": "Região Central",
                    "active": True,
                },
            )

            # 3. Acessos regionais
            RegionAccess.objects.get_or_create(user=operador, region=region)
            RegionAccess.objects.get_or_create(user=tecnico, region=region)

            # 4. Imóvel
            prop, _ = Property.objects.get_or_create(
                name="Condomínio das Águas",
                defaults={
                    "address": "Av. Boa Viagem, 1000",
                    "region": region,
                    "owner": morador,
                    "active": True,
                },
            )

            # 5. Dispositivo
            device, _ = Device.objects.get_or_create(
                serial_number="HIDRO-001",
                defaults={
                    "name": "Hidrômetro Principal",
                    "property": prop,
                    "active": True,
                    "device_key_hash": lambda: demo_credential_hash("DEMO_DEVICE_KEY"),
                },
            )

            # 6. Leituras de demonstração
            if not Reading.objects.filter(device=device).exists():
                count = 12
                interval_minutes = 60
                start = timezone.now() - timedelta(minutes=interval_minutes * (count - 1))
                volume = Decimal("100.000")
                increment = Decimal("0.150")
                demo_peak = Decimal("10.000")

                for i in range(count):
                    if i > 0:
                        volume += demo_peak if i == count - 1 else increment
                    registrar_leitura(
                        device=device,
                        external_id=uuid4(),
                        measured_at=start + timedelta(minutes=interval_minutes * i),
                        volume=volume,
                    )
                self.stdout.write(self.style.SUCCESS("Leituras de demonstração geradas com sucesso."))

        self.stdout.write(self.style.SUCCESS("Base de demonstração inicializada com sucesso (seed_demo)."))
