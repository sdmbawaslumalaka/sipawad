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
