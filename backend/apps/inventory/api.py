from datetime import datetime

from django.contrib.auth import authenticate, login, logout
from django.db import transaction as db_transaction
from django.db.models import F, Sum, Count
from django.utils import timezone
from ninja import NinjaAPI, Schema
from ninja.security import SessionAuth

from apps.inventory.models import Product, Transaction, TransactionDetail

api = NinjaAPI(
    title="PWA Kasir API",
    version="1.0.0",
    auth=SessionAuth(),
)



class LoginIn(Schema):
    username: str
    password: str


class LoginOut(Schema):
    success: bool
    username: str = None


@api.post("/auth/login/", auth=None, response=LoginOut)
def login_view(request, payload: LoginIn):
    user = authenticate(
        request, username=payload.username, password=payload.password
    )
    if user is not None:
        login(request, user)
        return {"success": True, "username": user.username}
    return {"success": False}


@api.post("/auth/logout/")
def logout_view(request):
    logout(request)
    return {"success": True}


@api.get("/auth/me/", auth=None)
def auth_me(request):
    if request.user.is_authenticated:
        return {
            "authenticated": True,
            "username": request.user.username,
        }
    return {"authenticated": False}


class ProductOut(Schema):
    id: int
    nama: str
    harga_modal: float
    harga_jual: float
    stok_aktual: int
    minimum_stok: int
    is_low_stock: bool


class ProductCreateIn(Schema):
    nama: str
    harga_modal: float
    harga_jual: float
    stok_aktual: int = 0
    minimum_stok: int = 5


class ProductUpdateIn(Schema):
    nama: str = None
    harga_modal: float = None
    harga_jual: float = None
    stok_aktual: int = None
    minimum_stok: int = None


@api.get("/products/", response=list[ProductOut], tags=["Produk"])
def list_produk(request):
    qs = Product.objects.all()
    return list(qs)


@api.post("/products/", response=ProductOut, tags=["Produk"])
def create_produk(request, payload: ProductCreateIn):
    produk = Product.objects.create(
        nama=payload.nama,
        harga_modal=payload.harga_modal,
        harga_jual=payload.harga_jual,
        stok_aktual=payload.stok_aktual,
        minimum_stok=payload.minimum_stok,
    )
    return produk


@api.get("/products/{produk_id}/", response=ProductOut, tags=["Produk"])
def detail_produk(request, produk_id: int):
    return Product.objects.get(pk=produk_id)


@api.patch("/products/{produk_id}/", response=ProductOut, tags=["Produk"])
def update_produk(request, produk_id: int, payload: ProductUpdateIn):
    produk = Product.objects.get(pk=produk_id)
    update_data = payload.dict(exclude_unset=True)
    for attr, value in update_data.items():
        setattr(produk, attr, value)
    produk.save()
    return produk


@api.delete("/products/{produk_id}/", response={204: None}, tags=["Produk"])
def hapus_produk(request, produk_id: int):
    Product.objects.filter(pk=produk_id).delete()
    return 204, None


class AddStockIn(Schema):
    jumlah: int


@api.post("/products/{produk_id}/add-stock/", response=ProductOut, tags=["Produk"])
def tambah_stok(request, produk_id: int, payload: AddStockIn):
    produk = Product.objects.get(pk=produk_id)
    produk.stok_aktual = F("stok_aktual") + payload.jumlah
    produk.save()
    produk.refresh_from_db()
    return produk


class DetailIn(Schema):
    produk_id: int
    kuantitas: int


class TransaksiIn(Schema):
    items: list[DetailIn]


class TransaksiOut(Schema):
    id: int
    waktu_transaksi: datetime
    total_harga: float
    total_keuntungan: float
    low_stock_items: list[str] | None = None


class TransaksiDetailOut(Schema):
    id: int
    produk_id: int
    produk_nama: str
    kuantitas: int
    harga_jual_saat_itu: float


class TransaksiListOut(Schema):
    id: int
    waktu_transaksi: datetime
    total_harga: float
    total_keuntungan: float
    items: list[TransaksiDetailOut]


@api.get("/transactions/", response=list[TransaksiListOut], tags=["Transaksi"])
def daftar_transaksi(request):
    today = timezone.localdate()
    qs = Transaction.objects.filter(
        waktu_transaksi__date=today
    ).prefetch_related("details__produk")
    result = []
    for t in qs:
        items = [
            TransaksiDetailOut(
                id=d.id,
                produk_id=d.produk_id,
                produk_nama=d.produk.nama,
                kuantitas=d.kuantitas,
                harga_jual_saat_itu=float(d.harga_jual_saat_itu),
            )
            for d in t.details.all()
        ]
        result.append(
            TransaksiListOut(
                id=t.id,
                waktu_transaksi=t.waktu_transaksi,
                total_harga=float(t.total_harga),
                total_keuntungan=float(t.total_keuntungan),
                items=items,
            )
        )
    return result


@api.post("/transactions/", response=TransaksiOut, tags=["Transaksi"])
def buat_transaksi(request, payload: TransaksiIn):
    low_stock_items = []

    with db_transaction.atomic():
        transaksi = Transaction.objects.create()
        for item in payload.items:
            produk = Product.objects.get(pk=item.produk_id)
            TransactionDetail.objects.create(
                transaksi=transaksi,
                produk=produk,
                kuantitas=item.kuantitas,
            )
            produk.refresh_from_db()
            if produk.stok_aktual <= produk.minimum_stok:
                low_stock_items.append(produk.nama)

        transaksi.refresh_from_db()

    return {
        "id": transaksi.id,
        "waktu_transaksi": transaksi.waktu_transaksi,
        "total_harga": float(transaksi.total_harga),
        "total_keuntungan": float(transaksi.total_keuntungan),
        "low_stock_items": low_stock_items if low_stock_items else None,
    }


class InventoryAlertOut(Schema):
    id: int
    nama: str
    stok_aktual: int
    minimum_stok: int


@api.get("/inventory/alerts/", response=list[InventoryAlertOut], tags=["Inventory"])
def inventory_alerts(request):
    qs = Product.objects.filter(stok_aktual__lte=F("minimum_stok"))
    return list(qs)


class DailyReportOut(Schema):
    tanggal: str
    total_transaksi: int
    total_penjualan: float
    total_keuntungan: float


@api.get("/reports/daily/", response=DailyReportOut, tags=["Laporan"])
def laporan_harian(request):
    today = timezone.localdate()
    qs = Transaction.objects.filter(waktu_transaksi__date=today)

    total_transaksi = qs.count()
    agg = qs.aggregate(
        penjualan=Sum("total_harga"),
        keuntungan=Sum("total_keuntungan"),
    )

    return {
        "tanggal": today.isoformat(),
        "total_transaksi": total_transaksi,
        "total_penjualan": float(agg["penjualan"] or 0),
        "total_keuntungan": float(agg["keuntungan"] or 0),
    }
