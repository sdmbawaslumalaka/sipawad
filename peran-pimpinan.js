"use strict";
TABS.pimpinan = [['pelamar','Pelamar'],['rekap','Rekapitulasi'],['kosong','Kekosongan'],['kuota','Pengaturan Kuota']];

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
  const r = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', S.k));
  const total = r.length;
  const terverifikasi = r.filter(x => ['Berkas diverifikasi', 'Lolos', 'Lulus'].includes(String(x.status || '').trim())).length;
  const belumVerif = Math.max(0, total - terverifikasi);
  const pendidikan = new Map(), gender = {L:0, P:0};
  let berpengalaman = 0, tidakBerpengalaman = 0;

  r.forEach(x => {
    const label = String(x.pendidikan || 'Tidak diisi').trim() || 'Tidak diisi';
    pendidikan.set(label, (pendidikan.get(label) || 0) + 1);
    const g = String(x.jenis_kelamin || '').trim().toLowerCase();
    if (['l','laki-laki','laki laki','pria'].includes(g)) gender.L++;
    else if (['p','perempuan','wanita'].includes(g)) gender.P++;
    const adaList = Array.isArray(x.pengalaman_list) && x.pengalaman_list.length > 0;
    if (x.pengalaman_pemilu === true || adaList || String(pengStr(x) || '').trim().length > 0) berpengalaman++;
    else tidakBerpengalaman++;
  });

  const pct = n => total ? (n * 100 / total) : 0;
  const degL = pct(gender.L) * 3.6, degP = pct(gender.P) * 3.6;
  const dGender = total ? `conic-gradient(#2563eb 0deg ${degL}deg, #f59e0b ${degL}deg ${degL+degP}deg, #cbd5e1 ${degL+degP}deg 360deg)` : '#e2e8f0';

  const warna = ['#1d4ed8', '#10b981', '#f59e0b', '#7c3aed', '#0891b2', '#ef4444'];
  const listPend = [...pendidikan.entries()].sort((a,b) => b[1]-a[1]);
  let sAwal = 0;
  const segPend = listPend.map(([lbl, n], i) => {
    const d = pct(n) * 3.6, w = warna[i % warna.length];
    const seg = `${w} ${sAwal}deg ${sAwal+d}deg`; sAwal += d; return seg;
  });
  const dPend = total && segPend.length ? `conic-gradient(${segPend.join(',')})` : '#e2e8f0';
  const legPend = listPend.map(([lbl, n], i) => `<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.88rem"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${warna[i%warna.length]};margin-right:6px"></i>${esc(lbl)}</span><b>${n} (${pct(n).toFixed(0)}%)</b></div>`).join('');

  const degPeng = pct(berpengalaman) * 3.6;
  const dPeng = total ? `conic-gradient(#10b981 0deg ${degPeng}deg, #64748b ${degPeng}deg 360deg)` : '#e2e8f0';
  const donat = (bg, val, sub) => `<div style="width:135px;height:135px;border-radius:50%;background:${bg};display:flex;align-items:center;justify-content:center;margin:10px auto 14px"><div style="width:90px;height:90px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:1.45rem;color:#0f172a">${val}</b><span style="font-size:.72rem;color:#64748b">${sub}</span></div></div>`;

  return `<div class="card" style="border-top:4px solid #f59e0b"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px"><div><h2 style="margin:0">Rekapitulasi Pelamar</h2><p class="meta">Ringkasan kategori <b>${esc(KAT[S.k])}</b></p></div><div style="min-width:250px">${katSel(Object.keys(KAT))}</div></div></div>` +
    `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:16px">` +
    `<div class="card" style="margin:0;border-top:4px solid #2563eb"><div class="meta">Total Pelamar</div><b style="font-size:2rem;color:#0f172a">${total}</b></div>` +
    `<div class="card" style="margin:0;border-top:4px solid #10b981"><div class="meta">Terverifikasi</div><b style="font-size:2rem;color:#047857">${terverifikasi}</b></div>` +
    `<div class="card" style="margin:0;border-top:4px solid #f59e0b"><div class="meta">Belum Diverifikasi</div><b style="font-size:2rem;color:#b45309">${belumVerif}</b></div></div>` +
    `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:16px">` +
    `<div class="card" style="margin:0;border-top:4px solid #0d254c"><h3>Jenis Kelamin</h3>${donat(dGender, total, 'Pelamar')}<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.88rem"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#2563eb;margin-right:6px"></i>Laki-laki</span><b>${gender.L} (${pct(gender.L).toFixed(0)}%)</b></div><div style="display:flex;justify-content:space-between;font-size:.88rem"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#f59e0b;margin-right:6px"></i>Perempuan</span><b>${gender.P} (${pct(gender.P).toFixed(0)}%)</b></div><p class="meta" style="margin-top:10px;font-weight:700;color:${pct(gender.P)>=30?'#047857':'#b45309'}">${pct(gender.P)>=30?'✔ Keterwakilan 30% Terpenuhi':'ℹ Perempuan: '+pct(gender.P).toFixed(1)+'% (Min. 30%)'}</p></div>` +
    `<div class="card" style="margin:0;border-top:4px solid #2563eb"><h3>Jenjang Pendidikan</h3>${donat(dPend, total, 'Pelamar')}${legPend || '<p class="meta">Belum ada data</p>'}</div>` +
    `<div class="card" style="margin:0;border-top:4px solid #10b981"><h3>Pengalaman Pemilu</h3>${donat(dPeng, pct(berpengalaman).toFixed(0)+'%', 'Pengalaman')}<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:.88rem"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#10b981;margin-right:6px"></i>Berpengalaman</span><b>${berpengalaman} (${pct(berpengalaman).toFixed(0)}%)</b></div><div style="display:flex;justify-content:space-between;font-size:.88rem"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#64748b;margin-right:6px"></i>Tidak Berpengalaman</span><b>${tidakBerpengalaman} (${pct(tidakBerpengalaman).toFixed(0)}%)</b></div></div></div>`;
};
V.kuota = async () => {
  const [kec, desa, qk, qd] = await Promise.all([
    ok(sb.from('kecamatan').select('id,nama').order('id')),
    ok(sb.from('desa').select('id,nama,kecamatan_id').order('kecamatan_id').order('nama')),
    ok(sb.from('kuota_panwascam').select('kecamatan_id,kuota')),
    ok(sb.from('kuota_panwasdesa').select('desa_id,kuota'))
  ]);
  const nilaiK = [...new Set(qk.map(x => Number(x.kuota)))];
  const kuotaUmum = (qk.length === kec.length && nilaiK.length === 1) ? String(nilaiK[0]) : '';
  const mapD = new Map(qd.map(x => [String(x.desa_id), x.kuota]));
  const namaK = new Map(kec.map(x => [String(x.id), x.nama]));
  const barisD = desa.map(x => '<div class="item"><b>' + esc(x.nama) + '</b><div class="meta">Kecamatan ' + esc(namaK.get(String(x.kecamatan_id)) || '-') + '</div><div class="field"><label>Kuota PKD</label><input type="number" min="0" step="1" value="' + (mapD.has(String(x.id)) ? esc(mapD.get(String(x.id))) : '') + '" data-kuota="panwasdesa" data-id="' + x.id + '"><span class="meta">Tekan Enter untuk simpan</span></div></div>').join('');
  return card('<h2>Pengaturan Kuota</h2><h3>Panwaslu Kecamatan</h3><p class="meta">Satu angka berlaku untuk semua ' + kec.length + ' kecamatan.</p><div class="field"><label for="kuota-panwascam-global">Kuota per kecamatan</label><input id="kuota-panwascam-global" type="number" min="0" step="1" value="' + esc(kuotaUmum) + '" data-kuota="panwascam-global"><span class="meta">Tekan Enter untuk menyimpan.</span></div><h3>Panwaslu Desa/Kelurahan (PKD)</h3>' + (barisD || '<p class="meta">Data desa tidak tersedia.</p>'));
};

