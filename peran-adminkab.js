"use strict";
/* PORTAL ADMIN KABUPATEN: kategori, verifikasi Panwaslu Kecamatan, pemantauan, admin kecamatan, TPS, laporan, unduhan. */
TABS.adminkab = [['kategori','Kategori & periode'],['verifcam','Verifikasi Panwascam'],['pantau','Pemantauan pelamar'],['adminkec','Admin kecamatan'],['tps','Wilayah & TPS'],['laporan','Laporan masuk'],['unduh','Unduh laporan'],['kosong','Kekosongan']];

/* ----- kategori dan periode ----- */
V.kategori = async () => {
  const r = await ok(sb.from('periode_kategori').select().order('kategori'));
  return r.map(x => card('<h2>' + KAT[x.kategori] + '</h2><div class="row"><div class="field"><label for="th_' + x.kategori + '">Periode (tahun)</label><input id="th_' + x.kategori + '" type="number" data-ch="tahun" data-k="' + x.kategori + '" value="' + x.tahun + '"></div>' +
    '<div class="field"><label>Pendaftaran</label><button class="btn ' + (x.aktif ? '' : 'alt') + '" data-act="toggle" data-k="' + x.kategori + '" data-v="' + (!x.aktif) + '">' + (x.aktif ? 'Dibuka (klik untuk menutup)' : 'Ditutup (klik untuk membuka)') + '</button></div></div>')).join('');
};
A.toggle = async el => { await ok(sb.from('periode_kategori').update({aktif: el.dataset.v === 'true'}).eq('kategori', el.dataset.k)); tampil(); };
CH.tahun = async el => { const t = parseInt(el.value, 10); if (!t) return; await ok(sb.from('periode_kategori').update({tahun: t}).eq('kategori', el.dataset.k)); toast('Periode disimpan'); };

/* ----- kartu verifikasi Admin Kabupaten: memakai kartuPelamar inti (termasuk kotak perbaikan) ----- */
function kartuPelamarAdminKab(x){
  return kartuPelamar(x);
}



/* ----- verifikasi pelamar Panwaslu Kecamatan (kewenangan admin kabupaten) ----- */
CH.vk = el => { S.vk = el.value; tampil(); };
CH.vs = el => { S.vs = el.value; tampil(); };
V.verifcam = async () => {
  const ks = await ok(sb.from('kecamatan').select().order('id'));
  let q = sb.from('pelamar').select('*, desa(nama), kecamatan(nama)').eq('kategori', 'panwascam').order('nama');
  if (S.vk) q = q.eq('kecamatan_id', +S.vk);
  if (S.vs) q = q.eq('status', S.vs);
  const r = await ok(q);
  return card('<h2>Verifikasi pelamar Panwaslu Kecamatan</h2><p class="meta">Panwaslu Kecamatan direkrut dan diverifikasi oleh Bawaslu Kabupaten. Pastikan dokumen fisik telah diterima dan diperiksa sebelum menetapkan status.</p>' +
    '<div class="row"><div class="field"><label for="vk">Kecamatan tujuan</label><select id="vk" data-ch="vk"><option value="">Semua kecamatan</option>' + opts(ks.map(k => [k.id, k.nama]), S.vk || '') + '</select></div>' +
    statusSel('vs', 'vs', S.vs) + '</div><p class="meta"><b>' + r.length + '</b> pelamar</p>') +
    (r.length ? r.map(kartuPelamarAdminKab).join('') : card('<p class="meta">Belum ada pelamar Panwaslu Kecamatan' + (S.vk || S.vs ? ' untuk pilihan ini' : '. Pastikan pendaftaran kategori ini sudah dibuka di tab Kategori & periode') + '.</p>'));
};

