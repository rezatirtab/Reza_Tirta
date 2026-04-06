// ============================================================
//  CineXpress — script.js
// ============================================================

const API_BASE = 'http://localhost:3000/api';

const filmData = [
    { name: "Spider-Man: No Way Home", dur: 148, genre: "Action / Sci-Fi", rating: 8.2, poster: "https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg" },
    { name: "The Conjuring", dur: 112, genre: "Horror / Thriller", rating: 7.5, poster: "https://image.tmdb.org/t/p/w500/wVYREutTvI2tmxr6ujrHT704wGF.jpg" },
    { name: "IT Chapter Two", dur: 169, genre: "Horror", rating: 6.9, poster: "https://image.tmdb.org/t/p/w500/9E2y5Q7WlCVNEhP5GiVTjhEhx1o.jpg" },
    { name: "Jumbo", dur: 105, genre: "Animasi / Drama", rating: 7.8, poster: "https://jadwalnonton.com/data/upload/movies/2025/Poster-Jumbo-Official-2.jpg" },
    { name: "Agak Laen", dur: 128, genre: "Komedi / Horor", rating: 8.0, poster: "https://upload.wikimedia.org/wikipedia/id/5/5b/Poster_film_agak_laen.jpg" },
    { name: "Avengers: Endgame", dur: 181, genre: "Action / Sci-Fi", rating: 8.4, poster: "https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg" },
];

const HARGA_STUDIO = {
    "Studio 1": 45000, "Studio 2": 45000,
    "Studio 3": 65000, "Studio 4": 85000, "Studio 5": 95000
};

const PROMO_CODES = {
    "HEMAT20": { disc: 0.20, label: "Diskon 20%" },
    "STUDENT10": { disc: 0.10, label: "Diskon 10% Student" },
    "WEEKEND15": { disc: 0.15, label: "Diskon 15% Weekend" },
};

const HARI_NAMES = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];

let transaksi = [];
let kursiDipilih = [];
let selectedMovie = null;
let discountPercent = 0;
let currentTrxRiwayat = null;

// ============================================================
//  INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('inputTanggal').min = today;
    renderMovieGrid();
    loadTransaksiFromServer();
});

// ============================================================
//  THEME TOGGLE
// ============================================================
function toggleTheme() {
    const html = document.documentElement;
    const isDark = html.getAttribute('data-theme') === 'dark';
    html.setAttribute('data-theme', isDark ? 'light' : 'dark');
    document.getElementById('themeIcon').innerText = isDark ? '🌙' : '☀️';
}