async function simpanKuota(el) {
  const raw = String(el.value).trim();
  if (!/^\d+$/.test(raw)) { toast('Kuota harus bilangan bulat 0 atau lebih.'); return; }
  const n = Number(raw); el.disabled = true;
  try {
    if (el.dataset.kuota === 'panwascam-global') {
      const kec = await ok(sb.from('kecamatan').select('id'));
      await ok(sb.from('kuota_panwascam').upsert(kec.map(x => ({kecamatan_id: x.id, kuota: n, updated_at: new Date().toISOString()})), {onConflict: 'kecamatan_id'}));
      toast('Kuota Panwascam ' + n + ' diterapkan ke semua kecamatan.'); return;
    }
    await ok(sb.from('kuota_panwasdesa').upsert({desa_id: Number(el.dataset.id), kuota: n, updated_at: new Date().toISOString()}, {onConflict: 'desa_id'}));
    toast('Kuota PKD disimpan: ' + n);
  } finally { el.disabled = false; }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('input[data-kuota]')) {
    e.preventDefault(); simpanKuota(e.target).catch(err => toast(galat(err)));
  }
});

A.pdfPimpinan = async el => {
  const kategori = el && el.dataset.kategori;
  if (!KAT[kategori]) return;
  const w = window.open('', '_blank');
  if (!w) { toast('Izinkan pop-up untuk unduh PDF.'); return; }
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Daftar Pelamar</title><style>body{font:12px Arial;margin:24px}h2,p{text-align:center;margin:4px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #555;padding:6px;text-align:left}th{background:#eee}</style></head><body><h2>BAWASLU KABUPATEN MALAKA</h2><p>DAFTAR PELAMAR ' + esc(KAT[kategori].toUpperCase()) + '</p><div id="isi">Memuat...</div></body></html>');
  w.document.close();
  const data = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', kategori).order('nama'));
  const body = data.map((x,i) => '<tr><td>' + (i+1) + '</td><td>' + esc(x.nama) + '</td><td>' + esc(x.pendidikan + (x.jurusan ? ' / ' + x.jurusan : '')) + '</td><td>' + esc(x.agama || '-') + '</td><td>' + esc(pengStr(x) || '-') + '</td><td>' + esc(wil(x)) + '</td><td>' + esc(x.status || '-') + '</td></tr>').join('');
  w.document.getElementById('isi').innerHTML = '<table><thead><tr><th>No</th><th>Nama</th><th>Pendidikan</th><th>Agama</th><th>Pengalaman</th><th>Wilayah</th><th>Status</th></tr></thead><tbody>' + (body || '<tr><td colspan="7">Kosong</td></tr>') + '</tbody></table>';
  w.focus(); w.print();
};

(function(){
  const obs = new MutationObserver(() => {
    const main = document.getElementById('main');
    if (!main || document.getElementById('cari_cepat_pim')) return;
    if (document.querySelector('[data-act="pdfPimpinan"]')) {
      const box = document.createElement('div');
      box.className = 'field'; box.style.marginTop = '12px';
      box.innerHTML = '<label for="cari_cepat_pim">Cari Cepat Pelamar (Nama, Desa, atau Kecamatan)</label><input id="cari_cepat_pim" type="search" placeholder="Ketik nama pelamar atau wilayah...">';
      document.querySelector('[data-act="pdfPimpinan"]').parentElement.insertAdjacentElement('afterend', box);
      box.querySelector('input').addEventListener('input', e => {
        const q = e.target.value.toLowerCase().trim();
        main.querySelectorAll('.item').forEach(it => it.style.display = it.textContent.toLowerCase().includes(q) ? '' : 'none');
      });
    }
  });
  const m = document.getElementById('main');
  if (m) obs.observe(m, { childList: true });
})();
V.kuota = async () => {
  const [kec, desa, qk, qd] = await Promise.all([
    ok(sb.from('kecamatan').select('id,nama').order('id')),
    ok(sb.from('desa').select('id,nama,kecamatan_id').order('kecamatan_id').order('nama')),
    ok(sb.from('kuota_panwascam').select('kecamatan_id,kuota')),
    ok(sb.from('kuota_panwasdesa').select('desa_id,kuota'))
  ]);
  const nilaiK = [...new Set(qk.map(x => Number(x.kuota)))];
  const kuotaUmum = (qk.length === kec.length && nilaiK.length === 1) ? String(nilaiK[0]) : '';
  const mapD = new Map(qd.map(x => [String(x.desa_id), x.kuota]));
  const namaK = new Map(kec.map(x => [String(x.id), x.nama]));
  const barisD = desa.map(x => '<div class="item"><b>' + esc(x.nama) + '</b><div class="meta">Kecamatan ' + esc(namaK.get(String(x.kecamatan_id)) || '-') + '</div><div class="field"><label>Kuota PKD</label><input type="number" min="0" step="1" value="' + (mapD.has(String(x.id)) ? esc(mapD.get(String(x.id))) : '') + '" data-kuota="panwasdesa" data-id="' + x.id + '"><span class="meta">Tekan Enter untuk simpan</span></div></div>').join('');
  return card('<h2>Pengaturan Kuota</h2><h3>Panwaslu Kecamatan</h3><p class="meta">Satu angka berlaku untuk semua ' + kec.length + ' kecamatan.</p><div class="field"><label for="kuota-panwascam-global">Kuota per kecamatan</label><input id="kuota-panwascam-global" type="number" min="0" step="1" value="' + esc(kuotaUmum) + '" data-kuota="panwascam-global"><span class="meta">Tekan Enter untuk menyimpan.</span></div><h3>Panwaslu Desa/Kelurahan (PKD)</h3>' + (barisD || '<p class="meta">Data desa tidak tersedia.</p>'));
};

async function simpanKuota(el) {
  const raw = String(el.value).trim();
  if (!/^\d+$/.test(raw)) { toast('Kuota harus bilangan bulat 0 atau lebih.'); return; }
  const n = Number(raw); el.disabled = true;
  try {
    if (el.dataset.kuota === 'panwascam-global') {
      const kec = await ok(sb.from('kecamatan').select('id'));
      await ok(sb.from('kuota_panwascam').upsert(kec.map(x => ({kecamatan_id: x.id, kuota: n, updated_at: new Date().toISOString()})), {onConflict: 'kecamatan_id'}));
      toast('Kuota Panwascam ' + n + ' diterapkan ke semua kecamatan.'); return;
    }
    await ok(sb.from('kuota_panwasdesa').upsert({desa_id: Number(el.dataset.id), kuota: n, updated_at: new Date().toISOString()}, {onConflict: 'desa_id'}));
    toast('Kuota PKD disimpan: ' + n);
  } finally { el.disabled = false; }
}

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('input[data-kuota]')) {
    e.preventDefault(); simpanKuota(e.target).catch(err => toast(galat(err)));
  }
});

