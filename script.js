// ===== NAVBAR (dipakai di semua halaman) =====
const daftarMenu = [
  ["index.html", "Home"],
  ["about.html", "About Me"],
  ["skills.html", "Skills"],
  ["portfolio.html", "Portfolio"],
  ["RHS.html", "Rahasia"],
  ["contact.html", "Contact"]
];
const halamanAktif = location.pathname.split("/").pop() || "index.html";

document.getElementById("navbar").innerHTML = `
  <nav class="navbar navbar-expand-lg">
    <div class="container">
      <a class="navbar-brand fw-bold" href="index.html">rdyz_7</a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu" aria-label="Buka menu">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="menu">
        <ul class="navbar-nav ms-auto gap-1">
          ${daftarMenu.map(([link, teks]) => `
            <li class="nav-item">
              <a class="nav-link ${link === halamanAktif ? "active" : ""}" href="${link}">${teks}</a>
            </li>`).join("")}
        </ul>
      </div>
    </div>
  </nav>`;

// ===== FOOTER (dipakai di semua halaman) =====
document.getElementById("footer").innerHTML = `
  <footer>
    <canvas id="kanvasGunung" aria-hidden="true"></canvas>
    <div class="alas">&copy; ${new Date().getFullYear()} rdyz_7</div>
  </footer>`;

