(async function () {
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tombolTema = el("tema");
  let tema = "gelap";
  try { tema = localStorage.getItem("runbook-tema") || "gelap"; } catch (e) {}
  const pasangTema = () => {
    document.documentElement.dataset.tema = tema;
    tombolTema.textContent = tema === "gelap" ? "Mode terang" : "Mode gelap";
  };
  tombolTema.addEventListener("click", () => {
    tema = tema === "gelap" ? "terang" : "gelap";
    try { localStorage.setItem("runbook-tema", tema); } catch (e) {}
    pasangTema();
  });
  pasangTema();
  let K = typeof KASUS !== "undefined" ? KASUS : null;
  try {
    if (!K) {
      const r = await fetch("kasus.json");
      if (!r.ok) throw 0;
      K = await r.json();
    }
  } catch (e) {
    el("tampil").innerHTML = '<p class="kosong">Data panduan gagal dimuat. Pastikan file data.js ada di folder yang sama dengan index.html dan isinya lengkap.</p>';
    return;
  }

  const KUNCI = "runbook-progres";
  let progres = {};
  try { progres = JSON.parse(localStorage.getItem(KUNCI) || "{}"); } catch (e) {}
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify(progres)); } catch (e) {} };

  const kategori = ["Semua", ...new Set(K.map((k) => k.kategori))];
  const PAL = ["#4dabf7", "#a99cff", "#ffa94d", "#38d9a9", "#ff8787", "#f783ac", "#ffd43b", "#74c0fc"];
  const warna = (c) => PAL[kategori.indexOf(c) % PAL.length];
  const IKON = { "Jaringan": "ti-network", "Wi-Fi dan AP": "ti-wifi", "PC": "ti-device-desktop", "Printer": "ti-printer", "Server dan CCTV": "ti-server-2", "Akun dan Aplikasi": "ti-user-circle", "Konfigurasi": "ti-settings" };
  const ikon = (c) => IKON[c] || "ti-tool";
  let kat = "Semua", cari = "", buka = null;
  const jumlah = (k) => (progres[k.id] || []).filter(Boolean).length;

  el("stat").innerHTML = `<span><b>${K.length}</b> panduan</span><span><b>${kategori.length - 1}</b> kategori</span><span><b>${K.reduce((s, k) => s + k.langkah.length, 0)}</b> langkah</span>`;

  if (window.KASUS_TOTAL && K.length !== window.KASUS_TOTAL) {
    el("stat").innerHTML += `<span style="color:#ff8787">Data belum lengkap: ${K.length} dari ${window.KASUS_TOTAL} panduan. Cek file data1 sampai data4.</span>`;
  }

  function tampilDaftar() {
    el("kontrol").hidden = false;
    el("chip").innerHTML = kategori.map((c) => `<button type="button" style="--w:${c === "Semua" ? "var(--aksen)" : warna(c)}" class="${c === kat ? "on" : ""}" data-kat="${esc(c)}">${c === "Semua" ? "" : `<i class="ti ${ikon(c)}"></i>`}${esc(c)}</button>`).join("");
    const q = cari.toLowerCase();
    const hasil = K.filter((k) => (kat === "Semua" || k.kategori === kat) && (!q || (k.judul + " " + k.gejala + " " + k.kata).toLowerCase().includes(q)));
    el("tampil").innerHTML = hasil.length
      ? `<div class="grid">${hasil.map((k, i) => `<button type="button" class="kasus" style="--w:${warna(k.kategori)};--i:${i}" data-id="${k.id}"><i class="ti ${ikon(k.kategori)} ik"></i><span class="tag">${esc(k.kategori)}</span><b>${esc(k.judul)}</b><span>${esc(k.gejala)}</span>${jumlah(k) ? `<span class="sel">${jumlah(k)} dari ${k.langkah.length} langkah dicoba</span>` : ""}</button>`).join("")}</div>`
      : '<p class="kosong">Tidak ada kasus yang cocok. Coba kata lain.</p>';
  }

  function tampilDetail(k) {
    el("kontrol").hidden = true;
    const p = progres[k.id] || [];
    el("tampil").innerHTML = `<article class="detail" style="--w:${warna(k.kategori)}">
      <button type="button" class="sek" data-kembali>Kembali</button>
      <h2><i class="ti ${ikon(k.kategori)} ik"></i>${esc(k.judul)}</h2><p class="gejala">${esc(k.gejala)}</p>
      <p class="prog" id="prog">${jumlah(k)} dari ${k.langkah.length} langkah dicoba</p>
      <ol class="langkah">${k.langkah.map((l, i) => `<li><label><input type="checkbox" data-i="${i}" ${p[i] ? "checked" : ""}><span>${esc(l.t)}</span></label>${l.cmd ? `<div class="cmd"><pre>${esc(l.cmd)}</pre><button type="button" class="sek" data-salin="${i}">Salin</button></div>` : ""}</li>`).join("")}</ol>
      <p class="eskalasi"><b>Kalau belum beres:</b> ${esc(k.eskalasi)}</p>
      <div class="aksi"><button type="button" class="sek" data-reset>Reset centang</button><button type="button" data-cetak>Cetak</button></div>
    </article>`;
  }

  const kasusKini = () => K.find((k) => k.id === buka);
  const tampil = el("tampil");

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.kat) { kat = t.dataset.kat; tampilDaftar(); }
    else if (t.dataset.id) { buka = t.dataset.id; tampilDetail(kasusKini()); window.scrollTo(0, 0); }
    else if ("kembali" in t.dataset) { buka = null; tampilDaftar(); }
    else if ("reset" in t.dataset) { delete progres[buka]; simpan(); tampilDetail(kasusKini()); }
    else if ("cetak" in t.dataset) window.print();
    else if (t.dataset.salin) {
      const teks = kasusKini().langkah[Number(t.dataset.salin)].cmd;
      const ok = () => { t.textContent = "Tersalin"; setTimeout(() => (t.textContent = "Salin"), 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(teks).then(ok, () => (t.textContent = "Salin manual"));
      else t.textContent = "Salin manual";
    }
  });

  tampil.addEventListener("change", (e) => {
    const c = e.target.closest("input[data-i]");
    if (!c) return;
    const k = kasusKini();
    const p = progres[k.id] || (progres[k.id] = []);
    p[Number(c.dataset.i)] = c.checked;
    simpan();
    el("prog").textContent = `${jumlah(k)} dari ${k.langkah.length} langkah dicoba`;
  });

  el("cari").addEventListener("input", (e) => { cari = e.target.value.trim(); buka = null; tampilDaftar(); });
  tampilDaftar();
})();