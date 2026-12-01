// ===== Halaman Admin: buku, anggota, laporan pinjam, denda =====
function renderStatistik() {
    const aktif = DB.pinjam.filter(p => !p.tglKembali).length;
    const denda = DB.pinjam.filter(p => !p.lunas).reduce((t, p) => t + hitungDenda(p), 0);
    const kartu = [["Judul Buku", DB.buku.length], ["Anggota", DB.anggota.length],
        ["Sedang Dipinjam", aktif], ["Denda Belum Lunas", rupiah(denda)]];
    $("statistik").innerHTML = kartu.map(k => `<div class="col-6 col-md-3">
        <div class="card card-stat p-3"><small class="text-muted">${k[0]}</small><h3>${k[1]}</h3></div></div>`).join("");
}

// ---------- Manajemen Buku ----------
function renderBuku() {
    $("tabelBuku").innerHTML = DB.buku.map(b => `<tr><td>${esc(b.judul)}</td><td>${esc(b.penulis)}</td>
        <td>${esc(b.kategori)}</td><td>${stokTersedia(b)} / ${b.stok}</td>
        <td><button class="btn btn-sm btn-warning" onclick="editBuku(${b.id})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="hapusBuku(${b.id})">Hapus</button></td></tr>`).join("");
}
$("formBuku").addEventListener("submit", e => {
    e.preventDefault();
    const data = { judul: $("bJudul").value.trim(), penulis: $("bPenulis").value.trim(),
        kategori: $("bKategori").value.trim(), stok: +$("bStok").value };
    const id = +$("bId").value;
    if (id) Object.assign(DB.buku.find(b => b.id === id), data);
    else DB.buku.push({ id: idBaru(DB.buku), ...data });
    simpan("buku"); e.target.reset(); $("bId").value = ""; renderSemua();
});
function editBuku(id) {
    const b = DB.buku.find(x => x.id === id);
    $("bId").value = b.id; $("bJudul").value = b.judul; $("bPenulis").value = b.penulis;
    $("bKategori").value = b.kategori; $("bStok").value = b.stok;
}
function hapusBuku(id) {
    if (DB.pinjam.some(p => p.bukuId === id && !p.tglKembali)) return alert("Buku masih dipinjam, tidak bisa dihapus.");
    if (!confirm("Hapus buku ini?")) return;
    DB.buku = DB.buku.filter(b => b.id !== id); simpan("buku"); renderSemua();
}

// ---------- Manajemen Anggota ----------
function renderAnggota() {
    $("tabelAnggota").innerHTML = DB.anggota.map(a => `<tr><td>${esc(a.nama)}</td><td>${esc(a.nim)}</td>
        <td>${esc(a.email)}</td>
        <td><button class="btn btn-sm btn-warning" onclick="editAnggota(${a.id})">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="hapusAnggota(${a.id})">Hapus</button></td></tr>`).join("");
}
$("formAnggota").addEventListener("submit", e => {
    e.preventDefault();
    const data = { nama: $("aNama").value.trim(), nim: $("aNim").value.trim(), email: $("aEmail").value.trim() };
    const id = +$("aId").value;
    if (id) Object.assign(DB.anggota.find(a => a.id === id), data);
    else DB.anggota.push({ id: idBaru(DB.anggota), ...data });
    simpan("anggota"); e.target.reset(); $("aId").value = ""; renderSemua();
});
function editAnggota(id) {
    const a = DB.anggota.find(x => x.id === id);
    $("aId").value = a.id; $("aNama").value = a.nama; $("aNim").value = a.nim; $("aEmail").value = a.email;
}
function hapusAnggota(id) {
    if (DB.pinjam.some(p => p.anggotaId === id && !p.tglKembali)) return alert("Anggota masih memiliki pinjaman aktif.");
    if (!confirm("Hapus anggota ini?")) return;
    DB.anggota = DB.anggota.filter(a => a.id !== id); simpan("anggota"); renderSemua();
}

// ---------- Laporan Peminjaman ----------
function renderLaporan() {
    const f = $("filterStatus").value;
    const data = DB.pinjam.filter(p => !f || statusPinjam(p) === f).sort((a, b) => b.id - a.id);
    $("tabelLaporan").innerHTML = data.length ? data.map(p => `<tr><td>${esc(namaAnggota(p.anggotaId))}</td>
        <td>${esc(judulBuku(p.bukuId))}</td><td>${p.tglPinjam}</td><td>${p.jatuhTempo}</td>
        <td>${p.tglKembali || "-"}</td><td>${badgeStatus(statusPinjam(p))}</td>
        <td>${p.tglKembali ? "" : `<button class="btn btn-sm btn-success" onclick="kembalikan(${p.id})">Kembalikan</button>`}</td></tr>`).join("")
        : '<tr><td colspan="7" class="text-center text-muted">Tidak ada data</td></tr>';
}
function kembalikan(id) {
    const p = DB.pinjam.find(x => x.id === id);
    p.denda = hitungDenda(p);          // kunci nilai denda saat buku dikembalikan
    p.tglKembali = hariIni();
    p.lunas = p.denda === 0;
    simpan("pinjam"); renderSemua();
}

// ---------- Manajemen Denda ----------
function renderDenda() {
    $("sTarif").value = DB.setting.tarif; $("sLama").value = DB.setting.lama;
    const data = DB.pinjam.filter(p => hitungDenda(p) > 0);
    $("tabelDenda").innerHTML = data.length ? data.map(p => `<tr><td>${esc(namaAnggota(p.anggotaId))}</td>
        <td>${esc(judulBuku(p.bukuId))}</td><td>${hitungDenda(p) / (DB.setting.tarif || 1) | 0}</td>
        <td>${rupiah(hitungDenda(p))}</td>
        <td>${p.lunas ? '<span class="badge bg-success">Lunas</span>' : '<span class="badge bg-danger">Belum Lunas</span>'}</td>
        <td>${p.lunas ? "" : `<button class="btn btn-sm btn-emas" onclick="lunasi(${p.id})">Tandai Lunas</button>`}</td></tr>`).join("")
        : '<tr><td colspan="6" class="text-center text-muted">Tidak ada denda</td></tr>';
}
$("formSetting").addEventListener("submit", e => {
    e.preventDefault();
    DB.setting = { tarif: +$("sTarif").value, lama: +$("sLama").value };
    simpan("setting"); renderSemua();
});
function lunasi(id) {
    const p = DB.pinjam.find(x => x.id === id);
    if (!p.tglKembali) return alert("Buku belum dikembalikan. Proses pengembalian dahulu di tab Laporan.");
    p.lunas = true; simpan("pinjam"); renderSemua();
}

function renderSemua() { renderStatistik(); renderBuku(); renderAnggota(); renderLaporan(); renderDenda(); }
renderSemua();
