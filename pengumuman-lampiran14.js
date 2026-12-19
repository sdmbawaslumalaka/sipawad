/* ===== MENU DOWNLOAD PENGUMUMAN HASIL PENELITIAN BERKAS ADMINISTRASI (LAMPIRAN XIV - HAL. 59) ===== */
window.unduhPengumumanPDF = function(data) {
  if (!window.jspdf) {
    toast('Library PDF belum termuat. Tekan Ctrl+Shift+R untuk refresh.');
    return;
  }
  const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: Array.of(215, 330) });
  const kab = (data.namaKabupaten || 'MALAKA').toUpperCase();
  const kec = (data.namaKecamatan || '').toUpperCase();
  const isKec = data.roleAdmin === 'KECAMATAN';

  // 1. KOP SURAT
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text('BADAN PENGAWAS PEMILIHAN UMUM', 107.5, 16, { align: 'center' });
  doc.setFontSize(12);
  if (isKec) {
    doc.text('PANITIA PENGAWAS PEMILIHAN UMUM KECAMATAN ' + kec, 107.5, 22, { align: 'center' });
    doc.text('KABUPATEN ' + kab, 107.5, 27, { align: 'center' });
  } else {
    doc.text('KABUPATEN ' + kab, 107.5, 22, { align: 'center' });
  }
  doc.setLineWidth(0.7);
  doc.line(18, 31, 197, 31);
  doc.setLineWidth(0.2);
  doc.line(18, 32, 197, 32);

  // 2. JUDUL PENGUMUMAN
  doc.setFontSize(11);
  doc.text('PENGUMUMAN', 107.5, 41, { align: 'center' });
  doc.text('HASIL PENELITIAN BERKAS ADMINISTRASI', 107.5, 46, { align: 'center' });
  const subJudul = isKec
    ? 'CALON ANGGOTA ' + data.jabatanSeleksi + ' KECAMATAN ' + kec
    : 'CALON ANGGOTA ' + data.jabatanSeleksi + ' KABUPATEN ' + kab;
  doc.text(subJudul, 107.5, 51, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.text('Nomor: ....../KP.01.00/K.NT-11/....../20....', 107.5, 57, { align: 'center' });

  // 3. PARAGRAF PEMBUKA
  const wilTeks = isKec ? 'Kecamatan ' + data.namaKecamatan + ', Kabupaten ' + data.namaKabupaten : 'Kabupaten ' + data.namaKabupaten;
  const pembuka = 'Berdasarkan ketentuan Undang-Undang Nomor 7 Tahun 2017 tentang Pemilihan Umum dan Peraturan Badan Pengawas Pemilihan Umum Nomor 19 Tahun 2017 sebagaimana telah diubah beberapa kali terakhir dengan Peraturan Badan Pengawas Pemilihan Umum Nomor 17 Tahun 2023, setelah melakukan pemeriksaan kelengkapan, keabsahan, dan legalitas berkas persyaratan calon Anggota ' + data.jabatanSeleksi + ' se-' + wilTeks + ', bersama ini kami umumkan nama-nama calon yang lulus penelitian berkas administrasi sebagai berikut:';
  const linesPembuka = doc.splitTextToSize(pembuka, 179);
  doc.text(linesPembuka, 18, 66, { align: 'justify', maxWidth: 179 });

  const startTableY = 66 + (linesPembuka.length * 5) + 4;
  const lolos = (data.pelamar || new Array()).filter(p => (p.status || '').toLowerCase() === 'lolos');

  const head = Array.of(
    Array.of('NO', 'NOMOR PENDAFTARAN', 'NAMA CALON', 'JENIS KELAMIN (L/P)', 'WILAYAH')
  );

  const body = lolos.map((p, idx) => Array.of(
    idx + 1,
    p.noPeserta || '-',
    p.nama || '-',
    p.jk || '-',
    p.wilayah || '-'
  ));

  doc.autoTable({
    startY: startTableY,
    head: head,
    body: body,
    theme: 'grid',
    styles: { font: 'times', fontSize: 9.5, textColor: '#000000', lineColor: '#000000', lineWidth: 0.2, cellPadding: 2 },
    headStyles: { fillColor: '#e2e8f0', textColor: '#000000', fontStyle: 'bold', halign: 'center', valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 42, halign: 'center' },
      2: { cellWidth: 55, halign: 'left' },
      3: { cellWidth: 25, halign: 'center' },
      4: { cellWidth: 45, halign: 'left' }
    }
  });

  // 4. PARAGRAF PENUTUP (TEMPAT & JADWAL DIBIARKAN TITIK-TITIK)
  let y = doc.lastAutoTable.finalY + 8;
  if (y > 235) { doc.addPage(); y = 20; }

  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  const tahapLanjut = isKec
    ? 'Nama-nama yang telah dinyatakan lulus penelitian berkas administrasi sebagaimana tersebut di atas selanjutnya mengikuti Tes Wawancara pada hari .................... tanggal .................... bertempat di ........................................'
    : 'Nama-nama yang telah dinyatakan lulus penelitian berkas administrasi sebagaimana tersebut di atas selanjutnya mengikuti Tes Tertulis pada hari .................... tanggal .................... bertempat di ........................................';
  const linesLanjut = doc.splitTextToSize(tahapLanjut, 179);
  doc.text(linesLanjut, 18, y, { align: 'justify', maxWidth: 179 });
  y += (linesLanjut.length * 5) + 4;

  const tanggapan = 'Masyarakat dapat memberikan tanggapan dan masukan terhadap calon Anggota ' + data.jabatanSeleksi + ' yang ditujukan kepada Pokja Pembentukan ' + data.jabatanSeleksi + ' ' + wilTeks + ' (Identitas pelapor akan dirahasiakan).';
  const linesTanggapan = doc.splitTextToSize(tanggapan, 179);
  doc.text(linesTanggapan, 18, y, { align: 'justify', maxWidth: 179 });
  y += (linesTanggapan.length * 5) + 10;

  if (y > 265) { doc.addPage(); y = 20; }

  // 5. BLOK TANDA TANGAN KETUA & SEKRETARIS POKJA
  doc.text('Betun, ' + (data.tanggalTeks || '....................'), 125, y);
  doc.setFont('times', 'bold');
  doc.text('KELOMPOK KERJA PEMBENTUKAN', 18, y + 7);
  doc.text(data.jabatanSeleksi.toUpperCase(), 18, y + 12);
  doc.text(isKec ? 'KECAMATAN ' + kec : 'KABUPATEN ' + kab, 18, y + 17);

  doc.text('Ketua Pokja,', 45, y + 26, { align: 'center' });
  doc.text('Sekretaris Pokja,', 155, y + 26, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.text('( ........................................ )', 45, y + 48, { align: 'center' });
  doc.text('( ........................................ )', 155, y + 48, { align: 'center' });

  const wilFile = (isKec ? data.namaKecamatan : data.namaKabupaten) || 'MALAKA';
  doc.save('Pengumuman_Lampiran_XIV_' + data.roleAdmin + '_' + wilFile.split(' ').join('_') + '.pdf');
};