/* ----- pemantauan pelamar semua kategori (hanya lihat) ----- */
CH.pk = el => { S.pk = el.value; tampil(); };
CH.pkec = el => { S.pkec = el.value; tampil(); };
CH.pst = el => { S.pst = el.value; tampil(); };
V.pantau = async () => {
  const ks = await ok(sb.from('kecamatan').select().order('id'));
  const kat = S.pk || 'panwasdesa';
  const rows = await semua(() => { let q = sb.from('pelamar').select('id,nama,status,dokumen_fisik,kecamatan_id,no_tps,desa(nama),kecamatan(nama)').eq('kategori', kat).order('nama').order('id'); if (S.pkec) q = q.eq('kecamatan_id', +S.pkec); if (S.pst) q = q.eq('status', S.pst); return q; });
  const hit = {}; ks.forEach(k => { hit[k.id] = {n: 0}; ST.forEach(s => { hit[k.id][s] = 0; }); });
  rows.forEach(x => { const h = hit[x.kecamatan_id]; if (h) { h.n++; h[x.status]++; } });
  const tabel = '<div style="overflow-x:auto"><table class="tbl"><tr><th>Kecamatan</th><th>Pelamar</th>' + ST.map(s => '<th>' + s + '</th>').join('') + '</tr>' +
    ks.map(k => '<tr><td>' + esc(k.nama) + '</td><td><b>' + hit[k.id].n + '</b></td>' + ST.map(s => '<td>' + hit[k.id][s] + '</td>').join('') + '</tr>').join('') + '</table></div>';
  const daftar = rows.slice(0, 150).map(x => '<div class="item"><b>' + esc(x.nama) + '</b> <span class="chip">' + esc(x.status) + '</span><div class="meta">' + esc(wil(x)) + ' &middot; dokumen fisik ' + (x.dokumen_fisik ? 'diterima' : 'belum') + '</div></div>').join('');
  return card('<h2>Pemantauan pelamar (hanya lihat)</h2><p class="meta">Panwaslu Kel/Desa dan Pengawas TPS diverifikasi oleh admin kecamatan masing-masing. Di sini admin kabupaten memantau progresnya. Panwaslu Kecamatan diverifikasi di tab Verifikasi Panwascam.</p>' +
    '<div class="row"><div class="field"><label for="pk">Kategori</label><select id="pk" data-ch="pk">' + opts(Object.keys(KAT).map(k => [k, KAT[k]]), kat) + '</select></div>' +
    '<div class="field"><label for="pkec">Kecamatan</label><select id="pkec" data-ch="pkec"><option value="">Semua kecamatan</option>' + opts(ks.map(k => [k.id, k.nama]), S.pkec || '') + '</select></div>' +
    statusSel('pst', 'pst', S.pst) + '</div>') +
    card('<h2>Rekap per kecamatan</h2>' + tabel) +
    card('<h2>Daftar pelamar <span class="meta">(' + rows.length + (rows.length > 150 ? ', 150 pertama ditampilkan, gunakan filter atau unduh laporan' : '') + ')</span></h2>' + (daftar || '<p class="meta">Belum ada pelamar.</p>'));
};

/* ----- pendaftaran admin kecamatan, per kecamatan ----- */
V.adminkec = async () => {
  const ks = await ok(sb.from('kecamatan').select().order('id'));
  const adm = await ok(sb.rpc('daftar_adminkec'));
  const per = {};
  adm.forEach(a => { (per[a.id_kecamatan] = per[a.id_kecamatan] || []).push(a); });
  return card('<h2>Admin kecamatan</h2><p class="meta">Satu admin hanya bisa memeriksa pelamar kecamatannya sendiri. Daftarkan email admin di kecamatan yang sesuai. Setelah itu, yang bersangkutan membuka aplikasi, memilih <b>Pelamar baru? Buat akun dengan email</b> memakai email yang sama, lalu memverifikasi emailnya. Akunnya otomatis menjadi admin kecamatan tersebut. Jika akun dengan email itu sudah ada, ia langsung menjadi admin kecamatan ini.</p>') +
    ks.map(k => {
      const L = per[k.id] || [];
      return card('<h2>' + esc(k.nama) + '</h2>' + (L.length ? L.map(a => {
        const status = a.aktif ? 'Aktif' : (a.akun_ada ? 'Email belum diverifikasi' : 'Menunggu akun');
        return '<div class="item row" style="align-items:center"><span><b>' + esc(a.nama_admin || a.surel) + '</b><div class="meta">' + esc(a.surel) + '</div></span><span><span class="chip">' + status + '</span> ' +
          (a.akun_ada ? '<button class="btn alt sm" data-act="resetAdm" data-e="' + esc(a.surel) + '">Kirim reset kata sandi</button> ' : '') +
          '<button class="btn alt sm" data-act="cabutAdm" data-e="' + esc(a.surel) + '">Cabut</button></span></div>';
      }).join('') : '<p class="meta">Belum ada admin untuk kecamatan ini.</p>') +
        '<div class="row" style="align-items:end"><div class="field"><label for="ae_' + k.id + '">Email admin ' + esc(k.nama) + '</label><input id="ae_' + k.id + '" type="email" placeholder="nama@contoh.go.id"></div><div class="field" style="flex:0 0 auto"><button class="btn sm" data-act="addAdm" data-k="' + k.id + '">Daftarkan</button></div></div>');
    }).join('');
};
A.addAdm = async el => {
  const k = +el.dataset.k, email = $('ae_' + k).value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('Isi email yang benar.'); return; }
  const r = await ok(sb.rpc('daftarkan_adminkec', {p_email: email, p_kec: k}));
  toast(r === 'aktif' ? 'Akun sudah ada dan kini menjadi admin kecamatan ini.' : 'Email didaftarkan. Minta yang bersangkutan membuat akun (Pelamar baru? Buat akun dengan email) memakai email ini, lalu memverifikasi emailnya.');
  tampil();
};
A.resetAdm = async el => {
  const r = await sb.auth.resetPasswordForEmail(el.dataset.e, {redirectTo: location.href.split('#')[0]});
  if (r.error) throw r.error;
  toast('Tautan reset kata sandi dikirim ke ' + el.dataset.e + '.');
};
A.cabutAdm = async el => {
  if (!confirm('Cabut hak admin kecamatan dari ' + el.dataset.e + '? Akunnya kembali menjadi akun pelamar biasa.')) return;
  await ok(sb.rpc('cabut_adminkec', {p_email: el.dataset.e}));
  toast('Hak admin dicabut.'); tampil();
};

