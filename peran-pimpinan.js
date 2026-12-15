"use strict";
/* PORTAL PIMPINAN: hanya melihat nama, pendidikan, wilayah, dan kekosongan. Tanpa NIK. */
TABS.pimpinan = [['pelamar','Pelamar'],['kosong','Kekosongan']];
V.pelamar = async () => {
  const r = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', S.k).order('nama'));
  return card('<h2>Daftar pelamar</h2>' + katSel(Object.keys(KAT)) + '<p class="meta">' + r.length + ' pelamar. NIK tidak ditampilkan.</p>' +
    r.map(x => '<div class="item"><b>' + esc(x.nama) + '</b> <span class="chip">' + esc(x.pendidikan + (x.jurusan ? ' ' + x.jurusan : '')) + '</span><span class="chip">' + esc(x.status) + '</span><div class="meta">' + esc(wil(x)) + '</div></div>').join(''));
};
