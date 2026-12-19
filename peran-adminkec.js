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
    '<p class="meta">Hanya pelamar Panwaslu Kel/Desa dan Pengawas TPS yang memilih Kecamatan ' + esc(S.kecNama || '') + ' yang tampil. Pelamar kecamatan lain tidak dapat dilihat atau diubah. Status "Lolos" hanya bisa diberikan setelah dokumen fisik diterima dan diverifikasi.</p>' +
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


/* ===== FITUR UNDUH LAPORAN PROFIL LENGKAP PELAMAR (ADMIN KECAMATAN) ===== */
(function(){
  const tambahTombolUnduh = () => {
    const main = document.getElementById('main');
    if (!main || !document.getElementById('cat_panwasdesa') || document.getElementById('box_unduh_panwasdesa')) return;

    ['panwasdesa', 'ptps'].forEach(kat => {
      const btnKirim = main.querySelector(`button[data-act="kirimLap"][data-k="${kat}"]`);
      if (!btnKirim) return;

      const wrap = document.createElement('div');
      wrap.id = `box_unduh_${kat}`;
      wrap.style.cssText = 'margin-top:12px;padding-top:12px;border-top:1px dashed #cbd5e1;';
      wrap.innerHTML = `
        <div style="font-size:0.82rem;font-weight:700;color:#475569;margin-bottom:6px;">Unduh Laporan Profil Lengkap (${KAT[kat]}):</div>
        <div style="margin-bottom:8px;">
          <select id="st_unduh_${kat}" style="padding:6px 8px;border-radius:6px;border:1px solid #cbd5e1;font-size:0.85rem;width:100%;max-width:300px;">
            <option value="VERIF_LOLOS" selected>Sudah Diverifikasi & Lolos</option>
            <option value="Berkas diverifikasi">Hanya Berkas Diverifikasi</option>
            <option value="Lolos">Hanya Lolos</option>
            <option value="Ditolak">Hanya Ditolak</option>
            <option value="Terdaftar">Hanya Terdaftar (Belum Diverifikasi)</option>
            <option value="SEMUA">Semua Pelamar (Tanpa Filter Status)</option>
          </select>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn sm" data-fmt="xls" onclick="unduhLapKec('${kat}','xls')">Excel (.xls)</button>
          <button type="button" class="btn sm" data-fmt="doc" onclick="unduhLapKec('${kat}','doc')">Word (.doc)</button>
          <button type="button" class="btn sm" data-fmt="pdf" onclick="unduhLapKec('${kat}','pdf')">Cetak / PDF</button>
        </div>`;
      btnKirim.insertAdjacentElement('afterend', wrap);
    });
  };

  window.unduhLapKec = async (kat, fmt) => {
    const kec = S.profile.kecamatan_id;
    if (!kec) { toast('Kecamatan tidak ditemukan.'); return; }

    const stEl = document.getElementById(`st_unduh_${kat}`);
    const pilihan = stEl ? stEl.value : 'VERIF_LOLOS';
    toast('Menyiapkan laporan profil lengkap...');

    let q = sb.from('pelamar')
      .select('*, desa(nama), kecamatan(nama)')
      .eq('kecamatan_id', kec)
      .eq('kategori', kat)
      .order('nama');

    let labelStatus = 'Semua Status';
    let slugStatus = 'Semua';

    if (pilihan === 'VERIF_LOLOS') {
      q = q.in('status', ['Berkas diverifikasi', 'Lolos']);
      labelStatus = 'Status: Berkas Diverifikasi & Lolos';
      slugStatus = 'Terverifikasi-dan-Lolos';
    } else if (pilihan !== 'SEMUA') {
      q = q.eq('status', pilihan);
      labelStatus = 'Status: ' + esc(pilihan);
      slugStatus = pilihan.replace(/\s+/g, '-');
    }

    const [rows, kt] = await Promise.all([
      ok(q),
      ok(sb.from('periode_kategori').select('tahun').eq('kategori', kat).single())
    ]);

    if (!rows.length) {
      toast('Tidak ada data pelamar sesuai pilihan status tersebut.');
      return;
    }

    rows.sort((a, b) => (nm(a.desa) || '').localeCompare(nm(b.desa) || '') || (Number(a.no_tps || 0) - Number(b.no_tps || 0)) || a.nama.localeCompare(b.nama));

    const kecNama = S.kecNama || nm(rows[0].kecamatan) || '';
    const tgl = new Date().toLocaleDateString('id-ID', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
    const logoSrc = document.getElementById('logoKop') ? document.getElementById('logoKop').src : '';
    const ns = fmt === 'xls' ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"'
             : fmt === 'doc' ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"' : '';

    const kop = `<table style="width:100%;border-collapse:collapse;border:none"><tr>
      <td style="border:none;width:85px;vertical-align:middle"><img src="${logoSrc}" width="68" height="80" alt=""></td>
      <td style="border:none;vertical-align:middle">
        <div style="font:bold 24pt Georgia,serif;color:#8b1a1a;letter-spacing:2px;line-height:1">BAWASLU</div>
        <div style="font:bold 11pt Arial,sans-serif;text-transform:uppercase">Panitia Pengawas Pemilihan Umum Kecamatan ${esc(kecNama)}<br>Kabupaten Malaka</div>
        <div style="font:8.5pt Arial,sans-serif;color:#444">Laporan Akhir Rekrutmen &middot; Website: malaka.bawaslu.go.id</div>
      </td></tr></table>
      <div style="border-top:3px solid #c62828;border-bottom:1.5px solid #c9a15a;height:2px;margin:6px 0 12px"></div>`;

    const thead = `<tr>
      <th>No</th><th>NIK</th><th>Nama Lengkap</th><th>Tempat, Tgl Lahir</th><th>Umur</th>
      <th>L/P</th><th>Agama</th><th>Pendidikan & Jurusan</th><th>Alamat Domisili</th>
      <th>Desa/Kelurahan</th>${kat === 'ptps' ? '<th>TPS</th>' : ''}<th>Pengalaman Kepemiluan</th><th>Status</th>
    </tr>`;

    const tbody = rows.map((x, i) => {
      const ttl = [x.tempat_lahir, tglID(x.tanggal_lahir)].filter(Boolean).join(', ');
      return `<tr>
        <td>${i + 1}</td>
        <td style="mso-number-format:'\\@'">${esc(x.nik)}</td>
        <td><b>${esc(x.nama)}</b></td>
        <td>${esc(ttl || '-')}</td>
        <td>${x.umur_daftar != null ? x.umur_daftar + ' th' : '-'}</td>
        <td>${esc(x.jenis_kelamin)}</td>
        <td>${esc(x.agama || '-')}</td>
        <td>${esc(x.pendidikan + (x.jurusan ? ' - ' + x.jurusan : ''))}</td>
        <td>${esc(x.alamat || '-')}</td>
        <td>${esc(nm(x.desa) || '-')}</td>
        ${kat === 'ptps' ? `<td>${x.no_tps || '-'}</td>` : ''}
        <td>${esc(pengStr(x) || '-')}</td>
        <td><b>${esc(x.status)}</b></td>
      </tr>`;
    }).join('');

    const html = `<!DOCTYPE html><html${ns}><head><meta charset="utf-8"><title>Laporan Akhir ${esc(KAT[kat])}</title>
      <style>body{font-family:Arial,sans-serif;font-size:10pt}h2{margin:0 0 4px}p{margin:0 0 10px;font-size:9.5pt}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:5px 6px;font-size:9pt;vertical-align:top;text-align:left}
      th{background:#e2e8f0;font-weight:bold}@page{size:A4 landscape;margin:10mm}</style></head>
      <body>${kop}
      <h2>Laporan Lengkap Profil Pelamar ${esc(KAT[kat])}</h2>
      <p>Kecamatan ${esc(kecNama)} &middot; Kabupaten Malaka &middot; Periode ${kt.tahun} &middot; ${labelStatus} &middot; Dicetak: ${tgl} &middot; Total: ${rows.length} orang</p>
      <table><thead>${thead}</thead><tbody>${tbody}</tbody></table></body></html>`;

    const namaFile = `Laporan-Lengkap-${kat}-${slugStatus}-Kec-${kecNama.replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}`;

    if (fmt === 'pdf') {
      const f = document.createElement('iframe');
      f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      document.body.appendChild(f);
      const d = f.contentWindow.document; d.open(); d.write(html); d.close();
      setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 1500); }, 400);
      toast('Pilih "Simpan sebagai PDF" pada jendela cetak.');
    } else {
      const blob = new Blob(['\ufeff' + html], {type: (fmt === 'doc' ? 'application/msword' : 'application/vnd.ms-excel') + ';charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = namaFile + (fmt === 'doc' ? '.doc' : '.xls');
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast(`Berhasil mengunduh ${rows.length} profil lengkap pelamar.`);
    }
  };

  const mainEl = document.getElementById('main');
  if (mainEl) {
    new MutationObserver(tambahTombolUnduh).observe(mainEl, { childList: true });
    tambahTombolUnduh();
  }
})();

