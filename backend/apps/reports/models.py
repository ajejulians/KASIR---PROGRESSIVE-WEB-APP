from django.db import models


class DailyReport(models.Model):
    tanggal = models.DateField(unique=True)
    total_transaksi = models.PositiveIntegerField(default=0)
    total_penjualan = models.DecimalField(max_digits=14, decimal_places=0, default=0)
    total_keuntungan = models.DecimalField(max_digits=14, decimal_places=0, default=0)
    dikirim = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-tanggal"]

    def __str__(self):
        return f"Laporan {self.tanggal}"