// ===== GUNUNG ES REALISTIS =====
function gambarGunung() {
  const cv = document.getElementById("kanvasGunung");
  const ctx = cv.getContext("2d");
  const L = (cv.width = cv.clientWidth);
  const T = (cv.height = cv.clientHeight);
  const skala = T / 220;

  // Angka acak yang selalu sama, supaya bentuk gunung tidak berubah antar halaman
  let benih = 7;
  const tabel = Array.from({ length: 65536 }, () => (benih = (benih * 16807) % 2147483647) / 2147483647);
  const titik = (x, y) => tabel[((y & 255) << 8) | (x & 255)];

  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
    const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
    const atas = titik(xi, yi) + (titik(xi + 1, yi) - titik(xi, yi)) * u;
    const bawah = titik(xi, yi + 1) + (titik(xi + 1, yi + 1) - titik(xi, yi + 1)) * u;
    return atas + (bawah - atas) * v;
  }
  const fraktal = (x, y) =>
    noise(x, y) * 0.53 + noise(x * 2.1, y * 2.1) * 0.27 +
    noise(x * 4.3, y * 4.3) * 0.13 + noise(x * 8.7, y * 8.7) * 0.07;

  const batas = (n) => Math.max(0, Math.min(1, n));
  const campur = (a, b, t) => a.map((nilai, i) => nilai + (b[i] - nilai) * t);

  // Posisi puncak: [x, y] pada bidang 1440 x 220
  const puncakJauh = [[-60, 100], [130, 80], [330, 96], [660, 62], [900, 86], [1300, 70], [1520, 98]];
  const puncakUtama = [[-120, 110], [170, 62], [480, 16], [810, 78], [1130, 30], [1420, 72], [1640, 100]];

  // Garis tepi sebuah puncak pada posisi x
  const tepi = (p, x, landai, kasar) =>
    p[1] + Math.abs(x - p[0]) * landai +
    (fraktal(x / 55, p[1]) - 0.5) * kasar + (noise(x / 9, p[1]) - 0.5) * 5;

  // Warna satu titik pada lereng gunung utama (batu, salju, cahaya, kabut)
  function warnaLereng(x, y, [pX, pY]) {
    const turun = Math.max(0, y - pY);
    const punggung = pX + (fraktal(turun / 14, pX / 100) - 0.5) * (14 + turun * 0.9);
    const arah = x < punggung ? -1 : 1;
    const u = x - arah * turun * 0.85 + fraktal(x / 30, y / 30) * 16;   // alur mengikuti lereng
    const alur = fraktal(u / 17 + 0.18, y / 75) - fraktal(u / 17 - 0.18, y / 75);
    const butir = fraktal(x / 5, y / 5) - 0.5;
    const cahaya = batas((arah < 0 ? 0.74 : 0.22) - alur * arah * 2.6 + butir * 0.5);

    const batu = campur([13, 27, 39], [88, 114, 132], cahaya);
    const es = campur([62, 105, 142], [236, 248, 253], cahaya);
    const tinggi = 1 - turun / 105;
    const salju = batas((tinggi + (fraktal(u / 13, y / 34) - 0.52) * 2.3 + butir * 0.5 - 0.42) * 5);
    return campur(campur(batu, es, salju), [46, 88, 112], batas((y - 105) / 75));
  }

  const gambar = ctx.createImageData(L, T);
  const urutan = [...puncakUtama].sort((a, b) => b[1] - a[1]);   // puncak pendek ada di depan

  for (let px = 0; px < L; px++) {
    const x = (px - L / 2) / skala + 720;
    const tepiJauh = Math.min(...puncakJauh.map((p) => tepi(p, x, 0.42, 34)));
    const tepiUtama = urutan.map((p) => tepi(p, x, 0.52, 40));

    for (let py = 0; py < T; py++) {
      const y = py / skala;
      const lapisan = [];   // [warna, ketebalan], dari depan ke belakang
      let penuh = false;

      for (let k = 0; k < urutan.length && !penuh; k++) {
        const a = batas((y - tepiUtama[k]) * skala + 0.5);
        if (a > 0) lapisan.push([warnaLereng(x, y, urutan[k]), a]);
        penuh = a === 1;
      }

      // Lapisan gunung jauh (berkabut)
      const aJauh = batas((y - tepiJauh) * skala + 0.5);
      if (!penuh && aJauh > 0) {
        const t = fraktal(x / 24, y / 30);
        const w = campur([34, 66, 90], [74, 114, 140], batas((t - 0.35) * 2));
        lapisan.push([campur(w, [43, 82, 105], batas((y - tepiJauh) / 70)), aJauh]);
      }

      if (!lapisan.length) continue;
      let warna = lapisan[lapisan.length - 1][0];
      let alfa = lapisan[lapisan.length - 1][1];
      for (let k = lapisan.length - 2; k >= 0; k--) {
        const [w, a] = lapisan[k];
        warna = campur(warna, w, a);
        alfa = a + alfa * (1 - a);
      }
      gambar.data.set([warna[0], warna[1], warna[2], alfa * 255], (py * L + px) * 4);
    }
  }
  ctx.putImageData(gambar, 0, 0);

  // Bukit depan dan pohon pinus
  const tanah = (px) => (186 + (fraktal(px / skala / 140, 40) - 0.5) * 55) * skala;
  ctx.fillStyle = "#07141c";
  ctx.beginPath();
  ctx.moveTo(0, T);
  for (let px = 0; px <= L; px += 3) ctx.lineTo(px, tanah(px));
  ctx.lineTo(L, T);
  ctx.fill();

  for (let px = 0, n = 0; px < L; px += (4 + titik(n, 90) * 9) * skala, n++) {
    const tinggi = (8 + titik(n, 91) * 22) * skala * (noise(n / 7, 5) + 0.35);
    const dasar = tanah(px) + 3;
    ctx.beginPath();
    ctx.moveTo(px, dasar - tinggi);
    for (let k = 1; k <= 4; k++) {
      const yk = dasar - tinggi + (tinggi * k) / 4;
      ctx.lineTo(px + tinggi * 0.07 * k, yk);
      ctx.lineTo(px + tinggi * 0.03 * k, yk - tinggi * 0.05);
    }
    for (let k = 4; k >= 1; k--) {
      const yk = dasar - tinggi + (tinggi * k) / 4;
      ctx.lineTo(px - tinggi * 0.03 * k, yk - tinggi * 0.05);
      ctx.lineTo(px - tinggi * 0.07 * k, yk);
    }
    ctx.fill();
  }
}

gambarGunung();
let lebarLayar = window.innerWidth;
window.addEventListener("resize", () => {
  if (window.innerWidth !== lebarLayar) {
    lebarLayar = window.innerWidth;
    gambarGunung();
  }
});

