

## Cara Menjalankan
<!-- PELAJARIN INI YA GUYS INI TUTOR PEMAHAMAN SIMPLE SYSTEM KITA, SAMBIL OTAK ATIK JUGA GAPAPA-->

### Kebutuhan
- Node.js (versi 14 ke atas)
### Langkah
1. Buka terminal, masuk ke folder proyek:
   ```
   cd cinexpress
   ```

2. Jalankan server:
   ```
   node server.js
   ```
   atau
   ```
   npm start
   ```

3. Buka browser, akses:
   ```
   http://localhost:3000
   ```

---

## Struktur Folder
```
cinexpress/
├── server.js          ← Backend Node.js (API + static server)
├── package.json
├── data/
│   └── transaksi.json ← Database transaksi (JSON)
└── public/
    ├── index.html     ← Halaman utama
    ├── style.css      ← Styling
    └── script.js      ← Logika frontend
```

---

## Fitur
- 🎬 Pilih film dengan poster, genre, rating bintang
- 📅 Tanggal + hari otomatis sinkron
- 🏢 Pilih studio (Regular / Premium / IMAX / 4DX)
- 🪑 Seat map interaktif (8 baris × 12 kolom)
- 🎟️ Promo code (HEMAT20, STUDENT10, WEEKEND15)
- 💳 Konfirmasi pembayaran sebelum proses
- 🎫 E-Tiket popup + download/print
- 📋 Riwayat transaksi + search by ID
- 🌙 Dark / Light mode toggle
- 💾 Data tersimpan di server (JSON) + localStorage backup

---

## Kode Promo
| Kode | Diskon |
|------|--------|
| HEMAT20 | 20% |
| STUDENT10 | 10% |
| WEEKEND15 | 15% |
