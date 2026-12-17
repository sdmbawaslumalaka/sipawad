"use strict";
/* PORTAL PIMPINAN SIPERLU: pemantauan pelamar, kuota Panwascam/PKD, dan kekosongan. NIK tidak ditampilkan. */
TABS.pimpinan = [['pelamar','Pelamar'],['rekap','Rekapitulasi'],['kosong','Kekosongan'],['kuota','Pengaturan Kuota']];

const LABEL_KUOTA = {panwascam:'Panwaslu Kecamatan', panwasdesa:'Panwaslu Desa/Kelurahan'};

V.pelamar = async () => {
  const r = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', S.k).order('nama'));
  const rows = r.map(x => '<div class="item"><b>' + esc(x.nama) + '</b> <span class="chip">' + esc(x.pendidikan + (x.jurusan ? ' ' + x.jurusan : '')) + '</span><span class="chip">' + esc(x.status) + '</span>' +
    (x.agama ? '<div class="meta">Agama: ' + esc(x.agama) + '</div>' : '') +
    '<div class="meta">' + esc(wil(x)) + '</div>' +
    (pengStr(x) ? '<div class="meta">Pengalaman kepemiluan: ' + esc(pengStr(x)) + '</div>' : '') + '</div>').join('');
  return card('<h2>Daftar pelamar</h2>' + katSel(Object.keys(KAT)) +
    '<p class="meta">' + r.length + ' pelamar. NIK tidak ditampilkan.</p>' +
    '<p><button class="btn" data-act="pdfPimpinan" data-kategori="' + esc(S.k) + '">Unduh PDF ' + esc(KAT[S.k]) + '</button></p>' +
    (rows || '<p class="meta">Belum ada pelamar pada kategori ini.</p>'));
};

