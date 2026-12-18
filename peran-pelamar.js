"use strict";
/* PORTAL PELAMAR: formulir pendaftaran dan status lamaran. */
TABS.pelamar = [['daftar','Daftar'],['saya','Lamaran saya']];
const PEND = ['SMA/SMK', 'D3', 'S1', 'S2', 'S3'];
const AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Penghayat Kepercayaan'];
const F = {kategori:'', nik:'', nama:'', jk:'L', pend:'S1', peng:'Tidak', pl:[{t:'',y:''}], tl:'', tgl:'', agama:'', jurusan:'', alamat:'', kec:'', desa:'', tps:1};

function umurDari(tgl){
  if (!tgl) return '';
  const d = new Date(tgl + 'T00:00:00'), n = new Date();
  if (isNaN(d)) return '';
  let u = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) u--;
  return u;
}
async function muatDaftar(){
  C.kat = await ok(sb.from('periode_kategori').select().eq('aktif', true)) || [];
  if (!C.kec) {
    C.kec = await ok(sb.from('kecamatan').select().order('id')) || [];
    C.desa = await ok(sb.from('desa').select().order('nama')) || [];
  }
}
function pengForm(){
  const rows = F.pl.map((p, i) => '<div class="row" style="align-items:end"><div class="field" style="flex:3 1 220px"><label for="pl_t' + i + '">Pengalaman ke-' + (i + 1) + ' (jabatan dan lembaga)</label><input id="pl_t' + i + '" data-pl="' + i + '" data-pk="t" placeholder="Contoh: KPPS, Bawaslu Kab. Malaka" value="' + esc(p.t) + '"></div>' +
    '<div class="field" style="flex:1 1 110px"><label for="pl_y' + i + '">Tahun</label><input id="pl_y' + i + '" type="number" min="1990" max="2100" data-pl="' + i + '" data-pk="y" value="' + esc(p.y) + '"></div>' +
    '<div class="field" style="flex:0 0 auto"><button class="btn alt sm" type="button" data-act="hapusPeng" data-i="' + i + '">Hapus</button></div></div>').join('');
  return '<div class="card" style="background:var(--bg)">' + rows + (F.pl.length < 10 ? '<button class="btn alt sm" type="button" data-act="tambahPeng">+ Tambah pengalaman</button>' : '') + '<span class="meta"> ' + F.pl.length + ' dari 10 baris</span></div>';
}
function formDaftar(){
  const katList = C.kat || [];
  const kecList = C.kec || [];
  const desaList = C.desa || [];
  if (!katList.length) return card('<h2>Pendaftaran</h2><p class="meta">Belum ada pendaftaran yang dibuka.</p>');
  if (!katList.some(k => k.kategori === F.kategori)) F.kategori = katList[0].kategori;
  if (!F.kec && kecList.length) F.kec = kecList[0].id;
  if (PEND.indexOf(F.pend) < 0) F.pend = 'S1';
  const dk = desaList.filter(d => d.kecamatan_id == F.kec);
  if (F.kategori !== 'panwascam' && dk.length && !dk.some(d => d.id == F.desa)) F.desa = dk[0].id;
  const d = desaList.find(x => x.id == F.desa), nt = d ? d.jumlah_tps : 1;
  if (!(F.tps >= 1 && F.tps <= nt)) F.tps = 1;
  const tp = []; for (let i = 1; i <= nt; i++) tp.push([i, 'TPS ' + i]);
  const u = umurDari(F.tgl), hariIni = new Date().toISOString().slice(0, 10);
  const umurTeks = (u !== '' && u >= 0 && u < 120) ? u + ' tahun' : '';
  return card('<h2>Pendaftaran pengawas</h2>' +
    '<div class="field"><label for="f_kategori">Kategori yang dilamar</label><select id="f_kategori" data-f="kategori" data-rr="1">' + opts(katList.map(k => [k.kategori, KAT[k.kategori] + ' (periode ' + k.tahun + ')']), F.kategori) + '</select></div>' +
    '<div class="row"><div class="field"><label for="f_nik">NIK (16 digit)</label><input id="f_nik" data-f="nik" inputmode="numeric" maxlength="16" value="' + esc(F.nik) + '"></div>' +
    '<div class="field"><label for="f_nama">Nama lengkap</label><input id="f_nama" data-f="nama" value="' + esc(F.nama) + '"></div></div>' +
    '<div class="row"><div class="field"><label for="f_tl">Tempat lahir</label><input id="f_tl" data-f="tl" value="' + esc(F.tl) + '"></div>' +
    '<div class="field"><label for="f_tgl">Tanggal lahir</label><input id="f_tgl" type="date" data-f="tgl" data-rr="1" min="1940-01-01" max="' + hariIni + '" value="' + esc(F.tgl) + '"></div>' +
    '<div class="field"><label for="f_umur">Umur saat mendaftar (otomatis)</label><input id="f_umur" readonly tabindex="-1" placeholder="Terisi setelah tanggal lahir diisi" value="' + esc(umurTeks) + '"></div></div>' +
    '<div class="row"><div class="field"><label for="f_jk">Jenis kelamin</label><select id="f_jk" data-f="jk">' + opts([['L','Laki-laki'],['P','Perempuan']], F.jk) + '</select></div>' +
    '<div class="field"><label for="f_agama">Agama</label><select id="f_agama" data-f="agama"><option value="">Pilih agama</option>' + opts(AGAMA, F.agama) + '</select></div></div>' +
    '<div class="row"><div class="field"><label for="f_pend">Pendidikan terakhir (minimal SMA)</label><select id="f_pend" data-f="pend">' + opts(PEND, F.pend) + '</select></div>' +
    '<div class="field"><label for="f_jur">Jurusan</label><input id="f_jur" data-f="jurusan" placeholder="Contoh: IPS, Hukum, Administrasi Negara" value="' + esc(F.jurusan) + '"></div></div>' +
    '<div class="field"><label for="f_peng">Pernah menjadi penyelenggara pemilu?</label><select id="f_peng" data-f="peng" data-rr="1">' + opts(['Tidak','Ya'], F.peng) + '</select></div>' +
    (F.peng === 'Ya' ? pengForm() : '') +
    '<div class="field"><label for="f_alamat">Alamat domisili (dusun/RT/RW/jalan)</label><input id="f_alamat" data-f="alamat" value="' + esc(F.alamat) + '"></div>' +
    '<div class="row"><div class="field"><label for="f_kec">' + (F.kategori === 'panwascam' ? 'Kecamatan domisili (tempat mendaftar)' : 'Kecamatan domisili') + '</label><select id="f_kec" data-f="kec" data-rr="1">' + opts(kecList.map(k => [k.id, k.nama]), F.kec) + '</select></div>' +
    (F.kategori !== 'panwascam' ? '<div class="field"><label for="f_desa">Kelurahan/Desa domisili (tempat mendaftar)</label><select id="f_desa" data-f="desa" data-rr="1">' + opts(dk.map(x => [x.id, x.nama]), F.desa) + '</select></div>' : '') +
    (F.kategori === 'ptps' ? '<div class="field"><label for="f_tps">Nomor TPS yang dilamar</label><select id="f_tps" data-f="tps">' + opts(tp, F.tps) + '</select></div>' : '') + '</div>' +
    '<button class="btn" data-act="kirimDaftar">Kirim pendaftaran</button>');
}
V.daftar = async () => { await muatDaftar(); return formDaftar(); };
V.saya = async () => {
  const r = await ok(sb.from('pelamar').select('*, desa(nama), kecamatan(nama)').order('created_at', {ascending:false}));
  return card('<h2>Lamaran saya</h2>' + (r.length ? r.map(x => {
    const infoPerb = (x.status === 'Perbaikan' && x.catatan_perbaikan)
      ? '<div style="margin-top:10px;padding:10px 12px;background:#fff7ed;border:1.5px solid #ea580c;border-left:5px solid #ea580c;border-radius:8px;color:#7c2d12;font-size:0.9rem;line-height:1.5">' +
        '<strong style="display:block;color:#c2410c;margin-bottom:4px">⚠ PERHATIAN — BERKAS PERLU DIPERBAIKI / DILENGKAPI:</strong>' +
        '<div style="white-space:pre-line">' + esc(x.catatan_perbaikan) + '</div>' +
        '<div style="margin-top:6px;font-size:0.82rem;font-weight:700">Segera bawa kelengkapan berkas fisik tersebut ke Sekretariat Panitia sebelum batas akhir masa pendaftaran berakhir.</div></div>'
      : '';
    return '<div class="item"><b>' + KAT[x.kategori] + '</b> &middot; periode ' + x.periode +
      '<div class="meta">' + esc(wil(x)) + '</div>' +
      (pengStr(x) ? '<div class="meta">Pengalaman: ' + esc(pengStr(x)) + '</div>' : '') +
      '<span class="chip">' + esc(x.status) + '</span>' + infoPerb + '</div>';
  }).join('') : '<p class="meta">Belum ada lamaran.</p>'));
};

