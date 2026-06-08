from django.contrib import admin

from apps.inventory.models import Product, Transaction, TransactionDetail


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["nama", "harga_modal", "harga_jual", "stok_aktual", "minimum_stok"]
    search_fields = ["nama"]
    list_filter = ["minimum_stok"]


class TransactionDetailInline(admin.TabularInline):
    model = TransactionDetail
    extra = 1
    readonly_fields = ["harga_jual_saat_itu"]


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = ["id", "waktu_transaksi", "total_harga", "total_keuntungan"]
    readonly_fields = ["total_harga", "total_keuntungan"]
    inlines = [TransactionDetailInline]
