# PWA Kasir

Aplikasi **kasir dan dashboard warung** berbasis PWA (_Progressive Web App_) dengan arsitektur monolit: frontend React + Vite yang di-build langsung ke Django untuk serving.

---

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Vite 6 |
| **Styling** | Tailwind CSS v4 |
| **State** | Zustand |
| **Animasi** | Framer Motion |
| **Ikon** | Lucide React |
| **PWA** | vite-plugin-pwa (Workbox) |
| **Backend** | Django 5, Django Ninja |
| **Database** | PostgreSQL |
| **Task Queue** | Django Q2 (Redis) |

---

## Arsitektur

```
pwa-kasir/
├── backend/                    # Django backend
│   ├── apps/
│   │   ├── inventory/          # Produk, Transaksi, Stok
│   │   └── reports/            # Laporan harian (scheduled task)
│   ├── config/                 # Django settings, urls, wsgi
│   ├── static_frontend/        # Build output FE (git-ignored, di-generate)
│   ├── templates/
│   │   └── index.html          # Entry HTML Django (git-ignored, di-generate)
│   └── manage.py
│
├── frontend/                   # React + Vite
│   ├── src/
│   │   ├── pages/              # Cashier, Dashboard, StockPage, Login
│   │   ├── store/              # Zustand (useCartStore) + AuthContext
│   │   ├── services/           # Axios instance + CSRF interceptor
│   │   ├── types/              # TypeScript interfaces
│   │   └── layouts/            # AppLayout (sidebar navigasi)
│   ├── public/icons/           # PWA icons
│   └── vite.config.ts          # Build → backend/static_frontend + PWA
│
├── venv/                       # Python virtual env (git-ignored)
├── DOCUMENTATION.md
└── .gitignore
```

### Alur Build Monolit

```
npm run build (di frontend/)
        │
        ├── Vite output → backend/static_frontend/assets/*
        ├── PWA files  → backend/static_frontend/sw.js, manifest.webmanifest
        ├── index.html → backend/templates/index.html (dgn {% static %} tags)
        └── Django serve semua lewat /static/ + TemplateView
```

---

## Setup Development

### Prasyarat

- Python 3.10+
- Node.js 20+
- PostgreSQL 16+
- Redis (opsional, untuk Django Q2)

### 1. Backend

```bash
cd backend

# Virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Setup database
cp .env.example .env         # sesuaikan kredensial DB
createdb pwa_kasir
python manage.py makemigrations
python manage.py migrate
python manage.py seed_products
python manage.py createsuperuser
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                  # Vite dev server → http://localhost:5173
```

> Vite dev server proxy `/api` → Django `localhost:8000`.  
> Jadi **dua terminal** harus jalan: Django (`runserver`) + Vite (`npm run dev`).

### 3. Production Build

```bash
cd frontend
npm run build
```

Hasil:
- `backend/static_frontend/` — semua asset ter-minify + hash
- `backend/templates/index.html` — template Django dengan `{% static %}`
- Service worker + manifest PWA

Jalankan collectstatic:

```bash
cd backend
python manage.py collectstatic --noinput
python manage.py runserver
```

---

## API Endpoints

Semua endpoint di-prefix `/api/` dan dilindungi `SessionAuth()` (kecuali login & auth/me).

### Auth

| Method | Path | Deskripsi |
|--------|------|-----------|
| POST | `/api/auth/login/` | Login (body: `{ username, password }`) |
| POST | `/api/auth/logout/` | Logout |
| GET | `/api/auth/me/` | Cek session (public) |

### Produk & Stok

| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | `/api/products/` | Daftar semua produk |
| POST | `/api/products/` | Tambah produk baru |
| GET | `/api/products/{id}/` | Detail produk |
| PATCH | `/api/products/{id}/` | Update produk |
| DELETE | `/api/products/{id}/` | Hapus produk |
| POST | `/api/products/{id}/add-stock/` | Tambah stok (body: `{ jumlah }`) |

### Transaksi

| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | `/api/transactions/` | Transaksi hari ini (dengan detail item) |
| POST | `/api/transactions/` | Buat transaksi (body: `{ items: [{ produk_id, kuantitas }] }`) |

### Laporan & Inventory

| Method | Path | Deskripsi |
|--------|------|-----------|
| GET | `/api/reports/daily/` | Ringkasan harian (real-time) |
| GET | `/api/inventory/alerts/` | Produk dengan stok di bawah minimum |

---

## Frontend Pages

| Route | File | Deskripsi |
|-------|------|-----------|
| Kasir | `src/pages/Cashier.tsx` | Grid produk + bottom sheet keranjang + swipe-to-delete + toast |
| Dashboard | `src/pages/Dashboard.tsx` | Statistik harian + daftar transaksi (accordion) |
| Stok Barang | `src/pages/StockPage.tsx` | Daftar stok produk + modal tambah stok |
| Login | `src/pages/Login.tsx` | Form login username/password |

### Navigasi

Hamburger menu (≡) di kiri atas membuka sidebar dengan 3 menu:
- **Kasir** — halaman utama transaksi
- **Dashboard** — ringkasan & riwayat transaksi
- **Stok Barang** — manajemen stok produk

---

## PWA

### Fitur

- Manifest (`manifest.webmanifest`) — theme color, display standalone, icons
- Service Worker (Workbox `generateSW`) — cache static assets
- Runtime caching — `GET /api/products/` (NetworkFirst, expired 1 hari)
- Installable — dari Safari iOS / Chrome Android → Add to Home Screen

### Ikon

Ikon PWA di `backend/static_frontend/icons/`:
- `icon-192x192.png`
- `icon-512x512.png`

Generate ulang ikon:

```bash
cd backend
python scripts/generate_icons.py
```

### Catatan untuk iOS

- Wajib **HTTPS** agar Service Worker aktif (gunakan ngrok untuk development)
- Buka Safari → buka URL → tap Share → **Add to Home Screen**

---

## State Management

### useCartStore (Zustand)

`src/store/useCartStore.ts` — state keranjang kasir:

| State / Action | Deskripsi |
|----------------|-----------|
| `cartItems` | Array `{ product, quantity }` |
| `totalPrice` | Total harga (derived) |
| `isProcessing` | Flag saat checkout |
| `addToCart(product)` | Tambah 1 item (increment jika sudah ada) |
| `removeFromCart(id)` | Hapus item |
| `updateQuantity(id, qty)` | Ubah qty (auto-remove jika 0) |
| `clearCart()` | Kosongkan keranjang |
| `checkout()` | POST `/api/transactions/` → return response (low_stock_items) |

### AuthContext

`src/store/AuthContext.tsx` — React Context untuk session:

| State / Action | Deskripsi |
|----------------|-----------|
| `user` | `{ authenticated, username }` atau `null` |
| `loading` | Flag saat cek session |
| `login(u, p)` | POST `/api/auth/login/` |
| `logout()` | POST `/api/auth/logout/` |
| `checkAuth()` | GET `/api/auth/me/` |

---

## Konfigurasi Penting

### CSRF

Backend: `CSRF_COOKIE_HTTPONLY = False` (di `settings.py`)  
Frontend: Axios interceptor membaca `csrftoken` dari cookie dan set `X-CSRFToken`.

### CORS / Trusted Origins

Jika akses via ngrok / IP lokal, tambahkan ke `.env`:

```
CSRF_TRUSTED_ORIGINS=http://localhost:8000,http://127.0.0.1:8000,https://xxx.ngrok-free.dev
```

### Sesi

Session database-based, expire 7 hari, cookie `SameSite=Lax`.