// ===== DAFTAR PROJECT =====
// Project biasa  : nama, ket, link (klik langsung membuka project)
// Project detail : tambahkan detail: true, lalu isi kategori, status, deskripsi, teknologi, gambar
// Opsional       : gambar (screenshot, menggantikan pratinjau langsung), hp: true (pratinjau seukuran HP)
const daftarProject = [
  { nama: "Project 01", ket: "Perkenalan HTML", link: "projects/P1_Perkenalan.html" },
  { nama: "Project 02", ket: "Halaman Profil Sederhana", link: "projects/P2.html" },
  { nama: "Project 03", ket: "Halaman Deskripsi Sederhana", link: "projects/P3.html" },
  { nama: "Project 04", ket: "HTML List", link: "projects/P4_LIST.html" },
  { nama: "Project 05", ket: "HTML Link", link: "projects/Pertemuan5/P5_LINK6.html" },
  { nama: "Project 06", ket: "Praktik Gambar", link: "projects/Pertemuan6/P6_PraktikGambar.html" },
  { nama: "Project 07", ket: "HTML Table", link: "projects/P7_Table.html" },
  { nama: "Project 08", ket: "Website Pendaftaran", link: "projects/Pertemuan8/pendaftaran.html" },
  { nama: "Project 09", ket: "Profil Mahasiswa", link: "projects/Pertemuan9/P9_index.html" },
  { nama: "Project 10", ket: "Website Perpustakaan", link: "projects/Pertemuan10/index.html" },
  { nama: "Project 11", ket: "Online Shop", link: "projects/Pertemuan11/index.html" },
  { nama: "Project 12", ket: "Perhitungan Nilai", link: "projects/Pertemuan13/index.html" },
  { nama: "Project 13", ket: "Perhitungan Belanja", link: "projects/Pertemuan15/index.html" },
  { nama: "Project 14", ket: "Darkmode/Lightmode", link: "projects/Pertemuan17/index.html" },
  { nama: "Project 15", ket: "Mouseover", link: "projects/Pertemuan18/index.html" },
  { nama: "Project 16", ket: "Latihan JQuery", link: "projects/Pertemuan19/index.html" },
  { nama: "Project 17", ket: "Dyz Portofolio", link: "https://dyazportfolio.wordpress.com/" },
  { nama: "Project 18", ket: "TechNexa", link: "https://dev-tech-nexan.pantheonsite.io/" },
  {
    detail: true,
    nama: "UNPAM Connect",
    kategori: "Mobile App",
    status: "Proyek UAS",
    deskripsi: "Aplikasi media sosial seperti X (Twitter) yang hanya bisa diakses mahasiswa UNPAM, dengan ruang untuk setiap program studi.",
    teknologi: ["Flutter", "Firebase", "Firebase Authentication"],
    gambar: "images/app_logo.png"
  }
];

