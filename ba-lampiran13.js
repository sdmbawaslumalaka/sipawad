"use strict";
/* GENERATOR PDF BERITA ACARA PEMERIKSAAN BERKAS (LAMPIRAN XIII - HAL. 55) */
window.unduhBeritaAcaraPDF = function(data) {
  if (!window.jspdf) {
    toast('Library PDF belum termuat. Tekan Ctrl+Shift+R untuk refresh halaman.');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [330, 215]
  });

  const kab = (data.namaKabupaten || 'MALAKA').toUpperCase();
  const kec = (data.namaKecamatan || '').toUpperCase();
  const isKec = data.roleAdmin === 'KECAMATAN';

  // 1. KOP & LABEL LAMPIRAN XIII
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.text('BADAN PENGAWAS PEMILIHAN UMUM', 14, 15);
  doc.text('KABUPATEN ' + kab, 14, 20);

  doc.setFontSize(8);
  doc.rect(235, 10, 81, 13);
  doc.text('LAMPIRAN XIII BERITA ACARA', 275.5, 14, { align: 'center' });
  doc.text('PEMERIKSAAN KELENGKAPAN BERKAS', 275.5, 17.5, { align: 'center' });
  doc.text('PERSYARATAN ADMINISTRASI PESERTA', 275.5, 21, { align: 'center' });

  // 2. JUDUL & PARAGRAF PEMBUKA
  doc.setFontSize(11);
  doc.text('BERITA ACARA PEMERIKSAAN BERKAS PERSYARATAN ADMINISTRASI', 165, 30, { align: 'center' });
  const subJudul = isKec
    ? 'PESERTA PENDAFTAR BARU ' + data.jabatanSeleksi + ' KECAMATAN ' + kec
    : 'PESERTA PENDAFTAR BARU ' + data.jabatanSeleksi + ' KABUPATEN ' + kab;
  doc.text(subJudul, 165, 35, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  const wilayahTeks = isKec
    ? 'Kecamatan ' + data.namaKecamatan + ', Kabupaten ' + data.namaKabupaten
    : 'Kabupaten ' + data.namaKabupaten;
  const pembuka = 'Pada hari ' + data.hari + ', tanggal ' + data.tanggalTeks + ', bertempat di ' + data.tempat + ', Pokja Pembentukan Panwaslu untuk ' + wilayahTeks + ', melakukan pemeriksaan kelengkapan berkas persyaratan bakal calon dengan rincian sebagaimana dalam tabel di bawah ini:';
  doc.text(doc.splitTextToSize(pembuka, 302), 14, 43);

  // 3. FILTER PELAMAR LOLOS & SUSUN TABEL 17 KOLOM
  const pelamarLolos = (data.pelamar || []).filter(p => (p.status || '').toLowerCase() === 'lolos');
  const hStyle = { halign: 'center', valign: 'middle' };

  const head = [
    [
      { content: 'NO', rowSpan: 3, styles: hStyle },
      { content: 'NO.\nPESERTA', rowSpan: 3, styles: hStyle },
      { content: 'NAMA\nPESERTA', rowSpan: 3, styles: hStyle },
      { content: 'MELAMAR\nUNTUK\nKECAMATAN\nMANA?', rowSpan: 3, styles: hStyle },
      { content: 'Tgl\nDaftar', rowSpan: 3, styles: hStyle },
      { content: 'LAMPIRAN', colSpan: 9, styles: hStyle },
      { content: 'KETE-\nRANGAN', colSpan: 2, styles: hStyle }
    ],
    [
      { content: 'SURAT KETERANGAN', colSpan: 8, styles: hStyle },
      { content: 'SURAT\nPERNYATAAN', rowSpan: 1, styles: hStyle },
      { content: 'Lengkap', rowSpan: 2, styles: hStyle },
      { content: 'Tdk\nLengkap', rowSpan: 2, styles: hStyle }
    ],
    [
      { content: 'Surat\nlamaran', styles: hStyle },
      { content: 'Daftar\nRiwayat\nHidup', styles: hStyle },
      { content: 'Identitas\n(KTP)', styles: hStyle },
      { content: 'Pas Foto\n4 x 6\n(3 lbr)', styles: hStyle },
      { content: 'Fotokopi\nIjazah', styles: hStyle },
      { content: 'Surat\nKet.\nSehat', styles: hStyle },
      { content: 'Surat izin\natasan\nlangsung*', styles: hStyle },
      { content: 'Surat ket.\npengurus\nparpol*', styles: hStyle },
      { content: 'Surat\nPernyataan\nBermeterai\nRp.10.000,-', styles: hStyle }
    ],
    ['', '', '', '', '', '1', '2', '3', '4', '5', '6', '7', '8', '9', '', '']
  ];

  const body = pelamarLolos.map((p, idx) => {
    const b = p.berkas || {};
    return [
      idx + 1,
      p.noPeserta || '-',
      p.nama || '-',
      p.kecamatan || '-',
      p.tglDaftar || '-',
      b.lamaran ? 'V' : 'X',
      b.drh ? 'V' : 'X',
      b.ktp ? 'V' : 'X',
      b.foto ? 'V' : 'X',
      b.ijazah ? 'V' : 'X',
      b.sehat ? 'V' : 'X',
      b.izinAtasan ? 'V' : 'X',
      b.ketParpol ? 'V' : 'X',
      'V',
      'V',
      ''
    ];
  });

  doc.autoTable({
    startY: 53,
    head: head,
    body: body,
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 8,
      textColor: [0, 0, 0],
      lineColor: [0, 0, 0],
      lineWidth: 0.2,
      cellPadding: 1.5,
      halign: 'center'
    },
    headStyles: {
      fillColor: [226, 232, 240],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 7.5
    },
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
  doc.text('Tanggal: ' + data.tanggalTeks, ttdX, finalY + 8);
  doc.setFont('times', 'bold');
  doc.text('KELOMPOK KERJA PEMBENTUKAN PANWASLU ' + data.roleAdmin, ttdX, finalY + 13);
  doc.text(isKec ? 'KECAMATAN ' + kec : 'KABUPATEN ' + kab, ttdX, finalY + 18);

  doc.setFont('times', 'normal');
  let currentTtdY = finalY + 26;
  (data.pokja || []).forEach((anggota, idx) => {
    if (currentTtdY > 200) {
      doc.addPage();
      currentTtdY = 20;
    }
    doc.text((idx + 1) + '. ' + anggota.nama + ' (' + anggota.jabatan + ')', ttdX, currentTtdY);
    doc.text('(........................................)', ttdX + 85, currentTtdY);
    currentTtdY += 8;
  });

  const wilFile = (isKec ? data.namaKecamatan : data.namaKabupaten) || 'MALAKA';
  doc.save('BA_Lampiran_XIII_' + data.roleAdmin + '_' + wilFile.replace(/\s+/g, '_') + '.pdf');
};
