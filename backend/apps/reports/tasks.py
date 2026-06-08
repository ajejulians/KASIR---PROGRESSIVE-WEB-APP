import logging
from datetime import timedelta

from django.db.models import Sum, Count
from django.utils import timezone

from apps.inventory.models import Transaction
from apps.reports.models import DailyReport

logger = logging.getLogger(__name__)


def buat_laporan_harian():
    today = timezone.localdate()
    yesterday = today - timedelta(days=1)

    qs = Transaction.objects.filter(
        waktu_transaksi__date=yesterday,
    )
    agg = qs.aggregate(
        total_penjualan=Sum("total_harga"),
        total_keuntungan=Sum("total_keuntungan"),
        total_transaksi=Count("id"),
    )

    report, created = DailyReport.objects.update_or_create(
        tanggal=yesterday,
        defaults={
            "total_transaksi": agg["total_transaksi"] or 0,
            "total_penjualan": agg["total_penjualan"] or 0,
            "total_keuntungan": agg["total_keuntungan"] or 0,
        },
    )

    logger.info(
        "Laporan harian %s: %s transaksi, Rp%s penjualan, Rp%s keuntungan",
        yesterday,
        report.total_transaksi,
        report.total_penjualan,
        report.total_keuntungan,
    )

    kirim_laporan_ke_eksternal(report)
    return report


def kirim_laporan_ke_eksternal(report):
    placeholder_api_url = None
    if placeholder_api_url:
        import requests

        requests.post(
            placeholder_api_url,
            json={
                "tanggal": str(report.tanggal),
                "total_transaksi": report.total_transaksi,
                "total_penjualan": float(report.total_penjualan),
                "total_keuntungan": float(report.total_keuntungan),
            },
        )
        report.dikirim = True
        report.save(update_fields=["dikirim"])
        logger.info("Laporan %s berhasil dikirim ke eksternal", report.tanggal)