A.kirimDaftar = async () => {
  const nik = String(F.nik || '').replace(/\D/g, '');
  if (nik.length !== 16 || !String(F.nama || '').trim()) { toast('Isi NIK (16 digit) dan nama lengkap.'); return; }
  if (!F.tl.trim()) { toast('Isi tempat lahir.'); return; }
  const u = umurDari(F.tgl);
  if (u === '' || u < 17 || u > 80) { toast('Isi tanggal lahir dengan benar.'); return; }
  if (!F.agama) { toast('Pilih agama.'); return; }
  if (!F.jurusan.trim()) { toast('Isi jurusan pendidikan.'); return; }
  if (!F.alamat.trim()) { toast('Isi alamat domisili.'); return; }
  const pl = F.peng === 'Ya' ? F.pl.filter(p => p.t.trim() || p.y) : [];
  for (const p of pl) {
    const y = parseInt(p.y, 10);
    if (!p.t.trim() || !(y >= 1990 && y <= 2100)) { toast('Lengkapi pengalaman: isi jabatan/lembaga dan tahun (1990 sampai 2100) pada setiap baris, atau hapus barisnya.'); return; }
  }
  if (F.peng === 'Ya' && !pl.length) { toast('Isi minimal satu pengalaman, atau ubah pilihan menjadi Tidak.'); return; }
  const pengalaman_list = pl.map(p => ({pengalaman: p.t.trim(), tahun: parseInt(p.y, 10)}));
  const kt = (C.kat || []).find(k => k.kategori === F.kategori);
  await ok(sb.from('pelamar').insert({
    nik, nama: F.nama.trim(), jenis_kelamin: F.jk, pendidikan: F.pend, jurusan: F.jurusan.trim(),
    tempat_lahir: F.tl.trim(), tanggal_lahir: F.tgl, agama: F.agama, alamat: F.alamat.trim(),
    pengalaman_pemilu: pengalaman_list.length > 0, pengalaman_list,
    kategori: F.kategori, periode: kt.tahun, kecamatan_id: +F.kec,
    desa_id: F.kategori === 'panwascam' ? null : +F.desa, no_tps: F.kategori === 'ptps' ? +F.tps : null
  }));
  F.nik = ''; F.nama = ''; F.peng = 'Tidak'; F.pl = [{t:'',y:''}];
  F.tl = ''; F.tgl = ''; F.agama = ''; F.jurusan = ''; F.alamat = '';
  toast('Pendaftaran terkirim. Pantau statusnya di tab "Lamaran saya".');
  S.tab = 'saya'; tampil();
};
A.tambahPeng = async () => { if (F.pl.length < 10) F.pl.push({t:'',y:''}); $('main').innerHTML = formDaftar(); };
A.hapusPeng = async el => { F.pl.splice(+el.dataset.i, 1); if (!F.pl.length) F.pl.push({t:'',y:''}); $('main').innerHTML = formDaftar(); };