const gridProject = document.getElementById("gridProject");
if (gridProject) {
  const nomor = (i) => "Project " + String(i + 1).padStart(2, "0");
  const chip = (daftar) => daftar.map((t) => `<li class="chip">${t}</li>`).join("");

  // Gambar jika ada, kalau tidak pratinjau langsung dari halaman project
  const tampilan = (p) => {
    if (p.gambar) return `<img src="${p.gambar}" alt="Tampilan ${p.nama}" loading="lazy">`;
    if (p.link) {
      return `<iframe src="${p.link}" title="Pratinjau ${p.nama}" loading="lazy" tabindex="-1"
        data-lebar="${p.hp ? 390 : 1280}" data-tinggi="${p.hp ? 844 : 800}"></iframe>`;
    }
    return "";
  };

  // Mengecilkan tampilan website agar pas di dalam bingkai
  const aturPratinjau = (wadah) => {
    wadah.querySelectorAll(".layar").forEach((layar) => {
      const frame = layar.querySelector("iframe");
      if (!frame || !layar.clientWidth) return;
      const w = Number(frame.dataset.lebar);
      const h = Number(frame.dataset.tinggi);
      const skala = Math.min(layar.clientWidth / w, layar.clientHeight / h);
      frame.style.width = w + "px";
      frame.style.height = h + "px";
      frame.style.transform = `scale(${skala})`;
      frame.style.left = (layar.clientWidth - w * skala) / 2 + "px";
      frame.style.top = (layar.clientHeight - h * skala) / 2 + "px";
    });
  };

  // Kartu project detail (dengan jendela detail)
  const kartuDetail = (p, i) => `
    <article class="kartu-project">
      <div class="layar">
        <span class="lencana">${nomor(i)}</span>
        <span class="kategori">${p.kategori}</span>
        ${tampilan(p)}
      </div>
      <div class="info">
        <h2>${p.nama}</h2>
        <p class="ringkas">${p.deskripsi}</p>
        <ul class="chip-list">${chip(p.teknologi)}</ul>
        <div class="bawah">
          <span class="status">${p.status}</span>
          <button type="button" class="btn btn-garis stretched-link" data-index="${i}">Lihat detail</button>
        </div>
      </div>
    </article>`;

  // Kartu project biasa (klik langsung membuka project)
  const kartuBiasa = (p) => `
    <article class="kartu-project">
      <div class="layar">${tampilan(p)}</div>
      <div class="info info-biasa">
        <h2><a class="stretched-link" href="${p.link}" target="_blank" rel="noopener">${p.nama}</a></h2>
        <p class="ket">${p.ket}</p>
      </div>
    </article>`;

  gridProject.innerHTML = daftarProject
    .map((p, i) => `<div class="col">${p.detail ? kartuDetail(p, i) : kartuBiasa(p)}</div>`)
    .join("");
  aturPratinjau(gridProject);
  window.addEventListener("resize", () => aturPratinjau(gridProject));

  // Jendela detail (hanya dibuat jika ada project detail)
  if (daftarProject.some((p) => p.detail)) {
    document.body.insertAdjacentHTML("beforeend", `
      <div class="modal fade" id="modalProject" tabindex="-1" aria-labelledby="judulModal" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
          <div class="modal-content kartu-modal">
            <div class="modal-header">
              <div>
                <small id="nomorModal" class="nomor-modal"></small>
                <h2 class="modal-title h4" id="judulModal"></h2>
              </div>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button>
            </div>
            <div class="modal-body">
              <div class="layar" id="layarModal"></div>
              <div class="d-flex flex-wrap gap-2 my-3" id="infoModal"></div>
              <p id="deskripsiModal"></p>
              <h3 class="h6">Teknologi</h3>
              <ul class="chip-list mb-0" id="teknologiModal"></ul>
            </div>
            <div class="modal-footer">
              <a id="linkModal" class="btn btn-es" target="_blank" rel="noopener">Buka project</a>
              <button type="button" class="btn btn-garis" data-bs-dismiss="modal">Tutup</button>
            </div>
          </div>
        </div>
      </div>`);

    const modalEl = document.getElementById("modalProject");
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);

    gridProject.addEventListener("click", (e) => {
      const tombol = e.target.closest("[data-index]");
      if (!tombol) return;
      const i = Number(tombol.dataset.index);
      const p = daftarProject[i];
      document.getElementById("nomorModal").textContent = nomor(i);
      document.getElementById("judulModal").textContent = p.nama;
      document.getElementById("layarModal").innerHTML = tampilan(p);
      document.getElementById("infoModal").innerHTML =
        `<span class="chip chip-besar">Kategori: ${p.kategori}</span><span class="chip chip-besar">Status: ${p.status}</span>`;
      document.getElementById("deskripsiModal").textContent = p.deskripsi;
      document.getElementById("teknologiModal").innerHTML = chip(p.teknologi);
      const tautan = document.getElementById("linkModal");
      tautan.hidden = !p.link;
      if (p.link) tautan.href = p.link;
      modal.show();
    });

    modalEl.addEventListener("shown.bs.modal", () => aturPratinjau(modalEl));
    modalEl.addEventListener("hidden.bs.modal", () => {
      document.getElementById("layarModal").innerHTML = "";
    });
  }
}

// ===== FORM KONTAK (membuka aplikasi email) =====
const formKontak = document.getElementById("formKontak");
if (formKontak) {
  formKontak.addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = document.getElementById("nama").value;
    const email = document.getElementById("email").value;
    const pesan = document.getElementById("pesan").value;
    const subjek = encodeURIComponent("Pesan dari " + nama);
    const isi = encodeURIComponent(`${pesan}\n\nDari: ${nama} (${email})`);
    window.location.href = `mailto:rifqydyazhermawan@gmail.com?subject=${subjek}&body=${isi}`;
  });
}

// ===== LATAR BERGERAK: AURORA + SALJU =====
document.body.insertAdjacentHTML("afterbegin", `
  <div class="aurora" aria-hidden="true"><span></span><span></span><span></span></div>
  <canvas id="kanvasSalju" aria-hidden="true"></canvas>`);