/* ----- jumlah TPS per desa ----- */
CH.kecF = el => { S.kec = +el.value; tampil(); };
CH.tpsd = async el => { const n = Math.max(1, Math.min(75, parseInt(el.value, 10) || 1)); el.value = n; await ok(sb.from('desa').update({jumlah_tps: n}).eq('id', el.dataset.id)); toast('Tersimpan: ' + n + ' TPS'); };
V.tps = async () => {
  const ks = await ok(sb.from('kecamatan').select().order('id'));
  if (!ks.some(k => k.id == S.kec)) S.kec = ks[0].id;
  const ds = await ok(sb.from('desa').select().eq('kecamatan_id', S.kec).order('nama'));
  return card('<h2>Jumlah TPS per desa</h2><div class="field"><label for="kf">Kecamatan</label><select id="kf" data-ch="kecF">' + opts(ks.map(k => [k.id, k.nama]), S.kec) + '</select></div><p class="meta">Isi 1 sampai 75 lalu pindah kolom atau tekan Enter untuk menyimpan.</p>' +
    ds.map(d => '<div class="item row" style="align-items:center"><span>' + esc(d.nama) + '</span><input type="number" min="1" max="75" aria-label="Jumlah TPS ' + esc(d.nama) + '" data-ch="tpsd" data-id="' + d.id + '" value="' + d.jumlah_tps + '"></div>').join(''));
};

/* ----- laporan dari kecamatan ----- */
A.terima = async el => { await ok(sb.from('laporan').update({diterima: true}).eq('id', el.dataset.id)); tampil(); };
V.laporan = async () => {
  const r = await ok(sb.from('laporan').select('*, kecamatan(nama)').order('created_at', {ascending:false}));
  return card('<h2>Laporan dari kecamatan</h2>' + (r.length ? r.map(x => '<div class="item"><b>' + esc(nm(x.kecamatan)) + '</b> &middot; ' + KAT[x.kategori] + ' <span class="chip">' + (x.diterima ? 'Diterima' : 'Menunggu') + '</span><div class="meta">Pelamar ' + x.total + ', diverifikasi ' + x.diverifikasi + ', lolos ' + x.lolos + ', ditolak ' + x.ditolak + (x.catatan ? '. Catatan: ' + esc(x.catatan) : '') + '</div>' + (x.diterima ? '' : '<button class="btn sm" data-act="terima" data-id="' + x.id + '">Tandai diterima</button>') + '</div>').join('') : '<p class="meta">Belum ada laporan.</p>'));
};