document.addEventListener('input', e => {
  const d = e.target.dataset || {};
  if (d.f) F[d.f] = e.target.value;
  else if (d.pl !== undefined && F.pl[+d.pl]) F.pl[+d.pl][d.pk] = e.target.value;
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.rr && S.tab === 'daftar') $('main').innerHTML = formDaftar();
});

/* ===== KOTAK PENGUMUMAN RESMI DI SISI KANAN FORMULIR PELAMAR ===== */
(function(){
  const tampilkanPengumuman = () => {
    const main = document.getElementById('main');
    const formCard = main && main.querySelector('.card');
    if (!formCard || !document.getElementById('f_kategori') || document.getElementById('box_pengumuman_pelamar')) return;

    main.style.display = 'grid';
    main.style.gridTemplateColumns = window.innerWidth > 960 ? 'minmax(0, 1.65fr) minmax(320px, 1fr)' : '1fr';
    main.style.gap = '22px';
    main.style.alignItems = 'start';

    formCard.style.maxWidth = 'none';
    formCard.style.marginBottom = '0';

    const infoCard = document.createElement('div');
    infoCard.id = 'box_pengumuman_pelamar';
    infoCard.className = 'card';
    infoCard.style.margin = '0';
    infoCard.style.position = window.innerWidth > 960 ? 'sticky' : 'static';
    infoCard.style.top = '88px';
    infoCard.style.background = 'linear-gradient(180deg, #fffbeb 0%, #ffffff 100%)';
    infoCard.style.border = '2px solid #f59e0b';
    infoCard.style.borderTop = '6px solid #0d254c';
    infoCard.style.boxShadow = '0 10px 25px rgba(13, 37, 76, 0.1)';

    infoCard.innerHTML = '<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;padding-bottom:12px;border-bottom:2px dashed #fcd34d;">' +
      '<div style="width:44px;height:44px;border-radius:12px;background:#0d254c;color:#fbbf24;display:flex;align-items:center;justify-content:center;font-size:1.4rem;font-weight:900;flex:none;">!</div>' +
      '<div><div style="font-size:0.78rem;font-weight:800;letter-spacing:0.06em;color:#b45309;text-transform:uppercase;">Perhatian Calon Pengawas</div>' +
      '<h2 style="margin:0;font-size:1.35rem !important;color:#0d254c !important;line-height:1.2;">PENGUMUMAN PENTING</h2></div></div>' +
      '<div style="font-size:1.08rem;line-height:1.65;color:#1e293b;font-weight:500;">' +
      '<p style="margin:0 0 14px;">Setelah Anda selesai mengisi dan mengirim formulir pendaftaran ini, Anda <strong style="color:#b91c1c;background:#fee2e2;padding:2px 6px;border-radius:6px;">WAJIB MEMBAWA BERKAS FISIK</strong> ke Sekretariat Panitia Penerimaan untuk dilakukan proses verifikasi dokumen.</p>' +
      '<p style="margin:0 0 16px;">Anda dapat memantau status penerimaan berkas dan perkembangan tahapan pendaftaran secara berkala melalui menu <strong style="color:#0d254c;text-decoration:underline;">Lamaran saya</strong> di sebelah kiri.</p></div>' +
      '<div style="background:#0d254c;color:#fff;padding:12px 14px;border-radius:10px;font-size:0.88rem;line-height:1.45;">' +
      '<strong style="color:#fbbf24;display:block;margin-bottom:2px;">Berlaku untuk Seluruh Kategori:</strong>Panwaslu Kecamatan, Panwaslu Kelurahan/Desa (PKD), dan Pengawas TPS.</div>';

    main.appendChild(infoCard);
  };

  const mainEl = document.getElementById('main');
  if (mainEl) {
    new MutationObserver(tampilkanPengumuman).observe(mainEl, { childList: true });
    tampilkanPengumuman();
  }
  window.addEventListener('resize', () => {
    const main = document.getElementById('main');
    const box = document.getElementById('box_pengumuman_pelamar');
    if (main && box) {
      main.style.gridTemplateColumns = window.innerWidth > 960 ? 'minmax(0, 1.65fr) minmax(320px, 1fr)' : '1fr';
      box.style.position = window.innerWidth > 960 ? 'sticky' : 'static';
    }
  });
})();


