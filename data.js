// ===== Lapisan data bersama (dipakai index.html & admin.html) =====
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const rupiah = n => "Rp " + n.toLocaleString("id-ID");
const hariIni = () => new Date().toISOString().slice(0, 10);
const tambahHari = (tgl, n) => { const d = new Date(tgl); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const selisihHari = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

function ambil(kunci, awal) {
    try {
        const v = JSON.parse(localStorage.getItem(kunci));
        if (v) return v;
        localStorage.setItem(kunci, JSON.stringify(awal));
    } catch (e) { /* localStorage tidak tersedia: pakai data awal */ }
    return awal;
}
function simpan(kunci) {
    try { localStorage.setItem(kunci, JSON.stringify(DB[kunci])); } catch (e) { }
}

const DB = {
    buku: ambil("buku", [
        { id: 1, judul: "Pemrograman Web Dasar", penulis: "Budi Santoso", kategori: "Teknologi", stok: 3 },
        { id: 2, judul: "Belajar HTML & CSS", penulis: "Rina Wulandari", kategori: "Teknologi", stok: 2 },
        { id: 3, judul: "JavaScript untuk Pemula", penulis: "Andi Pratama", kategori: "Teknologi", stok: 1 },
        { id: 4, judul: "Laskar Pelangi", penulis: "Andrea Hirata", kategori: "Novel", stok: 2 },
        { id: 5, judul: "Bumi Manusia", penulis: "Pramoedya A. Toer", kategori: "Novel", stok: 1 },
        { id: 6, judul: "Sejarah Indonesia Modern", penulis: "M.C. Ricklefs", kategori: "Sejarah", stok: 2 }
    ]),
    anggota: ambil("anggota", [
        { id: 1, nama: "Thalita Fairus", nim: "3126521029", email: "thalita@mail.com" },
        { id: 2, nama: "Dewi Lestari", nim: "3126521030", email: "dewi@mail.com" },
        { id: 3, nama: "Ahmad Fauzi", nim: "3126521031", email: "fauzi@mail.com" }
    ]),
    pinjam: ambil("pinjam", [
        { id: 1, bukuId: 3, anggotaId: 2, tglPinjam: tambahHari(hariIni(), -12), jatuhTempo: tambahHari(hariIni(), -5), tglKembali: null, denda: 0, lunas: false },
        { id: 2, bukuId: 1, anggotaId: 3, tglPinjam: tambahHari(hariIni(), -2), jatuhTempo: tambahHari(hariIni(), 5), tglKembali: null, denda: 0, lunas: false },
        { id: 3, bukuId: 4, anggotaId: 1, tglPinjam: tambahHari(hariIni(), -20), jatuhTempo: tambahHari(hariIni(), -13), tglKembali: tambahHari(hariIni(), -10), denda: 3000, lunas: true }
    ]),
    setting: ambil("setting", { tarif: 1000, lama: 7 })
};

const idBaru = arr => arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1;
const namaAnggota = id => (DB.anggota.find(a => a.id === id) || { nama: "(dihapus)" }).nama;
const judulBuku = id => (DB.buku.find(b => b.id === id) || { judul: "(dihapus)" }).judul;
const stokTersedia = b => b.stok - DB.pinjam.filter(p => p.bukuId === b.id && !p.tglKembali).length;

function hitungDenda(p) {
    if (p.tglKembali) return p.denda;
    const telat = selisihHari(p.jatuhTempo, hariIni());
    return telat > 0 ? telat * DB.setting.tarif : 0;
}
function statusPinjam(p) {
    if (p.tglKembali) return "Dikembalikan";
    return hariIni() > p.jatuhTempo ? "Terlambat" : "Dipinjam";
}
function badgeStatus(s) {
    const warna = { Dipinjam: "primary", Terlambat: "danger", Dikembalikan: "success" };
    return `<span class="badge bg-${warna[s]}">${s}</span>`;
}
function dendaBelumLunas(anggotaId) {
    return DB.pinjam.filter(p => p.anggotaId === anggotaId && !p.lunas && hitungDenda(p) > 0)
        .reduce((total, p) => total + hitungDenda(p), 0);
}
