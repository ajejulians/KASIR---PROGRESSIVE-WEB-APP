from django.contrib import admin

from apps.reports.models import DailyReport


@admin.register(DailyReport)
class DailyReportAdmin(admin.ModelAdmin):
    list_display = [
        "tanggal",
        "total_transaksi",
        "total_penjualan",
        "total_keuntungan",
        "dikirim",
    ]
    readonly_fields = ["total_transaksi", "total_penjualan", "total_keuntungan"]
