// ===== Halaman Pengguna: pencarian, status pinjam, riwayat =====
const MAKS_PINJAM = 3;

function anggotaAktif() { return +$("anggota").value; }

function isiPilihan() {
    $("anggota").innerHTML = DB.anggota.map(a => `<option value="${a.id}">Masuk sebagai: ${esc(a.nama)}</option>`).join("");
    const kategori = [...new Set(DB.buku.map(b => b.kategori))];
    $("kategori").innerHTML = '<option value="">Semua Kategori</option>' +
        kategori.map(k => `<option>${esc(k)}</option>`).join("");
}

function notif(pesan, jenis) {
    $("notif").innerHTML = `<div class="alert alert-${jenis} alert-dismissible fade show">${pesan}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
}

function tampilKatalog() {
    const kata = $("cari").value.toLowerCase();
    const kat = $("kategori").value;
    const hasil = DB.buku.filter(b =>
        (b.judul + " " + b.penulis).toLowerCase().includes(kata) && (!kat || b.kategori === kat));
    $("katalog").innerHTML = hasil.length ? hasil.map(b => {
        const sisa = stokTersedia(b);
        const status = sisa > 0
            ? `<span class="badge bg-success">Tersedia (${sisa})</span>`
            : '<span class="badge bg-secondary">Sedang Dipinjam</span>';
        return `<tr><td><strong>${esc(b.judul)}</strong></td><td>${esc(b.penulis)}</td>
            <td>${esc(b.kategori)}</td><td>${status}</td>
            <td><button class="btn btn-sm btn-emas" ${sisa > 0 ? "" : "disabled"}
                onclick="pinjamBuku(${b.id})">Pinjam</button></td></tr>`;
    }).join("") : '<tr><td colspan="5" class="text-center text-muted">Buku tidak ditemukan</td></tr>';
}

function pinjamBuku(bukuId) {
    const id = anggotaAktif();
    const aktif = DB.pinjam.filter(p => p.anggotaId === id && !p.tglKembali);
    if (dendaBelumLunas(id) > 0) return notif("Lunasi denda " + rupiah(dendaBelumLunas(id)) + " terlebih dahulu.", "danger");
    if (aktif.length >= MAKS_PINJAM) return notif("Batas peminjaman " + MAKS_PINJAM + " buku tercapai.", "warning");
    if (aktif.some(p => p.bukuId === bukuId)) return notif("Anda sudah meminjam buku ini.", "warning");
    DB.pinjam.push({
        id: idBaru(DB.pinjam), bukuId, anggotaId: id, tglPinjam: hariIni(),
        jatuhTempo: tambahHari(hariIni(), DB.setting.lama), tglKembali: null, denda: 0, lunas: false
    });
    simpan("pinjam");
    notif(`Berhasil meminjam "${esc(judulBuku(bukuId))}". Kembalikan sebelum ${tambahHari(hariIni(), DB.setting.lama)}.`, "success");
    tampilSemua();
}

function tampilRiwayat() {
    const id = anggotaAktif();
    const data = DB.pinjam.filter(p => p.anggotaId === id).sort((a, b) => b.id - a.id);
    $("riwayat").innerHTML = data.length ? data.map(p => {
        const denda = hitungDenda(p);
        return `<tr><td>${esc(judulBuku(p.bukuId))}</td><td>${p.tglPinjam}</td><td>${p.jatuhTempo}</td>
            <td>${p.tglKembali || "-"}</td><td>${badgeStatus(statusPinjam(p))}</td>
            <td>${denda ? rupiah(denda) + (p.lunas ? " (Lunas)" : "") : "-"}</td></tr>`;
    }).join("") : '<tr><td colspan="6" class="text-center text-muted">Belum ada riwayat peminjaman</td></tr>';
    const total = dendaBelumLunas(id);
    $("infoDenda").className = "alert " + (total ? "alert-danger" : "alert-success");
    $("infoDenda").textContent = total ? "Denda belum lunas: " + rupiah(total) + " (bayar di petugas)" : "Tidak ada denda. Terima kasih!";
}

function tampilSemua() { tampilKatalog(); tampilRiwayat(); }

isiPilihan();
tampilSemua();