// ============================================================
//  MOVIE GRID
// ============================================================
function renderMovieGrid() {
    const grid = document.getElementById('movieGrid');
    grid.innerHTML = '';
    filmData.forEach((film, idx) => {
        const card = document.createElement('div');
        card.className = 'movie-card';
        card.onclick = () => selectMovie(card, film);
        card.innerHTML = `
            <img src="${film.poster}" alt="${film.name}" onerror="this.src='https://via.placeholder.com/140x210?text=No+Poster'">
            <div class="movie-card-info">
                <div class="movie-card-title">${film.name}</div>
                <div class="movie-card-meta">${film.genre} · ${film.dur} mnt</div>
                <div class="movie-card-rating">⭐ ${film.rating.toFixed(1)}</div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function selectMovie(el, film) {
    document.querySelectorAll('.movie-card').forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
    selectedMovie = film;
    updateSummary();
}

// ============================================================
//  TANGGAL → HARI AUTO
// ============================================================
function onTanggalChange() {
    const tgl = document.getElementById('inputTanggal').value;
    if (tgl) {
        const d = new Date(tgl + 'T00:00:00');
        document.getElementById('inputHari').value = HARI_NAMES[d.getDay()];
    } else {
        document.getElementById('inputHari').value = '';
    }
    updateSummary();
}

// ============================================================
//  FORMAT
// ============================================================
function formatRupiah(n) { return new Intl.NumberFormat('id-ID').format(n); }

function formatTanggal(tglStr) {
    if (!tglStr) return '-';
    const [y, m, d] = tglStr.split('-');
    const bulan = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    return `${d} ${bulan[parseInt(m)-1]} ${y}`;
}

function generateId() {
    const existing = transaksi.map(t => {
        const n = parseInt(t.ID.replace('TRX-', ''));
        return isNaN(n) ? 0 : n;
    });
    const maxNum = existing.length > 0 ? Math.max(...existing) : 0;
    return 'TRX-' + String(maxNum + 1).padStart(3, '0');
}

// ============================================================
//  SEAT MAP
// ============================================================
const BARIS = ['A','B','C','D','E','F','G','H'];
const KOLOM = 12;

function loadSeatMap() {
    const tgl = document.getElementById('inputTanggal').value;
    const jam = document.getElementById('inputJam').value;
    const studio = document.getElementById('inputStudio').value;

    if (!selectedMovie) { showToast('Pilih film terlebih dahulu!', 'error'); return; }
    if (!tgl) { showToast('Pilih tanggal tayang!', 'error'); return; }
    if (!jam) { showToast('Pilih jam tayang!', 'error'); return; }
    if (!studio) { showToast('Pilih studio!', 'error'); return; }

    kursiDipilih = [];
    resetPromo();

    const kursiTerisi = [];
    transaksi.forEach(trx => {
        if (trx.Tanggal === tgl && trx.Film === selectedMovie.name && trx.Jam === jam && trx.Studio === studio) {
            kursiTerisi.push(...trx.Kursi);
        }
    });

    const map = document.getElementById('seatMap');
    map.innerHTML = '';

    BARIS.forEach(baris => {
        const row = document.createElement('div');
        row.className = 'row';
        const lbl = document.createElement('div');
        lbl.className = 'row-label'; lbl.innerText = baris;
        row.appendChild(lbl);

        for (let i = 1; i <= KOLOM; i++) {
            const id = baris + (i < 10 ? '0' + i : i);
            const seat = document.createElement('div');
            seat.className = 'seat'; seat.innerText = i;
            if (i === 7) seat.classList.add('seat-gap');

            if (kursiTerisi.includes(id)) {
                seat.classList.add('occupied'); seat.innerText = '✕';
            } else {
                seat.onclick = () => toggleSeat(seat, id);
            }
            row.appendChild(seat);
        }
        map.appendChild(row);
    });

    document.getElementById('seatContainer').style.display = 'block';
    document.getElementById('seatContainer').scrollIntoView({ behavior: 'smooth', block: 'start' });
    updateSummary();
}

function toggleSeat(el, id) {
    if (el.classList.contains('occupied')) return;
    if (el.classList.contains('selected')) {
        el.classList.remove('selected');
        kursiDipilih = kursiDipilih.filter(k => k !== id);
    } else {
        if (kursiDipilih.length >= 8) { showToast('Maksimal 8 kursi per transaksi!', 'error'); return; }
        el.classList.add('selected');
        kursiDipilih.push(id);
    }
    updateSummary();
}

// ============================================================
//  PROMO
// ============================================================
function applyPromo() {
    const code = document.getElementById('inputPromo').value.trim().toUpperCase();
    const lbl = document.getElementById('promoLabel');
    if (kursiDipilih.length === 0) { showToast('Pilih kursi terlebih dahulu!', 'error'); return; }

    if (PROMO_CODES[code]) {
        const promo = PROMO_CODES[code];
        discountPercent = promo.disc;
        lbl.innerText = `✅ ${promo.label} berhasil digunakan!`;
        lbl.style.color = 'var(--success)';
        lbl.style.display = 'block';
    } else if (code === '') {
        resetPromo();
    } else {
        discountPercent = 0;
        lbl.innerText = '❌ Kode promo tidak valid.';
        lbl.style.color = 'var(--danger)';
        lbl.style.display = 'block';
    }
    updateSummary();
}

function resetPromo() {
    discountPercent = 0;
    document.getElementById('inputPromo').value = '';
    document.getElementById('promoLabel').style.display = 'none';
}

// ============================================================
//  SUMMARY
// ============================================================
function updateSummary() {
    const studio = document.getElementById('inputStudio').value;
    const jam = document.getElementById('inputJam').value;
    const tgl = document.getElementById('inputTanggal').value;
    const harga = HARGA_STUDIO[studio] || 0;
    const subtotal = harga * kursiDipilih.length;
    const disc = Math.round(subtotal * discountPercent);
    const total = subtotal - disc;

    document.getElementById('lblFilmSummary').innerText = selectedMovie ? selectedMovie.name : '-';
    document.getElementById('lblTanggalSummary').innerText = tgl ? formatTanggal(tgl) : '-';
    document.getElementById('lblStudioSummary').innerText = (studio && jam) ? `${studio} · ${jam}` : '-';
    document.getElementById('lblKursi').innerText = kursiDipilih.length > 0 ? kursiDipilih.join(', ') : '-';
    document.getElementById('lblSubtotal').innerText = formatRupiah(subtotal);
    document.getElementById('lblTotal').innerText = formatRupiah(total);

    const discRow = document.getElementById('discountRow');
    if (disc > 0) {
        document.getElementById('lblDiscount').innerText = formatRupiah(disc);
        discRow.style.display = 'flex';
    } else {
        discRow.style.display = 'none';
    }
}

// ============================================================
//  KONFIRMASI MODAL
// ============================================================
function showKonfirmasiModal() {
    if (kursiDipilih.length === 0) { showToast('Pilih minimal 1 kursi!', 'error'); return; }

    const studio = document.getElementById('inputStudio').value;
    const jam = document.getElementById('inputJam').value;
    const tgl = document.getElementById('inputTanggal').value;
    const metode = document.getElementById('inputMetode').value;
    const harga = HARGA_STUDIO[studio] || 0;
    const subtotal = harga * kursiDipilih.length;
    const disc = Math.round(subtotal * discountPercent);
    const total = subtotal - disc;

    document.getElementById('modalInfoKonfirmasi').innerHTML = `
        <strong>Film:</strong> ${selectedMovie.name}<br>
        <strong>Tanggal:</strong> ${formatTanggal(tgl)}<br>
        <strong>Studio & Jam:</strong> ${studio} · ${jam}<br>
        <strong>Kursi:</strong> ${kursiDipilih.join(', ')}<br>
        <strong>Metode:</strong> ${metode}<br>
        <strong>Total Bayar:</strong> <span style="color:var(--primary);font-size:16px;">Rp ${formatRupiah(total)}</span>
    `;
    document.getElementById('modalKonfirmasi').style.display = 'flex';
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

// ============================================================
//  PROSES TRANSAKSI
// ============================================================
async function prosesTransaksi() {
    closeModal('modalKonfirmasi');

    const tgl = document.getElementById('inputTanggal').value;
    const hari = document.getElementById('inputHari').value;
    const jam = document.getElementById('inputJam').value;
    const studio = document.getElementById('inputStudio').value;
    const metode = document.getElementById('inputMetode').value;
    const harga = HARGA_STUDIO[studio] || 0;
    const subtotal = harga * kursiDipilih.length;
    const disc = Math.round(subtotal * discountPercent);
    const total = subtotal - disc;

    const newTrx = {
        ID: generateId(),
        Film: selectedMovie.name,
        FilmGenre: selectedMovie.genre,
        FilmRating: selectedMovie.rating,
        Tanggal: tgl,
        Hari: hari,
        Jam: jam,
        Studio: studio,
        Kursi: [...kursiDipilih],
        Subtotal: subtotal,
        Diskon: disc,
        Total: total,
        Pembayaran: metode,
        CreatedAt: new Date().toISOString()
    };

    // Save to server
    try {
        const res = await fetch(`${API_BASE}/transaksi`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTrx)
        });
        if (!res.ok) throw new Error('Server error');
    } catch (e) {
        console.warn('Server tidak aktif, simpan ke localStorage saja.');
    }

    // Always save to localStorage
    transaksi.push(newTrx);
    localStorage.setItem('cinexpress_data', JSON.stringify(transaksi));

    tampilkanTiket(newTrx, 'modalTiket');
    resetForm();
}

// ============================================================
//  TIKET
// ============================================================
function tampilkanTiket(trx, modalId) {
    if (modalId === 'modalTiket') {
        document.getElementById('tktFilm').innerText = trx.Film;
        document.getElementById('tktId').innerText = trx.ID;
        document.getElementById('tktTanggal').innerText = formatTanggal(trx.Tanggal);
        document.getElementById('tktStudio').innerText = trx.Studio;
        document.getElementById('tktJam').innerText = trx.Jam;
        document.getElementById('tktKursi').innerText = trx.Kursi.join(', ');
        document.getElementById('tktMetode').innerText = trx.Pembayaran;
        document.getElementById('tktTotal').innerText = `Rp ${formatRupiah(trx.Total)}`;
        document.getElementById(modalId).style.display = 'flex';
    } else {
        // Riwayat tiket — build fresh HTML
        currentTrxRiwayat = trx;
        const el = document.getElementById('ticketContentRiwayat');
        el.innerHTML = buildTicketHTML(trx);
        document.getElementById(modalId).style.display = 'flex';
    }
}

function buildTicketHTML(trx) {
    return `
        <div class="ticket-header">
            <div class="ticket-logo">🎬 CINEXPRESS</div>
            <div class="ticket-badge">E-TIKET RESMI</div>
        </div>
        <div class="ticket-divider">
            <div class="ticket-hole left"></div>
            <div class="ticket-dash"></div>
            <div class="ticket-hole right"></div>
        </div>
        <div class="ticket-body">
            <div class="ticket-film">${trx.Film}</div>
            <div class="ticket-grid">
                <div class="tkt-item"><span class="tkt-label">ID Transaksi</span><span class="tkt-val">${trx.ID}</span></div>
                <div class="tkt-item"><span class="tkt-label">Tanggal</span><span class="tkt-val">${formatTanggal(trx.Tanggal)}</span></div>
                <div class="tkt-item"><span class="tkt-label">Studio</span><span class="tkt-val">${trx.Studio}</span></div>
                <div class="tkt-item"><span class="tkt-label">Jam</span><span class="tkt-val">${trx.Jam}</span></div>
                <div class="tkt-item"><span class="tkt-label">Kursi</span><span class="tkt-val">${trx.Kursi.join(', ')}</span></div>
                <div class="tkt-item"><span class="tkt-label">Pembayaran</span><span class="tkt-val">${trx.Pembayaran}</span></div>
            </div>
            <div class="ticket-total-row">
                <span>Total Dibayar</span>
                <span class="ticket-total-val">Rp ${formatRupiah(trx.Total)}</span>
            </div>
        </div>
        <div class="ticket-footer">
            <div class="ticket-barcode"><div class="barcode-lines"></div></div>
            <p class="ticket-note">Tunjukkan tiket ini kepada petugas bioskop</p>
        </div>
    `;
}

// ============================================================
//  DOWNLOAD TIKET (menggunakan print ke PDF)
// ============================================================
function downloadTiket() {
    printTicketContent(document.getElementById('ticketContent'));
}

function downloadTiketRiwayat() {
    printTicketContent(document.getElementById('ticketContentRiwayat'));
}

function printTicketContent(el) {
    const printWindow = window.open('', '_blank', 'width=500,height=700');
    printWindow.document.write(`
        <!DOCTYPE html><html><head>
        <meta charset="UTF-8">
        <title>E-Tiket CineXpress</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
            body { font-family: 'DM Sans', sans-serif; background: #fff; color: #111; padding: 32px; max-width: 400px; margin: 0 auto; }
            .ticket-logo { font-family: 'Bebas Neue', sans-serif; font-size: 22px; letter-spacing: 2px; color: #E63946; }
            .ticket-badge { font-size: 10px; font-weight: 700; background: #E63946; color: white; padding: 4px 10px; border-radius: 20px; }
            .ticket-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
            .ticket-divider { border-top: 2px dashed #ccc; margin: 16px 0; }
            .ticket-film { font-size: 20px; font-weight: 700; text-align: center; margin-bottom: 16px; }
            .ticket-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
            .tkt-label { font-size: 10px; font-weight: 700; letter-spacing: 1px; color: #888; text-transform: uppercase; display: block; }
            .tkt-val { font-size: 14px; font-weight: 600; }
            .ticket-total-row { background: #E63946; color: white; padding: 14px 16px; border-radius: 8px; display: flex; justify-content: space-between; font-weight: 700; }
            .ticket-total-val { font-size: 18px; }
            .ticket-footer { text-align: center; margin-top: 20px; }
            .barcode-lines { width: 200px; height: 50px; background: repeating-linear-gradient(90deg,#111 0px,#111 2px,transparent 2px,transparent 5px,#111 5px,#111 6px,transparent 6px,transparent 10px,#111 10px,#111 13px,transparent 13px,transparent 15px); margin: 0 auto 8px; }
            .ticket-note { font-size: 11px; color: #888; }
        </style></head><body>
        ${el.innerHTML}
        <script>window.onload = () => { window.print(); window.close(); }<\/script>
        </body></html>
    `);
    printWindow.document.close();
}

// ============================================================
//  RESET FORM
// ============================================================
function resetForm() {
    document.getElementById('inputTanggal').value = '';
    document.getElementById('inputHari').value = '';
    document.getElementById('inputJam').value = '';
    document.getElementById('inputStudio').value = '';
    document.getElementById('inputMetode').value = 'QRIS';
    document.querySelectorAll('.movie-card').forEach(c => c.classList.remove('selected'));
    selectedMovie = null;
    kursiDipilih = [];
    document.getElementById('seatContainer').style.display = 'none';
    resetPromo();
    updateSummary();
}

// ============================================================
//  SECTION NAVIGATION
// ============================================================
function showSection(id, linkEl) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    if (linkEl) linkEl.classList.add('active');
    if (id === 'riwayat') renderRiwayat();
    return false;
}

// ============================================================
//  RIWAYAT
// ============================================================

    // Jika belum ada pencarian, tampilkan prompt
    function renderRiwayat(keyword = '', tanggal = '', jam = '') {
    const container = document.getElementById('riwayatContainer');
    const activeLabel = document.getElementById('filterActiveLabel');

    // Jika semua filter kosong, tampilkan prompt
    const adaFilter = keyword || tanggal || jam;
    if (!adaFilter) {
        container.innerHTML = `<div class="riwayat-empty">🔍 Gunakan filter di atas untuk mencari tiket kamu.</div>`;
        activeLabel.style.display = 'none';
        return;
    }
     // Filter gabungan — semua kondisi yang aktif harus terpenuhi
    const list = [...transaksi].reverse().filter(t => {
        const matchKeyword = !keyword ||
            t.ID.toLowerCase().includes(keyword) ||
            t.Film.toLowerCase().includes(keyword);
        const matchTanggal = !tanggal || t.Tanggal === tanggal;
        const matchJam     = !jam     || t.Jam === jam;
        return matchKeyword && matchTanggal && matchJam;
    });
      // Tampilkan label filter yang sedang aktif
    const tags = [];
    if (keyword) tags.push(`Keyword: "<strong>${keyword}</strong>"`);
    if (tanggal) tags.push(`Tanggal: <strong>${formatTanggal(tanggal)}</strong>`);
    if (jam)     tags.push(`Jam: <strong>${jam}</strong>`);
    activeLabel.innerHTML = `🔎 Filter aktif — ${tags.join(' · ')} · <span style="color:var(--primary)">${list.length} hasil</span>`;
    activeLabel.style.display = 'block';

    if (list.length === 0) {
        container.innerHTML = `<div class="riwayat-empty">❌ Tidak ada tiket yang cocok dengan filter tersebut.</div>`;
        return;
    }
    container.innerHTML = list.map(trx => `
        <div class="riwayat-card">
            <div class="riwayat-info">
                <div class="riwayat-id">${trx.ID}</div>
                <div class="riwayat-film">${trx.Film}</div>
                <div class="riwayat-meta">${formatTanggal(trx.Tanggal)} · ${trx.Studio} · ${trx.Jam} · Kursi: ${trx.Kursi.join(', ')}</div>
            </div>
            <div>
                <div class="riwayat-total">Rp ${formatRupiah(trx.Total)}</div>
                <div class="riwayat-metode">${trx.Pembayaran}</div>
            </div>
            <div class="riwayat-actions">
                <button class="btn-ticket" onclick="tampilkanTiket(transaksi.find(t=>t.ID==='${trx.ID}'), 'modalTiketRiwayat')">🎫 Tiket</button>
                <button class="btn-danger" onclick="hapusTransaksi('${trx.ID}')">Batal</button>
            </div>
        </div>
    `).join('');
}

function filterRiwayat() {
    const keyword = document.getElementById('inputCariId').value.trim().toLowerCase();
    const tanggal = document.getElementById('filterTanggal').value;
    const jam     = document.getElementById('filterJam').value;
    renderRiwayat(keyword, tanggal, jam);
}

function resetFilter() {
    document.getElementById('inputCariId').value  = '';
    document.getElementById('filterTanggal').value = '';
    document.getElementById('filterJam').value     = '';
    renderRiwayat('', '', '');
}

async function hapusTransaksi(id) {
    if (!confirm(`Batalkan transaksi ${id}?`)) return;

    try {
        await fetch(`${API_BASE}/transaksi/${id}`, { method: 'DELETE' });
    } catch (e) {
        console.warn('Server offline, hapus dari localStorage saja.');
    }

    transaksi = transaksi.filter(t => t.ID !== id);
    localStorage.setItem('cinexpress_data', JSON.stringify(transaksi));
    renderRiwayat(document.getElementById('inputCariId').value);
}

// ============================================================
//  DATA LOADING (server + localStorage fallback)
// ============================================================
async function loadTransaksiFromServer() {
    try {
        const res = await fetch(`${API_BASE}/transaksi`);
        if (!res.ok) throw new Error();
        transaksi = await res.json();
        localStorage.setItem('cinexpress_data', JSON.stringify(transaksi));
    } catch {
        // Server tidak aktif — pakai localStorage
        transaksi = JSON.parse(localStorage.getItem('cinexpress_data')) || [];
    }
}

// ============================================================
//  TOAST NOTIFICATION
// ============================================================
function showToast(msg, type = 'info') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.cssText = `
        position:fixed; bottom:24px; left:50%; transform:translateX(-50%);
        background:${type === 'error' ? 'var(--danger)' : 'var(--success)'};
        color:white; padding:12px 24px; border-radius:30px;
        font-size:14px; font-weight:600; z-index:9999;
        box-shadow:0 4px 20px rgba(0,0,0,0.3);
        animation: fadeIn 0.3s ease;
    `;
    toast.innerText = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