/* ===== OTOMATIS MENAMBAHKAN MENU / TOMBOL DOWNLOAD DI ADMIN KECAMATAN & KABUPATEN ===== */
(function(){
  const pasangMenuPengumuman = async () => {
    const main = document.getElementById('main');
    if (!main) return;

    // 1. Jika berada di halaman Laporan Admin Kecamatan
    if (document.getElementById('box_unduh_panwasdesa') && !document.getElementById('btn_peng_panwasdesa')) {
      ['panwasdesa', 'ptps'].forEach(kat => {
        const box = document.getElementById('box_unduh_' + kat);
        if (!box) return;
        const btnRow = box.querySelector('div[style*="display:flex"]');
        if (!btnRow) return;

        const btnP = document.createElement('button');
        btnP.id = 'btn_peng_' + kat;
        btnP.type = 'button';
        btnP.className = 'btn sm';
        btnP.style.background = '#0d254c';
        btnP.textContent = 'Unduh Pengumuman (Hal. 59)';
        btnP.onclick = () => cetakPengumumanKecamatan(kat);
        btnRow.appendChild(btnP);
      });
    }

    // 2. Jika berada di halaman Unduh Laporan Admin Kabupaten
    if (document.getElementById('uk') && !document.getElementById('card_peng_kab')) {
      const ks = await ok(sb.from('kecamatan').select().order('id'));
      const cardP = document.createElement('div');
      cardP.id = 'card_peng_kab';
      cardP.className = 'card';
      cardP.innerHTML = `
        <h2>Menu Download Pengumuman Hasil Administrasi (Lampiran XIV - Hal. 59)</h2>
        <p class="meta">Otomatis menarik daftar peserta berstatus <b>Lolos</b> ke dalam format pengumuman resmi (tempat &amp; jadwal tes dibiarkan titik-titik).</p>
        <div class="row">
          <div class="field">
            <label for="peng_kat">Kategori Seleksi</label>
            <select id="peng_kat">
              <option value="panwascam" selected>Panwaslu Kecamatan</option>
              <option value="panwasdesa">Panwaslu Kelurahan/Desa</option>
              <option value="ptps">Pengawas TPS</option>
            </select>
          </div>
          <div class="field">
            <label for="peng_kec">Wilayah Kecamatan</label>
            <select id="peng_kec">
              <option value="">Semua Kecamatan (Kabupaten Malaka)</option>
              ${ks.map(k => `<option value="${k.id}">${esc(k.nama)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="row">
          <button type="button" class="btn" style="background:#0d254c" onclick="cetakPengumumanKabupaten()">Unduh PDF Pengumuman (Lampiran XIV - Hal. 59)</button>
        </div>
      `;
      main.appendChild(cardP);
    }
  };

  window.cetakPengumumanKecamatan = async (kat) => {
    const kec = S.profile.kecamatan_id;
    if (!kec) { toast('Kecamatan tidak ditemukan.'); return; }
    toast('Menyiapkan PDF Pengumuman Halaman 59...');

    const rows = await ok(
      sb.from('pelamar')
        .select('*, desa(nama), kecamatan(nama)')
        .eq('kecamatan_id', kec)
        .eq('kategori', kat)
        .eq('status', 'Lolos')
        .order('nama')
    );

    if (!rows.length) {
      toast('Belum ada pelamar berstatus "Lolos" untuk diumumkan.');
      return;
    }

    const kecNama = S.kecNama || nm(rows[0].kecamatan) || '';
    const tanggalTeks = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    window.unduhPengumumanPDF({
      roleAdmin: 'KECAMATAN',
      namaKabupaten: 'MALAKA',
      namaKecamatan: kecNama,
      tanggalTeks: tanggalTeks,
      jabatanSeleksi: KAT[kat],
      pelamar: rows.map((x, i) => ({
        noPeserta: x.nomor_pendaftaran || x.no_peserta || String(i + 1).padStart(3, '0'),
        nama: x.nama,
        jk: x.jenis_kelamin || '-',
        wilayah: nm(x.desa) ? 'Desa/Kel. ' + nm(x.desa) : kecNama,
        status: 'Lolos'
      }))
    });
  };

  window.cetakPengumumanKabupaten = async () => {
    const kat = $('peng_kat').value;
    const kecId = $('peng_kec').value;
    const kecSelect = $('peng_kec');
    const kecNama = kecId ? kecSelect.options[kecSelect.selectedIndex].text : '';
    toast('Menyiapkan PDF Pengumuman Halaman 59...');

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
    const tanggalTeks = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    window.unduhPengumumanPDF({
      roleAdmin: 'KABUPATEN',
      namaKabupaten: 'MALAKA',
      namaKecamatan: kecNama,
      tanggalTeks: tanggalTeks,
      jabatanSeleksi: KAT[kat],
      pelamar: rows.map((x, i) => ({
        noPeserta: x.nomor_pendaftaran || x.no_peserta || String(i + 1).padStart(3, '0'),
        nama: x.nama,
        jk: x.jenis_kelamin || '-',
        wilayah: nm(x.kecamatan) || kecNama || '-',
        status: 'Lolos'
      }))
    });
  };

  const mainEl = document.getElementById('main');
  if (mainEl) {
    new MutationObserver(pasangMenuPengumuman).observe(mainEl, { childList: true });
    pasangMenuPengumuman();
  }
})();