V.rekap = async () => {
  // Mengambil juga kolom pengalaman_pemilu dan pengalaman_list untuk rekap pengalaman
  const r = await ok(sb.from('rekap_pelamar_pimpinan').select('nama,kategori,status,pendidikan,jenis_kelamin,pengalaman_pemilu,pengalaman_list').eq('kategori', S.k));
  const total = r.length;
  const terverifikasi = r.filter(x => ['Berkas diverifikasi', 'Lolos'].includes(String(x.status || '').trim())).length;
  const belumVerif = Math.max(0, total - terverifikasi);

  // 1. Hitung Rekap Pendidikan
  const pendidikan = new Map();
  r.forEach(x => {
    const label = String(x.pendidikan || 'Tidak diisi').trim() || 'Tidak diisi';
    pendidikan.set(label, (pendidikan.get(label) || 0) + 1);
  });

  // 2. Hitung Rekap Gender
  const gender = {L:0, P:0, lainnya:0};
  r.forEach(x => {
    const g = String(x.jenis_kelamin || '').trim().toLowerCase();
    if (['l','laki-laki','laki laki','pria'].includes(g)) gender.L++;
    else if (['p','perempuan','wanita'].includes(g)) gender.P++;
    else gender.lainnya++;
  });

  // 3. Hitung Rekap Pengalaman Pemilu
  let berpengalaman = 0;
  let tidakBerpengalaman = 0;
  r.forEach(x => {
    const adaList = Array.isArray(x.pengalaman_list) && x.pengalaman_list.length > 0;
    if (x.pengalaman_pemilu === true || adaList) berpengalaman++;
    else tidakBerpengalaman++;
  });

  const persen = n => total ? (n * 100 / total) : 0;

  // --- Konfigurasi Donat 1: Gender ---
  const pctL = persen(gender.L);
  const pctP = persen(gender.P);
  const degL = (pctL / 100) * 360;
  const degP = (pctP / 100) * 360;
  const donatGender = total > 0
    ? `background: conic-gradient(#2563eb 0deg ${degL}deg, #f59e0b ${degL}deg ${degL + degP}deg, #cbd5e1 ${degL + degP}deg 360deg);`
    : `background: #e2e8f0;`;

  // --- Konfigurasi Donat 2: Pendidikan ---
  const warnaPend = ['#1d4ed8', '#10b981', '#f59e0b', '#7c3aed', '#0891b2', '#ef4444'];
  const listPend = [...pendidikan.entries()].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'id'));
  let sudutAwal = 0;
  const segmenPend = [];
  listPend.forEach(([label, n], idx) => {
    const deg = (persen(n) / 100) * 360;
    const warna = warnaPend[idx % warnaPend.length];
    segmenPend.push(`${warna} ${sudutAwal}deg ${sudutAwal + deg}deg`);
    sudutAwal += deg;
  });
  const donatPend = total > 0 && segmenPend.length
    ? `background: conic-gradient(${segmenPend.join(', ')});`
    : `background: #e2e8f0;`;

  const legendaPendHtml = listPend.map(([label, n], idx) => {
    const warna = warnaPend[idx % warnaPend.length];
    const pct = persen(n);
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;">
      <span style="display:flex;align-items:center;gap:8px;font-size:0.88rem;color:#334155;font-weight:600;">
        <span style="width:11px;height:11px;border-radius:50%;background:${warna};display:inline-block;flex:none;"></span> ${esc(label)}
      </span>
      <strong style="color:#0f172a;font-size:0.9rem;">${n} (${pct.toFixed(0)}%)</strong>
    </div>`;
  }).join('');

  // --- Konfigurasi Donat 3: Pengalaman Pemilu ---
  const pctPeng = persen(berpengalaman);
  const pctNonPeng = persen(tidakBerpengalaman);
  const degPeng = (pctPeng / 100) * 360;
  const donatPeng = total > 0
    ? `background: conic-gradient(#10b981 0deg ${degPeng}deg, #64748b ${degPeng}deg 360deg);`
    : `background: #e2e8f0;`;

  // Helper Pembuat Lingkaran Donat
  const buatDonat = (styleStr, angkaTengah, labelTengah) => `
    <div style="width:140px;height:140px;border-radius:50%;${styleStr}display:flex;align-items:center;justify-content:center;margin:8px auto 16px;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
      <div style="width:94px;height:94px;border-radius:50%;background:#ffffff;display:flex;flex-direction:column;align-items:center;justify-content:center;">
        <strong style="font-size:1.55rem;color:#0f172a;line-height:1;">${angkaTengah}</strong>
        <span style="font-size:0.75rem;color:#64748b;font-weight:600;">${labelTengah}</span>
      </div>
    </div>`;

  return `
    <!-- Kartu Header & Filter Kategori -->
    <div class="card" style="border-top:4px solid #f59e0b;margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <h2 style="margin:0;">Rekapitulasi Pelamar</h2>
          <p class="meta" style="margin:2px 0 0;">Ringkasan statistik pendaftaran, pendidikan, dan pengalaman kategori <b>${esc(KAT[S.k])}</b>.</p>
        </div>
        <div style="min-width:260px;">${katSel(Object.keys(KAT))}</div>
      </div>
    </div>

    <!-- 3 Kartu Statistik Utama di Bagian Atas -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:18px;">
      <div class="card" style="margin:0;border-top:4px solid #2563eb;">
        <div style="font-size:0.85rem;font-weight:700;color:#475569;margin-bottom:6px;">Total Pelamar</div>
        <div style="font-size:2.1rem;font-weight:800;color:#0f172a;line-height:1.1;">${total}</div>
        <div class="meta" style="font-size:0.8rem !important;margin-top:6px;">Seluruh pelamar terdaftar</div>
      </div>
      <div class="card" style="margin:0;border-top:4px solid #10b981;">
        <div style="font-size:0.85rem;font-weight:700;color:#475569;margin-bottom:6px;">Terverifikasi Administrasi</div>
        <div style="font-size:2.1rem;font-weight:800;color:#047857;line-height:1.1;">${terverifikasi}</div>
        <div class="meta" style="font-size:0.8rem !important;margin-top:6px;">Berkas diverifikasi / Lolos</div>
      </div>
      <div class="card" style="margin:0;border-top:4px solid #f59e0b;">
        <div style="font-size:0.85rem;font-weight:700;color:#475569;margin-bottom:6px;">Belum Diverifikasi</div>
        <div style="font-size:2.1rem;font-weight:800;color:#b45309;line-height:1.1;">${belumVerif}</div>
        <div class="meta" style="font-size:0.8rem !important;margin-top:6px;">Menunggu proses pemeriksaan</div>
      </div>
    </div>

    <!-- 3 DIAGRAM DONAT SEJAJAR: GENDER, PENDIDIKAN, & PENGALAMAN PEMILU -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;margin-bottom:18px;">
      
      <!-- Donat 1: Keterwakilan Jenis Kelamin -->
      <div class="card" style="margin:0;border-top:4px solid #0d254c;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h3 style="margin:0 !important;border:0 !important;padding:0 !important;">Jenis Kelamin</h3>
            <span style="background:#eff6ff;color:#1d4ed8;font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:99px;">Gender</span>
          </div>
          ${buatDonat(donatGender, total, 'Pelamar')}
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="display:flex;align-items:center;gap:8px;font-size:0.88rem;color:#334155;font-weight:600;">
                <span style="width:11px;height:11px;border-radius:50%;background:#2563eb;display:inline-block;"></span> Laki-laki (L)
              </span>
              <strong style="color:#0f172a;font-size:0.9rem;">${gender.L} (${pctL.toFixed(0)}%)</strong>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="display:flex;align-items:center;gap:8px;font-size:0.88rem;color:#334155;font-weight:600;">
                <span style="width:11px;height:11px;border-radius:50%;background:#f59e0b;display:inline-block;"></span> Perempuan (P)
              </span>
              <strong style="color:#0f172a;font-size:0.9rem;">${gender.P} (${pctP.toFixed(0)}%)</strong>
            </div>
          </div>
        </div>
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:0.8rem;font-weight:700;color:${pctP >= 30 ? '#047857' : '#b45309'};">
          ${pctP >= 30 ? '✔ Keterwakilan Perempuan 30% Terpenuhi' : 'ℹ Keterwakilan Perempuan: ' + pctP.toFixed(1).replace('.', ',') + '% (Min. 30%)'}
        </div>
      </div>

      <!-- Donat 2: Jenjang Pendidikan -->
      <div class="card" style="margin:0;border-top:4px solid #2563eb;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h3 style="margin:0 !important;border:0 !important;padding:0 !important;">Jenjang Pendidikan</h3>
            <span style="background:#eff6ff;color:#1d4ed8;font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:99px;">${pendidikan.size} Tingkat</span>
          </div>
          ${buatDonat(donatPend, total, 'Pelamar')}
          <div>
            ${legendaPendHtml || '<p class="meta">Belum ada data pendidikan.</p>'}
          </div>
        </div>
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:0.8rem;font-weight:600;color:#475569;">
          Kualifikasi pendidikan terakhir pelamar
        </div>
      </div>

      <!-- Donat 3: Pengalaman Kepemiluan -->
      <div class="card" style="margin:0;border-top:4px solid #10b981;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h3 style="margin:0 !important;border:0 !important;padding:0 !important;">Pengalaman Pemilu</h3>
            <span style="background:#ecfdf5;color:#047857;font-size:0.72rem;font-weight:700;padding:2px 8px;border-radius:99px;">Rekam Jejak</span>
          </div>
          ${buatDonat(donatPeng, `${pctPeng.toFixed(0)}%`, 'Berpengalaman')}
          <div>

  const pendidikanHtml = [...pendidikan.entries()]
    .sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'id'))
    .map(([label, n]) => {
      const pct = persen(n);
      return `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="color:#0f172a;font-size:0.95rem;">${esc(label)}</strong>
          <span style="background:#dbeafe;color:#1d4ed8;font-weight:700;font-size:0.8rem;padding:2px 10px;border-radius:999px;">${n} orang (${pct.toFixed(1).replace('.', ',')}%)</span>
        </div>
        <div style="height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden;">
          <div style="height:100%;width:${pct.toFixed(2)}%;background:linear-gradient(90deg,#1d4ed8,#3b82f6);border-radius:99px;"></div>
        </div>
      </div>`;
    }).join('');

  return `
    <!-- Kartu Header & Filter Kategori -->
    <div class="card" style="border-top:4px solid #f59e0b;margin-bottom:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <h2 style="margin:0;">Rekapitulasi Pelamar</h2>
          <p class="meta" style="margin:2px 0 0;">Ringkasan statistik pendaftaran dan keterwakilan kategori <b>${esc(KAT[S.k])}</b>.</p>
        </div>
        <div style="min-width:260px;">${katSel(Object.keys(KAT))}</div>
      </div>
    </div>

    <!-- 3 Kartu Statistik Sejajar (Seperti SIPENA) -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-bottom:18px;">
      <div class="card" style="margin:0;border-top:4px solid #2563eb;">
        <div style="font-size:0.85rem;font-weight:700;color:#475569;margin-bottom:6px;">Total Pelamar</div>
        <div style="font-size:2.1rem;font-weight:800;color:#0f172a;line-height:1.1;">${total}</div>
        <div class="meta" style="font-size:0.8rem !important;margin-top:6px;">Seluruh pelamar terdaftar</div>
      </div>
      <div class="card" style="margin:0;border-top:4px solid #10b981;">
        <div style="font-size:0.85rem;font-weight:700;color:#475569;margin-bottom:6px;">Terverifikasi Administrasi</div>
        <div style="font-size:2.1rem;font-weight:800;color:#047857;line-height:1.1;">${terverifikasi}</div>
        <div class="meta" style="font-size:0.8rem !important;margin-top:6px;">Berkas diverifikasi / Lolos</div>
      </div>
      <div class="card" style="margin:0;border-top:4px solid #f59e0b;">
        <div style="font-size:0.85rem;font-weight:700;color:#475569;margin-bottom:6px;">Belum Diverifikasi</div>
        <div style="font-size:2.1rem;font-weight:800;color:#b45309;line-height:1.1;">${belumVerif}</div>
        <div class="meta" style="font-size:0.8rem !important;margin-top:6px;">Menunggu proses pemeriksaan</div>
      </div>
    </div>

    <!-- Bagian Tengah: 2 Kolom (Kiri Grafik Donat Gender, Kanan Rekap Pendidikan) -->
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px;margin-bottom:18px;">
      
      <!-- Kolom Kiri: Grafik Donat Keterwakilan Gender -->
      <div class="card" style="margin:0;border-top:4px solid #0d254c;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <h3 style="margin:0 !important;border:0 !important;padding:0 !important;">Keterwakilan Jenis Kelamin</h3>
          <span style="background:#f1f5f9;color:#475569;font-size:0.75rem;font-weight:700;padding:3px 10px;border-radius:99px;">Real-Time</span>
        </div>
        
        <div style="display:flex;align-items:center;justify-content:space-around;flex-wrap:wrap;gap:20px;my-auto;padding:10px 0;">
          <!-- Lingkaran Donat -->
          <div style="width:155px;height:155px;border-radius:50%;${donatStyle}display:flex;align-items:center;justify-content:center;position:relative;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
            <div style="width:105px;height:105px;border-radius:50%;background:#ffffff;display:flex;flex-direction:column;align-items:center;justify-content:center;">
              <strong style="font-size:1.7rem;color:#0f172a;line-height:1;">${total}</strong>
              <span style="font-size:0.78rem;color:#64748b;font-weight:600;">Pelamar</span>
            </div>
          </div>

          <!-- Legenda Kanan Donat -->
          <div style="space-y:10px;min-width:170px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:10px;">
              <span style="display:flex;align-items:center;gap:8px;font-size:0.9rem;color:#334155;font-weight:600;">
                <span style="width:12px;height:12px;border-radius:50%;background:#2563eb;display:inline-block;"></span> Laki-laki (L)
              </span>
              <strong style="color:#0f172a;font-size:0.95rem;">${gender.L} (${pctL.toFixed(0)}%)</strong>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:10px;">
              <span style="display:flex;align-items:center;gap:8px;font-size:0.9rem;color:#334155;font-weight:600;">
                <span style="width:12px;height:12px;border-radius:50%;background:#f59e0b;display:inline-block;"></span> Perempuan (P)
              </span>
              <strong style="color:#0f172a;font-size:0.95rem;">${gender.P} (${pctP.toFixed(0)}%)</strong>
            </div>
            ${gender.lainnya ? `<div style="font-size:0.8rem;color:#64748b;">Belum terpetakan: ${gender.lainnya}</div>` : ''}
          </div>
        </div>

        <div style="margin-top:14px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:0.82rem;font-weight:700;color:${pctP >= 30 ? '#047857' : '#b45309'};">
          ${pctP >= 30 ? '✔ Keterwakilan Perempuan 30% Terpenuhi' : 'ℹ Keterwakilan Perempuan Saat Ini: ' + pctP.toFixed(1).replace('.', ',') + '% (Target Min. 30%)'}
        </div>
      </div>

      <!-- Kolom Kanan: Rekap Jenjang Pendidikan -->
      <div class="card" style="margin:0;border-top:4px solid #2563eb;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <h3 style="margin:0 !important;border:0 !important;padding:0 !important;">Rekap Jenjang Pendidikan</h3>
          <span style="font-size:0.8rem;color:#2563eb;font-weight:700;">${pendidikan.size} Kategori</span>
        </div>
        ${pendidikanHtml || '<p class="meta">Belum ada data pendidikan.</p>'}
      </div>

    </div>

    <!-- Banner Bawah (Seperti Footer Card SIPENA) -->
    <div style="background:linear-gradient(95deg,#091c3e 0%,#13366d 65%,#1a468a 100%);color:#fff;border-radius:14px;padding:18px 24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;box-shadow:0 6px 16px rgba(13,30,58,0.12);">
      <div>
        <div style="font-weight:800;font-size:0.95rem;color:#fbbf24;">Transparansi & Akuntabilitas Pengawasan Pemilu</div>
        <div style="font-size:0.82rem;color:#cbd5e1;margin-top:2px;">Data rekapitulasi diperbarui secara otomatis berdasarkan basis data pendaftaran Bawaslu Kabupaten Malaka.</div>
      </div>
      <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);padding:6px 14px;border-radius:8px;font-size:0.8rem;font-weight:700;">Kategori: ${esc(KAT[S.k])}</span>
    </div>
  `;
};

V.kuota = async () => {
  const [kec, desa, qk, qd] = await Promise.all([
    ok(sb.from('kecamatan').select('id,nama').order('id')),
    ok(sb.from('desa').select('id,nama,kecamatan_id').order('kecamatan_id').order('nama')),
    ok(sb.from('kuota_panwascam').select('kecamatan_id,kuota')),
    ok(sb.from('kuota_panwasdesa').select('desa_id,kuota'))
  ]);

  // Panwascam memakai satu angka umum. Jika data lama berbeda antar-kecamatan,
  // tampilkan kosong dan minta Pimpinan menetapkan satu angka untuk menyeragamkan.
  const nilaiK = [...new Set(qk.map(x => Number(x.kuota)))];
  const seragam = qk.length === kec.length && nilaiK.length === 1;
  const kuotaUmum = seragam ? String(nilaiK[0]) : '';
  const mapD = new Map(qd.map(x => [String(x.desa_id), x.kuota]));
  const namaK = new Map(kec.map(x => [String(x.id), x.nama]));

  const barisD = desa.map(x => '<div class="item"><b>' + esc(x.nama) + '</b><div class="meta">Kecamatan ' + esc(namaK.get(String(x.kecamatan_id)) || '-') + '</div><div class="field"><label>Kuota Panwaslu Desa/Kelurahan</label><input type="number" min="0" step="1" inputmode="numeric" placeholder="Belum diatur" value="' + (mapD.has(String(x.id)) ? esc(mapD.get(String(x.id))) : '') + '" data-kuota="panwasdesa" data-id="' + x.id + '"><span class="meta">Tekan Enter untuk menyimpan. Angka 0 diperbolehkan.</span></div></div>').join('');

  return card('<h2>Pengaturan Kuota</h2>' +
    '<h3>Panwaslu Kecamatan</h3>' +
    '<p class="meta">Satu angka berlaku sama untuk seluruh ' + kec.length + ' kecamatan. Cukup isi sekali; sistem menerapkan angka tersebut ke semua kecamatan.</p>' +
    '<div class="field"><label for="kuota-panwascam-global">Kuota per kecamatan</label><input id="kuota-panwascam-global" type="number" min="0" step="1" inputmode="numeric" placeholder="' + (qk.length ? 'Nilai belum seragam — tetapkan angka' : 'Belum diatur') + '" value="' + esc(kuotaUmum) + '" data-kuota="panwascam-global"><span class="meta">Tekan Enter untuk menyimpan dan menerapkan angka yang sama ke seluruh kecamatan. Angka 0 diperbolehkan.</span></div>' +
    '<h3>Panwaslu Desa/Kelurahan (PKD)</h3>' +
    '<p class="meta">Kuota ditetapkan tersendiri untuk setiap desa/kelurahan. Angka dapat disesuaikan kapan saja.</p>' +
    (barisD || '<p class="meta">Data desa tidak tersedia.</p>') +
    '<p class="meta">Kuota PTPS tetap dikelola Admin Kabupaten. Angka kebutuhan dapat disesuaikan melalui pengaturan TPS yang tersedia di portal Admin Kabupaten.</p>');
};

CH.k = el => { S.k = el.value; tampil(); };

/* Kekosongan: kuota NULL berarti belum diatur, bukan nol. */
V.kosong = async () => {
  const r = await ok(sb.from('kekosongan_pelamar').select().eq('kategori', S.k));
  let q = 0, t = 0, belum = 0;
  const kurang = [];
  r.forEach(x => {
    if (x.kuota == null) { belum++; return; }
    q += Number(x.kuota);
    t += Math.min(Number(x.terisi || 0), Number(x.kuota));
    if (Number(x.terisi || 0) < Number(x.kuota)) kurang.push(x);
  });
  const kebutuhan = {panwascam:'sesuai kuota per kecamatan', panwasdesa:'sesuai kuota per desa/kelurahan', ptps:'1 orang per TPS'}[S.k];
  const angka = (n, label) => '<div class="stat"><b>' + n + '</b><span>' + label + '</span></div>';
  return card('<h2>Potensi kekosongan pelamar</h2>' + katSel(Object.keys(KAT)) +
    '<p class="meta">Kebutuhan: ' + kebutuhan + '. Pelamar berstatus Ditolak tidak dihitung. Wilayah yang kuotanya belum diatur tidak dihitung sebagai kuota nol.</p>' +
    '<div class="stats">' + angka(q, 'Total kuota diatur') + angka(t, 'Pelamar terhitung') + angka(q - t, 'Potensi kosong') + angka(belum, 'Wilayah belum diatur') + '</div>') +
    card(kurang.length ? kurang.map(x => '<div class="item">' + esc([x.desa, x.kecamatan, x.no_tps ? 'TPS ' + x.no_tps : null].filter(Boolean).join(', ')) + ' <span class="chip">' + Number(x.terisi || 0) + ' dari ' + Number(x.kuota) + '</span></div>').join('') : '<p class="okc">Tidak ada kekurangan pada wilayah yang kuotanya sudah diatur.</p>');
};

async function simpanKuota(el) {
  const raw = String(el.value).trim();
  if (raw === '') { toast('Isi angka kuota terlebih dahulu. Kolom kosong tidak mengubah data.'); return; }
  if (!/^\d+$/.test(raw)) { toast('Kuota harus berupa bilangan bulat 0 atau lebih.'); el.focus(); return; }
  const n = Number(raw);
  if (!Number.isSafeInteger(n)) { toast('Angka kuota tidak valid.'); return; }
  const jenis = el.dataset.kuota;
  el.disabled = true;
  try {
    if (jenis === 'panwascam-global') {
      // Satu operasi upsert menerapkan kuota umum ke seluruh kecamatan.
      const kec = await ok(sb.from('kecamatan').select('id'));
      if (!kec.length) { toast('Data kecamatan tidak tersedia.'); return; }
      const rows = kec.map(x => ({kecamatan_id: x.id, kuota: n, updated_at: new Date().toISOString()}));
      await ok(sb.from('kuota_panwascam').upsert(rows, {onConflict: 'kecamatan_id'}));
      toast('Kuota Panwascam ' + n + ' berhasil diterapkan ke seluruh ' + kec.length + ' kecamatan.');
      return;
    }
    const id = Number(el.dataset.id);
    if (jenis !== 'panwasdesa' || !Number.isInteger(id)) { toast('Data kuota tidak valid.'); return; }
    await ok(sb.from('kuota_panwasdesa').upsert({desa_id: id, kuota: n, updated_at: new Date().toISOString()}, {onConflict: 'desa_id'}));
    toast('Kuota PKD berhasil disimpan: ' + n + '.');
  } finally { el.disabled = false; }
}

document.addEventListener('keydown', e => {
  const el = e.target;
  if (e.key === 'Enter' && el && el.matches && el.matches('input[data-kuota]')) {
    e.preventDefault();
    simpanKuota(el).catch(err => toast(galat(err)));
  }
});

A.pdfPimpinan = async el => {
  const kategori = el && el.dataset.kategori;
  if (!KAT[kategori]) { toast('Kategori PDF tidak valid.'); return; }
  const w = window.open('', '_blank');
  if (!w) { toast('Izinkan pop-up untuk mengunduh PDF.'); return; }
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Daftar Pelamar</title><style>body{font:12px Arial,sans-serif;color:#111;margin:24px}h2,p{text-align:center;margin:4px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #555;padding:6px;text-align:left;vertical-align:top}th{background:#eee}.meta{font-size:11px;margin-top:6px}@media print{button{display:none}}</style></head><body><h2>BAWASLU KABUPATEN MALAKA</h2><p>DAFTAR PELAMAR ' + esc(KAT[kategori].toUpperCase()) + '</p><p class="meta">Dicetak: ' + esc(new Date().toLocaleString('id-ID')) + '</p><div id="isi">Menyiapkan data...</div></body></html>');
  w.document.close();
  try {
    const data = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', kategori).order('nama'));
    const body = data.map((x,i) => '<tr><td>' + (i+1) + '</td><td>' + esc(x.nama) + '</td><td>' + esc(x.pendidikan + (x.jurusan ? ' / ' + x.jurusan : '')) + '</td><td>' + esc(x.agama || '-') + '</td><td>' + esc(pengStr(x) || '-') + '</td><td>' + esc(wil(x)) + '</td><td>' + esc(x.status || '-') + '</td></tr>').join('');
    const target = w.document.getElementById('isi');
    if (target) target.innerHTML = '<table><thead><tr><th>No.</th><th>Nama</th><th>Pendidikan</th><th>Agama</th><th>Pengalaman Kepemiluan</th><th>Wilayah</th><th>Status</th></tr></thead><tbody>' + (body || '<tr><td colspan="7">Belum ada pelamar.</td></tr>') + '</tbody></table>';
    w.focus();
    w.print();
  } catch (err) {
    w.close();
    throw err;
  }
};
/* ----- FITUR PENCARIAN CEPAT NAMA / WILAYAH (PORTAL PIMPINAN) ----- */
(function(){
  const obs = new MutationObserver(() => {
    const main = document.getElementById('main');
    if (!main || document.getElementById('cari_cepat_pim')) return;
    // Munculkan kotak cari hanya di tab Daftar Pelamar Pimpinan
    if (document.querySelector('[data-act="pdfPimpinan"]')) {
      const box = document.createElement('div');
      box.className = 'field';
      box.style.marginTop = '12px';
      box.innerHTML = '<label for="cari_cepat_pim">Cari Cepat Pelamar (Nama, Desa, atau Kecamatan)</label>' +
        '<input id="cari_cepat_pim" type="search" placeholder="Ketik nama pelamar atau nama desa/kecamatan...">';
      const btnPdf = document.querySelector('[data-act="pdfPimpinan"]').parentElement;
      if (btnPdf) btnPdf.insertAdjacentElement('afterend', box);

      box.querySelector('input').addEventListener('input', function(e) {
        const q = e.target.value.toLowerCase().trim();
        main.querySelectorAll('.item').forEach(it => {
          it.style.display = it.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
      });
    }
  });
  const m = document.getElementById('main');
  if (m) obs.observe(m, { childList: true });
})();