/* ----- unduh daftar nama (PDF, Word, Excel) dengan kop Bawaslu ----- */
function simpanBlob(isi, nama, tipe){
  const b = new Blob(['\ufeff' + isi], {type: tipe + ';charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = nama;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function cetak(html){
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const d = f.contentWindow.document; d.open(); d.write(html); d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 1500); }, 400);
}
function kopLaporan(){
  return '<table style="width:100%;border-collapse:collapse;border:none"><tr><td style="border:none;width:90px;vertical-align:middle"><img src="' + $('logoKop').src + '" width="72" height="86" alt=""></td>' +
    '<td style="border:none;vertical-align:middle"><div style="font:bold 28pt Georgia,serif;color:#8b1a1a;letter-spacing:2px;line-height:1">BAWASLU</div>' +
    '<div style="font:bold 12pt Arial,sans-serif;text-transform:uppercase">Badan Pengawas Pemilihan Umum<br>Kabupaten Malaka</div>' +
    '<div style="font:9pt Arial,sans-serif;color:#444">Jl. Betun &ndash; Manumutin, Desa Umanen Lawalu &ndash; Kecamatan Malaka Tengah<br>E-mail: bawaslumalaka@gmail.com &middot; Website: malaka.bawaslu.go.id &middot; Kode Pos: 85762</div></td></tr></table>' +
    '<div style="border-top:4px solid #c62828;border-bottom:1.5px solid #c9a15a;height:2px;margin:6px 0 12px"></div>';
}
function laporanHtml(rows, k, st, tahun, fmt){
  const tgl = new Date().toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  const jam = new Date().toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
  const ns = fmt === 'xls' ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"' : (fmt === 'doc' ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"' : '');
  const head = '<tr><th>No</th><th>Nama</th><th>L/P</th><th>Umur</th><th>Pendidikan</th><th>Kecamatan</th><th>Desa/Kelurahan</th><th>TPS</th><th>Pengalaman kepemiluan</th><th>Status</th></tr>';
  const body = rows.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(x.nama) + '</td><td>' + esc(x.jenis_kelamin) + '</td><td>' + (x.umur_daftar != null ? x.umur_daftar : '') + '</td><td>' + esc(x.pendidikan + (x.jurusan ? ' ' + x.jurusan : '')) + '</td><td>' + esc(nm(x.kecamatan)) + '</td><td>' + esc(nm(x.desa)) + '</td><td>' + (x.no_tps || '') + '</td><td>' + esc(pengStr(x)) + '</td><td>' + esc(x.status) + '</td></tr>').join('');
  return '<!DOCTYPE html><html' + ns + '><head><meta charset="utf-8"><title>Daftar pendaftar ' + esc(KAT[k]) + '</title><style>body{font-family:Arial,sans-serif;font-size:11pt}h2{margin:0 0 4px}p{margin:0 0 10px;font-size:10pt}table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:4px 6px;font-size:10pt;vertical-align:top;text-align:left}th{background:#e8e8e8}@page{size:A4 landscape;margin:12mm}</style></head><body>' + kopLaporan() + '<h2>Daftar Pendaftar ' + esc(KAT[k]) + '</h2><p>Bawaslu Kabupaten Malaka &middot; Periode ' + tahun + ' &middot; ' + (st ? 'Status: ' + esc(st) : 'Semua status') + ' &middot; ' + tgl + ', pukul ' + jam + ' &middot; Jumlah: ' + rows.length + ' orang</p><table>' + head + body + '</table></body></html>';
}
V.unduh = async () => card('<h2>Unduh daftar nama pendaftar</h2><p class="meta">Untuk laporan harian ke pimpinan. NIK tidak disertakan. Isi file adalah data saat tombol ditekan.</p>' +
  '<div class="row"><div class="field"><label for="uk">Kategori</label><select id="uk">' + opts(Object.keys(KAT).map(k => [k, KAT[k]]), 'ptps') + '</select></div>' +
  '<div class="field"><label for="us">Status</label><select id="us"><option value="">Semua status</option>' + opts(ST, '') + '</select></div></div>' +
  '<div class="row"><button class="btn" data-act="unduh" data-fmt="xls">Unduh Excel</button><button class="btn" data-act="unduh" data-fmt="doc">Unduh Word</button><button class="btn" data-act="unduh" data-fmt="pdf">Simpan PDF</button></div>');
