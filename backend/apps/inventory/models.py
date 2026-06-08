from django.db import models
from django.db.models import Sum, F


class Product(models.Model):
    nama = models.CharField(max_length=200)
    harga_modal = models.DecimalField(max_digits=12, decimal_places=0)
    harga_jual = models.DecimalField(max_digits=12, decimal_places=0)
    stok_aktual = models.PositiveIntegerField(default=0)
    minimum_stok = models.PositiveIntegerField(default=5)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.nama} (stok: {self.stok_aktual})"

    @property
    def is_low_stock(self):
        return self.stok_aktual <= self.minimum_stok


class Transaction(models.Model):
    waktu_transaksi = models.DateTimeField(auto_now_add=True)
    total_harga = models.DecimalField(
        max_digits=14, decimal_places=0, editable=False, default=0
    )
    total_keuntungan = models.DecimalField(
        max_digits=14, decimal_places=0, editable=False, default=0
    )

    class Meta:
        ordering = ["-waktu_transaksi"]

    def __str__(self):
        return f"Transaksi #{self.id} - {self.waktu_transaksi.strftime('%d/%m/%Y %H:%M')}"

    def refresh_totals(self):
        agg = self.details.aggregate(
            total=Sum(F("kuantitas") * F("harga_jual_saat_itu")),
        )
        self.total_harga = agg["total"] or 0
        keuntungan_per_item = Sum(
            (F("harga_jual_saat_itu") - F("produk__harga_modal")) * F("kuantitas")
        )
        agg2 = self.details.aggregate(
            laba=keuntungan_per_item,
        )
        self.total_keuntungan = agg2["laba"] or 0
        self.save(update_fields=["total_harga", "total_keuntungan"])

    def save(self, *args, **kwargs):
        if not self.pk:
            self.total_harga = 0
            self.total_keuntungan = 0
        super().save(*args, **kwargs)


class TransactionDetail(models.Model):
    transaksi = models.ForeignKey(
        Transaction, on_delete=models.CASCADE, related_name="details"
    )
    produk = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="transaction_details"
    )
    kuantitas = models.PositiveIntegerField()
    harga_jual_saat_itu = models.DecimalField(max_digits=12, decimal_places=0)

    def __str__(self):
        return f"{self.kuantitas}x {self.produk.nama}"

    def save(self, *args, **kwargs):
        is_new = not self.pk
        if is_new:
            self.harga_jual_saat_itu = self.produk.harga_jual
            Product.objects.filter(pk=self.produk.pk).update(
                stok_aktual=F("stok_aktual") - self.kuantitas
            )
            super().save(*args, **kwargs)
            self.transaksi.refresh_totals()
        else:
            super().save(*args, **kwargs)
