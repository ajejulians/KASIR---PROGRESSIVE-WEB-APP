from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.inventory.models import TransactionDetail


@receiver(post_save, sender=TransactionDetail)
def kurangi_stok_dan_alert(sender, instance, created, **kwargs):
    if not created:
        return

    produk = instance.produk
    produk.refresh_from_db()
    if produk.stok_aktual <= produk.minimum_stok:
        from django_q.tasks import async_task

        async_task(
            "apps.inventory.tasks.kirim_notifikasi_stok",
            produk_id=produk.pk,
            produk_nama=produk.nama,
            stok_sisa=produk.stok_aktual,
        )