A.pdfPimpinan = async el => {
  const kategori = el && el.dataset.kategori;
  if (!KAT[kategori]) return;
  const w = window.open('', '_blank');
  if (!w) { toast('Izinkan pop-up untuk unduh PDF.'); return; }
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Daftar Pelamar</title><style>body{font:12px Arial;margin:24px}h2,p{text-align:center;margin:4px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #555;padding:6px;text-align:left}th{background:#eee}</style></head><body><h2>BAWASLU KABUPATEN MALAKA</h2><p>DAFTAR PELAMAR ' + esc(KAT[kategori].toUpperCase()) + '</p><div id="isi">Memuat...</div></body></html>');
  w.document.close();
  const data = await ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', kategori).order('nama'));
  const body = data.map((x,i) => '<tr><td>' + (i+1) + '</td><td>' + esc(x.nama) + '</td><td>' + esc(x.pendidikan + (x.jurusan ? ' / ' + x.jurusan : '')) + '</td><td>' + esc(x.agama || '-') + '</td><td>' + esc(pengStr(x) || '-') + '</td><td>' + esc(wil(x)) + '</td><td>' + esc(x.status || '-') + '</td></tr>').join('');
  w.document.getElementById('isi').innerHTML = '<table><thead><tr><th>No</th><th>Nama</th><th>Pendidikan</th><th>Agama</th><th>Pengalaman</th><th>Wilayah</th><th>Status</th></tr></thead><tbody>' + (body || '<tr><td colspan="7">Kosong</td></tr>') + '</tbody></table>';
  w.focus(); w.print();
};

(function(){
  const obs = new MutationObserver(() => {
    const main = document.getElementById('main');
    if (!main || document.getElementById('cari_cepat_pim')) return;
    if (document.querySelector('[data-act="pdfPimpinan"]')) {
      const box = document.createElement('div');
      box.className = 'field'; box.style.marginTop = '12px';
      box.innerHTML = '<label for="cari_cepat_pim">Cari Cepat Pelamar (Nama, Desa, atau Kecamatan)</label><input id="cari_cepat_pim" type="search" placeholder="Ketik nama pelamar atau wilayah...">';
      document.querySelector('[data-act="pdfPimpinan"]').parentElement.insertAdjacentElement('afterend', box);
      box.querySelector('input').addEventListener('input', e => {
        const q = e.target.value.toLowerCase().trim();
        main.querySelectorAll('.item').forEach(it => it.style.display = it.textContent.toLowerCase().includes(q) ? '' : 'none');
      });
    }
  });
  const m = document.getElementById('main');
  if (m) obs.observe(m, { childList: true });
})();


/* ===== PEMBARUAN TAB KEKOSONGAN & FILTER WILAYAH (PKD & PTPS) ===== */
CH.k = el => { S.k = el.value; S.kkec = ''; S.kdesa = ''; tampil(); };
CH.kkec = el => { S.kkec = el.value; S.kdesa = ''; tampil(); };
CH.kdesa = el => { S.kdesa = el.value; tampil(); };

V.kosong = async () => {
  const katAktif = S.k || 'panwascam';
  const isCam = katAktif === 'panwascam';
  const isTps = katAktif === 'ptps';
  const isPkd = !isCam && !isTps;

  const [r, pel, ks, ds] = await Promise.all([
    ok(sb.from('kekosongan_pelamar').select().eq('kategori', katAktif)),
    ok(sb.from('rekap_pelamar_pimpinan').select().eq('kategori', katAktif)),
    ok(sb.from('kecamatan').select('id,nama').order('id')),
    ok(sb.from('desa').select('id,nama,kecamatan_id').order('nama'))
  ]);

  const norm = s => String(s || '').toLowerCase().replace(/^(kecamatan|kec\.|desa|kelurahan|kel\.)\s+/i, '').trim();
  const mapKec = new Map(ks.map(k => [String(k.id), k.nama]));
  const mapDesa = new Map(ds.map(d => [String(d.id), d.nama]));

  const parsePel = p => {
    const teksWil = String(wil(p) || '');
    const parts = teksWil.split(/[,·|-]/).map(s => norm(s));
    const pKec = norm(typeof p.kecamatan === 'object' ? p.kecamatan?.nama : p.kecamatan);
    const pDesa = norm(typeof p.desa === 'object' ? p.desa?.nama : p.desa);
    const mTps = teksWil.match(/\btps\s*0*(\d+)\b/i);
    const pTps = p.no_tps != null ? Number(p.no_tps) : (mTps ? Number(mTps[1]) : null);
    return { raw: p, parts, teksLower: teksWil.toLowerCase(), pKec, pDesa, pTps };
  };

  const pelParsed = pel.map(parsePel);

  const cocokWilayah = (pObj, kecTarget, desaTarget, tpsTarget) => {
    const kN = norm(kecTarget);
    const dN = norm(desaTarget);
    const kecOk = pObj.pKec ? (pObj.pKec === kN) : (pObj.parts.includes(kN) || pObj.teksLower.includes(kN));
    if (isCam) return kecOk;
    const desaOk = pObj.pDesa ? (pObj.pDesa === dN) : (pObj.parts.includes(dN) || pObj.teksLower.includes(dN));
    if (isPkd) return kecOk && desaOk;
    return kecOk && desaOk && pObj.pTps === Number(tpsTarget);
  };

  let list = r.filter(x => x.kuota != null || Number(x.terisi || 0) > 0);

  pelParsed.forEach(pObj => {
    const sudahAda = list.some(x => cocokWilayah(pObj, x.kecamatan, x.desa, x.no_tps));
    if (!sudahAda) {
      const kecObj = ks.find(k => cocokWilayah(pObj, k.nama, '', null) || pObj.parts.includes(norm(k.nama)));
      const desaObj = ds.find(d => (!kecObj || String(d.kecamatan_id) === String(kecObj.id)) && (pObj.pDesa === norm(d.nama) || pObj.parts.includes(norm(d.nama))));
      list.push({
        kecamatan: kecObj ? kecObj.nama : (pObj.pKec || '-'),
        desa: desaObj ? desaObj.nama : (pObj.pDesa || '-'),
        no_tps: pObj.pTps,
        kuota: isTps ? 1 : null,
        terisi: 1
      });
    }
  });

  if (!isCam && S.kkec) {
    const namaK = norm(mapKec.get(String(S.kkec)));
    list = list.filter(x => norm(x.kecamatan) === namaK);
  }
  if (isTps && S.kdesa) {
    const namaD = norm(mapDesa.get(String(S.kdesa)));
    list = list.filter(x => norm(x.desa) === namaD);
  }

  let sumKuota = 0, sumPelamar = 0, sumLulus = 0;

  const barisTabel = list.map(x => {
    const adaKuota = x.kuota != null;
    const k = adaKuota ? Number(x.kuota) : 0;
    const cocokPel = pelParsed.filter(pObj => cocokWilayah(pObj, x.kecamatan, x.desa, x.no_tps));

    const jmlPelamar = Math.max(cocokPel.length, Number(x.terisi || 0));
    const hitungLolos = cocokPel.filter(pObj => ['lolos', 'lulus'].includes(String(pObj.raw.status || '').trim().toLowerCase())).length;
    const jmlLulus = hitungLolos > 0 ? hitungLolos : Number(x.terisi || 0);
    const kosong = adaKuota ? Math.max(0, k - jmlLulus) : 0;

    sumKuota += k; sumPelamar += jmlPelamar; sumLulus += jmlLulus;

    const wilLabel = isCam ? esc(x.kecamatan)
      : isPkd ? `<b>${esc(x.desa)}</b><div class="meta" style="font-size:12px!important">Kec. ${esc(x.kecamatan)}</div>`
      : `<b>TPS ${esc(x.no_tps || '-')}</b> — ${esc(x.desa)}<div class="meta" style="font-size:12px!important">Kec. ${esc(x.kecamatan)}</div>`;

    const badgeKosong = !adaKuota ? `<span class="chip tone-kuning">Kuota belum diatur</span>`
      : kosong > 0 ? `<span class="chip tone-merah">Kurang ${kosong}</span>` : `<span class="chip tone-hijau">Terpenuhi</span>`;

    return `<tr><td>${wilLabel}</td><td><b>${adaKuota ? k : '-'}</b></td><td>${jmlPelamar}</td><td><b style="color:#047857">${jmlLulus}</b></td><td>${badgeKosong}</td></tr>`;
  }).join('');

  const sumKosong = Math.max(0, sumKuota - sumLulus);
  const desaFiltered = S.kkec ? ds.filter(d => String(d.kecamatan_id) === String(S.kkec)) : ds;

  const filterHtml = `<div class="row" style="margin-top:10px">
    <div class="field"><label for="fk_kat">Kategori</label><select id="fk_kat" data-ch="k">${opts(Object.keys(KAT).map(k => [k, KAT[k]]), katAktif)}</select></div>
    ${!isCam ? `<div class="field"><label for="kkec">Filter Kecamatan</label><select id="kkec" data-ch="kkec"><option value="">Semua Kecamatan</option>${opts(ks.map(k => [k.id, k.nama]), S.kkec || '')}</select></div>` : ''}
    ${isTps ? `<div class="field"><label for="kdesa">Filter Desa/Kelurahan</label><select id="kdesa" data-ch="kdesa"><option value="">Semua Desa</option>${opts(desaFiltered.map(d => [d.id, d.nama]), S.kdesa || '')}</select></div>` : ''}
  </div>`;

  return card(`<h2>Potensi Kekosongan Pelamar</h2>${filterHtml}
    <div class="stats" style="margin-top:14px">
      <div class="stat"><b>${sumKuota}</b><span>Kuota Ditetapkan</span></div>
      <div class="stat"><b>${sumPelamar}</b><span>Pelamar</span></div>
      <div class="stat"><b>${sumLulus}</b><span>Pelamar Lulus</span></div>
      <div class="stat"><b>${sumKosong}</b><span>Potensi Kosong</span></div>
    </div>`) +
    card(`<h3>Rincian Keterisian Per Wilayah</h3><div style="overflow-x:auto"><table class="tbl"><thead><tr>
      <th>${isCam ? 'Kecamatan' : isPkd ? 'Desa / Kelurahan' : 'Nomor TPS & Desa'}</th>
      <th>Kuota Ditetapkan</th><th>Pelamar</th><th>Pelamar Lulus</th><th>Potensi Kosong</th>
    </tr></thead><tbody>${barisTabel || '<tr><td colspan="5" class="meta">Belum ada kuota atau pelamar untuk filter wilayah ini.</td></tr>'}</tbody></table></div>`);
};
