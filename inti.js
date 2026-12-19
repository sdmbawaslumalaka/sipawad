"use strict";
/* INTI: bagian yang dipakai semua peran (sesi, login, menu, kartu verifikasi, kekosongan). */
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KAT = {panwascam:'Panwaslu Kecamatan', panwasdesa:'Panwaslu Kel/Desa', ptps:'Pengawas TPS'};
const ST = ['Terdaftar','Perbaikan','Berkas diverifikasi','Lolos','Ditolak'];
const ROLE = {pelamar:'Pelamar', pimpinan:'Pimpinan', adminkab:'Admin Kabupaten', adminkec:'Admin Kecamatan'};
const TABS = {}, V = {}, A = {}, CH = {}, C = {};
const S = {profile:null, tab:null, k:'panwascam', kec:1, daftar:false, lupa:false, pulih:false, kecNama:''};
let tok = 0;

function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{e.hidden=true},4500)}
async function ok(p){const r=await p; if(r.error) throw r.error; return r.data}
function galat(e){
  const m = (e && e.message) || String(e);
  if (e && e.code === '23505') return 'Sudah terdaftar: NIK ini atau akun Anda sudah melamar di kategori tersebut.';
  if (e && e.code === '23514') return 'Perubahan ditolak oleh aturan database. Periksa persyaratan verifikasi dokumen fisik atau aturan status pada database.';
  if (e && e.code === '42501') return 'Tidak diizinkan oleh database. Kemungkinan pendaftaran kategori ini sedang ditutup, atau peran akun Anda tidak sesuai.';
  if (/Invalid login credentials/i.test(m)) return 'Email atau kata sandi salah.';
  if (/Email not confirmed/i.test(m)) return 'Email belum diverifikasi. Buka email Anda dan klik tautan verifikasi.';
  if (/already registered/i.test(m)) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (/at least 6/i.test(m)) return 'Kata sandi minimal 6 karakter.';
  if (/rate limit/i.test(m)) return 'Terlalu banyak email terkirim. Coba lagi beberapa saat lagi.';
  return m;
}
const nm = v => v && typeof v === 'object' ? v.nama : v;
function wil(x){return [nm(x.desa), nm(x.kecamatan), x.no_tps ? 'TPS ' + x.no_tps : null].filter(Boolean).join(', ')}
const card = h => '<div class="card">' + h + '</div>';
const opts = (arr, val) => arr.map(a => { const v = Array.isArray(a) ? a[0] : a, l = Array.isArray(a) ? a[1] : a; return '<option value="' + esc(v) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>' }).join('');
const katSel = list => '<div class="field"><label for="ksel">Kategori</label><select id="ksel" data-ch="k">' + opts(list.map(k => [k, KAT[k]]), S.k) + '</select></div>';
const statusSel = (id, ch, val) => '<div class="field"><label for="' + id + '">Status</label><select id="' + id + '" data-ch="' + ch + '"><option value="">Semua status</option>' + opts(ST, val || '') + '</select></div>';
function tglID(t){
  if (!t) return '';
  const d = new Date(t + 'T00:00:00');
  return isNaN(d) ? t : d.toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'});
}
function pengStr(x){
  const l = Array.isArray(x.pengalaman_list) ? x.pengalaman_list : [];
  if (l.length) return l.map(e => e.pengalaman + ' (' + e.tahun + ')').join('; ');
  return x.ket_pengalaman || (x.pengalaman_pemilu ? 'ya' : '');
}
async function semua(buat){
  let all = [], dari = 0;
  for (;;) { const r = await ok(buat().range(dari, dari + 999)); all = all.concat(r); if (r.length < 1000) break; dari += 1000; }
  return all;
}

/* ---------- memuat berkas peran sesuai akun ---------- */
function muatSkrip(nama){
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = nama + '?t=' + Date.now();
    s.onload = res;
    s.onerror = () => rej(new Error('Berkas ' + nama + ' tidak ditemukan. Pastikan berkas itu sudah diunggah ke repository.'));
    document.head.appendChild(s);
  });
}
const peranTermuat = {};
async function muatPeran(role){ if (!peranTermuat[role]) { await muatSkrip('peran-' + role + '.js'); peranTermuat[role] = true; } }

/* ---------- sesi ---------- */
async function mulai(){
  const {data:{session}} = await sb.auth.getSession();
  $('tombolKeluar').hidden = !session;
  if (!session) { S.profile = null; return tampil(); }
  try { S.profile = await ok(sb.from('profiles').select().eq('id', session.user.id).single()); }
  catch (e) { S.profile = null; toast(galat(e)); }
  S.kecNama = '';
  if (S.profile && S.profile.kecamatan_id) {
    try { S.kecNama = (await ok(sb.from('kecamatan').select('nama').eq('id', S.profile.kecamatan_id).single())).nama; } catch (e) {}
  }
  tampil();
}
sb.auth.onAuthStateChange((ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') { S.pulih = true; setTimeout(tampil, 0); }
  else if (ev === 'SIGNED_OUT') { S.profile = null; $('tombolKeluar').hidden = true; setTimeout(tampil, 0); }
  else if (ev === 'SIGNED_IN' && session && (!S.profile || S.profile.id !== session.user.id)) setTimeout(mulai, 0);
});

