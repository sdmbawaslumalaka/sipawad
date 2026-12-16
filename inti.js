"use strict";
/* INTI: bagian yang dipakai semua peran (sesi, login, menu, kartu verifikasi, kekosongan). */
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KAT = {panwascam:'Panwaslu Kecamatan', panwasdesa:'Panwaslu Kel/Desa', ptps:'Pengawas TPS'};
const ST = ['Terdaftar','Berkas diverifikasi','Lolos','Ditolak'];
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
    : '<div class="login-panel"><div class="login-emblem">⚖</div><h2>' + (S.daftar ? 'Daftar Akun Pelamar' : 'Masuk ke SIPERLU') + '</h2>' +
      '<p class="login-sub">' + (S.daftar ? 'Lengkapi data akun untuk memulai pendaftaran.' : 'Silakan masuk menggunakan email dan kata sandi akun Anda.') + '</p>' +
      (S.daftar ? '<div class="field"><label for="ln">Nama lengkap</label><input id="ln" autocomplete="name" placeholder="Nama lengkap sesuai identitas"></div>' : '') +
      '<div class="field"><label for="le">Email</label><input id="le" type="email" autocomplete="email" placeholder="nama@email.com"></div>' +
      '<div class="field"><label for="lp">Kata sandi</label><input id="lp" type="password" autocomplete="' + (S.daftar ? 'new-password' : 'current-password') + '" placeholder="Masukkan kata sandi">' + (S.daftar ? '<div class="meta">Minimal 6 karakter. Verifikasi email diperlukan setelah pendaftaran.</div>' : '') + '</div>' +
      '<button class="btn" data-act="login" id="lb">' + (S.daftar ? 'Buat Akun' : 'Masuk ke Aplikasi') + '</button>' +
      '<p><button class="lnk" data-act="mode">' + (S.daftar ? 'Sudah punya akun? Masuk' : 'Pelamar baru? Buat akun') + '</button></p>' +
      (S.daftar ? '' : '<p><button class="lnk" data-act="lupaToggle">Lupa kata sandi?</button></p>') + '</div>';
  return '<section class="login-stage"><div class="login-welcome"><div class="login-brandline"><div class="login-bawaslu"><img src="logo-bawaslu.png" alt="Logo Bawaslu"><div class="login-kicker">Bawaslu Kabupaten Malaka</div></div><img class="kaebunu-watermark" src="logo-kae-bunu.webp" alt="" aria-hidden="true"></div>' +
    '<h2>Selamat Datang di<br><span>SIPERLU</span></h2>' +
    '<div class="login-tagline">Sistem Informasi Penerimaan Pengawas Pemilu</div>' +
    '<p class="lead">Mendukung proses penerimaan Pengawas Pemilu Adhoc yang transparan, tertib, profesional, dan akuntabel melalui layanan informasi dan pendaftaran yang terintegrasi.</p>' +
    '<img class="rumah-malaka" src="rumah-panggung-malaka.webp" alt="Rumah adat tradisional Malaka">' +
    '<svg class="login-art" viewBox="0 0 560 250" role="img" aria-label="Ilustrasi pelayanan pendaftaran dan pengawasan pemilu"><defs><linearGradient id="artA" x1="0" x2="1"><stop stop-color="#ffc83d"/><stop offset="1" stop-color="#f28b35"/></linearGradient></defs><circle cx="280" cy="120" r="104" fill="#ffffff" opacity=".08"/><circle cx="280" cy="120" r="78" fill="none" stroke="#ffffff" stroke-opacity=".25" stroke-width="2" stroke-dasharray="5 9"/><rect x="145" y="48" width="176" height="154" rx="17" fill="#f7fbff"/><rect x="160" y="65" width="146" height="15" rx="5" fill="#dce8f7"/><rect x="160" y="92" width="92" height="8" rx="4" fill="#a8bdd9"/><rect x="160" y="111" width="126" height="8" rx="4" fill="#d0dceb"/><rect x="160" y="130" width="112" height="8" rx="4" fill="#d0dceb"/><rect x="160" y="155" width="64" height="25" rx="7" fill="#174a87"/><path d="M355 81h78l17 18v103h-95z" fill="#fff"/><path d="M433 81v20h17" fill="#dce8f7"/><path d="M373 119h57M373 137h57M373 155h39" stroke="#a9bad1" stroke-width="7" stroke-linecap="round"/><circle cx="355" cy="173" r="37" fill="url(#artA)"/><path d="M337 173l12 12 25-27" fill="none" stroke="#173768" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M106 204h350" stroke="#8fb0d7" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/><circle cx="111" cy="65" r="5" fill="#ffc83d"/><circle cx="458" cy="48" r="7" fill="#ffc83d"/><circle cx="475" cy="212" r="4" fill="#fff" opacity=".8"/></svg>' +
    '</div>' + panel + '</section>';
}
function vPulih(){
  return '<div class="card login"><h2>Buat kata sandi baru</h2>' +
    '<div class="field"><label for="sp1">Kata sandi baru (minimal 6 karakter)</label><input id="sp1" type="password" autocomplete="new-password"></div>' +
    '<div class="field"><label for="sp2">Ulangi kata sandi baru</label><input id="sp2" type="password" autocomplete="new-password"></div>' +
    '<button class="btn" data-act="simpanSandi" id="lb">Simpan kata sandi</button></div>';
}