/* ===== FITUR CETAK TANDA BUKTI PENDAFTARAN 2 BAGIAN + CEKLIST LAMPIRAN VI BAWASLU ===== */
(function(){
  window._dataLamaranSaya = [];

  const pasangTombolBukti = async () => {
    const main = document.getElementById('main');
    if (!main || S.tab !== 'saya' || main.dataset.buktiReady === '1') return;
    const items = main.querySelectorAll('.item');
    if (!items.length) return;

    main.dataset.buktiReady = '1';
    const rows = await ok(sb.from('pelamar').select('*, desa(nama), kecamatan(nama)').order('created_at', {ascending:false}));
    window._dataLamaranSaya = rows || [];

    items.forEach((it, idx) => {
      if (!window._dataLamaranSaya[idx] || it.querySelector('.btn-bukti-daftar')) return;
      const wrap = document.createElement('div');
      wrap.style.cssText = 'margin-top:10px;padding-top:8px;border-top:1px dashed #cbd5e1;display:flex;gap:8px;flex-wrap:wrap;';
      wrap.innerHTML = `<button type="button" class="btn sm btn-bukti-daftar" onclick="cetakBuktiDaftar(${idx})">Cetak Tanda Bukti & Ceklist Berkas (PDF)</button>`;
      it.appendChild(wrap);
    });
  };

  window.cetakBuktiDaftar = idx => {
    const x = (window._dataLamaranSaya || [])[idx];
    if (!x) { toast('Data lamaran tidak ditemukan.'); return; }

    const w = window.open('', '_blank');
    if (!w) { toast('Izinkan pop-up pada browser untuk mencetak bukti pendaftaran.'); return; }

    const logoSrc = document.getElementById('logoKop') ? document.getElementById('logoKop').src : new URL('logo-bawaslu.png', location.href).href;
    const noReg = `REG-${x.periode}-${String(x.kategori || '').toUpperCase()}-${String(x.id || '').slice(0, 6).toUpperCase()}`;
    const ttl = [x.tempat_lahir, tglID(x.tanggal_lahir)].filter(Boolean).join(', ');
    const tglDaftar = x.created_at ? new Date(x.created_at).toLocaleString('id-ID', {day:'numeric', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit'}) + ' WITA' : '-';
    const tglCetak = new Date().toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'});
    const wilayahDaftar = [
      x.no_tps ? 'TPS ' + x.no_tps : null,
      nm(x.desa) ? 'Desa/Kel. ' + nm(x.desa) : null,
      nm(x.kecamatan) ? 'Kec. ' + nm(x.kecamatan) : null
    ].filter(Boolean).join(', ');

    const daftarBerkas = [
      'Surat Lamaran Pendaftaran',
      'Daftar Riwayat Hidup',
      'Fotokopi Kartu Tanda Penduduk (KTP) yang masih berlaku',
      'Pas foto warna terbaru ukuran 3 x 4 sebanyak 2 (dua) lembar',
      'Fotokopi ijazah pendidikan terakhir yang disahkan/dilegalisir oleh pejabat yang berwenang / fotokopi ijazah terakhir dengan menunjukkan ijazah asli',
      'Surat keterangan sehat dari rumah sakit pemerintah, termasuk Puskesmas',
      'Surat izin dari atasan langsung untuk mengikuti seleksi dan bekerja penuh waktu apabila terpilih bagi yang menjalani profesi lain',
      'Surat pernyataan bermeterai Rp10.000 (memuat 9 poin pernyataan sesuai ketentuan Bawaslu)'
    ];

    const barisBerkas = daftarBerkas.map((b, i) => `
      <tr>
        <td style="text-align:center;width:24px">${i + 1}</td>
        <td>${esc(b)}</td>
        <td style="text-align:center;width:36px;font-size:10.5pt">&#9744;</td>
        <td style="text-align:center;width:44px;font-size:10.5pt">&#9744;</td>
        <td style="text-align:center;width:36px;font-size:10.5pt">&#9744;</td>
        <td style="text-align:center;width:36px;font-size:10.5pt">&#9744;</td>
      </tr>`).join('');

    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Bukti Pendaftaran - ${esc(x.nama)}</title>
      <style>
        *{box-sizing:border-box}
        body{font-family:Arial,sans-serif;font-size:8.7pt;color:#111;margin:7mm 10mm;line-height:1.25}
        .kop{width:100%;border-collapse:collapse}
        .kop td{border:none;vertical-align:middle;padding:0}
        .garis-kop{border-top:2.5px solid #c62828;border-bottom:1.2px solid #c9a15a;height:2px;margin:3px 0 6px}
        .bagian-tag{font-size:7.4pt;font-weight:bold;text-transform:uppercase;color:#475569;letter-spacing:0.3px}
        .head-row{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:5px}
        .judul h2{margin:1px 0 3px;font-size:10.2pt;text-transform:uppercase}
        .noreg{display:inline-block;padding:2px 8px;border:1.5px solid #0d254c;font-weight:bold;font-size:8.5pt;background:#f8fafc}
        .kotak-foto{width:25mm;height:32mm;border:1.5px dashed #64748b;display:flex;align-items:center;justify-content:center;text-align:center;font-size:7pt;color:#64748b;padding:3px;flex:none}
        table.bio{width:100%;border-collapse:collapse;margin-bottom:5px}
        table.bio td{padding:2.5px 5px;border:1px solid #94a3b8;vertical-align:top}
        table.bio td.lbl{width:27%;background:#f1f5f9;font-weight:bold}
        .ttd-kanan{width:100%;border-collapse:collapse;margin-top:2px}
        .ttd-kanan td{border:none;padding:1px 2px;vertical-align:top}
        .potong{margin:7px 0;border-top:1.5px dashed #334155;text-align:center;position:relative;height:6px}
        .potong span{background:#fff;padding:0 8px;font-size:7.5pt;color:#334155;position:relative;top:-7px;font-weight:bold}
        table.cek{width:100%;border-collapse:collapse;margin:4px 0 5px}
        table.cek th,table.cek td{border:1px solid #475569;padding:2.5px 5px;font-size:8pt;vertical-align:middle}
        table.cek th{background:#cbd5e1;font-weight:bold;text-align:center}
        @page{size:A4 portrait;margin:6mm}
      </style></head><body>

      <!-- BAGIAN 1: ARSIP PANITIA (DATA PELAMAR) -->
      <table class="kop"><tr>
        <td style="width:54px"><img src="${logoSrc}" width="44" height="52" alt="Logo Bawaslu"></td>
        <td>
          <div style="font:bold 16pt Georgia,serif;color:#8b1a1a;letter-spacing:1.5px;line-height:1">BAWASLU</div>
          <div style="font:bold 9pt Arial,sans-serif;text-transform:uppercase;margin-top:1px">Badan Pengawas Pemilihan Umum Kabupaten Malaka</div>
          <div style="font:7.4pt Arial,sans-serif;color:#444">SIPERLU &middot; Sistem Informasi Penerimaan Pengawas Pemilu &middot; malaka.bawaslu.go.id</div>
        </td>
      </tr></table>
      <div class="garis-kop"></div>

      <div class="head-row">
        <div class="judul">
          <div class="bagian-tag">Bagian 1 &mdash; Arsip Panitia Penerimaan (Diserahkan Bersama Map Berkas Fisik)</div>
          <h2>Tanda Bukti Pendaftaran Online Calon Pengawas Pemilu</h2>
          <div class="noreg">Nomor Pendaftaran: ${esc(noReg)}</div>
        </div>
        <div class="kotak-foto">Tempel Pas Foto Warna<br>3 x 4<br>di sini</div>
      </div>

      <table class="bio">
        <tr><td class="lbl">Posisi / Periode</td><td><b>${esc(KAT[x.kategori] || x.kategori)} &mdash; Periode ${esc(x.periode)}</b></td></tr>
        <tr><td class="lbl">Wilayah Penempatan</td><td>${esc(wilayahDaftar || '-')}</td></tr>
        <tr><td class="lbl">NIK</td><td>${esc(x.nik)}</td></tr>
        <tr><td class="lbl">Nama Lengkap</td><td><b>${esc(x.nama)}</b></td></tr>
        <tr><td class="lbl">Tempat, Tgl Lahir</td><td>${esc(ttl || '-')} ${x.umur_daftar != null ? '(' + x.umur_daftar + ' tahun)' : ''}</td></tr>
        <tr><td class="lbl">Jenis Kelamin / Agama</td><td>${x.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'} / ${esc(x.agama || '-')}</td></tr>
        <tr><td class="lbl">Pendidikan Terakhir</td><td>${esc(x.pendidikan + (x.jurusan ? ' - ' + x.jurusan : ''))}</td></tr>
        <tr><td class="lbl">Alamat Domisili</td><td>${esc(x.alamat || '-')}</td></tr>
        <tr><td class="lbl">Pengalaman Pemilu</td><td>${esc(pengStr(x) || 'Tidak ada')}</td></tr>
        <tr><td class="lbl">Waktu Pendaftaran</td><td>${esc(tglDaftar)}</td></tr>
      </table>

      <table class="ttd-kanan">
        <tr>
          <td style="width:58%;font-size:7.8pt;color:#334155">
            <i>* Pelamar wajib menempelkan pas foto warna 3x4 dan menyerahkan lembar Bagian 1 ini beserta seluruh berkas fisik ke Sekretariat Panitia Penerimaan.</i>
          </td>
          <td style="width:42%;text-align:center">
            Malaka, ${esc(tglCetak)}<br>Pendaftar,<br><br><br>
            <b>( ${esc(x.nama)} )</b>
          </td>
        </tr>
      </table>

      <!-- BATAS GARIS GUNTING -->
      <div class="potong"><span>&#9986; &nbsp; GUNTING DI SINI (BAGIAN BAWAH DIBAWA KEMBALI OLEH PENDAFTAR) &nbsp; &#9986;</span></div>

      <!-- BAGIAN 2: DAFTAR CEKLIST PEMERIKSAAN KELENGKAPAN BERKAS (LAMPIRAN VI) -->
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
        <div>
          <div class="bagian-tag">Bagian 2 &mdash; Tanda Terima Berkas (Pegangan Pendaftar &middot; Lampiran VI)</div>
          <div style="font-weight:bold;font-size:9.4pt;color:#0d254c">DAFTAR CEKLIST PEMERIKSAAN KELENGKAPAN BERKAS</div>
        </div>
        <div class="noreg">${esc(noReg)}</div>
      </div>

      <div style="font-size:8.2pt;margin-bottom:4px;background:#f8fafc;padding:3px 6px;border:1px solid #cbd5e1">
        Nama: <b>${esc(x.nama)}</b> &nbsp;|&nbsp; NIK: <b>${esc(x.nik)}</b> &nbsp;|&nbsp; Posisi: <b>${esc(KAT[x.kategori] || x.kategori)}</b> (${esc(wilayahDaftar || '-')})
      </div>

      <table class="cek">
        <thead>
          <tr>
            <th rowspan="2">No</th>
            <th rowspan="2">Dokumen</th>
            <th colspan="2">Kelengkapan</th>
            <th colspan="2">Memenuhi Syarat / Tidak</th>
          </tr>
          <tr>
            <th>Ada</th>
            <th>Tidak ada</th>
            <th>MS</th>
            <th>TMS</th>
          </tr>
        </thead>
        <tbody>${barisBerkas}</tbody>
      </table>

      <table class="ttd-kanan">
        <tr>
          <td style="width:56%;font-size:7.4pt;color:#334155;line-height:1.3">
            <b>Catatan:</b><br>
            1) Lembar tanda terima ini diberikan kepada pendaftar setelah pemeriksaan berkas.<br>
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Bukti Pendaftaran - ${esc(x.nama)}</title>
      <style>
        *{box-sizing:border-box}
        body{font-family:Arial,sans-serif;font-size:8.7pt;color:#111;margin:7mm 10mm;line-height:1.25}
        .kop{width:100%;border-collapse:collapse}
        .kop td{border:none;vertical-align:middle;padding:0}
        .garis-kop{border-top:2.5px solid #c62828;border-bottom:1.2px solid #c9a15a;height:2px;margin:3px 0 6px}
        .bagian-tag{font-size:7.4pt;font-weight:bold;text-transform:uppercase;color:#475569;letter-spacing:0.3px}
        .head-row{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:5px}
        .judul h2{margin:1px 0 3px;font-size:10.2pt;text-transform:uppercase}
        .noreg{display:inline-block;padding:2px 8px;border:1.5px solid #0d254c;font-weight:bold;font-size:8.5pt;background:#f8fafc}
        .kotak-foto{width:25mm;height:32mm;border:1.5px dashed #64748b;display:flex;align-items:center;justify-content:center;text-align:center;font-size:7pt;color:#64748b;padding:3px;flex:none}
        table.bio{width:100%;border-collapse:collapse;margin-bottom:5px}
        table.bio td{padding:2.5px 5px;border:1px solid #94a3b8;vertical-align:top}
        table.bio td.lbl{width:27%;background:#f1f5f9;font-weight:bold}
        .ttd-kanan{width:100%;border-collapse:collapse;margin-top:2px}
        .ttd-kanan td{border:none;padding:1px 2px;vertical-align:top}
        .potong{margin:7px 0;border-top:1.5px dashed #334155;text-align:center;position:relative;height:6px}
        .potong span{background:#fff;padding:0 8px;font-size:7.5pt;color:#334155;position:relative;top:-7px;font-weight:bold}
        table.cek{width:100%;border-collapse:collapse;margin:4px 0 5px}
        table.cek th,table.cek td{border:1px solid #475569;padding:2.5px 5px;font-size:8pt;vertical-align:middle}
        table.cek th{background:#cbd5e1;font-weight:bold;text-align:center}
        @page{size:A4 portrait;margin:6mm}
      </style></head><body>

      <table class="kop"><tr>
        <td style="width:54px"><img src="${logoSrc}" width="44" height="52" alt="Logo Bawaslu"></td>
        <td>
          <div style="font:bold 16pt Georgia,serif;color:#8b1a1a;letter-spacing:1.5px;line-height:1">BAWASLU</div>
          <div style="font:bold 9pt Arial,sans-serif;text-transform:uppercase;margin-top:1px">Badan Pengawas Pemilihan Umum Kabupaten Malaka</div>
          <div style="font:7.4pt Arial,sans-serif;color:#444">SIPERLU &middot; Sistem Informasi Penerimaan Pengawas Pemilu &middot; malaka.bawaslu.go.id</div>
        </td>
      </tr></table>
      <div class="garis-kop"></div>

      <div class="head-row">
        <div class="judul">
          <div class="bagian-tag">Bagian 1 &mdash; Arsip Panitia Penerimaan (Diserahkan Bersama Map Berkas Fisik)</div>
          <h2>Tanda Bukti Pendaftaran Online Calon Pengawas Pemilu</h2>
          <div class="noreg">Nomor Pendaftaran: ${esc(noReg)}</div>
        </div>
        <div class="kotak-foto">Tempel Pas Foto Warna<br>3 x 4<br>di sini</div>
      </div>

      <table class="bio">
        <tr><td class="lbl">Posisi / Periode</td><td><b>${esc(KAT[x.kategori] || x.kategori)} &mdash; Periode ${esc(x.periode)}</b></td></tr>
        <tr><td class="lbl">Wilayah Penempatan</td><td>${esc(wilayahDaftar || '-')}</td></tr>
        <tr><td class="lbl">NIK</td><td>${esc(x.nik)}</td></tr>
        <tr><td class="lbl">Nama Lengkap</td><td><b>${esc(x.nama)}</b></td></tr>
        <tr><td class="lbl">Tempat, Tgl Lahir</td><td>${esc(ttl || '-')} ${x.umur_daftar != null ? '(' + x.umur_daftar + ' tahun)' : ''}</td></tr>
        <tr><td class="lbl">Jenis Kelamin / Agama</td><td>${x.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'} / ${esc(x.agama || '-')}</td></tr>
        <tr><td class="lbl">Pendidikan Terakhir</td><td>${esc(x.pendidikan + (x.jurusan ? ' - ' + x.jurusan : ''))}</td></tr>
        <tr><td class="lbl">Alamat Domisili</td><td>${esc(x.alamat || '-')}</td></tr>
        <tr><td class="lbl">Pengalaman Pemilu</td><td>${esc(pengStr(x) || 'Tidak ada')}</td></tr>
        <tr><td class="lbl">Waktu Pendaftaran</td><td>${esc(tglDaftar)}</td></tr>
      </table>

      <table class="ttd-kanan">
        <tr>
          <td style="width:58%;font-size:7.8pt;color:#334155">
            <i>* Pelamar wajib menempelkan pas foto warna 3x4 dan menyerahkan lembar Bagian 1 ini beserta seluruh berkas fisik ke Sekretariat Panitia Penerimaan.</i>
          </td>
          <td style="width:42%;text-align:center">
            Malaka, ${esc(tglCetak)}<br>Pendaftar,<br><br><br>
            <b>( ${esc(x.nama)} )</b>
          </td>
        </tr>
      </table>

      <div class="potong"><span>&#9986; &nbsp; GUNTING DI SINI (BAGIAN BAWAH DIBAWA KEMBALI OLEH PENDAFTAR) &nbsp; &#9986;</span></div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
        <div>
          <div class="bagian-tag">Bagian 2 &mdash; Tanda Terima Berkas (Pegangan Pendaftar &middot; Lampiran VI)</div>
          <div style="font-weight:bold;font-size:9.4pt;color:#0d254c">DAFTAR CEKLIST PEMERIKSAAN KELENGKAPAN BERKAS</div>
        </div>
        <div class="noreg">${esc(noReg)}</div>
      </div>

      <div style="font-size:8.2pt;margin-bottom:4px;background:#f8fafc;padding:3px 6px;border:1px solid #cbd5e1">
        Nama: <b>${esc(x.nama)}</b> &nbsp;|&nbsp; NIK: <b>${esc(x.nik)}</b> &nbsp;|&nbsp; Posisi: <b>${esc(KAT[x.kategori] || x.kategori)}</b> (${esc(wilayahDaftar || '-')})
      </div>

      <table class="cek">
        <thead>
          <tr>
            <th rowspan="2">No</th>
            <th rowspan="2">Dokumen</th>
            <th colspan="2">Kelengkapan</th>
            <th colspan="2">Memenuhi Syarat / Tidak</th>
          </tr>
          <tr>
            <th>Ada</th>
            <th>Tidak ada</th>
            <th>MS</th>
            <th>TMS</th>
          </tr>
        </thead>
        <tbody>${barisBerkas}</tbody>
      </table>

      <table class="ttd-kanan">
        <tr>
          <td style="width:56%;font-size:7.4pt;color:#334155;line-height:1.3">
            <b>Catatan:</b><br>
            1) Lembar tanda terima ini diberikan kepada pendaftar setelah pemeriksaan berkas.<br>
            2) Jika terdapat dokumen yang kurang (Tidak ada) / TMS, segera lengkapi sebelum batas akhir masa pendaftaran berakhir dan pantau status di aplikasi SIPERLU.
          </td>
          <td style="width:44%;text-align:center">
            Diterima tanggal: ......................... ${esc(x.periode)}<br>
            Panitia Penerima Berkas,<br><br><br>
            ( ................................................... )
          </td>
        </tr>
      </table>

      <script>window.onload=function(){setTimeout(function(){window.focus();window.print();},300);};<\/script>
      </body></html>`);
    w.document.close();
  };

  const m = document.getElementById('main');
  if (m) {
    new MutationObserver(() => {
      if (S.tab !== 'saya') delete m.dataset.buktiReady;
      else pasangTombolBukti();
    }).observe(m, { childList: true });
  }
})();