/* ---------- tampilan utama ---------- */
async function tampil(){
  if (S.pulih) { $('nav').innerHTML = ''; $('who').innerHTML = ''; $('main').innerHTML = vPulih(); return; }
  const p = S.profile;
  if (p) {
    try { await muatPeran(p.role); }
    catch (e) { $('main').innerHTML = card('<p class="err">' + esc(e.message) + '</p>'); return; }
  }
  const tabs = p ? TABS[p.role] || [] : [];
  $('nav').innerHTML = tabs.map(t => '<button role="tab" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + '</button>').join('');
  $('who').innerHTML = p ? esc(p.nama) + ' &middot; ' + ROLE[p.role] + (S.kecNama ? ' ' + esc(S.kecNama) : '') + ' <button class="btn alt sm" data-act="keluar">Keluar</button>' : '';
  if (!p) { $('main').innerHTML = vLogin(); return; }
  if (!tabs.length) { $('main').innerHTML = card('<p class="err">Peran akun ini belum dikenali. Hubungi admin.</p>'); return; }
  if (!tabs.some(t => t[0] === S.tab)) S.tab = tabs[0][0];
  $('nav').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
  const my = ++tok;
  $('main').innerHTML = '<p class="meta">Memuat...</p>';
  try { const h = await V[S.tab](); if (my === tok) $('main').innerHTML = h; }
  catch (e) { if (my === tok) $('main').innerHTML = card('<p class="err">' + esc(galat(e)) + '</p>'); }
}
function vLogin(){
  const panel = S.lupa
    ? '<div class="login-panel"><div class="login-emblem">⚖</div><h2>Lupa kata sandi</h2><p class="login-sub">Masukkan email akun Anda. Kami akan mengirim tautan pemulihan.</p>' +
      '<div class="field"><label for="le">Email</label><input id="le" type="email" autocomplete="email" placeholder="nama@email.com"></div>' +
      '<button class="btn" data-act="kirimReset" id="lb">Kirim tautan pemulihan</button>' +
      '<p><button class="lnk" data-act="lupaToggle">Kembali ke halaman masuk</button></p></div>'
    : '<div class="login-panel"><div class="login-panel-brand"><img src="logo-bawaslu.png" alt="Logo Bawaslu"><div><strong>SIPERLU</strong><span>Sistem Informasi Penerimaan<br>Pengawas Pemilu</span></div></div><h2>' + (S.daftar ? 'Daftar Akun Pelamar' : 'Masuk ke Aplikasi') + '</h2>' +
      '<p class="login-sub">' + (S.daftar ? 'Lengkapi data akun untuk memulai pendaftaran.' : 'Silakan masuk menggunakan email dan kata sandi akun Anda.') + '</p>' +
      (S.daftar ? '<div class="field"><label for="ln">Nama lengkap</label><input id="ln" autocomplete="name" placeholder="Nama lengkap sesuai identitas"></div>' : '') +
      '<div class="field"><label for="le">Email</label><input id="le" type="email" autocomplete="email" placeholder="nama@email.com"></div>' +
      '<div class="field"><label for="lp">Kata sandi</label><input id="lp" type="password" autocomplete="' + (S.daftar ? 'new-password' : 'current-password') + '" placeholder="Masukkan kata sandi">' + (S.daftar ? '<div class="meta">Minimal 6 karakter. Verifikasi email diperlukan setelah pendaftaran.</div>' : '') + '</div>' +
      '<button class="btn" data-act="login" id="lb">' + (S.daftar ? 'Buat Akun' : 'Masuk ke Aplikasi') + '</button>' +
      '<div class="login-links"><button class="lnk" data-act="mode">' + (S.daftar ? 'Sudah punya akun? Masuk' : 'Pelamar baru? Buat akun') + '</button>' +
      (S.daftar ? '' : '<button class="lnk" data-act="lupaToggle">Lupa kata sandi?</button>') + '</div>' +
      '<div class="login-info"><span>ⓘ</span><p>SIPERLU digunakan untuk pendaftaran dan pengelolaan Penerimaan Pengawas Pemilu Adhoc di lingkungan Bawaslu Kabupaten Malaka.</p></div></div>';
  return '<section class="login-stage"><div class="login-welcome">' +
    '<div class="login-brandline"><div class="login-bawaslu"><img src="logo-bawaslu.png" alt="Logo Bawaslu"><div><strong>BAWASLU</strong><span>KABUPATEN MALAKA</span></div></div><div class="login-product"><strong>SIPER<span>LU</span></strong><small>Sistem Informasi Penerimaan<br>Pengawas Pemilu</small></div><img class="kaebunu-watermark" src="logo-kae-bunu.webp" alt="" aria-hidden="true"></div>' +
    '<h2>Selamat Datang di<br><span>SIPERLU</span></h2>' +
    '<div class="login-tagline">Sistem Informasi Penerimaan Pengawas Pemilu</div>' +
    '<p class="lead">Mendukung proses penerimaan Pengawas Pemilu Adhoc yang transparan, tertib, profesional, dan akuntabel melalui layanan informasi dan pendaftaran yang terintegrasi.</p>' +
    '<div class="login-visual" role="img" aria-label="Rumah adat Malaka dan pengawas pemilu"></div>' +
    '</div>' + panel + '</section>';
}
function vPulih(){
  return '<div class="card login"><h2>Buat kata sandi baru</h2>' +
    '<div class="field"><label for="sp1">Kata sandi baru (minimal 6 karakter)</label><input id="sp1" type="password" autocomplete="new-password"></div>' +
    '<div class="field"><label for="sp2">Ulangi kata sandi baru</label><input id="sp2" type="password" autocomplete="new-password"></div>' +
    '<button class="btn" data-act="simpanSandi" id="lb">Simpan kata sandi</button></div>';
}

/* ---------- kartu verifikasi (dipakai admin kabupaten dan admin kecamatan) ---------- */
const DOK_PERBAIKAN = [
  '1. Surat Lamaran Pendaftaran',
  '2. Daftar Riwayat Hidup',
  '3. Fotokopi KTP yang masih berlaku',
  '4. Pas foto warna terbaru ukuran 3x4 (2 lembar)',
  '5. Fotokopi ijazah pendidikan terakhir dilegalisir / menunjukkan ijazah asli',
  '6. Surat keterangan sehat dari rumah sakit pemerintah / Puskesmas',
  '7. Surat izin dari atasan langsung (bagi yang menjalani profesi lain/PNS)',
  '8. Surat pernyataan bermeterai Rp10.000 (9 poin)'
];

function kartuPelamar(x){
  const lahir = [x.tempat_lahir, tglID(x.tanggal_lahir)].filter(Boolean).join(', ');
  const isPerbaikan = x.status === 'Perbaikan';
  const catLama = String(x.catatan_perbaikan || '');
  const cekListHtml = DOK_PERBAIKAN.map((d, i) => {
    const sama = catLama.includes(d);
    return '<label style="display:block;font-weight:400;font-size:0.86rem;margin:3px 0"><input type="checkbox" class="chk-perb-' + x.id + '" value="' + esc(d) + '"' + (sama ? ' checked' : '') + '> ' + esc(d) + '</label>';
  }).join('');

  return card('<b>' + esc(x.nama) + '</b><div class="meta">NIK ' + esc(x.nik) + ' &middot; ' + esc(x.jenis_kelamin) + (x.agama ? ' &middot; ' + esc(x.agama) : '') + '</div>' +
    (lahir ? '<div class="meta">Lahir: ' + esc(lahir) + (x.umur_daftar != null ? ' (umur ' + x.umur_daftar + ' tahun saat mendaftar)' : '') + '</div>' : '') +
    '<div class="meta">Pendidikan: ' + esc(x.pendidikan) + (x.jurusan ? ', jurusan ' + esc(x.jurusan) : '') + '</div>' +
    (x.alamat ? '<div class="meta">Alamat domisili: ' + esc(x.alamat) + '</div>' : '') +
    (pengStr(x) ? '<div class="meta">Pengalaman: ' + esc(pengStr(x)) + '</div>' : '') + '<div class="meta">' + esc(wil(x)) + '</div>' +
    '<div class="row" style="align-items:center;margin-top:8px"><label style="font-weight:400"><input type="checkbox" data-ch="ver" data-k="dokumen_fisik" data-id="' + x.id + '"' + (x.dokumen_fisik ? ' checked' : '') + '>Dokumen fisik lengkap & memenuhi syarat (MS)</label>' +
    '<select aria-label="Status ' + esc(x.nama) + '" data-ch="stat" data-id="' + x.id + '">' + opts(ST, x.status) + '</select></div>' +
    (isPerbaikan ? '<div style="margin-top:10px;padding:10px 12px;background:#fff7ed;border:1.5px solid #f97316;border-radius:8px">' +
      '<div style="font-weight:700;color:#9a3412;font-size:0.88rem;margin-bottom:6px">Pilih Dokumen yang Belum Lengkap (Tidak Ada) / TMS untuk Diperbaiki Pelamar:</div>' +
      cekListHtml +
    '<div class="row" style="align-items:center;margin-top:8px;gap:10px;flex-wrap:wrap"><label style="font-weight:400"><input type="checkbox" data-ch="ver" data-k="dokumen_fisik" data-id="' + x.id + '"' + (x.dokumen_fisik ? ' checked' : '') + '>Dokumen fisik lengkap & memenuhi syarat (MS)</label>' +
    '<select aria-label="Status ' + esc(x.nama) + '" data-ch="stat" data-id="' + x.id + '">' + opts(ST, x.status) + '</select>' +
    '<button type="button" class="btn alt sm" data-act="cetakVerifIndividu" data-id="' + x.id + '">&#128424; Cetak Hasil Verifikasi (Lampiran VI)</button></div>' +
      '<input id="cat_perb_' + x.id + '" placeholder="Contoh: Fotokopi ijazah belum dilegalisir, segera lengkapi sebelum masa pendaftaran berakhir" value="' + esc(x.catatan_perbaikan || '') + '"></div>' +
      '<button type="button" class="btn sm" style="margin-top:6px;background:#ea580c" data-act="simpanPerbaikan" data-id="' + x.id + '">Simpan Info Perbaikan untuk Pelamar</button></div>' : ''));
}

CH.ver = async el => { try { const r = await ok(sb.from('pelamar').update({dokumen_fisik: el.checked}).eq('id', el.dataset.id).select('id')); if (!r.length) toast('Perubahan ditolak: Anda tidak berwenang atas pelamar ini.'); } catch (e) { toast(galat(e)); } tampil(); };

CH.stat = async el => {
  try {
    if (el.value === 'Lolos') {
      const x = await ok(sb.from('pelamar').select('dokumen_fisik').eq('id', el.dataset.id).single());
      if (!x.dokumen_fisik) { toast('Status Lolos belum dapat diberikan. Verifikasi dokumen fisik terlebih dahulu.'); tampil(); return; }
    }
    const upd = {status: el.value};
    if (el.value !== 'Perbaikan') upd.catatan_perbaikan = null;
    const r = await ok(sb.from('pelamar').update(upd).eq('id', el.dataset.id).select('id'));
    if (!r.length) toast('Perubahan ditolak: Anda tidak berwenang atas pelamar ini.');
    else if (el.value === 'Perbaikan') toast('Silakan centang berkas yang kurang dan klik "Simpan Info Perbaikan".');
  } catch (e) { toast(galat(e)); }
  tampil();
};

A.simpanPerbaikan = async el => {
  const id = el.dataset.id;
  const dipilih = [...document.querySelectorAll('.chk-perb-' + id + ':checked')].map(c => c.value);
  const tambahan = ($('cat_perb_' + id) ? $('cat_perb_' + id).value : '').trim();
  const bagianDipilih = dipilih.length ? 'Dokumen perlu dilengkapi/diperbaiki:\n- ' + dipilih.join('\n- ') : '';
  const teksFinal = [bagianDipilih, tambahan && !tambahan.startsWith('Dokumen perlu') ? 'Catatan panitia: ' + tambahan : (dipilih.length ? '' : tambahan)].filter(Boolean).join('\n\n');
  if (!teksFinal) { toast('Centang minimal satu berkas atau isi catatan perbaikan.'); return; }
  const r = await ok(sb.from('pelamar').update({status: 'Perbaikan', dokumen_fisik: false, catatan_perbaikan: teksFinal}).eq('id', id).select('id'));
  if (!r.length) { toast('Gagal menyimpan catatan perbaikan.'); return; }
  toast('Info perbaikan tersimpan dan langsung tampil di portal pelamar.');
  tampil();
};


A.cetakVerifIndividu = async el => {
  const id = el.dataset.id;
  toast('Menyiapkan lembar hasil verifikasi Lampiran VI...');
  const x = await ok(sb.from('pelamar').select('*, desa(nama), kecamatan(nama)').eq('id', id).single());
  if (!x) { toast('Data pelamar tidak ditemukan.'); return; }

  const w = window.open('', '_blank');
  if (!w) { toast('Izinkan pop-up pada browser untuk mencetak hasil verifikasi.'); return; }

  const isKec = S.profile && S.profile.role === 'adminkec';
  const kecNama = S.kecNama || nm(x.kecamatan) || '';
  const instansiKop = isKec
    ? `Panitia Pengawas Pemilihan Umum Kecamatan ${esc(kecNama)}<br>Kabupaten Malaka`
    : `Badan Pengawas Pemilihan Umum<br>Kabupaten Malaka`;

  const logoSrc = document.getElementById('logoKop') ? document.getElementById('logoKop').src : new URL('logo-bawaslu.png', location.href).href;
  const noReg = `REG-${x.periode}-${String(x.kategori || '').toUpperCase()}-${String(x.id || '').slice(0, 6).toUpperCase()}`;
  const ttl = [x.tempat_lahir, tglID(x.tanggal_lahir)].filter(Boolean).join(', ');
  const tglCetak = new Date().toLocaleDateString('id-ID', {day:'numeric', month:'long', year:'numeric'});
  const wilayahDaftar = [
    x.no_tps ? 'TPS ' + x.no_tps : null,
    nm(x.desa) ? 'Desa/Kel. ' + nm(x.desa) : null,
    nm(x.kecamatan) ? 'Kec. ' + nm(x.kecamatan) : null
  ].filter(Boolean).join(', ');

  const daftarDok = [
    'Surat Lamaran Pendaftaran',
    'Daftar Riwayat Hidup',
    'Fotokopi Kartu Tanda Penduduk (KTP) yang masih berlaku',
    'Pas foto warna terbaru ukuran 3 x 4 sebanyak 2 (dua) lembar',
    'Fotokopi ijazah pendidikan terakhir yang disahkan/dilegalisir oleh pejabat yang berwenang / fotokopi ijazah terakhir dengan menunjukkan ijazah asli',
    'Surat keterangan sehat dari rumah sakit pemerintah, termasuk Puskesmas',
    'Surat izin dari atasan langsung untuk mengikuti seleksi dan bekerja penuh waktu apabila terpilih bagi yang menjalani profesi lain',
    'Surat pernyataan bermeterai Rp10.000 (memuat 9 poin pernyataan sesuai ketentuan Bawaslu)'
  ];

  const catStr = String(x.catatan_perbaikan || '');
  const st = String(x.status || '');
  const isMSAll = (st === 'Berkas diverifikasi' || st === 'Lolos' || x.dokumen_fisik === true);
  const isPerb = st === 'Perbaikan';
  const isTolak = st === 'Ditolak';

  const barisDok = daftarDok.map((dok, i) => {
    let ada = '&#9744;', tdkAda = '&#9744;', ms = '&#9744;', tms = '&#9744;';
    const kunci = (i + 1) + '. ';
    const bermasalah = catStr.includes(kunci);

    if (isMSAll) {
      ada = '<b>&#9745;</b>'; ms = '<b>&#9745;</b>';
    } else if (isPerb) {
      if (bermasalah) { tdkAda = '<b>&#9745;</b>'; tms = '<b>&#9745;</b>'; }
      else { ada = '<b>&#9745;</b>'; ms = '<b>&#9745;</b>'; }
    } else if (isTolak) {
      ada = '<b>&#9745;</b>'; tms = '<b>&#9745;</b>';
    }

    return `<tr>
      <td style="text-align:center;width:28px">${i + 1}</td>
      <td>${esc(dok)}</td>
      <td style="text-align:center;width:48px;font-size:12pt">${ada}</td>
      <td style="text-align:center;width:58px;font-size:12pt">${tdkAda}</td>
      <td style="text-align:center;width:48px;font-size:12pt">${ms}</td>
      <td style="text-align:center;width:48px;font-size:12pt">${tms}</td>
    </tr>`;
  }).join('');

  const hasilAkhir = isMSAll
    ? 'MEMENUHI SYARAT (MS) / BERKAS LENGKAP'
    : isPerb ? 'PERLU PERBAIKAN / MELENGKAPI BERKAS'
    : isTolak ? 'TIDAK MEMENUHI SYARAT (TMS)'
    : 'MENUNGGU PEMERIKSAAN BERKAS FISIK';

  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Hasil Verifikasi - ${esc(x.nama)}</title>
    <style>
      *{box-sizing:border-box}
      body{font-family:Arial,sans-serif;font-size:9.5pt;color:#111;margin:12mm 14mm;line-height:1.35}
      .kop{width:100%;border-collapse:collapse}
      .kop td{border:none;vertical-align:middle;padding:0}
      .garis{border-top:3px solid #c62828;border-bottom:1.5px solid #c9a15a;height:2px;margin:6px 0 12px}
      .lamp{text-align:right;font-size:8.5pt;font-weight:bold;color:#334155;margin-bottom:4px}
      h2{text-align:center;margin:0 0 10px;font-size:11.5pt;text-transform:uppercase;text-decoration:underline}
      table.bio{width:100%;border-collapse:collapse;margin-bottom:12px}
      table.bio td{padding:4px 7px;border:1px solid #94a3b8;vertical-align:top}
      table.bio td.lbl{width:30%;background:#f1f5f9;font-weight:bold}
      table.cek{width:100%;border-collapse:collapse;margin-bottom:12px}
      table.cek th,table.cek td{border:1px solid #334155;padding:5px 7px;font-size:9pt;vertical-align:middle}
      table.cek th{background:#cbd5e1;font-weight:bold;text-align:center}
      .box-hasil{border:1.5px solid #0d254c;background:#f8fafc;padding:8px 12px;margin-bottom:14px;font-size:9.5pt}
      .ttd{width:100%;border-collapse:collapse;margin-top:8px}
      .ttd td{width:50%;text-align:center;vertical-align:top;padding:6px}
      @page{size:A4 portrait;margin:10mm}
    </style></head><body>

    <div class="lamp">LAMPIRAN VI KEPUTUSAN KETUA BAWASLU NOMOR 314/HK.01.00/K1/09/2022</div>
    <table class="kop"><tr>
      <td style="width:76px"><img src="${logoSrc}" width="60" height="72" alt="Logo Bawaslu"></td>
      <td>
        <div style="font:bold 21pt Georgia,serif;color:#8b1a1a;letter-spacing:2px;line-height:1">BAWASLU</div>
        <div style="font:bold 10pt Arial,sans-serif;text-transform:uppercase;margin-top:2px">${instansiKop}</div>
        <div style="font:8pt Arial,sans-serif;color:#444;margin-top:2px">SIPERLU &middot; Website: malaka.bawaslu.go.id</div>
      </td>
    </tr></table>
    <div class="garis"></div>

    <h2>Daftar Ceklist Pemeriksaan Kelengkapan Berkas</h2>

    <table class="bio">
      <tr><td class="lbl">Nomor Pendaftaran</td><td><b>${esc(noReg)}</b></td></tr>
      <tr><td class="lbl">Nama Pendaftar</td><td><b>${esc(x.nama)}</b></td></tr>
      <tr><td class="lbl">NIK</td><td>${esc(x.nik)}</td></tr>
      <tr><td class="lbl">Tempat, Tanggal Lahir</td><td>${esc(ttl || '-')} ${x.umur_daftar != null ? '(' + x.umur_daftar + ' tahun)' : ''}</td></tr>
      <tr><td class="lbl">Jenis Kelamin / Pendidikan</td><td>${x.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'} / ${esc(x.pendidikan + (x.jurusan ? ' - ' + x.jurusan : ''))}</td></tr>
      <tr><td class="lbl">Alamat Domisili</td><td>${esc(x.alamat || '-')}</td></tr>
      <tr><td class="lbl">Posisi / Wilayah Dilamar</td><td><b>${esc(KAT[x.kategori] || x.kategori)}</b> &mdash; ${esc(wilayahDaftar || '-')} (Periode ${esc(x.periode)})</td></tr>
    </table>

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
      <tbody>${barisDok}</tbody>
    </table>

    <div class="box-hasil">
      <b>Status Hasil Pemeriksaan Berkas:</b> ${esc(hasilAkhir)}
      ${catStr ? `<div style="margin-top:6px;white-space:pre-line;color:#9a3412"><b>Rincian Catatan Pemeriksaan:</b><br>${esc(catStr)}</div>` : ''}
    </div>

    <table class="ttd">
      <tr>
        <td>Pendaftar,<br><br><br><br><b>( ${esc(x.nama)} )</b></td>
        <td>Malaka, ${esc(tglCetak)}<br>Panitia Pemeriksa / Penerima Berkas,<br><br><br><br>( ................................................... )</td>
      </tr>
    </table>

    <script>window.onload=function(){setTimeout(function(){window.focus();window.print();},300);};<\/script>
    </body></html>`);
  w.document.close();
};

/* ---------- potensi kekosongan (pimpinan dan admin kabupaten) ---------- */
V.kosong = async () => {
  const r = await ok(sb.from('kekosongan_pelamar').select().eq('kategori', S.k));
  let q = 0, t = 0; const kurang = [];
  r.forEach(x => { q += x.kuota; t += Math.min(x.terisi, x.kuota); if (x.terisi < x.kuota) kurang.push(x); });
  const kebutuhan = {panwascam:'3 orang per kecamatan', panwasdesa:'1 orang per desa/kelurahan', ptps:'1 orang per TPS'}[S.k];
  return card('<h2>Potensi kekosongan pelamar</h2>' + katSel(Object.keys(KAT)) + '<p class="meta">Kebutuhan: ' + kebutuhan + '. Pelamar berstatus Ditolak tidak dihitung.</p>' +
    '<div class="stats"><div class="stat"><b>' + q + '</b><span>Kebutuhan</span></div><div class="stat"><b>' + t + '</b><span>Sudah ada pelamar</span></div><div class="stat"><b>' + (q - t) + '</b><span>Potensi kosong</span></div><div class="stat"><b>' + kurang.length + '</b><span>Wilayah kurang</span></div></div>') +
    card(kurang.length ? kurang.map(x => '<div class="item">' + esc([x.desa, x.kecamatan, x.no_tps ? 'TPS ' + x.no_tps : null].filter(Boolean).join(', ')) + ' <span class="chip">' + x.terisi + ' dari ' + x.kuota + '</span></div>').join('') : '<p class="okc">Semua wilayah sudah terpenuhi.</p>');
};

/* ---------- aksi umum ---------- */
A.mode = async () => { S.daftar = !S.daftar; tampil(); };
A.lupaToggle = async () => { S.lupa = !S.lupa; tampil(); };
A.keluar = async () => {
  try { sb.auth.signOut({scope: 'local'}).catch(() => {}); } catch (e) {}
  [localStorage, sessionStorage].forEach(st => { try { Object.keys(st).filter(k => k.indexOf('sb-') === 0).forEach(k => st.removeItem(k)); } catch (e) {} });
  setTimeout(() => location.reload(), 300);
};
A.login = async () => {
  const email = $('le').value.trim(), pw = $('lp').value;
  if (!email || !pw) { toast('Isi email dan kata sandi.'); return; }
  $('lb').disabled = true;
  try {
    if (S.daftar) {
      const n = $('ln').value.trim();
      if (!n) { toast('Isi nama lengkap.'); return; }
      const r = await sb.auth.signUp({email, password: pw, options: {data: {nama: n}, emailRedirectTo: location.href.split('#')[0]}});
      if (r.error) throw r.error;
      if (r.data.session) { await mulai(); }
      else { toast('Pendaftaran berhasil. Buka email Anda, klik tautan verifikasi, lalu masuk.'); S.daftar = false; tampil(); }
    } else {
      const r = await sb.auth.signInWithPassword({email, password: pw});
      if (r.error) throw r.error;
      await mulai();
    }
  } finally { const b = $('lb'); if (b) b.disabled = false; }
};
A.kirimReset = async () => {
  const email = $('le').value.trim();
  if (!email) { toast('Isi email akun Anda.'); return; }
  const r = await sb.auth.resetPasswordForEmail(email, {redirectTo: location.href.split('#')[0]});
  if (r.error) throw r.error;
  toast('Jika email itu terdaftar, tautan untuk membuat kata sandi baru sudah dikirim. Cek juga folder spam.');
  S.lupa = false; tampil();
};
A.simpanSandi = async () => {
  const a = $('sp1').value, b = $('sp2').value;
  if (a.length < 6) { toast('Kata sandi minimal 6 karakter.'); return; }
  if (a !== b) { toast('Kedua kata sandi belum sama.'); return; }
  const r = await sb.auth.updateUser({password: a});
  if (r.error) throw r.error;
  S.pulih = false; toast('Kata sandi berhasil diganti.'); await mulai();
};

/* ---------- peristiwa ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; tampil(); return; }
  const a = e.target.closest('[data-act]');
  if (a && A[a.dataset.act]) Promise.resolve(A[a.dataset.act](a)).catch(x => toast(galat(x)));
});
document.addEventListener('change', e => {
  const c = e.target.closest && e.target.closest('[data-ch]');
  if (c && CH[c.dataset.ch]) Promise.resolve(CH[c.dataset.ch](c)).catch(x => toast(galat(x)));
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !e.target.id) return;
  const run = f => Promise.resolve(f()).catch(x => toast(galat(x)));
  if (/^(le|lp|ln)$/.test(e.target.id)) run(S.lupa ? A.kirimReset : A.login);
  else if (/^(sp1|sp2)$/.test(e.target.id)) run(A.simpanSandi);
});

/* ---------- warna status dan kategori ---------- */
const TONE = {'Terdaftar':'biru','Perbaikan':'kuning','Berkas diverifikasi':'kuning','Lolos':'hijau','Ditolak':'merah','Diterima':'hijau','Menunggu':'kuning','Aktif':'hijau','Menunggu akun':'kuning','Email belum diverifikasi':'merah'};
function warnai(){
  document.querySelectorAll('#main .chip').forEach(c => { const t = TONE[c.textContent.trim()]; if (t) c.classList.add('tone-' + t); });
  document.querySelectorAll('#main h2').forEach(h => { Object.keys(KAT).forEach(k => { if (h.textContent.trim() === KAT[k]) h.classList.add('kat-' + k); }); });
}
new MutationObserver(warnai).observe($('main'), {childList: true, subtree: true});
warnai();
document.body.insertAdjacentHTML('beforeend', '<div class="foot">&copy; Bawaslu Kabupaten Malaka &middot; SIPERLU &mdash; Sistem Informasi Penerimaan Pengawas Pemilu</div>');

mulai();

// =========================================================================
// GENERATOR PDF BERITA ACARA PEMERIKSAAN BERKAS (LAMPIRAN XIII - HAL. 55)
// =========================================================================
window.unduhBeritaAcaraPDF = function(data) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [330, 215] // Ukuran F4 Landscape agar 17 kolom muat rapi
  });

  // 1. KOP & LABEL LAMPIRAN XIII
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.text('BADAN PENGAWAS PEMILIHAN UMUM', 14, 15);
  doc.text(`KABUPATEN ${(data.namaKabupaten || 'MALAKA').toUpperCase()}`, 14, 20);

  doc.setFontSize(8);
  doc.rect(235, 10, 81, 13);
  doc.text('LAMPIRAN XIII BERITA ACARA', 275.5, 14, { align: 'center' });
  doc.text('PEMERIKSAAN KELENGKAPAN BERKAS', 275.5, 17.5, { align: 'center' });
  doc.text('PERSYARATAN ADMINISTRASI PESERTA', 275.5, 21, { align: 'center' });

  // 2. JUDUL & PARAGRAF PEMBUKA
  doc.setFontSize(11);
  doc.text('BERITA ACARA PEMERIKSAAN BERKAS PERSYARATAN ADMINISTRASI', 165, 30, { align: 'center' });
  const subJudul = data.roleAdmin === 'KECAMATAN'
    ? `PESERTA PENDAFTAR BARU ${data.jabatanSeleksi} KECAMATAN ${(data.namaKecamatan || '').toUpperCase()}`
    : `PESERTA PENDAFTAR BARU ${data.jabatanSeleksi} KABUPATEN ${(data.namaKabupaten || 'MALAKA').toUpperCase()}`;
  doc.text(subJudul, 165, 35, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  const wilayahTeks = data.roleAdmin === 'KECAMATAN'
    ? `Kecamatan ${data.namaKecamatan}, Kabupaten ${data.namaKabupaten}`
    : `Kabupaten ${data.namaKabupaten}`;
  const pembuka = `Pada hari ${data.hari}, tanggal ${data.tanggalTeks}, bertempat di ${data.tempat}, Pokja Pembentukan Panwaslu untuk ${wilayahTeks}, melakukan pemeriksaan kelengkapan berkas persyaratan bakal calon dengan rincian sebagaimana dalam tabel di bawah ini:`;
  doc.text(doc.splitTextToSize(pembuka, 302), 14, 43);

  // 3. FILTER PELAMAR LOLOS & SUSUN TABEL 17 KOLOM
  const pelamarLolos = (data.pelamar || []).filter(p => (p.status || '').toLowerCase() === 'lolos');

  const head = [
    [
      { content: 'NO', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
      { content: 'NO.\nPESERTA', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
      { content: 'NAMA\nPESERTA', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
      { content: 'MELAMAR\nUNTUK\nKECAMATAN\nMANA?', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Tgl\nDaftar', rowSpan: 3, styles: { halign: 'center', valign: 'middle' } },
      { content: 'LAMPIRAN', colSpan: 9, styles: { halign: 'center', valign: 'middle' } },
      { content: 'KETE-\nRANGAN', colSpan: 2, styles: { halign: 'center', valign: 'middle' } }
    ],
    [
      { content: 'SURAT KETERANGAN', colSpan: 8, styles: { halign: 'center', valign: 'middle' } },
      { content: 'SURAT\nPERNYATAAN', rowSpan: 1, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Lengkap', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      { content: 'Tdk\nLengkap', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } }
    ],
    [
      { content: 'Surat\nlamaran', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Daftar\nRiwayat\nHidup', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Identitas\n(KTP)', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Pas Foto\n4 x 6\n(3 lbr)', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Fotokopi\nIjazah', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Surat\nKet.\nSehat', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Surat izin\natasan\nlangsung*', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Surat ket.\npengurus\nparpol*', styles: { halign: 'center', valign: 'middle' } },
      { content: 'Surat\nPernyataan\nBermeterai\nRp.10.000,-', styles: { halign: 'center', valign: 'middle' } }
    ],
    ['', '', '', '', '', '1', '2', '3', '4', '5', '6', '7', '8', '9', '', '']
  ];

  const body = pelamarLolos.map((p, idx) => [
    idx + 1,
    p.noPeserta || '-',
    p.nama || '-',
    p.kecamatan || '-',
    p.tglDaftar || '-',
    p.berkas?.lamaran ? 'V' : 'X',
    p.berkas?.drh ? 'V' : 'X',
    p.berkas?.ktp ? 'V' : 'X',
    p.berkas?.foto ? 'V' : 'X',
    p.berkas?.ijazah ? 'V' : 'X',
    p.berkas?.sehat ? 'V' : 'X',
    p.berkas?.izinAtasan ? 'V' : 'X',
    p.berkas?.ketParpol ? 'V' : 'X',
    'V',
    'V',
    ''
  ]);

  doc.autoTable({
    startY: 53,
    head: head,
    body: body,
    theme: 'grid',
    styles: { font: 'times', fontSize: 8, textColor:, lineColor:, lineWidth: 0.2, cellPadding: 1.5 },
    headStyles: { fillColor:, textColor:, fontStyle: 'bold', fontSize: 7.5 },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 38, halign: 'left' },
      3: { cellWidth: 28, halign: 'left' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 13, halign: 'center' },
      6: { cellWidth: 14, halign: 'center' },
      7: { cellWidth: 14, halign: 'center' },
      8: { cellWidth: 14, halign: 'center' },
      9: { cellWidth: 14, halign: 'center' },
      10: { cellWidth: 14, halign: 'center' },
      11: { cellWidth: 16, halign: 'center' },
      12: { cellWidth: 16, halign: 'center' },
      13: { cellWidth: 21, halign: 'center' },
      14: { cellWidth: 14, halign: 'center' },
      15: { cellWidth: 14, halign: 'center' }
    }
  });

  // 4. BLOK PENUTUP & TANDA TANGAN POKJA
  let finalY = doc.lastAutoTable.finalY + 8;
  if (finalY > 155) {
    doc.addPage();
    finalY = 20;
  }

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.text('Demikian Berita Acara Pemeriksaan Kelengkapan berkas pendaftaran calon Anggota Panwaslu ini dibuat dengan semestinya:', 14, finalY);

  doc.setFont('times', 'italic');
  doc.setFontSize(8.5);
  doc.text('*Beri Tanda V untuk ADA, dan X untuk TIDAK ADA', 14, finalY + 12);

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  const ttdX = 165;
  doc.text(`Tanggal: ${data.tanggalTeks}`, ttdX, finalY + 8);
  doc.setFont('times', 'bold');
  doc.text(`KELOMPOK KERJA PEMBENTUKAN PANWASLU ${data.roleAdmin}`, ttdX, finalY + 13);
  doc.text(data.roleAdmin === 'KECAMATAN' ? `KECAMATAN ${(data.namaKecamatan || '').toUpperCase()}` : `KABUPATEN ${(data.namaKabupaten || 'MALAKA').toUpperCase()}`, ttdX, finalY + 18);

  doc.setFont('times', 'normal');
  let currentTtdY = finalY + 26;
  (data.pokja || []).forEach((anggota, idx) => {
    if (currentTtdY > 200) {
      doc.addPage();
      currentTtdY = 20;
    }
    doc.text(`${idx + 1}. ${anggota.nama} (${anggota.jabatan})`, ttdX, currentTtdY);
    doc.text('(........................................)', ttdX + 85, currentTtdY);
    currentTtdY += 8;
  });

  const namaFile = `BA_Lampiran_XIII_${data.roleAdmin}_${data.roleAdmin === 'KECAMATAN' ? data.namaKecamatan : data.namaKabupaten}.pdf`;
  doc.save(namaFile.replace(/\s+/g, '_'));
};
