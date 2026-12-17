"use strict";
/* PORTAL ADMIN KECAMATAN: memeriksa berkas Panwaslu Kel/Desa dan Pengawas TPS di KECAMATANNYA SENDIRI. */
TABS.adminkec = [['pelamar','Pelamar'],['lapkec','Laporan']];
CH.fs = el => { S.fs = el.value; tampil(); };
V.pelamar = async () => {
  const kec = S.profile.kecamatan_id;
  if (!kec) return card('<p class="err">Akun ini belum dikaitkan ke kecamatan. Hubungi admin kabupaten.</p>');
  if (S.k === 'panwascam') S.k = 'panwasdesa';
  let q = sb.from('pelamar').select('*, desa(nama)').eq('kecamatan_id', kec).eq('kategori', S.k).order('nama');
  if (S.fs) q = q.eq('status', S.fs);
  const r = await ok(q);
  return card('<h2>Pelamar Kecamatan ' + esc(S.kecNama || '') + '</h2><div class="row">' + katSel(['panwasdesa','ptps']) + statusSel('fs', 'fs', S.fs) + '</div>' +
    '<p class="meta">Hanya pelamar Panwaslu Kel/Desa dan Pengawas TPS yang memilih Kecamatan ' + esc(S.kecNama || '') + ' yang tampil. Pelamar kecamatan lain tidak dapat dilihat atau diubah. Status "Lolos" hanya bisa diberikan setelah berkas online dan dokumen fisik sama-sama terverifikasi.</p>' +
    '<p class="meta"><b>' + r.length + '</b> pelamar</p>') +
    (r.length ? r.map(kartuPelamar).join('') : card('<p class="meta">Belum ada pelamar yang cocok dengan pilihan ini.</p>'));
};
V.lapkec = async () => {
  const kec = S.profile.kecamatan_id;
  if (!kec) return card('<p class="err">Akun ini belum dikaitkan ke kecamatan.</p>');
  const p = await ok(sb.from('pelamar').select('kategori,status').eq('kecamatan_id', kec).in('kategori', ['panwasdesa','ptps']));
  const l = await ok(sb.from('laporan').select().eq('kecamatan_id', kec).order('created_at', {ascending:false}));
  const c = (k, s) => p.filter(x => x.kategori === k && (!s || x.status === s)).length;
  return ['panwasdesa','ptps'].map(k => card('<h2>Laporan ' + KAT[k] + '</h2><div class="stats"><div class="stat"><b>' + c(k) + '</b><span>Pelamar</span></div><div class="stat"><b>' + c(k,'Berkas diverifikasi') + '</b><span>Diverifikasi</span></div><div class="stat"><b>' + c(k,'Lolos') + '</b><span>Lolos</span></div><div class="stat"><b>' + c(k,'Ditolak') + '</b><span>Ditolak</span></div></div>' +
    '<div class="field"><label for="cat_' + k + '">Catatan</label><input id="cat_' + k + '"></div><button class="btn" data-act="kirimLap" data-k="' + k + '">Kirim ke admin kabupaten</button>')).join('') +
    card('<h2>Laporan terkirim</h2>' + (l.length ? l.map(x => '<div class="item"><b>' + KAT[x.kategori] + '</b> &middot; periode ' + x.periode + ' <span class="chip">' + (x.diterima ? 'Diterima' : 'Menunggu') + '</span><div class="meta">Pelamar ' + x.total + ', lolos ' + x.lolos + '</div></div>').join('') : '<p class="meta">Belum ada.</p>'));
};
A.kirimLap = async el => {
  const k = el.dataset.k, kec = S.profile.kecamatan_id;
  const t = await ok(sb.from('periode_kategori').select('tahun').eq('kategori', k).single());
  const rows = await ok(sb.from('pelamar').select('status').eq('kecamatan_id', kec).eq('kategori', k));
  const n = s => rows.filter(x => x.status === s).length;
  await ok(sb.from('laporan').insert({kecamatan_id: kec, kategori: k, periode: t.tahun, total: rows.length, diverifikasi: n('Berkas diverifikasi'), lolos: n('Lolos'), ditolak: n('Ditolak'), catatan: $('cat_' + k).value.trim() || null}));
  toast('Laporan terkirim ke admin kabupaten.'); tampil();
};
/* ----- FITUR PENCARIAN CEPAT NAMA / NIK (KHUSUS MENU PELAMAR ADMIN KECAMATAN) ----- */
(function(){
  const obs = new MutationObserver(() => {
    const main = document.getElementById('main');
    if (!main || document.getElementById('cari_cepat_kec')) return;

    // Hanya munculkan kotak pencarian jika berada di menu Pelamar (memiliki id="fs")
    if (document.getElementById('fs')) {
      const box = document.createElement('div');
      box.className = 'field';
      box.style.marginTop = '12px';
      box.innerHTML = '<label for="cari_cepat_kec">Cari Cepat Pelamar (Nama, NIK, atau Desa)</label>' +
        '<input id="cari_cepat_kec" type="search" placeholder="Ketik sebagian nama, NIK, atau nama desa...">';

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