const kanvas = document.getElementById("kanvasSalju");
const kuas = kanvas.getContext("2d");
const tanpaAnimasi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let butiranSalju = [];

// Membuat butiran salju sesuai ukuran layar
function aturSalju() {
  kanvas.width = window.innerWidth;
  kanvas.height = window.innerHeight;
  const jumlah = Math.min(160, Math.floor(window.innerWidth / 9));
  butiranSalju = Array.from({ length: jumlah }, () => ({
    x: Math.random() * kanvas.width,
    y: Math.random() * kanvas.height,
    ukuran: Math.random() * 2.2 + 0.6,
    laju: Math.random() * 0.8 + 0.3,   // kecepatan jatuh
    ayun: Math.random() * Math.PI * 2
  }));
}

// Menggambar dan menggerakkan salju
function gambarSalju() {
  kuas.clearRect(0, 0, kanvas.width, kanvas.height);
  butiranSalju.forEach((s) => {
    s.y += s.laju;
    s.ayun += 0.01;
    s.x += Math.sin(s.ayun) * 0.4;
    if (s.y > kanvas.height) {
      s.y = -5;
      s.x = Math.random() * kanvas.width;
    }
    kuas.beginPath();
    kuas.arc(s.x, s.y, s.ukuran, 0, Math.PI * 2);
    kuas.fillStyle = `rgba(215, 242, 252, ${s.ukuran / 3.2})`;
    kuas.fill();
  });
  if (!tanpaAnimasi) requestAnimationFrame(gambarSalju);
}

aturSalju();
gambarSalju();
window.addEventListener("resize", () => {
  aturSalju();
  if (tanpaAnimasi) gambarSalju();
});

// ===== HALAMAN VIDEO (isi "sumber" dengan link TikTok atau file mp4) =====
const daftarVideo = [
  { judul: "Yuharam", sumber: "videos/bias1.mp4" },
  { judul: "Liz", sumber: "videos/bias2.mp4" },
  { judul: "LeeSeo", sumber: "videos/bias3.mp4" },
  { judul: "Rei", sumber: "videos/bias4.mp4" },
  { judul: "Wonyoung", sumber: "videos/bias5.mp4" }
];

const gridVideo = document.getElementById("gridVideo");
if (gridVideo) {
  // Tampilan video berjejer ke samping
  document.head.insertAdjacentHTML("beforeend", `
    <style>
      #gridVideo { display: flex; gap: 20px; overflow-x: auto; padding-bottom: 16px; }
      .kartu-tiktok { flex: 1 1 0; min-width: 180px; max-width: 340px; }
      .kartu-tiktok:first-child { margin-left: auto; }
      .kartu-tiktok:last-child { margin-right: auto; }
      .kotak-tiktok {
        aspect-ratio: 9 / 16;
        overflow: hidden;
        background: #000;
        border: 1px solid #8ccfe3;
        border-radius: 16px;
      }
      .kotak-tiktok video,
      .kotak-tiktok iframe { display: block; width: 100%; height: 100%; border: 0; object-fit: cover; }
      .kartu-tiktok h3 { font-size: 1rem; text-align: center; margin-top: 12px; }
    </style>`);

  gridVideo.innerHTML = daftarVideo.map((v) => {
    const tiktok = v.sumber.match(/tiktok\.com\/.*video\/(\d+)/);
    const isi = tiktok
      ? `<iframe src="https://www.tiktok.com/player/v1/${tiktok[1]}?autoplay=1&loop=1&muted=1" title="${v.judul}" allow="autoplay; fullscreen"></iframe>`
      : `<video src="${v.sumber}" autoplay muted loop playsinline controls></video>`;
    return `
      <div class="kartu-tiktok">
        <div class="kotak-tiktok">${isi}</div>
        <h3>${v.judul}</h3>
      </div>`;
  }).join("");

  const semuaVideo = gridVideo.querySelectorAll("video");
  semuaVideo.forEach((video) => {
    video.muted = true;               // wajib tanpa suara agar bisa putar otomatis
    video.play().catch(() => {});

    // Hanya satu video yang bersuara dalam satu waktu
    video.addEventListener("volumechange", () => {
      if (!video.muted) {
        semuaVideo.forEach((lain) => {
          if (lain !== video) lain.muted = true;
        });
      }
    });
  });
}