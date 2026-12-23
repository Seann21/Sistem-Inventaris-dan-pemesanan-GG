# Sistem Manajemen Inventaris & Pemesanan

Aplikasi web untuk memantau persediaan, menerima bahan baku dari pemasok, dan mengirim barang jadi ke distributor. Admin bisa memasukkan beberapa produk dalam satu pesanan dan menelusuri perubahan stok sampai ke transaksi asalnya.

**Java 17 · Spring Boot 4 · React 19 · MySQL 8**

[Demo](#demo) · [Galeri](#galeri) · [Tech stack](#tech-stack) · [Instalasi](#instalasi) · [REST API](#rest-api) · [Pengujian](#pengujian)

![Dashboard berisi grafik stok, produk yang perlu perhatian, antrean pesanan, dan aktivitas gudang](docs/screenshots/dashboard.png)

> Proyek portofolio untuk UAS Pemrograman Java dengan studi kasus PT Gudang Garam Tbk. Semua data dan transaksi merupakan simulasi. Proyek ini independen dan tidak terafiliasi dengan perusahaan.

## Demo

**Apa yang terjadi jika stok produk kedua kurang satu karton?** Seluruh pengiriman ditolak. Stok produk pertama tetap utuh, tidak ada mutasi yang tersimpan, dan pesanan tetap berstatus `MENUNGGU`.

Coba alur berikut setelah [menjalankan aplikasi](#instalasi) dengan database baru.

| Langkah | Tindakan admin | Hasil yang bisa diperiksa |
| --- | --- | --- |
| 1. Buat pembelian | Pesan 200 kg cengkeh kering dan 10 rol kertas ambri dari satu pemasok. | Stok cengkeh masih 85 kg selama pesanan menunggu. |
| 2. Terima barang | Klik **Terima**, lalu **Konfirmasi**. | Stok cengkeh menjadi 285 kg. Riwayat stok memuat dua mutasi dengan referensi pesanan yang sama. |
| 3. Kirim penjualan | Konfirmasi pengiriman 80 karton Surya 16 pada pesanan `SO-0002`. | Stok Surya 16 turun dari 480 menjadi 400 karton. |
| 4. Uji stok kurang | Buat penjualan berisi 10 karton Surya 16 dan 77 karton International 12, lalu coba kirim. | International 12 hanya tersedia 76 karton. Saldo kedua produk tetap 400 dan 76 karton. |

![Konfirmasi pengiriman dua produk ditolak karena stok BJ-002 tidak mencukupi](docs/screenshots/validasi-stok.png)

### Cara backend menjaga konsistensi stok

[InventoryService.java](src/main/java/id/uas/gudang/InventoryService.java) menjalankan penyelesaian pesanan dalam satu transaksi Spring melalui `@Transactional`.

1. **Kunci pesanan.** `SELECT ... FOR UPDATE` mengunci baris pesanan sebelum status diperiksa. Jika dua permintaan mengonfirmasi pesanan yang sama, permintaan kedua menunggu lalu menerima `409 Conflict` setelah yang pertama berhasil.
2. **Proses produk secara berurutan.** Backend mengunci produk berdasarkan ID untuk menjaga urutan penguncian tetap konsisten, meski pengguna memasukkan produk dalam urutan berbeda.
3. **Simpan atau batalkan seluruh perubahan.** Jika saldo salah satu produk menjadi negatif, transaksi di-rollback. Jika semua produk lolos, perubahan stok, mutasi, dan status `SELESAI` tersimpan bersama.

[InventoryIT.java](src/test/java/id/uas/gudang/InventoryIT.java) menguji kedua kasus tersebut. Pada uji konkurensi, dua thread mencoba mengirim 80 karton dari saldo awal 100. Tes memeriksa bahwa hanya satu permintaan berhasil, saldo akhir 20, dan hanya satu mutasi tercatat.

## Fitur

| Modul | Fungsi |
| --- | --- |
| Dashboard | Memantau stok terhadap batas minimum, melihat produk yang menipis, dan memproses antrean pesanan. |
| Inventaris | Menambah dan mengedit produk, mencatat hasil stok opname, serta mengarsipkan produk setelah konfirmasi. |
| Pembelian dan penjualan | Membuat pesanan multi-produk, menerima bahan baku, mengirim barang jadi, atau membatalkan pesanan yang masih menunggu. |
| Riwayat stok | Menelusuri perubahan jumlah, saldo akhir, referensi pesanan, dan petugas. Data dapat diekspor ke CSV. |
| Akun admin | Masuk, memperbarui nama dan email, mengganti kata sandi, serta keluar dari sesi. |

**Aturan inventaris.** Pesanan yang menunggu belum mereservasi stok. Setiap produk hanya boleh muncul sekali dalam satu pesanan. Bahan baku dan barang jadi diproses terpisah. Proses produksi berada di luar cakupan aplikasi.

**Pengarsipan.** Tombol **Hapus** mengarsipkan produk dan mempertahankan riwayat serta SKU. Produk yang masih terkait pesanan menunggu tidak dapat diarsipkan. Selama pesanan tersebut aktif, jenis dan satuan produk juga tidak bisa diubah. Perubahan satuan tidak otomatis mengonversi jumlah stok.

## Galeri

Klik gambar untuk melihat ukuran penuh.

| Login admin | Inventaris |
| --- | --- |
| [![Halaman masuk admin](docs/screenshots/login.png)](docs/screenshots/login.png) | [![Tabel produk dan aksi inventaris](docs/screenshots/inventaris.png)](docs/screenshots/inventaris.png) |
| **Pembelian multi-produk** | **Penjualan** |
| [![Formulir berisi dua bahan baku](docs/screenshots/pembelian.png)](docs/screenshots/pembelian.png) | [![Daftar pesanan distributor](docs/screenshots/penjualan.png)](docs/screenshots/penjualan.png) |
| **Stok opname** | **Riwayat stok** |
| [![Formulir koreksi stok fisik](docs/screenshots/opname.png)](docs/screenshots/opname.png) | [![Mutasi dan saldo setelah penerimaan](docs/screenshots/riwayat-stok.png)](docs/screenshots/riwayat-stok.png) |

## Tech stack

| Bagian | Teknologi | Peran |
| --- | --- | --- |
| Backend | Java 17, Spring Boot 4.0.10, Spring MVC | REST API dan aturan transaksi |
| Akses data | Spring JDBC (`JdbcClient`), MySQL 8, Flyway | Kueri SQL, penguncian baris, migrasi skema dan data demo |
| Autentikasi dan validasi | Spring Security, BCrypt, Jakarta Validation | Sesi admin, proteksi CSRF, hashing kata sandi dan validasi input |
| Frontend | React 19, Vite 7, CSS, Lucide React, DM Sans | Antarmuka responsif dan grafik stok |
| Pengujian | JUnit Jupiter, Spring Boot Test, Playwright | Tes integrasi MySQL dan pengujian alur di browser |
| Build | Maven Wrapper, npm | Build frontend dan pengemasan aplikasi ke satu JAR |

### Relasi data inventaris

```mermaid
erDiagram
    orders ||--|{ order_items : memuat
    products ||--o{ order_items : dipesan
    products ||--o{ movements : memiliki
    orders o|--o{ movements : menghasilkan
```

Satu pesanan memiliki satu atau lebih baris produk. Mutasi dari stok opname bisa berdiri sendiri tanpa pesanan. Indeks unik pada pasangan `order_id` dan `product_id` mencegah pencatatan ganda untuk produk yang sama dalam satu pesanan.

## Struktur proyek

| Lokasi | Isi |
| --- | --- |
| [src/main/java](src/main/java) | Controller REST, layanan transaksi, keamanan, dan migrasi Java |
| [src/main/resources](src/main/resources) | Konfigurasi Spring Boot dan migrasi SQL Flyway |
| [src/test/java](src/test/java) | Tes integrasi backend |
| [frontend/src](frontend/src) | Entry point React, komponen UI, dan CSS |
| [frontend/public](frontend/public) | Logo dan favicon |
| [frontend/tests](frontend/tests) | Skenario Playwright |
| [scripts](scripts) | Skrip demo dan MySQL lokal untuk Windows |
| [docs/screenshots](docs/screenshots) | Gambar dokumentasi |

## Instalasi

Siapkan **JDK 17**, **Node.js 22.12+**, **npm**, dan **MySQL 8**. Maven Wrapper sudah tersedia. Jalankan perintah PowerShell berikut dari direktori utama proyek.

### Menggunakan MySQL sendiri

Buat database kosong `gudang_uas` dan pengguna MySQL dengan izin untuk migrasi skema dan transaksi pada database tersebut. Sesuaikan nama pengguna dan masukkan kata sandi ketika diminta.

```powershell
$env:DB_URL = 'jdbc:mysql://127.0.0.1:3306/gudang_uas'
$env:DB_USER = 'gudang'
$env:DB_PASSWORD = (Get-Credential -UserName $env:DB_USER -Message 'Kredensial MySQL').GetNetworkCredential().Password

npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\mvnw.cmd package
java -jar target/gudang-1.0.0.jar
```

Flyway menyiapkan tabel dan data demo saat aplikasi dijalankan. Buka [aplikasi lokal](http://127.0.0.1:8080) dan masuk dengan akun demo **`admin`** / **`AdminDemo!23`**. Akun ini hanya untuk demo lokal. Mengganti kata sandi akan mengakhiri semua sesi dan menyembunyikan petunjuk login awal.

### Alternatif Windows dengan Laragon

Jika menggunakan MySQL 8.0.30 dari Laragon, periksa lokasi biner di [mysql-local.ps1](scripts/mysql-local.ps1), lalu jalankan `.\scripts\demo.ps1 -Build`. Skrip menggunakan MySQL lokal terpisah pada port `33316`. Untuk menjalankan ulang JAR yang sudah dibangun, gunakan `.\scripts\demo.ps1`. Simpan folder `.local/` di komputer sendiri karena berisi kredensial dan data lokal.

### Mode pengembangan

Jalankan `.\mvnw.cmd spring-boot:run` di terminal yang sudah memiliki variabel database dan `npm.cmd --prefix frontend run dev` di terminal kedua. Vite meneruskan permintaan `/api` ke port `8080`.

Vite menulis hasil build ke `target/classes/static`. Jika perlu menjalankan Maven `clean`, lakukan sebelum build React agar aset frontend ikut masuk ke JAR.

## REST API

Ambil token dari `GET /api/csrf`, pertahankan cookie sesi, dan sertakan header `X-CSRF-TOKEN` pada permintaan yang mengubah data. Ambil token baru setelah login.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| POST | `/api/login`, `/api/logout` | Masuk dengan form `username` dan `password`, atau keluar |
| GET, PUT | `/api/me` | Membaca atau memperbarui profil |
| PUT | `/api/me/password` | Mengganti kata sandi |
| GET, POST | `/api/products` | Melihat atau menambah produk |
| PUT | `/api/products/{id}/details` | Mengubah SKU, nama, jenis, satuan, dan batas minimum |
| PUT | `/api/products/{id}` | Opname dengan `stock`, `minimum`, dan saldo sebelumnya `previous` |
| DELETE | `/api/products/{id}` | Mengarsipkan produk |
| GET, POST | `/api/orders` | Melihat atau membuat pesanan |
| POST | `/api/orders/{id}/complete` | Menerima atau mengirim pesanan |
| POST | `/api/orders/{id}/cancel` | Membatalkan pesanan |
| GET | `/api/movements` | Membaca riwayat stok |

Contoh isi permintaan `POST /api/orders` untuk pembelian pada data awal

```json
{
  "partner": "Koperasi Tani",
  "items": [
    { "productId": 2, "qty": 200 },
    { "productId": 3, "qty": 10 }
  ]
}
```

## Pengujian

> **Gunakan database uji terpisah.** Tes integrasi mengatur ulang stok dan status pesanan serta menghapus mutasi terkait pesanan di `gudang_test` pada port `33316`.

Dengan konfigurasi MySQL lokal di atas, jalankan tes integrasi lalu mulai server uji untuk Playwright.

```powershell
. .\scripts\mysql-local.ps1
.\mvnw.cmd "-Dtest=InventoryIT" test
$env:DB_URL = 'jdbc:mysql://127.0.0.1:33316/gudang_test'
$env:PORT = '8091'
java -jar target/gudang-1.0.0.jar
```

Setelah server siap, gunakan terminal kedua dengan Microsoft Edge terpasang.

```powershell
Set-Location frontend
node node_modules/@playwright/test/cli.js test --workers=1
```

Tes browser mencakup login, profil admin, pengelolaan produk, pesanan, filter antrean, dan grafik stok.

