import logging

logger = logging.getLogger(__name__)


def kirim_notifikasi_stok(produk_id, produk_nama, stok_sisa):
    logger.warning(
        "LOW STOCK: %s (ID: %s) — sisa stok: %s",
        produk_nama,
        produk_id,
        stok_sisa,
    )
    placeholder_api_url = None
    if placeholder_api_url:
        import requests

        requests.post(
            placeholder_api_url,
            json={
                "message": f"⚠️ Stok {produk_nama} hampir habis! Sisa: {stok_sisa}",
            },
        )
