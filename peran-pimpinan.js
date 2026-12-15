"use strict";
/* PORTAL PIMPINAN SI-PAWAD: pemantauan pelamar, kuota Panwascam/PKD, dan kekosongan. NIK tidak ditampilkan. */
TABS.pimpinan = [['pelamar','Pelamar'],['kosong','Kekosongan'],['kuota','Pengaturan Kuota']];

const LABEL_KUOTA = {panwascam:'Panwaslu Kecamatan', panwasdesa:'Panwaslu Desa/Kelurahan'};

V.pelamar = async () => {
  const r = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', S.k).order('nama'));
  const rows = r.map(x => '<div class="item"><b>' + esc(x.nama) + '</b> <span class="chip">' + esc(x.pendidikan + (x.jurusan ? ' ' + x.jurusan : '')) + '</span><span class="chip">' + esc(x.status) + '</span>' +
    (x.agama ? '<div class="meta">Agama: ' + esc(x.agama) + '</div>' : '') +
    '<div class="meta">' + esc(wil(x)) + '</div>' +
    (pengStr(x) ? '<div class="meta">Pengalaman kepemiluan: ' + esc(pengStr(x)) + '</div>' : '') + '</div>').join('');
  return card('<h2>Daftar pelamar</h2>' + katSel(Object.keys(KAT)) +
    '<p class="meta">' + r.length + ' pelamar. NIK tidak ditampilkan.</p>' +
    '<p><button class="btn" data-act="pdfPimpinan" data-kategori="' + esc(S.k) + '">Unduh PDF ' + esc(KAT[S.k]) + '</button></p>' +
    (rows || '<p class="meta">Belum ada pelamar pada kategori ini.</p>'));
};

V.kuota = async () => {
  const [kec, desa, qk, qd] = await Promise.all([
    ok(sb.from('kecamatan').select('id,nama').order('id')),
    ok(sb.from('desa').select('id,nama,kecamatan_id').order('kecamatan_id').order('nama')),
    ok(sb.from('kuota_panwascam').select('kecamatan_id,kuota')),
    ok(sb.from('kuota_panwasdesa').select('desa_id,kuota'))
  ]);

  // Panwascam memakai satu angka umum. Jika data lama berbeda antar-kecamatan,
  // tampilkan kosong dan minta Pimpinan menetapkan satu angka untuk menyeragamkan.
  const nilaiK = [...new Set(qk.map(x => Number(x.kuota)))];
  const seragam = qk.length === kec.length && nilaiK.length === 1;
  const kuotaUmum = seragam ? String(nilaiK[0]) : '';
  const mapD = new Map(qd.map(x => [String(x.desa_id), x.kuota]));
  const namaK = new Map(kec.map(x => [String(x.id), x.nama]));

  const barisD = desa.map(x => '<div class="item"><b>' + esc(x.nama) + '</b><div class="meta">Kecamatan ' + esc(namaK.get(String(x.kecamatan_id)) || '-') + '</div><div class="field"><label>Kuota Panwaslu Desa/Kelurahan</label><input type="number" min="0" step="1" inputmode="numeric" placeholder="Belum diatur" value="' + (mapD.has(String(x.id)) ? esc(mapD.get(String(x.id))) : '') + '" data-kuota="panwasdesa" data-id="' + x.id + '"><span class="meta">Tekan Enter untuk menyimpan. Angka 0 diperbolehkan.</span></div></div>').join('');

  return card('<h2>Pengaturan Kuota</h2>' +
    '<h3>Panwaslu Kecamatan</h3>' +
    '<p class="meta">Satu angka berlaku sama untuk seluruh ' + kec.length + ' kecamatan. Cukup isi sekali; sistem menerapkan angka tersebut ke semua kecamatan.</p>' +
    '<div class="field"><label for="kuota-panwascam-global">Kuota per kecamatan</label><input id="kuota-panwascam-global" type="number" min="0" step="1" inputmode="numeric" placeholder="' + (qk.length ? 'Nilai belum seragam — tetapkan angka' : 'Belum diatur') + '" value="' + esc(kuotaUmum) + '" data-kuota="panwascam-global"><span class="meta">Tekan Enter untuk menyimpan dan menerapkan angka yang sama ke seluruh kecamatan. Angka 0 diperbolehkan.</span></div>' +
    '<h3>Panwaslu Desa/Kelurahan (PKD)</h3>' +
    '<p class="meta">Kuota ditetapkan tersendiri untuk setiap desa/kelurahan. Angka dapat disesuaikan kapan saja.</p>' +
    (barisD || '<p class="meta">Data desa tidak tersedia.</p>') +
    '<p class="meta">Kuota PTPS tetap dikelola Admin Kabupaten. Angka kebutuhan dapat disesuaikan melalui pengaturan TPS yang tersedia di portal Admin Kabupaten.</p>');
};

CH.k = el => { S.k = el.value; tampil(); };