A.unduh = async el => {
  const k = $('uk').value, st = $('us').value, fmt = el.dataset.fmt;
  const rows = await semua(() => { let q = sb.from('pelamar').select('nama,pendidikan,jurusan,umur_daftar,jenis_kelamin,status,no_tps,pengalaman_list,ket_pengalaman,pengalaman_pemilu,desa(nama),kecamatan(nama)').eq('kategori', k).order('created_at').order('id'); if (st) q = q.eq('status', st); return q; });
  if (!rows.length) { toast('Belum ada data untuk pilihan ini.'); return; }
  rows.sort((a, b) => (nm(a.kecamatan) || '').localeCompare(nm(b.kecamatan) || '') || (nm(a.desa) || '').localeCompare(nm(b.desa) || '') || a.nama.localeCompare(b.nama));
  const kt = await ok(sb.from('periode_kategori').select('tahun').eq('kategori', k).single());
  const html = laporanHtml(rows, k, st, kt.tahun, fmt);
  const nama = 'Daftar-' + k + '-' + new Date().toISOString().slice(0, 10);
  if (fmt === 'pdf') { cetak(html); toast('Di jendela cetak, pilih tujuan "Simpan sebagai PDF".'); }
  else { simpanBlob(html, nama + (fmt === 'doc' ? '.doc' : '.xls'), fmt === 'doc' ? 'application/msword' : 'application/vnd.ms-excel'); toast(rows.length + ' nama diunduh.'); }
};