/* ---------- kartu verifikasi (dipakai admin kabupaten dan admin kecamatan) ---------- */
function kartuPelamar(x){
  const lahir = [x.tempat_lahir, tglID(x.tanggal_lahir)].filter(Boolean).join(', ');
  return card('<b>' + esc(x.nama) + '</b><div class="meta">NIK ' + esc(x.nik) + ' &middot; ' + esc(x.jenis_kelamin) + (x.agama ? ' &middot; ' + esc(x.agama) : '') + '</div>' +
    (lahir ? '<div class="meta">Lahir: ' + esc(lahir) + (x.umur_daftar != null ? ' (umur ' + x.umur_daftar + ' tahun saat mendaftar)' : '') + '</div>' : '') +
    '<div class="meta">Pendidikan: ' + esc(x.pendidikan) + (x.jurusan ? ', jurusan ' + esc(x.jurusan) : '') + '</div>' +
    (x.alamat ? '<div class="meta">Alamat domisili: ' + esc(x.alamat) + '</div>' : '') +
    (pengStr(x) ? '<div class="meta">Pengalaman: ' + esc(pengStr(x)) + '</div>' : '') + '<div class="meta">' + esc(wil(x)) + '</div>' +
    '<div class="row" style="align-items:center;margin-top:8px"><label style="font-weight:400"><input type="checkbox" data-ch="ver" data-k="dokumen_fisik" data-id="' + x.id + '"' + (x.dokumen_fisik ? ' checked' : '') + '>Dokumen fisik diterima dan diverifikasi</label>' +
    '<select aria-label="Status ' + esc(x.nama) + '" data-ch="stat" data-id="' + x.id + '">' + opts(ST, x.status) + '</select></div>');
}
CH.ver = async el => { try { const r = await ok(sb.from('pelamar').update({dokumen_fisik: el.checked}).eq('id', el.dataset.id).select('id')); if (!r.length) toast('Perubahan ditolak: Anda tidak berwenang atas pelamar ini.'); } catch (e) { toast(galat(e)); } tampil(); };
CH.stat = async el => {
  try {
    if (el.value === 'Lolos') {
      const x = await ok(sb.from('pelamar').select('dokumen_fisik').eq('id', el.dataset.id).single());
      if (!x.dokumen_fisik) { toast('Status Lolos belum dapat diberikan. Verifikasi dokumen fisik terlebih dahulu.'); tampil(); return; }
    }
    const r = await ok(sb.from('pelamar').update({status: el.value}).eq('id', el.dataset.id).select('id'));
    if (!r.length) toast('Perubahan ditolak: Anda tidak berwenang atas pelamar ini.');
  } catch (e) { toast(galat(e)); }
  tampil();
};
CH.k = el => { S.k = el.value; tampil(); };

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
const TONE = {'Terdaftar':'biru','Berkas diverifikasi':'kuning','Lolos':'hijau','Ditolak':'merah','Diterima':'hijau','Menunggu':'kuning','Aktif':'hijau','Menunggu akun':'kuning','Email belum diverifikasi':'merah'};
function warnai(){
  document.querySelectorAll('#main .chip').forEach(c => { const t = TONE[c.textContent.trim()]; if (t) c.classList.add('tone-' + t); });
  document.querySelectorAll('#main h2').forEach(h => { Object.keys(KAT).forEach(k => { if (h.textContent.trim() === KAT[k]) h.classList.add('kat-' + k); }); });
}
new MutationObserver(warnai).observe($('main'), {childList: true, subtree: true});
warnai();
document.body.insertAdjacentHTML('beforeend', '<div class="foot">&copy; Bawaslu Kabupaten Malaka &middot; SIPERLU &mdash; Sistem Informasi Penerimaan Pengawas Pemilu</div>');

mulai();