/* Kekosongan: kuota NULL berarti belum diatur, bukan nol. */
V.kosong = async () => {
  const r = await ok(sb.from('kekosongan_pelamar').select().eq('kategori', S.k));
  let q = 0, t = 0, belum = 0;
  const kurang = [];
  r.forEach(x => {
    if (x.kuota == null) { belum++; return; }
    q += Number(x.kuota);
    t += Math.min(Number(x.terisi || 0), Number(x.kuota));
    if (Number(x.terisi || 0) < Number(x.kuota)) kurang.push(x);
  });
  const kebutuhan = {panwascam:'sesuai kuota per kecamatan', panwasdesa:'sesuai kuota per desa/kelurahan', ptps:'1 orang per TPS'}[S.k];
  const angka = (n, label) => '<div class="stat"><b>' + n + '</b><span>' + label + '</span></div>';
  return card('<h2>Potensi kekosongan pelamar</h2>' + katSel(Object.keys(KAT)) +
    '<p class="meta">Kebutuhan: ' + kebutuhan + '. Pelamar berstatus Ditolak tidak dihitung. Wilayah yang kuotanya belum diatur tidak dihitung sebagai kuota nol.</p>' +
    '<div class="stats">' + angka(q, 'Total kuota diatur') + angka(t, 'Pelamar terhitung') + angka(q - t, 'Potensi kosong') + angka(belum, 'Wilayah belum diatur') + '</div>') +
    card(kurang.length ? kurang.map(x => '<div class="item">' + esc([x.desa, x.kecamatan, x.no_tps ? 'TPS ' + x.no_tps : null].filter(Boolean).join(', ')) + ' <span class="chip">' + Number(x.terisi || 0) + ' dari ' + Number(x.kuota) + '</span></div>').join('') : '<p class="okc">Tidak ada kekurangan pada wilayah yang kuotanya sudah diatur.</p>');
};

async function simpanKuota(el) {
  const raw = String(el.value).trim();
  if (raw === '') { toast('Isi angka kuota terlebih dahulu. Kolom kosong tidak mengubah data.'); return; }
  if (!/^\d+$/.test(raw)) { toast('Kuota harus berupa bilangan bulat 0 atau lebih.'); el.focus(); return; }
  const n = Number(raw);
  if (!Number.isSafeInteger(n)) { toast('Angka kuota tidak valid.'); return; }
  const jenis = el.dataset.kuota;
  el.disabled = true;
  try {
    if (jenis === 'panwascam-global') {
      // Satu operasi upsert menerapkan kuota umum ke seluruh kecamatan.
      const kec = await ok(sb.from('kecamatan').select('id'));
      if (!kec.length) { toast('Data kecamatan tidak tersedia.'); return; }
      const rows = kec.map(x => ({kecamatan_id: x.id, kuota: n, updated_at: new Date().toISOString()}));
      await ok(sb.from('kuota_panwascam').upsert(rows, {onConflict: 'kecamatan_id'}));
      toast('Kuota Panwascam ' + n + ' berhasil diterapkan ke seluruh ' + kec.length + ' kecamatan.');
      return;
    }
    const id = Number(el.dataset.id);
    if (jenis !== 'panwasdesa' || !Number.isInteger(id)) { toast('Data kuota tidak valid.'); return; }
    await ok(sb.from('kuota_panwasdesa').upsert({desa_id: id, kuota: n, updated_at: new Date().toISOString()}, {onConflict: 'desa_id'}));
    toast('Kuota PKD berhasil disimpan: ' + n + '.');
  } finally { el.disabled = false; }
}

document.addEventListener('keydown', e => {
  const el = e.target;
  if (e.key === 'Enter' && el && el.matches && el.matches('input[data-kuota]')) {
    e.preventDefault();
    simpanKuota(el).catch(err => toast(galat(err)));
  }
});

A.pdfPimpinan = async el => {
  const kategori = el && el.dataset.kategori;
  if (!KAT[kategori]) { toast('Kategori PDF tidak valid.'); return; }
  const w = window.open('', '_blank');
  if (!w) { toast('Izinkan pop-up untuk mengunduh PDF.'); return; }
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Daftar Pelamar</title><style>body{font:12px Arial,sans-serif;color:#111;margin:24px}h2,p{text-align:center;margin:4px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #555;padding:6px;text-align:left;vertical-align:top}th{background:#eee}.meta{font-size:11px;margin-top:6px}@media print{button{display:none}}</style></head><body><h2>BAWASLU KABUPATEN MALAKA</h2><p>DAFTAR PELAMAR ' + esc(KAT[kategori].toUpperCase()) + '</p><p class="meta">Dicetak: ' + esc(new Date().toLocaleString('id-ID')) + '</p><div id="isi">Menyiapkan data...</div></body></html>');
  w.document.close();
  try {
    const data = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', kategori).order('nama'));
    const body = data.map((x,i) => '<tr><td>' + (i+1) + '</td><td>' + esc(x.nama) + '</td><td>' + esc(x.pendidikan + (x.jurusan ? ' / ' + x.jurusan : '')) + '</td><td>' + esc(x.agama || '-') + '</td><td>' + esc(pengStr(x) || '-') + '</td><td>' + esc(wil(x)) + '</td><td>' + esc(x.status || '-') + '</td></tr>').join('');
    const target = w.document.getElementById('isi');
    if (target) target.innerHTML = '<table><thead><tr><th>No.</th><th>Nama</th><th>Pendidikan</th><th>Agama</th><th>Pengalaman Kepemiluan</th><th>Wilayah</th><th>Status</th></tr></thead><tbody>' + (body || '<tr><td colspan="7">Belum ada pelamar.</td></tr>') + '</tbody></table>';
    w.focus();
    w.print();
  } catch (err) {
    w.close();
    throw err;
  }
};
