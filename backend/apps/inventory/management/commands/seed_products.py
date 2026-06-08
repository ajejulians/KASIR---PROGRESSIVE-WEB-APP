from django.core.management.base import BaseCommand
from apps.inventory.models import Product

PRODUCTS = [
    {"nama": "Beras Premium 5kg", "harga_modal": 60000, "harga_jual": 72000, "stok_aktual": 50, "minimum_stok": 10},
    {"nama": "Minyak Goreng 1L", "harga_modal": 14000, "harga_jual": 18000, "stok_aktual": 30, "minimum_stok": 5},
    {"nama": "Gula Pasir 1kg", "harga_modal": 13000, "harga_jual": 16000, "stok_aktual": 40, "minimum_stok": 8},
    {"nama": "Telur Ayam 1kg", "harga_modal": 22000, "harga_jual": 28000, "stok_aktual": 20, "minimum_stok": 5},
    {"nama": "Kopi Sachet", "harga_modal": 1500, "harga_jual": 2000, "stok_aktual": 200, "minimum_stok": 20},
    {"nama": "Mie Instant", "harga_modal": 2500, "harga_jual": 3500, "stok_aktual": 100, "minimum_stok": 15},
    {"nama": "Tepung Terigu 1kg", "harga_modal": 10000, "harga_jual": 13000, "stok_aktual": 25, "minimum_stok": 5},
    {"nama": "Kecap Manis", "harga_modal": 5000, "harga_jual": 7000, "stok_aktual": 15, "minimum_stok": 3},
    {"nama": "Sabun Mandi", "harga_modal": 3000, "harga_jual": 4500, "stok_aktual": 60, "minimum_stok": 10},
    {"nama": "Shampoo Sachet", "harga_modal": 500, "harga_jual": 1000, "stok_aktual": 300, "minimum_stok": 30},
    {"nama": "Susu Kental Manis", "harga_modal": 8000, "harga_jual": 11000, "stok_aktual": 35, "minimum_stok": 5},
    {"nama": "Teh Celup", "harga_modal": 4000, "harga_jual": 6000, "stok_aktual": 40, "minimum_stok": 5},
]


class Command(BaseCommand):
    help = "Seeder untuk produk sembako contoh"

    def handle(self, *args, **options):
        created = 0
        for data in PRODUCTS:
            _, is_new = Product.objects.get_or_create(
                nama=data["nama"],
                defaults=data,
            )
            if is_new:
                created += 1

        self.stdout.write(
            self.style.SUCCESS(f"Berhasil: {created} produk baru ditambahkan")
        )
        total = Product.objects.count()
        self.stdout.write(f"Total produk di database: {total}")
