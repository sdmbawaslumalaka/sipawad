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
  C.kat = await ok(sb.from('periode_kategori').select().eq('aktif', true));
  if (!C.kec) { C.kec = await ok(sb.from('kecamatan').select().order('id')); C.desa = await ok(sb.from('desa').select().order('nama')); }
}
function pengForm(){
  const rows = F.pl.map((p, i) => '<div class="row" style="align-items:end"><div class="field" style="flex:3 1 220px"><label for="pl_t' + i + '">Pengalaman ke-' + (i + 1) + ' (jabatan dan lembaga)</label><input id="pl_t' + i + '" data-pl="' + i + '" data-pk="t" placeholder="Contoh: KPPS, Bawaslu Kab. Malaka" value="' + esc(p.t) + '"></div>' +
    '<div class="field" style="flex:1 1 110px"><label for="pl_y' + i + '">Tahun</label><input id="pl_y' + i + '" type="number" min="1990" max="2100" data-pl="' + i + '" data-pk="y" value="' + esc(p.y) + '"></div>' +
    '<div class="field" style="flex:0 0 auto"><button class="btn alt sm" type="button" data-act="hapusPeng" data-i="' + i + '">Hapus</button></div></div>').join('');
  return '<div class="card" style="background:var(--bg)">' + rows + (F.pl.length < 10 ? '<button class="btn alt sm" type="button" data-act="tambahPeng">+ Tambah pengalaman</button>' : '') + '<span class="meta"> ' + F.pl.length + ' dari 10 baris</span></div>';
}
function formDaftar(){
  if (!C.kat.length) return card('<h2>Pendaftaran</h2><p class="meta">Belum ada pendaftaran yang dibuka.</p>');
  if (!C.kat.some(k => k.kategori === F.kategori)) F.kategori = C.kat[0].kategori;
  if (!F.kec) F.kec = C.kec[0].id;
  if (PEND.indexOf(F.pend) < 0) F.pend = 'S1';
  const dk = C.desa.filter(d => d.kecamatan_id == F.kec);
  if (F.kategori !== 'panwascam' && !dk.some(d => d.id == F.desa)) F.desa = dk[0].id;
  const d = C.desa.find(x => x.id == F.desa), nt = d ? d.jumlah_tps : 1;
  if (!(F.tps >= 1 && F.tps <= nt)) F.tps = 1;
  const tp = []; for (let i = 1; i <= nt; i++) tp.push([i, 'TPS ' + i]);
  const u = umurDari(F.tgl), hariIni = new Date().toISOString().slice(0, 10);
  const umurTeks = (u !== '' && u >= 0 && u < 120) ? u + ' tahun' : '';
  return card('<h2>Pendaftaran pengawas</h2>' +
    '<div class="field"><label for="f_kategori">Kategori yang dilamar</label><select id="f_kategori" data-f="kategori" data-rr="1">' + opts(C.kat.map(k => [k.kategori, KAT[k.kategori] + ' (periode ' + k.tahun + ')']), F.kategori) + '</select></div>' +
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
    '<div class="row"><div class="field"><label for="f_kec">' + (F.kategori === 'panwascam' ? 'Kecamatan domisili (tempat mendaftar)' : 'Kecamatan domisili') + '</label><select id="f_kec" data-f="kec" data-rr="1">' + opts(C.kec.map(k => [k.id, k.nama]), F.kec) + '</select></div>' +
    (F.kategori !== 'panwascam' ? '<div class="field"><label for="f_desa">Kelurahan/Desa domisili (tempat mendaftar)</label><select id="f_desa" data-f="desa" data-rr="1">' + opts(dk.map(x => [x.id, x.nama]), F.desa) + '</select></div>' : '') +
    (F.kategori === 'ptps' ? '<div class="field"><label for="f_tps">Nomor TPS yang dilamar</label><select id="f_tps" data-f="tps">' + opts(tp, F.tps) + '</select></div>' : '') + '</div>' +
    '<button class="btn" data-act="kirimDaftar">Kirim pendaftaran</button>');
}
V.daftar = async () => { await muatDaftar(); return formDaftar(); };
V.saya = async () => {
  const r = await ok(sb.from('pelamar').select('*, desa(nama), kecamatan(nama)').order('created_at', {ascending:false}));
  return card('<h2>Lamaran saya</h2>' + (r.length ? r.map(x => '<div class="item"><b>' + KAT[x.kategori] + '</b> &middot; periode ' + x.periode + '<div class="meta">' + esc(wil(x)) + '</div>' + (pengStr(x) ? '<div class="meta">Pengalaman: ' + esc(pengStr(x)) + '</div>' : '') + '<span class="chip">' + esc(x.status) + '</span></div>').join('') : '<p class="meta">Belum ada lamaran.</p>'));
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
  const kt = C.kat.find(k => k.kategori === F.kategori);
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

/* peristiwa khusus formulir pendaftaran */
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
    // Hanya munculkan di tab Daftar (saat form pendaftaran aktif) & belum ada kotak pengumuman
    if (!formCard || !document.getElementById('f_kategori') || document.getElementById('box_pengumuman_pelamar')) return;

    // Ubah wadah main menjadi 2 kolom (Kiri: Form Pendaftaran, Kanan: Pengumuman Besar)
    main.style.display = 'grid';
    main.style.gridTemplateColumns = window.innerWidth > 960 ? 'minmax(0, 1.65fr) minmax(320px, 1fr)' : '1fr';
    main.style.gap = '22px';
    main.style.alignItems = 'start';

    // Pastikan banner biru paling atas tetap membentang penuh 2 kolom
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

    infoCard.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;padding-bottom:12px;border-bottom:2px dashed #fcd34d;">
        <div style="width:44px;height:44px;border-radius:12px;background:#0d254c;color:#fbbf24;display:flex;align-items:center;justify-content:center;font-size:1.4rem;font-weight:900;flex:none;">!</div>
        <div>
          <div style="font-size:0.78rem;font-weight:800;letter-spacing:0.06em;color:#b45309;text-transform:uppercase;">Perhatian Calon Pengawas</div>
          <h2 style="margin:0;font-size:1.35rem !important;color:#0d254c !important;line-height:1.2;">PENGUMUMAN PENTING</h2>
        </div>
      </div>

      <div style="font-size:1.08rem;line-height:1.65;color:#1e293b;font-weight:500;">
        <p style="margin:0 0 14px;">
          Setelah Anda selesai mengisi dan mengirim formulir pendaftaran ini, Anda <strong style="color:#b91c1c;background:#fee2e2;padding:2px 6px;border-radius:6px;">WAJIB MEMBAWA BERKAS FISIK</strong> ke Sekretariat Panitia Penerimaan untuk dilakukan proses verifikasi dokumen.
        </p>
        <p style="margin:0 0 16px;">
          Anda dapat memantau status penerimaan berkas dan perkembangan tahapan pendaftaran secara berkala melalui menu <strong style="color:#0d254c;text-decoration:underline;">Lamaran saya</strong> di sebelah kiri.
        </p>
      </div>

      <div style="background:#0d254c;color:#fff;padding:12px 14px;border-radius:10px;font-size:0.88rem;line-height:1.45;">
        <strong style="color:#fbbf24;display:block;margin-bottom:2px;">Berlaku untuk Seluruh Kategori:</strong>
        Panwaslu Kecamatan, Panwaslu Kelurahan/Desa (PKD), dan Pengawas TPS.
      </div>
    `;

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