/* ----- tampilan kekosongan Admin Kabupaten: tanpa narasi kuota baku ----- */
V.kosong = async () => {
  const r = await ok(sb.from('kekosongan_pelamar').select().eq('kategori', S.k));
  let q = 0, t = 0;
  const kurang = [];
  r.forEach(x => {
    const kuota = Number(x.kuota || 0);
    q += kuota;
    t += Math.min(Number(x.terisi || 0), kuota);
    if (Number(x.terisi || 0) < kuota) kurang.push(x);
  });
  return card('<h2>Potensi kekosongan pelamar</h2>' + katSel(Object.keys(KAT)) +
    '<div class="stats"><div class="stat"><b>' + q + '</b><span>Kebutuhan</span></div><div class="stat"><b>' + t + '</b><span>Sudah ada pelamar</span></div><div class="stat"><b>' + (q - t) + '</b><span>Potensi kosong</span></div><div class="stat"><b>' + kurang.length + '</b><span>Wilayah kurang</span></div></div>') +
    card(kurang.length ? kurang.map(x => '<div class="item">' + esc([x.desa, x.kecamatan, x.no_tps ? 'TPS ' + x.no_tps : null].filter(Boolean).join(', ')) + ' <span class="chip">' + Number(x.terisi || 0) + ' dari ' + Number(x.kuota || 0) + '</span></div>').join('') : '<p class="okc">Semua wilayah sudah terpenuhi.</p>');
};
/* ----- FITUR PENCARIAN CEPAT NAMA / NIK (KHUSUS VERIFIKASI PANWASCAM) ----- */
(function(){
  const obs = new MutationObserver(() => {
    const main = document.getElementById('main');
    if (!main || document.getElementById('cari_cepat_kab')) return;
    
    // Hanya munculkan kotak pencarian jika berada di tab Verifikasi Panwascam (memiliki id="vk")
    if (document.getElementById('vk')) {
      const box = document.createElement('div');
      box.className = 'field';
      box.style.marginTop = '12px';
      box.innerHTML = '<label for="cari_cepat_kab">Cari Cepat Pelamar Panwascam (Nama atau NIK)</label>' +
        '<input id="cari_cepat_kab" type="search" placeholder="Ketik sebagian nama atau NIK pelamar...">';
      
      const firstCard = main.querySelector('.card');
      if (firstCard) firstCard.appendChild(box);

      box.querySelector('input').addEventListener('input', function(e) {
        const q = e.target.value.toLowerCase().trim();
        main.querySelectorAll(':scope > .card:not(:first-child)').forEach(c => {
          c.style.display = c.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
      });
    }
  });
  const m = document.getElementById('main');
  if (m) obs.observe(m, { childList: true });
})();


/* ===== FITUR UNDUH PDF BERITA ACARA LAMPIRAN XIII (ADMIN KABUPATEN) ===== */
(function(){
  let kunciBA = false;
  const tambahKotakBAKab = async () => {
    const main = document.getElementById('main');
    if (!main || !document.getElementById('uk') || document.getElementById('card_ba_kab')) return;
    kunciBA = true;
    const ks = await ok(sb.from('kecamatan').select().order('id'));
    const cardBA = document.createElement('div');
    cardBA.id = 'card_ba_kab';
    cardBA.className = 'card';
    cardBA.innerHTML = `
      <h2>Berita Acara Pemeriksaan Berkas (Lampiran XIII - Halaman 55)</h2>
      <p class="meta">Sistem otomatis menarik daftar pelamar yang berstatus <b>Lolos</b> dan menyusunnya ke dalam format Berita Acara resmi.</p>
      <div class="row">
        <div class="field">
          <label for="ba_kat">Kategori Seleksi</label>
          <select id="ba_kat">
            <option value="panwascam" selected>Panwaslu Kecamatan</option>
            <option value="panwasdesa">Panwaslu Kelurahan/Desa</option>
            <option value="ptps">Pengawas TPS</option>
          </select>
        </div>
        <div class="field">
          <label for="ba_kec">Wilayah Kecamatan</label>
          <select id="ba_kec">
            <option value="">Semua Kecamatan (Kabupaten Malaka)</option>
            ${ks.map(k => `<option value="${k.id}">${esc(k.nama)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="row">
        <button type="button" class="btn" style="background:#8b1a1a" onclick="cetakBAKabupaten()">Unduh PDF Berita Acara (Lampiran XIII)</button>
      </div>
    `;
    main.appendChild(cardBA);
    kunciBA = false;
  };

  window.cetakBAKabupaten = async () => {
    const kat = $('ba_kat').value;
    const kecId = $('ba_kec').value;
    const kecSelect = $('ba_kec');
    const kecNama = kecId ? kecSelect.options[kecSelect.selectedIndex].text : '';
    toast('Menyiapkan PDF Berita Acara Lampiran XIII...');

    let q = sb.from('pelamar')
      .select('*, desa(nama), kecamatan(nama)')
      .eq('kategori', kat)
      .eq('status', 'Lolos')
      .order('nama');

    if (kecId) q = q.eq('kecamatan_id', +kecId);
    const rows = await ok(q);

    if (!rows.length) {
      toast('Belum ada pelamar berstatus "Lolos" untuk pilihan ini.');
      return;
    }

    rows.sort((a, b) => (nm(a.kecamatan) || '').localeCompare(nm(b.kecamatan) || '') || a.nama.localeCompare(b.nama));

    const now = new Date();
    const hari = now.toLocaleDateString('id-ID', { weekday: 'long' });
    const tanggalTeks = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    window.unduhBeritaAcaraPDF({
      roleAdmin: 'KABUPATEN',
      namaKabupaten: 'MALAKA',
      namaKecamatan: kecNama,
      hari: hari,
      tanggalTeks: tanggalTeks,
      tempat: 'Kantor Bawaslu Kabupaten Malaka',
      jabatanSeleksi: `BAKAL CALON ANGGOTA ${KAT[kat].toUpperCase()}`,
      // Ganti nama Ketua, Sekretaris, dan Anggota Pokja Bawaslu Kab. Malaka (7 atau 9 orang)
      pokja: [
        { jabatan: 'Ketua Pokja', nama: '........................................' },
        { jabatan: 'Sekretaris Pokja', nama: '........................................' },
        { jabatan: 'Anggota Pokja', nama: '........................................' },
        { jabatan: 'Anggota Pokja', nama: '........................................' },
        { jabatan: 'Anggota Pokja', nama: '........................................' },
        { jabatan: 'Anggota Pokja', nama: '........................................' },
        { jabatan: 'Anggota Pokja', nama: '........................................' }
      ],
      pelamar: rows.map((x, i) => ({
        noPeserta: x.nomor_pendaftaran || x.no_peserta || String(i + 1).padStart(3, '0'),
        nama: x.nama,
        kecamatan: nm(x.kecamatan) || kecNama || '-',
        tglDaftar: x.created_at ? new Date(x.created_at).toLocaleDateString('id-ID') : '-',
        status: 'Lolos',
        berkas: {
          lamaran: true,
          drh: true,
          ktp: true,
          foto: true,
          ijazah: true,
          sehat: true,
          izinAtasan: !!(x.izin_atasan || x.is_asn),
          ketParpol: !!(x.ket_parpol)
        }
      }))
    });
  };

  const mainEl = document.getElementById('main');
  if (mainEl) {
    new MutationObserver(tambahKotakBAKab).observe(mainEl, { childList: true });
    tambahKotakBAKab();
  }
})();
