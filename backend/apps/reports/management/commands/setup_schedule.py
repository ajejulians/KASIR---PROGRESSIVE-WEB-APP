from django.core.management.base import BaseCommand
from django_q.models import Schedule


class Command(BaseCommand):
    help = "Membuat jadwal django-q2 untuk laporan harian jam 21:00"

    def handle(self, *args, **options):
        schedule, created = Schedule.objects.update_or_create(
            func="apps.reports.tasks.buat_laporan_harian",
            defaults={
                "schedule_type": Schedule.CRON,
                "cron": "0 21 * * *",
                "name": "Laporan Harian 21:00",
                "repeats": -1,
            },
        )
        if created:
            self.stdout.write(self.style.SUCCESS("Jadwal laporan harian berhasil dibuat"))
        else:
            self.stdout.write(self.style.SUCCESS("Jadwal laporan harian sudah ada"))