/* ===== FITUR UNDUH PDF BERITA ACARA LAMPIRAN XIII (ADMIN KECAMATAN) ===== */
(function(){
  const tambahTombolBAKec = () => {
    const main = document.getElementById('main');
    if (!main || !document.getElementById('box_unduh_panwasdesa') || document.getElementById('btn_ba_panwasdesa')) return;

    ['panwasdesa', 'ptps'].forEach(kat => {
      const box = document.getElementById(`box_unduh_${kat}`);
      if (!box) return;
      const btnRow = box.querySelector('div[style*="display:flex"]');
      if (!btnRow) return;

      const btnBA = document.createElement('button');
      btnBA.id = `btn_ba_${kat}`;
      btnBA.type = 'button';
      btnBA.className = 'btn sm';
      btnBA.style.background = '#8b1a1a';
      btnBA.textContent = 'PDF Berita Acara (Lampiran XIII)';
      btnBA.onclick = () => cetakBAKecamatan(kat);
      btnRow.appendChild(btnBA);
    });
  };

  window.cetakBAKecamatan = async (kat) => {
    const kec = S.profile.kecamatan_id;
    if (!kec) { toast('Kecamatan tidak ditemukan.'); return; }
    toast('Menyiapkan PDF Berita Acara Lampiran XIII...');

    const rows = await ok(
      sb.from('pelamar')
        .select('*, desa(nama), kecamatan(nama)')
        .eq('kecamatan_id', kec)
        .eq('kategori', kat)
        .eq('status', 'Lolos')
        .order('nama')
    );

    if (!rows.length) {
      toast('Belum ada pelamar berstatus "Lolos" untuk dibuatkan Berita Acara.');
      return;
    }

    const kecNama = S.kecNama || nm(rows[0].kecamatan) || '';
    const now = new Date();
    const hari = now.toLocaleDateString('id-ID', { weekday: 'long' });
    const tanggalTeks = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    window.unduhBeritaAcaraPDF({
      roleAdmin: 'KECAMATAN',
      namaKabupaten: 'MALAKA',
      namaKecamatan: kecNama,
      hari: hari,
      tanggalTeks: tanggalTeks,
      tempat: `Sekretariat Panwaslu Kecamatan ${kecNama}`,
      jabatanSeleksi: `BAKAL CALON ${KAT[kat].toUpperCase()}`,
      // Ganti nama anggota Pokja Kecamatan sesuai SK setempat
      pokja: [
        { jabatan: 'Ketua Pokja', nama: '........................................' },
        { jabatan: 'Sekretaris Pokja', nama: '........................................' },
        { jabatan: 'Anggota Pokja', nama: '........................................' }
      ],
      pelamar: rows.map((x, i) => ({
        noPeserta: x.nomor_pendaftaran || x.no_peserta || String(i + 1).padStart(3, '0'),
        nama: x.nama,
        kecamatan: kecNama + (nm(x.desa) ? ' (' + nm(x.desa) + ')' : ''),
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
    new MutationObserver(tambahTombolBAKec).observe(mainEl, { childList: true });
    tambahTombolBAKec();
  }
})();

/* ===== TOMBOL UNDUH PENGUMUMAN HAL. 59 (ADMIN KECAMATAN) ===== */
(function(){
  const pasangTombolPengKec = () => {
    ['panwasdesa', 'ptps'].forEach(kat => {
      const box = document.getElementById('box_unduh_' + kat);
      if (!box || document.getElementById('btn_peng_' + kat)) return;
      const btnRow = box.querySelector('div[style*="display:flex"]') || box.querySelector('.row') || box;

      const btnP = document.createElement('button');
      btnP.id = 'btn_peng_' + kat;
      btnP.type = 'button';
      btnP.className = 'btn sm';
      btnP.style.background = '#0d254c';
      btnP.textContent = 'Unduh Pengumuman (Hal. 59)';
      btnP.onclick = () => {
        if (window.cetakPengumumanKecamatan) window.cetakPengumumanKecamatan(kat);
        else toast('Modul pengumuman sedang dimuat, coba klik sekali lagi.');
      };
      btnRow.appendChild(btnP);
    });
  };

  const mainEl = document.getElementById('main');
  if (mainEl) {
    new MutationObserver(() => {
      setTimeout(pasangTombolPengKec, 300);
    }).observe(mainEl, { childList: true });
    setTimeout(pasangTombolPengKec, 500);
  }
})();
