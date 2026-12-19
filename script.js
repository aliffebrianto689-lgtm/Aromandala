/* =========================================================
   AROMANDALA GLOBAL
   BOTANICAL EXPORT INTELLIGENCE
   FULL JAVASCRIPT REVISION
   Official Data Source: BPS Indonesia 2012–2025
========================================================= */

"use strict";

/* =========================================================
   01. CONFIGURATION
========================================================= */

const $ = id => document.getElementById(id);

const DATA_URL = "./assets/data/ekspor-bps.json";
const IMAGE_PATH = "./assets/images/";

const BPS_URL =
  "https://www.bps.go.id/id/statistics-table/1/MjAxOSMx/ekspor-tanaman-obat-aromatik-dan-rempah-rempah-menurut-negara-tujuan-utama-2012-2025.html";

const FIELD = {
  country: "Negara tujuan",
  year: "Tahun",
  weight: "Berat bersih (ton)",
  fob: "Nilai FOB (ribu US$)"
};

const ORBIT_DATA_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

const ORBIT_GLOBE_LIBRARY =
  "https://cdn.jsdelivr.net/npm/globe.gl";

const TOPOJSON_LIBRARY =
  "https://cdn.jsdelivr.net/npm/topojson-client@3";

/* =========================================================
   02. GLOBAL STATE
========================================================= */

let rawData = [];
let exportData = [];
let nationalData = [];
let YEARS = [];

let weightChart = null;
let fobChart = null;
let comparisonChart = null;
let orbitTrendChart = null;

let selectedCategory = "all";
let selectedProduct = null;
let currentFilteredData = [];

let dataLoaded = false;

let globeInstance = null;
let globeFeatures = [];
let globeInitialized = false;
let globeLibraryLoading = false;

let selectedOrbitCountry = "";
let orbitIdleTimer = null;
let globeResizeObserver = null;

let staticFeaturesInitialized = false;
let dataFeaturesInitialized = false;
let orbitControlsInitialized = false;

let manualRotationOverride = null;
let scriptPromises = {};

let singaporeHighlight = [];
let singaporeRing = [];

let countryHoverTooltip = null;

const chartAvailable = () =>
  typeof window.Chart !== "undefined";

/* =========================================================
   03. BOTANICAL ENCYCLOPEDIA
========================================================= */

const PRODUCTS = [
  {
    id: "jahe",
    name: "Jahe",
    scientific: "Zingiber officinale",
    category: "Rempah",
    image: IMAGE_PATH + "jahe.jpg",
    description:
      "Jahe merupakan tanaman rimpang aromatik yang banyak digunakan dalam kuliner tradisional dan berbagai produk olahan.",
    fact:
      "Jahe memiliki senyawa aromatik alami yang memberikan aroma dan rasa khas.",
    part: "Rimpang",
    uses: "Bumbu masakan, minuman, dan produk olahan.",
    origin: "Asia Tenggara dan wilayah tropis Asia.",
    keywords: "rimpang minuman bumbu aromatik"
  },
  {
    id: "kapulaga",
    name: "Kapulaga",
    scientific: "Amomum compactum",
    category: "Rempah",
    image: IMAGE_PATH + "kapulaga.jpg",
    description:
      "Kapulaga merupakan tanaman penghasil buah aromatik yang digunakan dalam berbagai campuran rempah.",
    fact:
      "Kapulaga dikenal memiliki aroma khas yang kuat.",
    part: "Buah dan biji",
    uses: "Bumbu masakan dan industri pangan.",
    origin: "Asia Tenggara.",
    keywords: "buah biji rempah aromatik"
  },
  {
    id: "kunyit",
    name: "Kunyit",
    scientific: "Curcuma longa",
    category: "Rempah",
    image: IMAGE_PATH + "kunyit.jpg",
    description:
      "Kunyit merupakan tanaman rimpang berwarna kuning-oranye yang dikenal sebagai bahan bumbu dan pewarna alami.",
    fact:
      "Warna khas kunyit berkaitan dengan kandungan kurkuminoid.",
    part: "Rimpang",
    uses: "Bumbu, pewarna alami, dan bahan produk olahan.",
    origin: "Asia Selatan dan Asia Tenggara.",
    keywords: "rimpang kuning pewarna bumbu"
  },
  {
    id: "lada",
    name: "Lada",
    scientific: "Piper nigrum",
    category: "Rempah",
    image: IMAGE_PATH + "lada.jpg",
    description:
      "Lada adalah tanaman merambat tropis yang menghasilkan buah kecil sebagai salah satu komoditas rempah perdagangan.",
    fact:
      "Lada hitam dan lada putih berasal dari tanaman yang sama, tetapi melalui proses pengolahan berbeda.",
    part: "Buah",
    uses: "Bumbu masakan dan bahan industri pangan.",
    origin: "India dan kawasan tropis Asia.",
    keywords: "buah lada hitam lada putih bumbu"
  },
  {
    id: "serai-wangi",
    name: "Serai Wangi",
    scientific: "Cymbopogon nardus",
    category: "Aromatik",
    image: IMAGE_PATH + "serai.jpg",
    description:
      "Serai wangi merupakan tanaman rumput aromatik yang dimanfaatkan sebagai sumber minyak atsiri.",
    fact:
      "Daunnya mengandung komponen minyak atsiri dengan aroma khas.",
    part: "Daun",
    uses: "Minyak atsiri, pewangi, dan produk aromatik.",
    origin: "Asia Selatan dan Asia Tenggara.",
    keywords: "daun minyak atsiri aromatik"
  },
  {
    id: "vanili",
    name: "Vanili",
    scientific: "Vanilla planifolia",
    category: "Aromatik",
    image: IMAGE_PATH + "vanili.jpg",
    description:
      "Vanili merupakan tanaman anggrek merambat yang menghasilkan buah polong dengan aroma khas.",
    fact:
      "Buah vanili perlu melalui proses pengolahan untuk mengembangkan aroma khasnya.",
    part: "Buah polong",
    uses: "Aroma makanan, minuman, dan industri olahan.",
    origin: "Meksiko dan kawasan tropis.",
    keywords: "polong aroma ekstrak vanili"
  },
  {
    id: "cengkeh",
    name: "Cengkeh",
    scientific: "Syzygium aromaticum",
    category: "Rempah",
    image: IMAGE_PATH + "cengkeh.jpg",
    description:
      "Cengkeh merupakan tanaman tropis yang menghasilkan kuncup bunga aromatik dan menjadi salah satu komoditas rempah Indonesia.",
    fact:
      "Cengkeh dikenal karena kandungan minyak atsiri dan aroma khasnya.",
    part: "Kuncup bunga",
    uses: "Industri pangan, produk aromatik, dan bahan olahan.",
    origin: "Kepulauan Maluku, Indonesia.",
    keywords: "bunga minyak atsiri aromatik rempah"
  },
  {
    id: "pala",
    name: "Pala",
    scientific: "Myristica fragrans",
    category: "Rempah",
    image: IMAGE_PATH + "pala.jpg",
    description:
      "Pala merupakan tanaman tropis penghasil biji dan fuli yang memiliki aroma khas serta digunakan dalam berbagai produk rempah.",
    fact:
      "Biji pala dan fuli berasal dari buah tanaman pala yang sama.",
    part: "Biji dan fuli",
    uses: "Bumbu masakan, industri pangan, dan produk olahan.",
    origin: "Kepulauan Banda, Indonesia.",
    keywords: "biji fuli buah aromatik rempah"
  },
  {
    id: "kayu-manis",
    name: "Kayu Manis",
    scientific: "Cinnamomum verum",
    category: "Rempah",
    image: IMAGE_PATH + "kayu manis.jpg",
    description:
      "Kayu manis merupakan tanaman penghasil kulit batang aromatik yang digunakan sebagai bumbu dan bahan berbagai produk olahan.",
    fact:
      "Bagian yang umum dimanfaatkan adalah kulit batangnya.",
    part: "Kulit batang",
    uses: "Bumbu masakan, minuman, dan industri pangan.",
    origin: "Asia Selatan dan kawasan Asia tropis.",
    keywords: "kulit batang aroma kayu manis rempah"
  }
];

/* =========================================================
   04. COUNTRY NAME MAPPING
========================================================= */

function normalizeCountryName(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

const COUNTRY_ALIASES = {
  unitedstates: [
    "usa",
    "unitedstatesofamerica",
    "america",
    "amerika",
    "amerikaserikat"
  ],
  unitedkingdom: [
    "uk",
    "greatbritain",
    "britain",
    "inggris"
  ],
  southkorea: [
    "republicofkorea",
    "koreasouth",
    "koreaselatan"
  ],
  northkorea: [
    "dprk",
    "democraticpeoplesrepublicofkorea",
    "koreautara"
  ],
  russia: [
    "russianfederation",
    "federasirusia"
  ],
  vietnam: ["viet nam"],
  laos: ["laopeoplesdemocraticrepublic"],
  iran: ["iranislamicrepublicof"],
  syria: ["syrianarabrepublic"],
  tanzania: ["unitedrepublicoftanzania"],
  bolivia: ["plurinationalstateofbolivia"],
  venezuela: ["bolivarianrepublicofvenezuela"],
  moldova: ["republicofmoldova"],
  brunei: ["bruneidarussalam"],
  ivorycoast: ["cotedivoire", "pantaigading"],
  czechia: ["czechrepublic"],
  turkey: ["turkiye", "republicofturkey", "turki"],
  palestine: ["stateofpalestine"],
  democraticrepublicofthecongo: [
    "drcongo",
    "congodemocraticrepublic",
    "democraticrepublicofcongo"
  ],
  republicofthecongo: ["congo", "congorepublic"],
  eswatini: ["swaziland"],
  northmacedonia: ["macedonia"],
  myanmar: ["burma"],
  easttimor: ["timorleste"],
  indonesia: ["republicofindonesia"],
  unitedarabemirates: ["uae", "emiratarab"],
  saudiarabia: [
    "arabsaudi",
    "arabsau di",
    "kingdomofsaudiarabia"
  ],
  netherlands: ["holland", "belanda"],
  china: [
    "peoplesrepublicofchina",
    "republikrakyationgkok",
    "tiongkok",
    "tiongkokrepublikrakyat"
  ],
  japan: ["jepang"],
  egypt: ["mesir"],
  germany: ["jerman"],
  france: ["perancis"],
  spain: ["spanyol"],
  singapore: ["singapura", "republicofsingapore"],
  philippines: ["filipina"],
  srilanka: ["srilanka", "srilankademocraticsocialistrepublic"],
  taiwan: ["taiwanprovinceofchina"],
  macao: ["macau"]
};

/* =========================================================
   05. DATA NORMALIZATION
========================================================= */

function normalizeNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : NaN;
  }

  if (value === null || value === undefined || value === "") {
    return NaN;
  }

  let cleaned = String(value).trim().replace(/\s/g, "");

  if (cleaned.includes(",") && cleaned.includes(".")) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",")) {
    const parts = cleaned.split(",");

    if (parts.length === 2 && parts[1].length <= 2) {
      cleaned = cleaned.replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  }

  const result = Number(cleaned);
  return Number.isFinite(result) ? result : NaN;
}

function normalizeRow(row) {
  return {
    country: String(row?.[FIELD.country] ?? "").trim(),
    year: Number(row?.[FIELD.year]),
    weight: normalizeNumber(row?.[FIELD.weight]),
    fob: normalizeNumber(row?.[FIELD.fob])
  };
}

function isValidRow(row) {
  return (
    row.country !== "" &&
    Number.isInteger(row.year) &&
    Number.isFinite(row.weight) &&
    Number.isFinite(row.fob) &&
    row.weight >= 0 &&
    row.fob >= 0
  );
}

function isNationalTotal(row) {
  return normalizeCountryName(row.country) === "jumlah";
}

function getCountries(data = exportData) {
  return [...new Set(data.map(item => item.country))]
    .filter(country =>
      country &&
      normalizeCountryName(country) !== "lainnya"
    )
    .sort((a, b) => a.localeCompare(b, "id"));
}

function sum(data, key) {
  return data.reduce(
    (total, item) => total + (Number(item[key]) || 0),
    0
  );
}

function getYearData(year, data = exportData) {
  return data.filter(item => item.year === Number(year));
}

function getCountryData(country, data = exportData) {
  return data.filter(item => item.country === country);
}

function getNationalValue(year, key) {
  const official = nationalData.find(
    item => item.year === Number(year)
  );

  return official ? official[key] : null;
}

function getLatestCountryYear(data) {
  if (!data.length) return null;
  return Math.max(...data.map(item => item.year));
}

/* =========================================================
   06. DUPLICATE DATA AGGREGATION
========================================================= */

function aggregateRows(data) {
  const grouped = new Map();

  data.forEach(item => {
    const key = `${item.country}|||${item.year}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        country: item.country,
        year: item.year,
        weight: 0,
        fob: 0
      });
    }

    const target = grouped.get(key);
    target.weight += item.weight;
    target.fob += item.fob;
  });

  return [...grouped.values()];
}

/* =========================================================
   07. FORMATTING UTILITIES
========================================================= */

function formatNumber(value, digits = 2) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: digits
  }).format(Number(value) || 0);
}

function formatCompact(value) {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 2
  }).format(Number(value) || 0);
}

function formatUSD(value) {
  return "US$ " + formatNumber(value, 2);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[char];
  });
}

function safeText(id, value) {
  const element = $(id);
  if (element) element.textContent = value ?? "";
}

function setHTML(id, value) {
  const element = $(id);
  if (element) element.innerHTML = value;
}

function calculateGrowth(current, previous) {
  if (
    current === null ||
    previous === null ||
    previous === undefined ||
    previous === 0
  ) {
    return null;
  }

  return ((current - previous) / previous) * 100;
}

/* =========================================================
   08. STATUS & ERROR HANDLING
========================================================= */

function setDataStatus(message, isError = false) {
  const element = $("dataStatus");
  if (!element) return;

  element.textContent = message;
  element.classList.toggle("error", isError);
}

function showDataError(message) {
  const dashboard = $("dashboardPanel");

  if (dashboard) {
    dashboard.innerHTML = `
      <div class="empty-state">
        <h3>Data belum dapat ditampilkan</h3>
        <p>${escapeHTML(message)}</p>
        <p>
          Pastikan file ekspor-bps.json tersedia di
          folder assets/data/.
        </p>
        <a href="${BPS_URL}" target="_blank"
           rel="noopener noreferrer">
          Buka sumber data BPS
        </a>
      </div>
    `;
  }

  console.error("AROMANDALA:", message);
}

function hideLoader() {
  const loader = $("loader");
  if (!loader) return;

  loader.classList.add("hide");

  window.setTimeout(() => {
    loader.style.display = "none";
  }, 700);
}

/* =========================================================
   09. EXTERNAL SCRIPT LOADER
========================================================= */

function loadExternalScript(url, globalCheck) {
  if (globalCheck && globalCheck()) {
    return Promise.resolve();
  }

  if (scriptPromises[url]) {
    return scriptPromises[url];
  }

  scriptPromises[url] = new Promise((resolve, reject) => {
    const existing = [...document.scripts].find(
      script => script.src === url
    );

    if (existing) {
      if (globalCheck && globalCheck()) {
        resolve();
        return;
      }

      existing.addEventListener("load", () => {
        if (!globalCheck || globalCheck()) {
          resolve();
        } else {
          reject(new Error("Pustaka tidak tersedia setelah dimuat."));
        }
      }, { once: true });

      existing.addEventListener("error", () => {
        reject(new Error("Pustaka eksternal gagal dimuat."));
      }, { once: true });

      return;
    }

    const script = document.createElement("script");

    script.src = url;
    script.async = true;
    script.crossOrigin = "anonymous";

    script.onload = () => {
      if (!globalCheck || globalCheck()) {
        resolve();
      } else {
        reject(new Error("Pustaka tidak ditemukan setelah dimuat."));
      }
    };

    script.onerror = () => {
      reject(new Error("Pustaka eksternal gagal dimuat."));
    };

    document.head.appendChild(script);
  });

  return scriptPromises[url];
}

/* =========================================================
   10. LOAD BPS JSON
========================================================= */

async function loadExportData() {
  try {
    setDataStatus("MEMUAT DATA BPS...", false);

    const response = await fetch(DATA_URL, {
      cache: "no-cache"
    });

    if (!response.ok) {
      throw new Error(`Gagal membaca JSON. HTTP ${response.status}`);
    }

    const json = await response.json();

    if (!Array.isArray(json)) {
      throw new Error("Struktur JSON harus berupa array.");
    }

    const normalized = json.map(normalizeRow);
    const invalidRows = normalized.filter(row => !isValidRow(row));

    if (invalidRows.length) {
      console.warn(
        `${invalidRows.length} baris data tidak valid dan dilewati.`,
        invalidRows
      );
    }

    rawData = normalized.filter(isValidRow);

    nationalData = rawData
      .filter(isNationalTotal)
      .sort((a, b) => a.year - b.year);

    const destinationRows = rawData.filter(
      row => !isNationalTotal(row)
    );

    exportData = aggregateRows(destinationRows).sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.country.localeCompare(b.country, "id");
    });

    if (!exportData.length) {
      throw new Error("Data negara tujuan tidak ditemukan.");
    }

    YEARS = [...new Set(rawData.map(row => row.year))]
      .sort((a, b) => a - b);

    if (!YEARS.length) {
      throw new Error("Rentang tahun tidak ditemukan.");
    }

    validateDataset();
    dataLoaded = true;
    initializeDataFeatures();

    setDataStatus(
      `${exportData.length} DATA NEGARA-TAHUN BERHASIL DIMUAT`,
      false
    );

  } catch (error) {
    console.error("AROMANDALA ERROR:", error);
    setDataStatus("GAGAL MEMUAT DATA", true);
    showDataError(error.message);

  } finally {
    hideLoader();
  }
}

/* =========================================================
   11. DATA VALIDATION
========================================================= */

function validateDataset() {
  const missingNationalYears = YEARS.filter(
    year => !nationalData.some(item => item.year === year)
  );

  if (missingNationalYears.length) {
    console.warn(
      "Total nasional tidak tersedia:",
      missingNationalYears
    );
  }

  console.info("AROMANDALA DATA VALIDATION");
  console.info("Total baris valid:", rawData.length);
  console.info("Data negara-tahun:", exportData.length);
  console.info("Data nasional:", nationalData.length);
  console.info("Tahun:", YEARS);
  console.info("Negara tujuan:", getCountries());
}

/* =========================================================
   12. APPLICATION INITIALIZATION
========================================================= */

function initializeStaticFeatures() {
  if (staticFeaturesInitialized) return;

  staticFeaturesInitialized = true;

  initializeNavigation();
  initializeFooter();
  initializeReveal();
  initializeDataTabs();
  initializeProductFilters();
  initializeEvents();
  initializeOrbitControls();

  updateDailySpotlight();
  renderProducts();
  initializeMarketOrbit();
}

function initializeDataFeatures() {
  if (dataFeaturesInitialized) return;

  dataFeaturesInitialized = true;

  initializeYearFilter();
  populateCountryFilters();

  initializeCharts();
  initializeDashboard();
  initializeTimeMachine();

  updateProductMarketInfo();
  updateDashboard();

  initializeMarketOrbit();
}

/* =========================================================
   13. FILTERS
========================================================= */

function initializeYearFilter() {
  const select = $("yearFilter");

  if (select) {
    select.innerHTML = `
      <option value="all">Semua Tahun</option>
      ${YEARS.map(year => `
        <option value="${year}">${year}</option>
      `).join("")}
    `;
  }

  const rankingYear = $("rankingYear");

  if (rankingYear) {
    rankingYear.innerHTML = `
      <option value="all">Semua Tahun</option>
      ${YEARS.map(year => `
        <option value="${year}">${year}</option>
      `).join("")}
    `;

    rankingYear.value = String(YEARS[YEARS.length - 1]);
  }

  const compareYear = $("compareYear");

  if (compareYear) {
    compareYear.innerHTML = `
      <option value="all">Semua Tahun</option>
      ${YEARS.map(year => `
        <option value="${year}">${year}</option>
      `).join("")}
    `;
  }
}

function populateCountryFilters() {
  const countries = getCountries();

  const countrySearch = $("countrySearch");
  const compareA = $("compareCountryA");
  const compareB = $("compareCountryB");

  const options = countries.map(country => `
    <option value="${escapeHTML(country)}">
      ${escapeHTML(country)}
    </option>
  `).join("");

  if (countrySearch) {
    countrySearch.innerHTML = `
      <option value="all">Semua Negara</option>
      <option value="Lainnya">Lainnya</option>
      ${options}
    `;
  }

  if (compareA) {
    compareA.innerHTML = `
      <option value="">Pilih Negara A</option>
      ${options}
    `;
  }

  if (compareB) {
    compareB.innerHTML = `
      <option value="">Pilih Negara B</option>
      ${options}
    `;
  }
}

function getFilteredData() {
  let data = [...exportData];

  const year = $("yearFilter")?.value || "all";
  const country = $("countrySearch")?.value || "all";

  if (year !== "all") {
    data = data.filter(item => item.year === Number(year));
  }

  if (country === "Lainnya") {
    data = data.filter(
      item => normalizeCountryName(item.country) === "lainnya"
    );
  } else if (country !== "all") {
    data = data.filter(item => item.country === country);
  }

  return data;
}

function resetFilters() {
  if ($("yearFilter")) $("yearFilter").value = "all";
  if ($("countrySearch")) $("countrySearch").value = "all";

  if ($("timeSlider") && YEARS.length) {
    $("timeSlider").value = YEARS.length - 1;
  }

  safeText("timeYearDisplay", "Semua Tahun");
  safeText("timeMachineYear", "Semua Tahun");

  updateDashboard();
}

/* =========================================================
   14. DASHBOARD
========================================================= */

function initializeDashboard() {
  if (!YEARS.length) return;

  safeText(
    "periodValue",
    `${YEARS[0]} – ${YEARS[YEARS.length - 1]}`
  );
}

function updateDashboard() {
  if (!dataLoaded) return;

  currentFilteredData = getFilteredData();

  updateKPIs(currentFilteredData);
  updateCharts();

  renderRawTables();
  renderProcessedTable();
  renderRanking();
  renderInsights();

  safeText("recordCount", formatNumber(currentFilteredData.length, 0));

  safeText(
    "periodValue",
    $("yearFilter")?.value === "all"
      ? `${YEARS[0]} – ${YEARS[YEARS.length - 1]}`
      : $("yearFilter").value
  );

  safeText(
    "tableStatus",
    `${currentFilteredData.length} baris data ditampilkan.`
  );
}

function updateKPIs(data) {
  const selectedCountry = $("countrySearch")?.value || "all";
  const selectedYear = $("yearFilter")?.value || "all";

  let weight = 0;
  let fob = 0;

  if (selectedCountry === "all") {
    const officialRows = nationalData.filter(item =>
      selectedYear === "all" ||
      item.year === Number(selectedYear)
    );

    weight = sum(officialRows, "weight");
    fob = sum(officialRows, "fob");

  } else {
    weight = sum(data, "weight");
    fob = sum(data, "fob");
  }

  safeText("totalWeight", formatNumber(weight));
  safeText("totalFob", formatNumber(fob));
  safeText("metricRecords", formatNumber(data.length, 0));
}

/* =========================================================
   15. CHARTS
========================================================= */

function initializeCharts() {
  if (!chartAvailable()) {
    console.warn("Chart.js tidak tersedia.");
    return;
  }

  const weightCanvas = $("weightChart");
  const fobCanvas = $("fobChart");

  if (weightCanvas && !weightChart) {
    weightChart = new Chart(weightCanvas, {
      type: "line",
      data: {
        labels: [],
        datasets: [{
          label: "Berat Bersih (ton)",
          data: [],
          borderWidth: 2,
          tension: 0.35,
          fill: true
        }]
      },
      options: getChartOptions("Berat Bersih (ton)")
    });
  }

  if (fobCanvas && !fobChart) {
    fobChart = new Chart(fobCanvas, {
      type: "bar",
      data: {
        labels: [],
        datasets: [{
          label: "Nilai FOB (ribu US$)",
          data: [],
          borderWidth: 1,
          borderRadius: 5
        }]
      },
      options: getChartOptions("Nilai FOB (ribu US$)")
    });
  }
}

function getChartOptions(title) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: "index"
    },
    plugins: {
      legend: { display: true },
      tooltip: {
        callbacks: {
          label(context) {
            return `${context.dataset.label}: ${formatNumber(context.parsed.y)}`;
          }
        }
      }
    },
    scales: {
      x: { grid: { display: false } },
      y: {
        beginAtZero: true,
        title: { display: true, text: title }
      }
    }
  };
}

function updateCharts() {
  if (!chartAvailable()) return;

  const selectedCountry = $("countrySearch")?.value || "all";
  const selectedYear = $("yearFilter")?.value || "all";

  let sourceData = selectedCountry === "all"
    ? nationalData
    : getCountryData(selectedCountry);

  if (selectedCountry === "Lainnya") {
    sourceData = exportData.filter(
      item => normalizeCountryName(item.country) === "lainnya"
    );
  }

  const filtered = selectedYear === "all"
    ? sourceData
    : sourceData.filter(item => item.year === Number(selectedYear));

  const labels = [
    ...new Set(filtered.map(item => item.year))
  ].sort((a, b) => a - b);

  const weightValues = labels.map(year =>
    sum(filtered.filter(row => row.year === year), "weight")
  );

  const fobValues = labels.map(year =>
    sum(filtered.filter(row => row.year === year), "fob")
  );

  const labelPrefix = selectedCountry === "all"
    ? "Total Nasional BPS"
    : selectedCountry;

  if (weightChart) {
    weightChart.data.labels = labels;
    weightChart.data.datasets[0].label =
      `${labelPrefix} — Berat Bersih (ton)`;
    weightChart.data.datasets[0].data = weightValues;
    weightChart.update();
  }

  if (fobChart) {
    fobChart.data.labels = labels;
    fobChart.data.datasets[0].label =
      `${labelPrefix} — Nilai FOB (ribu US$)`;
    fobChart.data.datasets[0].data = fobValues;
    fobChart.update();
  }
}

/* =========================================================
   16. EXPORT TIME MACHINE
========================================================= */

function initializeTimeMachine() {
  const slider = $("timeSlider");
  if (!slider || !YEARS.length) return;

  slider.min = 0;
  slider.max = YEARS.length - 1;
  slider.step = 1;
  slider.value = YEARS.length - 1;

  const latestYear = YEARS[YEARS.length - 1];

  safeText("timeYearDisplay", latestYear);
  safeText("timeMachineYear", latestYear);
}

function updateTimeMachine(index) {
  const year = YEARS[Number(index)];
  if (!Number.isInteger(year)) return;

  safeText("timeYearDisplay", year);
  safeText("timeMachineYear", year);

  if ($("yearFilter")) {
    $("yearFilter").value = String(year);
  }

  updateDashboard();
}

/* =========================================================
   17. RANKING NEGARA
========================================================= */

function renderRanking() {
  const container = $("rankingList");
  if (!container || !dataLoaded) return;

  const metric = $("rankingMetric")?.value || "weight";
  const year = $("rankingYear")?.value || "all";

  let data = [...exportData];

  if (year !== "all") {
    data = data.filter(item => item.year === Number(year));
  }

  const countries = [
    ...new Set(data.map(item => item.country))
  ].filter(country =>
    normalizeCountryName(country) !== "lainnya"
  );

  const ranking = countries.map(country => {
    const rows = data.filter(item => item.country === country);

    return {
      country,
      weight: sum(rows, "weight"),
      fob: sum(rows, "fob")
    };
  });

  ranking.sort((a, b) => b[metric] - a[metric]);

  if (!ranking.length) {
    container.innerHTML = "<p>Data ranking belum tersedia.</p>";
    return;
  }

  const maximum = ranking[0][metric] || 1;

  container.innerHTML = ranking.map((item, index) => {
    const percentage = (item[metric] / maximum) * 100;

    return `
      <div class="ranking-item">
        <div class="ranking-top">
          <span class="ranking-number">${index + 1}</span>
          <strong>${escapeHTML(item.country)}</strong>
          <span>${formatNumber(item[metric])}</span>
        </div>
        <div class="ranking-track">
          <div class="ranking-bar" style="width:${percentage}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

/* =========================================================
   18. AUTOMATIC TRADE ANALYST
========================================================= */

function renderInsights() {
  const container = $("growthInsights");

  if (!container || !dataLoaded || !YEARS.length) return;

  const latestYear = YEARS[YEARS.length - 1];
  const previousYear = YEARS[YEARS.length - 2];

  const latestNational = nationalData.find(
    item => item.year === latestYear
  );

  const previousNational = nationalData.find(
    item => item.year === previousYear
  );

  const latestDestinations = getYearData(latestYear);

  const topDestination = [...latestDestinations]
    .filter(item =>
      normalizeCountryName(item.country) !== "lainnya"
    )
    .sort((a, b) => b.weight - a.weight)[0];

  const growth = calculateGrowth(
    latestNational?.weight ?? null,
    previousNational?.weight ?? null
  );

  const growthText = growth === null
    ? "Data pembanding belum tersedia."
    : `${growth >= 0 ? "meningkat" : "menurun"} ${formatNumber(Math.abs(growth))}% dibanding tahun sebelumnya.`;

  const cards = [
    {
      title: "Destinasi Teratas",
      value: topDestination
        ? escapeHTML(topDestination.country)
        : "Belum tersedia",
      description: topDestination
        ? `Berat bersih ${formatNumber(topDestination.weight)} ton pada ${latestYear}.`
        : "Belum ada data tujuan."
    },
    {
      title: "Perubahan Ekspor Nasional",
      value: growth === null
        ? "—"
        : `${growth >= 0 ? "+" : ""}${formatNumber(growth)}%`,
      description: growthText
    },
    {
      title: "Periode Analisis",
      value: `${YEARS[0]}–${latestYear}`,
      description:
        "Periode berdasarkan data yang tersedia dalam dataset."
    }
  ];

  container.innerHTML = cards.map(card => `
    <article class="insight-card">
      <span class="insight-label">${card.title}</span>
      <h3>${card.value}</h3>
      <p>${card.description}</p>
    </article>
  `).join("");
}

/* =========================================================
   19. COUNTRY COMPARISON
========================================================= */

function getCountryMetric(country, metric, year) {
  let data = getCountryData(country);

  if (year !== "all") {
    data = data.filter(item => item.year === Number(year));
  }

  return data.length ? sum(data, metric) : null;
}

function renderComparison() {
  const countryA = $("compareCountryA")?.value;
  const countryB = $("compareCountryB")?.value;
  const year = $("compareYear")?.value || "all";
  const result = $("compareResult");

  if (!result) return;

  if (!countryA || !countryB) {
    result.innerHTML =
      "<p>Pilih dua negara untuk memulai perbandingan.</p>";
    return;
  }

  if (countryA === countryB) {
    result.innerHTML =
      "<p>Pilih dua negara yang berbeda.</p>";
    return;
  }

  const weightA = getCountryMetric(countryA, "weight", year);
  const weightB = getCountryMetric(countryB, "weight", year);
  const fobA = getCountryMetric(countryA, "fob", year);
  const fobB = getCountryMetric(countryB, "fob", year);

  if (
    weightA === null ||
    weightB === null ||
    fobA === null ||
    fobB === null
  ) {
    result.innerHTML =
      "<p>Data perbandingan untuk pilihan tersebut tidak tersedia.</p>";
    return;
  }

  const winner = weightA === weightB
    ? "Seimbang"
    : weightA > weightB ? countryA : countryB;

  const difference = Math.abs(weightA - weightB);

  result.innerHTML = `
    <div class="comparison-grid">
      <div class="comparison-card">
        <span>${escapeHTML(countryA)}</span>
        <h3>${formatNumber(weightA)} ton</h3>
        <p>FOB: ${formatNumber(fobA)} ribu US$</p>
      </div>
      <div class="comparison-card">
        <span>${escapeHTML(countryB)}</span>
        <h3>${formatNumber(weightB)} ton</h3>
        <p>FOB: ${formatNumber(fobB)} ribu US$</p>
      </div>
    </div>
    <div class="comparison-summary">
      <strong>Hasil Perbandingan</strong>
      <p>Peringkat berat bersih lebih tinggi: ${escapeHTML(winner)}.</p>
      <p>Selisih berat bersih: ${formatNumber(difference)} ton.</p>
      <p>Periode: ${year === "all" ? "Seluruh tahun" : year}.</p>
    </div>
  `;

  renderComparisonChart(countryA, countryB, year);
}

function renderComparisonChart(countryA, countryB, year) {
  if (!chartAvailable()) return;

  const canvas = $("comparisonChart");
  if (!canvas) return;

  const labels = year === "all" ? YEARS : [Number(year)];

  const valuesA = labels.map(y =>
    getCountryMetric(countryA, "weight", y)
  );

  const valuesB = labels.map(y =>
    getCountryMetric(countryB, "weight", y)
  );

  if (comparisonChart) {
    comparisonChart.destroy();
    comparisonChart = null;
  }

  comparisonChart = new Chart(canvas, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: countryA,
          data: valuesA,
          borderRadius: 5
        },
        {
          label: countryB,
          data: valuesB,
          borderRadius: 5
        }
      ]
    },
    options: getChartOptions("Berat Bersih (ton)")
  });
}

/* =========================================================
   20. RAW DATA TABLES
========================================================= */

function renderRawTables() {
  renderRawWeightTable();
  renderRawFobTable();
}

function getPivotData(key) {
  const countries = [
    ...new Set(exportData.map(item => item.country))
  ].sort((a, b) => a.localeCompare(b, "id"));

  return countries.map(country => {
    const row = { country };

    YEARS.forEach(year => {
      const matchingRows = exportData.filter(entry =>
        entry.country === country && entry.year === year
      );

      row[year] = matchingRows.length
        ? sum(matchingRows, key)
        : null;
    });

    return row;
  });
}

function renderPivotTable(headId, bodyId, key) {
  const head = $(headId);
  const body = $(bodyId);

  if (!head || !body) return;

  head.innerHTML = `
    <tr>
      <th>Negara Tujuan</th>
      ${YEARS.map(year => `<th>${year}</th>`).join("")}
    </tr>
  `;

  const pivot = getPivotData(key);

  body.innerHTML = pivot.map(row => `
    <tr>
      <td>${escapeHTML(row.country)}</td>
      ${YEARS.map(year => `
        <td>${row[year] === null ? "—" : formatNumber(row[year])}</td>
      `).join("")}
    </tr>
  `).join("");
}

function renderRawWeightTable() {
  renderPivotTable("rawWeightHead", "rawWeightBody", "weight");
}

function renderRawFobTable() {
  renderPivotTable("rawFobHead", "rawFobBody", "fob");
}

/* =========================================================
   21. PROCESSED DATA TABLE
========================================================= */

function renderProcessedTable() {
  const body = $("exportTableBody");
  if (!body) return;

  const data = currentFilteredData;

  if (!data.length) {
    body.innerHTML = `
      <tr>
        <td colspan="5">
          Tidak ada data yang sesuai dengan filter.
        </td>
      </tr>
    `;

    safeText("tableStatus", "Tidak ada data yang sesuai.");
    return;
  }

  body.innerHTML = data.map((item, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHTML(item.country)}</td>
      <td>${item.year}</td>
      <td>${formatNumber(item.weight)}</td>
      <td>${formatNumber(item.fob)}</td>
    </tr>
  `).join("");

  safeText("tableStatus", `${data.length} baris data ditampilkan.`);
}

/* =========================================================
   22. CSV DOWNLOAD
========================================================= */

function convertToCSV(data) {
  const headers = [
    "Negara Tujuan",
    "Tahun",
    "Berat Bersih (ton)",
    "Nilai FOB (ribu US$)"
  ];

  const rows = data.map(item => [
    item.country,
    item.year,
    item.weight,
    item.fob
  ]);

  const quote = value =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  return [
    headers.map(quote).join(","),
    ...rows.map(row => row.map(quote).join(","))
  ].join("\r\n");
}

function downloadCSV(data, filename) {
  if (!data.length) {
    alert("Tidak ada data untuk diunduh.");
    return;
  }

  const csv = "\uFEFF" + convertToCSV(data);

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

/* =========================================================
   23. GLOBAL SPICE ORBIT — INITIALIZATION
========================================================= */

function initializeMarketOrbit() {
  const select = $("orbitCountry");
  const countries = getCountries();

  if (select && dataLoaded) {
    const previousValue = select.value;

    select.innerHTML = `
      <option value="">Pilih Negara Tujuan</option>
      ${countries.map(country => `
        <option value="${escapeHTML(country)}">
          ${escapeHTML(country)}
        </option>
      `).join("")}
    `;

    if (countries.includes(previousValue)) {
      select.value = previousValue;
    }
  }

  safeText("marketCountryCount", countries.length);

  if (select?.value && dataLoaded) {
    renderOrbitResult(select.value);
  }

  if (!globeInitialized && !globeLibraryLoading) {
    loadGlobeLibrary();
  }
}

async function loadGlobeLibrary() {
  const mount = $("globeViz");

  if (!mount || globeInitialized || globeLibraryLoading) {
    return;
  }

  globeLibraryLoading = true;
  setOrbitStatus("Menyiapkan globe geografis...");

  try {
    await loadExternalScript(
      ORBIT_GLOBE_LIBRARY,
      () => typeof window.Globe === "function"
    );

    await loadExternalScript(
      TOPOJSON_LIBRARY,
      () => Boolean(window.topojson)
    );

    const response = await fetch(ORBIT_DATA_URL);

    if (!response.ok) {
      throw new Error("Data peta dunia tidak dapat dimuat.");
    }

    const topology = await response.json();

    if (!topology.objects?.countries) {
      throw new Error("Struktur data peta tidak valid.");
    }

    globeFeatures = window.topojson.feature(
      topology,
      topology.objects.countries
    ).features;

    if (!globeFeatures.length) {
      throw new Error("Data geografis negara kosong.");
    }

    createGlobe();
    globeInitialized = true;

    setOrbitStatus(
      "Globe siap. Pilih negara untuk melihat lokasi dan data ekspornya."
    );

    checkCountryMapCoverage();

    if (selectedOrbitCountry) {
      refreshGlobeHighlight();
      navigateGlobeToCountry(selectedOrbitCountry);
    }

  } catch (error) {
    console.error("GLOBAL SPICE ORBIT:", error);

    setOrbitStatus(
      "Globe 3D belum dapat dimuat. Periksa koneksi internet."
    );

  } finally {
    globeLibraryLoading = false;
  }
}

/* =========================================================
   24. CREATE 3D GLOBE — FLOATING COUNTRY TOOLTIP FIX
========================================================= */

/*
  Tooltip dibuat langsung di document.body.
  Dengan begitu, tooltip tidak terikat pada area canvas
  dan tidak tertutup oleh permukaan globe.
*/

function initializeCountryHoverTooltip() {
  if (countryHoverTooltip) return countryHoverTooltip;

  countryHoverTooltip = document.createElement("div");
  countryHoverTooltip.id = "countryHoverTooltip";
  countryHoverTooltip.setAttribute("role", "status");
  countryHoverTooltip.setAttribute("aria-live", "polite");

  document.body.appendChild(countryHoverTooltip);

  return countryHoverTooltip;
}

function showCountryHoverTooltip(feature) {
  const tooltip = initializeCountryHoverTooltip();

  if (!feature) {
    hideCountryHoverTooltip();
    return;
  }

  const countryName = getFeatureName(feature);

  tooltip.textContent = countryName;
  tooltip.style.display = "block";
  tooltip.style.visibility = "visible";
}

function moveCountryHoverTooltip(event) {
  const tooltip = countryHoverTooltip;

  if (!tooltip || tooltip.style.display === "none") {
    return;
  }

  const offset = 16;
  const margin = 12;

  const tooltipWidth = tooltip.offsetWidth;
  const tooltipHeight = tooltip.offsetHeight;

  let left = event.clientX + offset;
  let top = event.clientY + offset;

  // Jika terlalu dekat dengan sisi kanan,
  // pindahkan tooltip ke sebelah kiri kursor.
  if (left + tooltipWidth + margin > window.innerWidth) {
    left = event.clientX - tooltipWidth - offset;
  }

  // Jika terlalu dekat dengan sisi bawah,
  // pindahkan tooltip ke atas kursor.
  if (top + tooltipHeight + margin > window.innerHeight) {
    top = event.clientY - tooltipHeight - offset;
  }

  left = Math.max(
    margin,
    Math.min(left, window.innerWidth - tooltipWidth - margin)
  );

  top = Math.max(
    margin,
    Math.min(top, window.innerHeight - tooltipHeight - margin)
  );

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function hideCountryHoverTooltip() {
  if (!countryHoverTooltip) return;

  countryHoverTooltip.style.display = "none";
  countryHoverTooltip.textContent = "";
}

function createGlobe() {
  const mount = $("globeViz");

  if (!mount || !window.Globe) return;

  mount.innerHTML = "";

  initializeCountryHoverTooltip();

  const width = Math.max(280, mount.clientWidth || 500);
  const height = Math.max(280, mount.clientHeight || width);

  globeInstance = window.Globe()(mount)
    .width(width)
    .height(height)
    .backgroundColor("rgba(0,0,0,0)")
    .showAtmosphere(true)
    .atmosphereColor("#c6ff4d")
    .atmosphereAltitude(0.16)
    .globeImageUrl(
      "https://unpkg.com/three-globe/example/img/earth-dark.jpg"
    )

    // COUNTRY POLYGONS
    .polygonsData(globeFeatures)
    .polygonCapColor(feature =>
      isSelectedFeature(feature)
        ? "rgba(198,255,77,0.9)"
        : "rgba(60,100,75,0.48)"
    )
    .polygonSideColor(() => "rgba(20,40,28,0.35)")
    .polygonStrokeColor(feature =>
      isSelectedFeature(feature)
        ? "#c6ff4d"
        : "rgba(198,255,77,0.42)"
    )
    .polygonAltitude(feature =>
      isSelectedFeature(feature) ? 0.04 : 0.008
    )

    // Matikan label bawaan globe.
    // Nama negara akan ditampilkan oleh tooltip terpisah.
    .polygonLabel(() => "")

    // POINT MARKER
    .pointsData([])
    .pointLat("lat")
    .pointLng("lng")
    .pointAltitude("altitude")
    .pointRadius("radius")
    .pointColor("color")
    .pointResolution(24)
    .pointLabel("label")

    // PULSING RING
    .ringsData([])
    .ringLat("lat")
    .ringLng("lng")
    .ringColor(() => "#c6ff4d")
    .ringMaxRadius("maxRadius")
    .ringPropagationSpeed("propagationSpeed")
    .ringRepeatPeriod("repeatPeriod")

    // COUNTRY HOVER
    .onPolygonHover(feature => {
      showCountryHoverTooltip(feature);
    })

    // COUNTRY CLICK
    .onPolygonClick(feature => {
      const name = getFeatureName(feature);
      const matched = findDatasetCountry(name);

      if (!matched) {
        setOrbitStatus(
          `${name} tidak tercantum sebagai negara tujuan dalam data BPS.`
        );
        return;
      }

      selectOrbitCountry(matched, true);
    });

  /*
    Mousemove dipasang pada mount agar posisi tooltip
    mengikuti kursor secara langsung.
  */
  mount.addEventListener(
    "mousemove",
    moveCountryHoverTooltip,
    { passive: true }
  );

  mount.addEventListener(
    "mouseleave",
    hideCountryHoverTooltip
  );

  window.addEventListener(
    "blur",
    hideCountryHoverTooltip
  );

  window.addEventListener(
    "scroll",
    hideCountryHoverTooltip,
    { passive: true }
  );

  const controls = globeInstance.controls();

  if (controls) {
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.28;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 150;
    controls.maxDistance = 450;
  }

  globeInstance.pointOfView({
    lat: 12,
    lng: 105,
    altitude: 2.1
  });

  if ("ResizeObserver" in window) {
    if (globeResizeObserver) {
      globeResizeObserver.disconnect();
    }

    globeResizeObserver = new ResizeObserver(() => {
      if (!globeInstance || !mount.isConnected) return;

      globeInstance
        .width(Math.max(280, mount.clientWidth))
        .height(Math.max(280, mount.clientHeight || 500));
    });

    globeResizeObserver.observe(mount);
  } else {
    window.addEventListener("resize", resizeGlobe);
  }

  // Apply highlight if a country was selected before globe loaded
  refreshGlobeHighlight();
}

function resizeGlobe() {
  const mount = $("globeViz");
  if (!mount || !globeInstance) return;

  globeInstance
    .width(Math.max(280, mount.clientWidth))
    .height(Math.max(280, mount.clientHeight || 500));
}

/* =========================================================
   25. COUNTRY NAME MATCHING
========================================================= */

function getFeatureName(feature) {
  return (
    feature?.properties?.name ||
    feature?.properties?.NAME ||
    feature?.properties?.admin ||
    "Wilayah tidak diketahui"
  );
}

function getAliasKeys(country) {
  const normalized = normalizeCountryName(country);
  const result = new Set([normalized]);

  Object.entries(COUNTRY_ALIASES).forEach(([standard, aliases]) => {
    const normalizedStandard = normalizeCountryName(standard);
    const normalizedAliases = aliases.map(normalizeCountryName);

    if (
      normalized === normalizedStandard ||
      normalizedAliases.includes(normalized)
    ) {
      result.add(normalizedStandard);

      normalizedAliases.forEach(alias => {
        result.add(alias);
      });
    }
  });

  return result;
}

function countriesMatch(nameA, nameB) {
  const normalizedA = normalizeCountryName(nameA);
  const normalizedB = normalizeCountryName(nameB);

  if (!normalizedA || !normalizedB) return false;
  if (normalizedA === normalizedB) return true;

  const keysA = getAliasKeys(nameA);
  const keysB = getAliasKeys(nameB);

  return [...keysA].some(key => keysB.has(key));
}

function findDatasetCountry(geographicName) {
  const countries = getCountries();

  const exact = countries.find(country =>
    normalizeCountryName(country) ===
    normalizeCountryName(geographicName)
  );

  if (exact) return exact;

  const matches = countries.filter(country =>
    countriesMatch(country, geographicName)
  );

  return matches.length === 1 ? matches[0] : null;
}

function isSelectedFeature(feature) {
  if (!selectedOrbitCountry) return false;

  return countriesMatch(
    getFeatureName(feature),
    selectedOrbitCountry
  );
}

function findGeographicFeature(country) {
  return globeFeatures.find(feature =>
    countriesMatch(getFeatureName(feature), country)
  );
}

function checkCountryMapCoverage() {
  const countries = getCountries();
  const matched = [];
  const unmatched = [];

  countries.forEach(country => {
    if (findGeographicFeature(country)) {
      matched.push(country);
    } else {
      unmatched.push(country);
    }
  });

  console.info("GLOBAL SPICE ORBIT — MAP COVERAGE");
  console.info("Negara cocok:", matched);
  console.info("Negara belum cocok:", unmatched);

  if (unmatched.length) {
    console.warn(
      "Beberapa nama negara BPS perlu penyesuaian alias:",
      unmatched
    );

    setOrbitStatus(
      `${matched.length} dari ${countries.length} negara berhasil dicocokkan dengan peta. Periksa Console untuk daftar yang belum cocok.`
    );
  }
}

/* =========================================================
   26. GEOGRAPHIC CENTROID
========================================================= */

function getRingCentroid(ring) {
  if (!Array.isArray(ring) || ring.length < 3) return null;

  let area = 0;
  let x = 0;
  let y = 0;

  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];

    const cross = x1 * y2 - x2 * y1;

    area += cross;
    x += (x1 + x2) * cross;
    y += (y1 + y2) * cross;
  }

  area /= 2;

  if (Math.abs(area) < 1e-10) return null;

  return {
    area: Math.abs(area),
    lng: x / (6 * area),
    lat: y / (6 * area)
  };
}

function getPolygonCentroid(polygon) {
  if (!Array.isArray(polygon) || !polygon.length) return null;

  const outer = getRingCentroid(polygon[0]);
  if (!outer) return null;

  let totalArea = outer.area;
  let weightedLng = outer.lng * outer.area;
  let weightedLat = outer.lat * outer.area;

  for (let i = 1; i < polygon.length; i++) {
    const hole = getRingCentroid(polygon[i]);
    if (!hole) continue;

    totalArea -= hole.area;
    weightedLng -= hole.lng * hole.area;
    weightedLat -= hole.lat * hole.area;
  }

  if (Math.abs(totalArea) < 1e-10) return outer;

  return {
    area: Math.abs(totalArea),
    lng: weightedLng / totalArea,
    lat: weightedLat / totalArea
  };
}

function getFeatureCoordinates(feature) {
  const geometry = feature?.geometry;
  if (!geometry) return null;

  let polygons = [];

  if (geometry.type === "Polygon") {
    polygons = [geometry.coordinates];
  } else if (geometry.type === "MultiPolygon") {
    polygons = geometry.coordinates;
  } else {
    return null;
  }

  const centroids = polygons
    .map(getPolygonCentroid)
    .filter(Boolean);

  if (!centroids.length) return null;

  centroids.sort((a, b) => b.area - a.area);

  return {
    lat: centroids[0].lat,
    lng: centroids[0].lng
  };
}

/* =========================================================
   27. SMART GEOGRAPHIC NAVIGATION & HIGHLIGHT
========================================================= */

const ORBIT_SPECIAL_COORDINATES = {
  singapore: {
    lat: 1.3521,
    lng: 103.8198
  },
  singapura: {
    lat: 1.3521,
    lng: 103.8198
  },
  republicofsingapore: {
    lat: 1.3521,
    lng: 103.8198
  },
  china: {
    lat: 35.8617,
    lng: 104.1954
  },
  tiongkok: {
    lat: 35.8617,
    lng: 104.1954
  },
  republikrakyationgkok: {
    lat: 35.8617,
    lng: 104.1954
  },
  peoplesrepublicofchina: {
    lat: 35.8617,
    lng: 104.1954
  }
};

function getSpecialCountryCoordinates(country) {
  const normalized = normalizeCountryName(country);
  return ORBIT_SPECIAL_COORDINATES[normalized] || null;
}

function navigateGlobeToCountry(country) {
  if (!globeInstance) {
    setOrbitStatus("Globe belum siap digunakan.");
    return;
  }

  const specialCoordinates =
    getSpecialCountryCoordinates(country);

  const feature = specialCoordinates
    ? null
    : findGeographicFeature(country);

  const coordinates =
    specialCoordinates ||
    (feature ? getFeatureCoordinates(feature) : null);

  if (!coordinates) {
    setOrbitStatus(
      `Lokasi ${country} belum berhasil dicocokkan dengan peta.`
    );
    return;
  }

  const controls = globeInstance.controls();

  if (controls) {
    controls.autoRotate = false;
  }

  globeInstance.pointOfView({
    lat: coordinates.lat,
    lng: coordinates.lng,
    altitude: 1.35
  }, 1800);

  setOrbitStatus(`Globe sedang diarahkan ke ${country}.`);
}

function refreshGlobeHighlight() {
  if (!globeInstance || !globeFeatures.length) return;

  globeInstance
    .polygonsData([...globeFeatures])
    .polygonCapColor(feature =>
      isSelectedFeature(feature)
        ? "rgba(198,255,77,0.9)"
        : "rgba(60,100,75,0.48)"
    )
    .polygonStrokeColor(feature =>
      isSelectedFeature(feature)
        ? "#c6ff4d"
        : "rgba(198,255,77,0.42)"
    )
    .polygonAltitude(feature =>
      isSelectedFeature(feature) ? 0.04 : 0.008
    );

  const selectedCountry = normalizeCountryName(
    selectedOrbitCountry
  );

  const isSingapore = [
    "singapore",
    "singapura",
    "republicofsingapore"
  ].includes(selectedCountry);

  if (isSingapore) {
    singaporeHighlight = [
      {
        lat: 1.3521,
        lng: 103.8198,
        altitude: 0.055,
        radius: 0.42,
        color: "#c6ff4d",
        label: `
          <div style="
            background:#111c16;
            color:#c6ff4d;
            border:1px solid #c6ff4d;
            padding:8px 12px;
            border-radius:8px;
            font-weight:bold;
          ">
            SINGAPORE
          </div>
        `
      }
    ];

    singaporeRing = [
      {
        lat: 1.3521,
        lng: 103.8198,
        maxRadius: 2.5,
        propagationSpeed: 1.5,
        repeatPeriod: 900
      }
    ];

  } else {
    singaporeHighlight = [];
    singaporeRing = [];
  }

  globeInstance
    .pointsData(singaporeHighlight)
    .ringsData(singaporeRing);
}

/* =========================================================
   28. SELECT COUNTRY & ROTATION CONTROL
========================================================= */

function selectOrbitCountry(country, fromGlobe = false) {
  if (!country) return;

  selectedOrbitCountry = country;

  const select = $("orbitCountry");

  if (select && select.value !== country) {
    select.value = country;
  }

  renderOrbitResult(country);
  refreshGlobeHighlight();
  navigateGlobeToCountry(country);

  if (!fromGlobe) {
    setOrbitStatus(
      `Negara ${country} dipilih. Menampilkan lokasi dan informasi ekspor.`
    );
  }

  resetOrbitIdleTimer();
}

function resetOrbitIdleTimer() {
  if (orbitIdleTimer) {
    window.clearTimeout(orbitIdleTimer);
  }

  if (manualRotationOverride === false) return;

  orbitIdleTimer = window.setTimeout(() => {
    if (!globeInstance || manualRotationOverride === false) return;

    const controls = globeInstance.controls();

    if (controls) controls.autoRotate = true;

    setOrbitStatus(
      selectedOrbitCountry
        ? `Menampilkan ${selectedOrbitCountry}. Rotasi otomatis aktif kembali.`
        : "Globe berputar perlahan. Pilih negara untuk menjelajahi data."
    );
  }, 12000);
}

function setOrbitStatus(message) {
  safeText("orbitStatus", message);
  safeText("orbitNavigationStatus", message);
  safeText("orbitExportStatus", message);
}

/* =========================================================
   29. ORBIT COUNTRY INFORMATION
========================================================= */

function renderOrbitResult(country) {
  const result = $("orbitResult");
  if (!result) return;

  if (!country) {
    result.innerHTML = `
      <p>
        Pilih negara tujuan untuk melihat
        ringkasan dan tren ekspornya.
      </p>
    `;
    return;
  }

  if (!dataLoaded) {
    result.innerHTML = "<p>Data ekspor sedang dimuat.</p>";
    return;
  }

  const data = getCountryData(country);

  if (!data.length) {
    result.innerHTML = `
      <div class="orbit-stat">
        <span>Negara Tujuan</span>
        <h3>${escapeHTML(country)}</h3>
      </div>
      <p>Data ekspor negara ini belum tersedia dalam dataset BPS.</p>
    `;
    return;
  }

  const totalWeight = sum(data, "weight");
  const totalFob = sum(data, "fob");
  const latestYear = getLatestCountryYear(data);

  const latest = data.find(item => item.year === latestYear);

  const previousYears = [...new Set(data.map(item => item.year))]
    .filter(year => year < latestYear)
    .sort((a, b) => b - a);

  const previousYear = previousYears[0];

  const previous = previousYear
    ? data.find(item => item.year === previousYear)
    : null;

  const weightGrowth = calculateGrowth(
    latest?.weight ?? null,
    previous?.weight ?? null
  );

  const fobGrowth = calculateGrowth(
    latest?.fob ?? null,
    previous?.fob ?? null
  );

  const growthLabel = value => {
    if (value === null) return "Tidak tersedia";
    return `${value >= 0 ? "+" : ""}${formatNumber(value)}%`;
  };

  result.innerHTML = `
    <div class="orbit-country-profile">
      <div class="orbit-stat">
        <span>Negara Tujuan Ekspor</span>
        <h3>${escapeHTML(country)}</h3>
      </div>

      <div class="orbit-stat">
        <span>Total Berat Bersih ${YEARS[0]}–${latestYear}</span>
        <h3>${formatNumber(totalWeight)} ton</h3>
      </div>

      <div class="orbit-stat">
        <span>Total Nilai FOB ${YEARS[0]}–${latestYear}</span>
        <h3>${formatNumber(totalFob)} ribu US$</h3>
      </div>

      <div class="orbit-stat">
        <span>Data Tahun Terbaru (${latestYear})</span>
        <p>Berat bersih: ${formatNumber(latest.weight)} ton</p>
        <p>Nilai FOB: ${formatNumber(latest.fob)} ribu US$</p>
      </div>

      <div class="orbit-stat">
        <span>Perubahan dari ${previousYear || "tahun sebelumnya"}</span>
        <p>Berat bersih: ${growthLabel(weightGrowth)}</p>
        <p>Nilai FOB: ${growthLabel(fobGrowth)}</p>
      </div>

      <div class="orbit-stat">
        <span>Riwayat Ekspor Tahunan</span>
        <div class="orbit-trend-chart">
          <canvas id="orbitTrendChart"></canvas>
        </div>
      </div>

      <p class="orbit-data-source">
        Sumber: Badan Pusat Statistik (BPS).
        Angka mengikuti data yang tersedia dalam dataset website.
      </p>
    </div>
  `;

  renderOrbitTrendChart(data, country);
}

function renderOrbitTrendChart(data, country) {
  if (!chartAvailable()) return;

  const canvas = $("orbitTrendChart");
  if (!canvas) return;

  if (orbitTrendChart) {
    orbitTrendChart.destroy();
    orbitTrendChart = null;
  }

  const years = [...new Set(data.map(item => item.year))]
    .sort((a, b) => a - b);

  const weights = years.map(year =>
    sum(data.filter(item => item.year === year), "weight")
  );

  const fobs = years.map(year =>
    sum(data.filter(item => item.year === year), "fob")
  );

  orbitTrendChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: years,
      datasets: [
        {
          label: "Berat Bersih (ton)",
          data: weights,
          yAxisID: "y",
          tension: 0.35,
          borderWidth: 2
        },
        {
          label: "Nilai FOB (ribu US$)",
          data: fobs,
          yAxisID: "y1",
          tension: 0.35,
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        title: {
          display: true,
          text: `Tren Ekspor ${country}`
        }
      },
      scales: {
        x: { grid: { display: false } },
        y: {
          type: "linear",
          position: "left",
          beginAtZero: true,
          title: {
            display: true,
            text: "Berat (ton)"
          }
        },
        y1: {
          type: "linear",
          position: "right",
          beginAtZero: true,
          grid: { drawOnChartArea: false },
          title: {
            display: true,
            text: "FOB (ribu US$)"
          }
        }
      }
    }
  });
}

/* =========================================================
   30. ORBIT CONTROLS — SEARCH FIX
========================================================= */

function initializeOrbitControls() {
  if (orbitControlsInitialized) return;

  orbitControlsInitialized = true;

  const searchInput = $("orbitSearch");
  const searchButton = $("orbitSearchButton");
  const countrySelect = $("orbitCountry");
  const datalist = $("countrySuggestions");

  countrySelect?.addEventListener("change", event => {
    const country = event.target.value;

    if (country) {
      selectOrbitCountry(country);
    } else {
      selectedOrbitCountry = "";
      renderOrbitResult("");
      refreshGlobeHighlight();
    }
  });

  function searchOrbitCountry() {
    const query = searchInput?.value.trim();

    if (!query) {
      setOrbitStatus("Masukkan nama negara terlebih dahulu.");
      searchInput?.focus();
      return;
    }

    if (!dataLoaded) {
      setOrbitStatus(
        "Data BPS masih dimuat. Coba beberapa saat lagi."
      );
      return;
    }

    const normalizedQuery = normalizeCountryName(query);
    const countries = getCountries();

    let matches = countries.filter(country =>
      normalizeCountryName(country) === normalizedQuery
    );

    if (!matches.length) {
      matches = countries.filter(country =>
        countriesMatch(country, query)
      );
    }

    if (!matches.length) {
      matches = countries.filter(country =>
        normalizeCountryName(country).includes(normalizedQuery)
      );
    }

    if (!matches.length) {
      setOrbitStatus(
        `Negara "${query}" tidak ditemukan dalam dataset BPS.`
      );
      return;
    }

    if (matches.length > 1) {
      setOrbitStatus(
        `Ditemukan beberapa negara: ${matches.join(", ")}. Tambahkan kata pencarian.`
      );
      return;
    }

    const country = matches[0];

    if (countrySelect) {
      countrySelect.value = country;
    }

    selectOrbitCountry(country);

    setOrbitStatus(
      `Negara ${country} berhasil ditemukan. Globe sedang menuju lokasinya.`
    );
  }

  searchButton?.addEventListener("click", searchOrbitCountry);

  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      searchOrbitCountry();
    }
  });

  searchInput?.addEventListener("input", event => {
    const query = normalizeCountryName(event.target.value);

    if (!datalist || !dataLoaded) return;

    if (!query) {
      datalist.innerHTML = "";
      return;
    }

    const matches = getCountries().filter(country =>
      normalizeCountryName(country).includes(query)
    );

    datalist.innerHTML = matches.map(country => `
      <option value="${escapeHTML(country)}"></option>
    `).join("");
  });

  $("orbitReset")?.addEventListener("click", () => {
    selectedOrbitCountry = "";
    manualRotationOverride = null;

    if (orbitIdleTimer) {
      window.clearTimeout(orbitIdleTimer);
      orbitIdleTimer = null;
    }

    if (countrySelect) countrySelect.value = "";
    if (searchInput) searchInput.value = "";
    if (datalist) datalist.innerHTML = "";

    renderOrbitResult("");
    refreshGlobeHighlight();

    if (globeInstance) {
      globeInstance.pointOfView({
        lat: 12,
        lng: 105,
        altitude: 2.1
      }, 1200);

      const controls = globeInstance.controls();
      if (controls) controls.autoRotate = true;
    }

    setOrbitStatus("Tampilan globe dikembalikan ke posisi awal.");
  });

  $("orbitAutoRotate")?.addEventListener("click", () => {
    if (!globeInstance) {
      setOrbitStatus("Globe belum siap digunakan.");
      return;
    }

    const controls = globeInstance.controls();
    if (!controls) return;

    controls.autoRotate = !controls.autoRotate;
    manualRotationOverride = controls.autoRotate;

    if (orbitIdleTimer) {
      window.clearTimeout(orbitIdleTimer);
      orbitIdleTimer = null;
    }

    if (controls.autoRotate) {
      setOrbitStatus("Rotasi otomatis aktif.");
      resetOrbitIdleTimer();
    } else {
      setOrbitStatus("Rotasi otomatis dihentikan secara manual.");
    }
  });
}

function updateProductMarketInfo() {
  safeText("marketCountryCount", getCountries().length);
}

/* =========================================================
   31. BOTANICAL ENCYCLOPEDIA
========================================================= */

function initializeProductFilters() {
  const container = $("categoryFilters");
  if (!container) return;

  const categories = [
    "all",
    ...new Set(PRODUCTS.map(item => item.category))
  ];

  container.innerHTML = categories.map(category => `
    <button
      type="button"
      class="category-btn ${category === "all" ? "active" : ""}"
      data-category="${escapeHTML(category)}">
      ${category === "all" ? "Semua" : escapeHTML(category)}
    </button>
  `).join("");
}

function renderProducts() {
  const grid = $("productsGrid");
  const empty = $("productEmpty");

  if (!grid) return;

  const search = (
    $("productSearch")?.value || ""
  ).toLowerCase().trim();

  const filtered = PRODUCTS.filter(product => {
    const matchesCategory =
      selectedCategory === "all" ||
      product.category === selectedCategory;

    const searchable = [
      product.name,
      product.scientific,
      product.category,
      product.description,
      product.keywords
    ].join(" ").toLowerCase();

    return matchesCategory && searchable.includes(search);
  });

  if (empty) {
    empty.style.display = filtered.length ? "none" : "block";
  }

  grid.innerHTML = filtered.map(product => `
    <article class="product-card" data-product="${product.id}">
      <div class="product-image">
        <img
          src="${escapeHTML(product.image)}"
          alt="${escapeHTML(product.name)}"
          loading="lazy">
      </div>

      <div class="product-info">
        <span class="product-category">
          ${escapeHTML(product.category)}
        </span>

        <h3>${escapeHTML(product.name)}</h3>

        <p class="product-scientific">
          ${escapeHTML(product.scientific)}
        </p>

        <p>${escapeHTML(product.description)}</p>

        <button
          type="button"
          class="product-detail-btn"
          data-product="${product.id}">
          Lihat Ensiklopedia
        </button>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll("img").forEach(image => {
    image.addEventListener("error", () => {
      image.style.opacity = "0.15";
      console.warn("Gambar produk tidak ditemukan:", image.src);
    }, { once: true });
  });
}

function openProductModal(productId) {
  const product = PRODUCTS.find(item => item.id === productId);
  const modal = $("productModal");

  if (!product || !modal) return;

  selectedProduct = product;

  safeText("modalProductName", product.name);
  safeText("modalProductScientific", product.scientific);
  safeText("modalProductCategory", product.category);
  safeText("modalProductDescription", product.description);
  safeText("modalScientificFact", product.fact);
  safeText("modalCategoryFact", product.origin);
  safeText("modalPlantPart", product.part);
  safeText("modalUses", product.uses);

  const image = $("modalProductImage");

  if (image) {
    image.src = product.image;
    image.alt = product.name;
  }

  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function closeProductModal() {
  const modal = $("productModal");
  if (!modal) return;

  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}

/* =========================================================
   32. SPICE OF THE DAY
========================================================= */

function updateDailySpotlight() {
  if (!PRODUCTS.length) return;

  const today = new Date();

  const dateKey = [
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  ].join("-");

  let hash = 0;

  for (const character of dateKey) {
    hash = (
      hash * 31 + character.charCodeAt(0)
    ) >>> 0;
  }

  const product = PRODUCTS[hash % PRODUCTS.length];

  safeText("dailyName", product.name);
  safeText("dailyDescription", product.description);

  const dateElement = $("dailyDate");

  if (dateElement) {
    dateElement.textContent = today.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  const image = $("dailyImage");

  if (image) {
    image.src = product.image;
    image.alt = product.name;
  }
}

/* =========================================================
   33. EXPORT VALUE CALCULATOR
========================================================= */

function calculateExportValue() {
  const weight = Number($("calcWeight")?.value);
  const price = Number($("calcPrice")?.value);
  const result = $("calcResult");

  if (!result) return;

  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(price) ||
    weight <= 0 ||
    price < 0
  ) {
    result.textContent =
      "Masukkan berat lebih dari 0 dan harga yang valid.";
    return;
  }

  const total = weight * price;

  result.innerHTML = `
    <div class="calculator-result">
      <span>Estimasi Nilai Ekspor</span>
      <h3>${formatUSD(total)}</h3>
      <p>
        ${formatNumber(weight)} ton ×
        ${formatUSD(price)} per ton
      </p>
      <small>
        Simulasi perhitungan, bukan harga pasar aktual.
      </small>
    </div>
  `;
}

/* =========================================================
   34. CONTACT FORM
========================================================= */

function handleContactForm(event) {
  event.preventDefault();

  const name = $("contactName")?.value.trim() || "";
  const email = $("contactEmail")?.value.trim() || "";
  const subject = $("contactSubject")?.value.trim() || "";
  const message = $("contactMessage")?.value.trim() || "";

  const feedback = $("formFeedback");

  if (!name || !email || !subject || !message) {
    if (feedback) {
      feedback.textContent =
        "Lengkapi seluruh kolom terlebih dahulu.";
    }
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (feedback) {
      feedback.textContent = "Format email belum valid.";
    }
    return;
  }

  const mailSubject = encodeURIComponent(subject);

  const mailBody = encodeURIComponent(
    `Nama: ${name}\nEmail: ${email}\n\n${message}`
  );

  if (feedback) {
    feedback.textContent =
      "Aplikasi email akan dibuka untuk melanjutkan pengiriman pesan.";
  }

  window.location.href =
    `mailto:?subject=${mailSubject}&body=${mailBody}`;
}

/* =========================================================
   35. DATA TABS
========================================================= */

function initializeDataTabs() {
  const tabs = document.querySelectorAll(".data-tab");
  const panels = document.querySelectorAll(".dashboard-panel");

  if (!tabs.length || !panels.length) return;

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.view;

      tabs.forEach(item => {
        item.classList.toggle("active", item === tab);
      });

      panels.forEach(panel => {
        const isActive =
          panel.id === target ||
          panel.dataset.panel === target;

        panel.classList.toggle("active", isActive);
        panel.hidden = !isActive;
      });
    });
  });
}

/* =========================================================
   36. NAVIGATION
========================================================= */

function initializeNavigation() {
  const toggle = $("menuToggle");
  const navbar = $("navbar");

  if (toggle && navbar) {
    toggle.addEventListener("click", () => {
      const expanded =
        toggle.getAttribute("aria-expanded") === "true";

      toggle.setAttribute("aria-expanded", String(!expanded));
      navbar.classList.toggle("open", !expanded);

      document.body.classList.toggle("nav-open", !expanded);
    });
  }

  document.querySelectorAll("#navbar a").forEach(link => {
    link.addEventListener("click", () => {
      navbar?.classList.remove("open");
      toggle?.setAttribute("aria-expanded", "false");
      document.body.classList.remove("nav-open");
    });
  });

  const backToTop = $("backToTop");

  if (backToTop) {
    backToTop.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    });
  }

  window.addEventListener("scroll", () => {
    if (backToTop) {
      backToTop.classList.toggle("show", window.scrollY > 500);
    }
  });
}

/* =========================================================
   37. SCROLL REVEAL
========================================================= */

function initializeReveal() {
  const elements = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => {
      element.classList.add("visible");
    });
    return;
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12
  });

  elements.forEach(element => observer.observe(element));
}

/* =========================================================
   38. FOOTER
========================================================= */

function initializeFooter() {
  safeText("currentYear", new Date().getFullYear());
}

/* =========================================================
   39. EVENT LISTENERS
========================================================= */

function initializeEvents() {
  $("yearFilter")?.addEventListener("change", () => {
    if ($("timeSlider") && YEARS.length) {
      const selectedYear = Number($("yearFilter").value);
      const index = YEARS.indexOf(selectedYear);

      if (index >= 0) {
        $("timeSlider").value = index;
        safeText("timeYearDisplay", selectedYear);
        safeText("timeMachineYear", selectedYear);
      } else {
        safeText("timeYearDisplay", "Semua Tahun");
        safeText("timeMachineYear", "Semua Tahun");
      }
    }

    updateDashboard();
  });

  $("countrySearch")?.addEventListener("change", updateDashboard);
  $("resetFilter")?.addEventListener("click", resetFilters);
  $("rankingMetric")?.addEventListener("change", renderRanking);
  $("rankingYear")?.addEventListener("change", renderRanking);
  $("compareButton")?.addEventListener("click", renderComparison);
  $("compareYear")?.addEventListener("change", renderComparison);
  $("compareCountryA")?.addEventListener("change", renderComparison);
  $("compareCountryB")?.addEventListener("change", renderComparison);

  $("timeSlider")?.addEventListener("input", event => {
    updateTimeMachine(event.target.value);
  });

  $("productSearch")?.addEventListener("input", renderProducts);

  $("categoryFilters")?.addEventListener("click", event => {
    const button = event.target.closest(".category-btn");
    if (!button) return;

    selectedCategory = button.dataset.category || "all";

    document.querySelectorAll(".category-btn").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    renderProducts();
  });

  $("productsGrid")?.addEventListener("click", event => {
    const button = event.target.closest("[data-product]");
    if (!button) return;

    openProductModal(button.dataset.product);
  });

  $("closeProductModal")?.addEventListener(
    "click",
    closeProductModal
  );

  $("productModal")?.addEventListener("click", event => {
    const modal = $("productModal");

    if (
      event.target === modal ||
      event.target.classList.contains("modal-backdrop") ||
      event.target.closest("[data-close-modal]")
    ) {
      closeProductModal();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeProductModal();
  });

  $("calculateButton")?.addEventListener(
    "click",
    calculateExportValue
  );

  $("contactForm")?.addEventListener(
    "submit",
    handleContactForm
  );

  $("downloadCsv")?.addEventListener("click", () => {
    downloadCSV(
      currentFilteredData,
      "aromandala-data-bps.csv"
    );
  });

  $("downloadProcessed")?.addEventListener("click", () => {
    downloadCSV(
      currentFilteredData,
      "aromandala-data-olahan.csv"
    );
  });
}

/* =========================================================
   40. START APPLICATION
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initializeStaticFeatures();
  loadExportData();
});




/* =========================================================
   AROMANDALA GLOBAL
   MULTI PAGE NAVIGATION
========================================================= */

function initializePageNavigation() {

const pageGroups = {
    home: ["home", "daily"],
    about: ["about"],
    encyclopedia: ["encyclopedia"],
    markets: ["markets"],
    intelligence: ["intelligence", "calculator"],
    source: ["source", "contact"],
    customer: ["customer"]
};

    const navbar = document.getElementById("navbar");
    const menuToggle = document.getElementById("menuToggle");
    const main = document.querySelector("main");

    if (!navbar || !main) return;

    const sections = [...main.querySelectorAll(":scope > section")];
    const menuLinks = [...navbar.querySelectorAll(".nav-link")];

    function showPage(pageName, updateHistory = false) {

        if (!pageGroups[pageName]) {
            pageName = "home";
        }

        const visibleSections = pageGroups[pageName];

        sections.forEach(section => {
            const active = visibleSections.includes(section.id);

            section.classList.toggle("page-active", active);
            section.classList.toggle("page-hidden", !active);
        });

        menuLinks.forEach(link => {
            const linkPage = link.getAttribute("href").replace("#", "");
            const active = linkPage === pageName;

            link.classList.toggle("active", active);

            if (active) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        if (updateHistory) {
            history.pushState({ page: pageName }, "", "#" + pageName);
        }

        window.scrollTo(0, 0);

        navbar.classList.remove("active", "open");
        menuToggle?.classList.remove("active");
        menuToggle?.setAttribute("aria-expanded", "false");
    }

    function getPageFromSection(sectionId) {
        for (const [page, ids] of Object.entries(pageGroups)) {
            if (ids.includes(sectionId)) {
                return page;
            }
        }

        return null;
    }

    document.addEventListener("click", function(event) {

        const link = event.target.closest('a[href^="#"]');

        if (!link) return;

        const targetId = link.getAttribute("href").slice(1);
        const targetPage = getPageFromSection(targetId);

        if (!targetPage) return;

        event.preventDefault();
        event.stopPropagation();

        showPage(targetPage, true);

    }, true);

    window.addEventListener("popstate", function() {
        const page = location.hash.replace("#", "");
        showPage(page, false);
    });

    const initialPage = location.hash.replace("#", "");

    showPage(
        pageGroups[initialPage] ? initialPage : "home",
        false
    );
}

/* =========================================================
   INITIALIZE PAGE NAVIGATION
========================================================= */

document.addEventListener("DOMContentLoaded", function() {
    initializePageNavigation();
});



/* =========================================================
   CUSTOMER CENTER SYSTEM
========================================================= */

function initializeCustomerCenter() {

    const panel = document.getElementById("customerPanel");
    const title = document.getElementById("customerPanelTitle");
    const content = document.getElementById("customerPanelContent");
    const close = document.getElementById("closeCustomerPanel");

    if (!panel || !title || !content || !close) return;

    const commodities = [
        "Jahe",
        "Kapulaga",
        "Kunyit",
        "Lada",
        "Serai",
        "Vanili",
        "Cengkeh",
        "Pala",
        "Kayu Manis"
    ];

    const productOptions = commodities.map(product =>
        `<option value="${product}">${product}</option>`
    ).join("");

    const services = {

        chat: {
            title: "Customer Support",
            html: `
                <div class="customer-chat" id="customerChat">
                    <div class="customer-message">
                        Selamat datang di Aromandala Global.
                        Silakan tanyakan informasi produk,
                        data BPS, ekspor, atau kemitraan.
                    </div>
                </div>

                <form class="customer-form" id="customerChatForm">
                    <input id="customerChatInput"
                           placeholder="Tulis pertanyaan Anda..."
                           required>

                    <button class="customer-action">
                        Kirim Pesan
                    </button>
                </form>
            `
        },

        quotation: {
            title: "Request for Quotation",
            html: `
                <form class="customer-form" id="quotationForm">

                    <label>
                        Nama perusahaan simulasi
                        <input name="company"
                               placeholder="Contoh: PT Mitra Botani"
                               required>
                    </label>

                    <label>
                        Komoditas
                        <select name="product" required>
                            ${productOptions}
                        </select>
                    </label>

                    <label>
                        Jumlah kebutuhan (kg)
                        <input type="number"
                               name="quantity"
                               min="1"
                               required>
                    </label>

                    <label>
                        Negara tujuan
                        <input name="country" required>
                    </label>

                    <label>
                        Keterangan tambahan
                        <textarea name="notes"></textarea>
                    </label>

                    <button class="customer-action">
                        Buat Simulasi Penawaran
                    </button>

                </form>

                <div class="customer-result"
                     id="quotationResult"></div>
            `
        },

        partnership: {
            title: "Business Partnership",
            html: `
                <form class="customer-form" id="partnershipForm">

                    <label>
                        Nama perusahaan simulasi
                        <input name="company" required>
                    </label>

                    <label>
                        Jenis kerja sama
                        <select name="type">
                            <option>Distributor</option>
                            <option>Importir</option>
                            <option>Pemasok</option>
                            <option>Riset dan pendidikan</option>
                        </select>
                    </label>

                    <label>
                        Negara
                        <input name="country" required>
                    </label>

                    <label>
                        Rencana kerja sama
                        <textarea name="description"
                                  required></textarea>
                    </label>

                    <button class="customer-action">
                        Buat Simulasi Pengajuan
                    </button>

                </form>

                <div class="customer-result"
                     id="partnershipResult"></div>
            `
        },

        tracking: {
            title: "Shipment Tracking",
            html: `
                <form class="customer-form" id="trackingForm">

                    <p>Gunakan kode demonstrasi: ARO-2026-001</p>

                    <label>
                        Nomor pengiriman
                        <input name="tracking"
                               placeholder="ARO-2026-001"
                               required>
                    </label>

                    <button class="customer-action">
                        Lacak Pengiriman
                    </button>

                </form>

                <div class="customer-result"
                     id="trackingResult"></div>
            `
        },

        catalogue: {
            title: "Botanical Product Catalogue",
            html: `
                <div class="customer-faq">

                    ${commodities.map((product, index) => `
                        <details>
                            <summary>
                                ${String(index + 1).padStart(2, "0")}
                                — ${product}
                            </summary>

                            <p>
                                Informasi lengkap mengenai karakteristik,
                                budidaya, pengolahan, dan pemanfaatan
                                ${product} tersedia pada ensiklopedia botani.
                            </p>
                        </details>
                    `).join("")}

                </div>

                <br>

                <a href="#encyclopedia" class="customer-action">
                    Buka Ensiklopedia
                </a>
            `
        },

        faq: {
            title: "Help Center & FAQ",
            html: `
                <div class="customer-faq">

                    <details>
                        <summary>Apa itu Aromandala Global?</summary>
                        <p>
                            Perusahaan simulasi akademis yang berfokus
                            pada informasi komoditas botani dan
                            analisis data ekspor Indonesia.
                        </p>
                    </details>

                    <details>
                        <summary>Dari mana sumber data ekspor?</summary>
                        <p>
                            Data bersumber dari Badan Pusat Statistik
                            Indonesia periode 2012–2025.
                        </p>
                    </details>

                    <details>
                        <summary>Apa saja komoditas yang tersedia?</summary>
                        <p>${commodities.join(", ")}.</p>
                    </details>

                    <details>
                        <summary>Apakah data merupakan penjualan perusahaan?</summary>
                        <p>
                            Tidak. Data merupakan statistik ekspor
                            nasional Indonesia, bukan transaksi perusahaan.
                        </p>
                    </details>

                    <details>
                        <summary>Apakah pemesanan dapat dilakukan?</summary>
                        <p>
                            Tidak. Seluruh layanan transaksi
                            merupakan simulasi akademis.
                        </p>
                    </details>

                    <details>
                        <summary>Bagaimana mengakses analisis ekspor?</summary>
                        <p>
                            Buka menu Data Intelijen untuk melihat
                            grafik, statistik, dan tabel ekspor.
                        </p>
                    </details>

                </div>
            `
        }
    };

    function getChatReply(message) {

        const text = message.toLowerCase();

        if (/halo|hai|hello|selamat/.test(text)) {
            return "Selamat datang. Apa informasi yang Anda butuhkan?";
        }

        if (/harga|penawaran|quotation|rfq/.test(text)) {
            return "Silakan buka Request for Quotation untuk membuat simulasi permintaan penawaran.";
        }

        if (/produk|komoditas|rempah|jahe|kunyit/.test(text)) {
            return "Katalog kami mencakup " +
                   commodities.join(", ") + ".";
        }

        if (/bps|data|statistik/.test(text)) {
            return "Data bersumber dari BPS Indonesia periode 2012–2025 dan tersedia pada menu Data Intelijen.";
        }

        if (/mitra|kerja sama|partnership/.test(text)) {
            return "Silakan buka Business Partnership untuk membuat simulasi pengajuan kemitraan.";
        }

        if (/kirim|tracking|pengiriman/.test(text)) {
            return "Gunakan Shipment Tracking dengan kode demonstrasi ARO-2026-001.";
        }

        if (/ekspor|negara|pasar/.test(text)) {
            return "Informasi negara tujuan ekspor tersedia pada menu Pasar Global dan Data Intelijen.";
        }

        return "Maaf, pertanyaan tersebut belum tersedia dalam sistem bantuan otomatis. Silakan buka Help Center.";
    }

    function appendChat(message, isUser = false) {

        const chat = document.getElementById("customerChat");

        if (!chat) return;

        const element = document.createElement("div");

        element.className =
            "customer-message" + (isUser ? " user" : "");

        element.textContent = message;

        chat.appendChild(element);
        chat.scrollTop = chat.scrollHeight;
    }

    function bindServiceEvents(service) {

        if (service === "chat") {

            document.getElementById("customerChatForm")
                .addEventListener("submit", event => {

                    event.preventDefault();

                    const input =
                        document.getElementById("customerChatInput");

                    const message = input.value.trim();

                    if (!message) return;

                    appendChat(message, true);
                    appendChat(getChatReply(message));

                    input.value = "";
                });
        }

        if (service === "quotation") {

            document.getElementById("quotationForm")
                .addEventListener("submit", event => {

                    event.preventDefault();

                    const data = new FormData(event.target);

                    document.getElementById("quotationResult")
                        .textContent =
                            "Simulasi RFQ berhasil dibuat. " +
                            "Komoditas: " + data.get("product") +
                            " | Jumlah: " + data.get("quantity") +
                            " kg | Tujuan: " + data.get("country") +
                            ". Tidak ada permintaan yang dikirim ke perusahaan.";
                });
        }

        if (service === "partnership") {

            document.getElementById("partnershipForm")
                .addEventListener("submit", event => {

                    event.preventDefault();

                    const data = new FormData(event.target);

                    document.getElementById("partnershipResult")
                        .textContent =
                            "Simulasi pengajuan kerja sama berhasil dibuat. " +
                            "Jenis: " + data.get("type") +
                            " | Negara: " + data.get("country") +
                            ". Pengajuan tidak dikirim ke pihak eksternal.";
                });
        }

        if (service === "tracking") {

            document.getElementById("trackingForm")
                .addEventListener("submit", event => {

                    event.preventDefault();

                    const data = new FormData(event.target);

                    const code = String(data.get("tracking"))
                        .trim()
                        .toUpperCase();

                    const result =
                        document.getElementById("trackingResult");

                    if (code === "ARO-2026-001") {

                        result.innerHTML = `
                            <strong>HASIL SIMULASI PENGIRIMAN</strong>
                            <p>Nomor: ARO-2026-001</p>
                            <p>Komoditas: Jahe</p>
                            <p>Asal: Indonesia</p>
                            <p>Tujuan: Singapura</p>
                            <p>✓ Pengajuan diterima</p>
                            <p>✓ Pengemasan selesai</p>
                            <p>● Dalam perjalanan</p>
                            <p>○ Tiba di tujuan</p>
                        `;

                    } else {

                        result.textContent =
                            "Nomor tidak ditemukan. Gunakan ARO-2026-001.";
                    }
                });
        }
    }

    document.querySelectorAll(".customer-card")
        .forEach(button => {

            button.addEventListener("click", () => {

                const service = button.dataset.service;
                const selected = services[service];

                if (!selected) return;

                title.textContent = selected.title;
                content.innerHTML = selected.html;

                panel.hidden = false;

                bindServiceEvents(service);

                panel.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });
        });

    close.addEventListener("click", () => {
        panel.hidden = true;
        content.innerHTML = "";
    });
}

document.addEventListener("DOMContentLoaded", () => {
    initializeCustomerCenter();
});


/* =========================================================
   AROMANDALA GLOBAL
   CUSTOMER SERVICE SYSTEM
========================================================= */

function initializeCustomerService() {

    const modal = document.getElementById("customerModal");
    const modalTitle = document.getElementById("customerModalTitle");
    const modalBody = document.getElementById("customerModalBody");
    const closeButton = document.getElementById("closeCustomerModal");

    if (!modal || !modalTitle || !modalBody || !closeButton) return;

    const commodities = [
        "Jahe",
        "Kapulaga",
        "Kunyit",
        "Lada",
        "Serai",
        "Vanili",
        "Cengkeh",
        "Pala",
        "Kayu Manis"
    ];

    let previousOverflow = "";
    let previousFocus = null;

    /* =====================================================
       MODAL SYSTEM
    ===================================================== */

    function openModal(title, content) {

        previousFocus = document.activeElement;
        previousOverflow = document.body.style.overflow;

        modalTitle.textContent = title;
        modalBody.innerHTML = content;

        modal.hidden = false;

        document.body.style.overflow = "hidden";

        closeButton.focus();
    }

    function closeModal() {

        modal.hidden = true;

        document.body.style.overflow = previousOverflow;

        modalBody.innerHTML = "";

        previousFocus?.focus();
    }

    closeButton.addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", event => {

        if (modal.hidden) return;

        if (event.key === "Escape") {
            closeModal();
        }

        if (event.key === "Tab") {

            const elements = [...modal.querySelectorAll(
                'button, input, select, textarea, a[href], summary'
            )].filter(element =>
                !element.disabled && element.getClientRects().length
            );

            const first = elements[0];
            const last = elements[elements.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        }
    });

    /* =====================================================
       CUSTOMER SERVICE CHATBOT
    ===================================================== */

    function openChat() {

        openModal("Aromandala Virtual Assistant", `

            <p class="customer-note">
                Asisten otomatis berbasis kata kunci.
                Bukan layanan petugas langsung.
                Jangan masukkan informasi pribadi.
            </p>

            <div class="customer-chat-box" id="customerChatBox"
                role="log" aria-live="polite">

                <div class="customer-message bot">
                    Selamat datang di Aromandala Global.
                    Saya dapat membantu memberikan informasi
                    mengenai komoditas, data BPS, ekspor,
                    penawaran, dan kemitraan bisnis.
                </div>

            </div>

            <form class="customer-chat-input" id="customerChatForm">

                <input
                    type="text"
                    id="customerChatText"
                    placeholder="Ketik pertanyaan Anda..."
                    aria-label="Pertanyaan"
                    maxlength="500"
                    autocomplete="off"
                    required
                >

                <button type="submit" class="customer-submit">
                    Kirim
                </button>

            </form>
        `);

        const chatBox = document.getElementById("customerChatBox");
        const chatForm = document.getElementById("customerChatForm");
        const chatInput = document.getElementById("customerChatText");

        function addMessage(message, type) {

            const element = document.createElement("div");

            element.className = `customer-message ${type}`;
            element.textContent = message;

            chatBox.appendChild(element);

            chatBox.scrollTop = chatBox.scrollHeight;
        }

        function getReply(message) {

            const text = message.toLowerCase();

            if (/harga|price|penawaran|quotation/.test(text)) {

                return "Silakan gunakan Request for Quotation untuk membuat simulasi permintaan penawaran komoditas. Website ini tidak menyediakan harga jual aktual.";

            }

            if (/produk|komoditas|katalog|product/.test(text)) {

                return "Katalog kami mencakup sembilan komoditas: " +
                    commodities.join(", ") +
                    ". Informasi lengkap tersedia pada menu Ensiklopedia.";

            }

            const selectedProduct = commodities.find(product =>
                text.includes(product.toLowerCase())
            );

            if (selectedProduct) {

                return selectedProduct +
                    " merupakan salah satu komoditas dalam katalog Aromandala Global. Silakan buka Ensiklopedia untuk melihat karakteristik, pengolahan, dan pemanfaatannya.";

            }

            if (/bps|statistik|data|fob/.test(text)) {

                return "Data ekspor bersumber dari Badan Pusat Statistik Indonesia periode 2012–2025. Data tersebut merupakan statistik nasional, bukan transaksi perusahaan.";

            }

            if (/kerja sama|kerjasama|mitra|partnership/.test(text)) {

                return "Silakan gunakan Business Partnership untuk membuat simulasi pengajuan kerja sama bisnis.";

            }

            if (/pengiriman|resi|tracking|shipment/.test(text)) {

                return "Gunakan Shipment Tracking dengan nomor demonstrasi AGM-DEMO-001, AGM-DEMO-002, atau AGM-DEMO-003.";

            }

            if (/negara|pasar|market|ekspor/.test(text)) {

                return "Informasi negara tujuan dan statistik ekspor tersedia pada menu Pasar Global serta Data Intelijen.";

            }

            if (/halo|hai|hello|selamat/.test(text)) {

                return "Selamat datang! Silakan tanyakan mengenai produk, data ekspor, penawaran, atau kemitraan.";

            }

            if (/terima kasih|thanks/.test(text)) {

                return "Terima kasih telah menggunakan pusat layanan Aromandala Global.";

            }

            return "Maaf, pertanyaan tersebut belum tersedia dalam sistem. Coba tanyakan mengenai produk, BPS, ekspor, penawaran, kemitraan, atau pengiriman.";

        }

        chatForm.addEventListener("submit", event => {

            event.preventDefault();

            const message = chatInput.value.trim();

            if (!message) return;

            addMessage(message, "user");

            chatInput.value = "";

            addMessage(getReply(message), "bot");

            chatInput.focus();
        });
    }

    /* =====================================================
       REQUEST FOR QUOTATION
    ===================================================== */

    function openQuotation() {

        openModal("Request for Quotation", `

            <form class="customer-form" id="quotationForm">

                <p class="customer-note">
                    Formulir demonstrasi. Gunakan informasi
                    perusahaan fiktif.
                </p>

                <div>
                    <label for="rfqCompany">Nama Perusahaan</label>
                    <input id="rfqCompany" type="text"
                        placeholder="PT Contoh Global"
                        maxlength="100" required>
                </div>

                <div>
                    <label for="rfqProduct">Komoditas</label>

                    <select id="rfqProduct" required>

                        ${commodities.map(product =>
                            `<option value="${product}">
                                ${product}
                            </option>`
                        ).join("")}

                    </select>
                </div>

                <div>
                    <label for="rfqQuantity">Jumlah Kebutuhan (kg)</label>

                    <input id="rfqQuantity" type="number"
                        min="1" max="100000000"
                        step="any" placeholder="1000" required>
                </div>

                <div>
                    <label for="rfqCountry">Negara Tujuan</label>

                    <input id="rfqCountry" type="text"
                        placeholder="Singapura"
                        maxlength="100" required>
                </div>

                <div>
                    <label for="rfqNote">Spesifikasi Tambahan</label>

                    <textarea id="rfqNote"
                        maxlength="500"
                        placeholder="Kualitas, kemasan, dan kebutuhan lainnya">
                    </textarea>
                </div>

                <button type="submit" class="customer-submit">
                    Buat Permintaan Penawaran
                </button>

            </form>

            <div class="customer-result"
                id="quotationResult" role="status"></div>
        `);

        document.getElementById("quotationForm")
            .addEventListener("submit", event => {

                event.preventDefault();

                const company =
                    document.getElementById("rfqCompany").value.trim();

                const product =
                    document.getElementById("rfqProduct").value;

                const quantity =
                    document.getElementById("rfqQuantity").value;

                const country =
                    document.getElementById("rfqCountry").value.trim();

                const note =
                    document.getElementById("rfqNote").value.trim();

                const reference = "RFQ-" + Date.now().toString(36).toUpperCase();

                document.getElementById("quotationResult").textContent =
                    `PERMINTAAN PENAWARAN SIMULASI

Nomor Referensi: ${reference}
Perusahaan: ${company}
Komoditas: ${product}
Jumlah: ${quantity} kg
Negara Tujuan: ${country}
Spesifikasi: ${note || "-"}

Status: Simulasi berhasil dibuat.

Permintaan ini tidak dikirim kepada perusahaan dan tidak menghasilkan transaksi.`;

            });
    }

    /* =====================================================
       BUSINESS PARTNERSHIP
    ===================================================== */

    function openPartnership() {

        openModal("Business Partnership", `

            <form class="customer-form" id="partnershipForm">

                <p class="customer-note">
                    Gunakan identitas perusahaan fiktif
                    untuk simulasi pengajuan kemitraan.
                </p>

                <div>
                    <label for="partnerCompany">Nama Perusahaan</label>

                    <input id="partnerCompany" type="text"
                        maxlength="100"
                        placeholder="PT Contoh International"
                        required>
                </div>

                <div>
                    <label for="partnerCountry">Negara</label>

                    <input id="partnerCountry" type="text"
                        maxlength="100"
                        placeholder="Indonesia" required>
                </div>

                <div>
                    <label for="partnerType">Jenis Kerja Sama</label>

                    <select id="partnerType" required>
                        <option>Distributor</option>
                        <option>Importir</option>
                        <option>Pemasok Komoditas</option>
                        <option>Riset dan Pengembangan</option>
                        <option>Logistik</option>
                        <option>Lainnya</option>
                    </select>
                </div>

                <div>
                    <label for="partnerDescription">
                        Deskripsi Kerja Sama
                    </label>

                    <textarea id="partnerDescription"
                        maxlength="1000"
                        placeholder="Jelaskan rencana kerja sama..."
                        required></textarea>
                </div>

                <button type="submit" class="customer-submit">
                    Buat Pengajuan Kemitraan
                </button>

            </form>

            <div class="customer-result"
                id="partnershipResult" role="status"></div>
        `);

        document.getElementById("partnershipForm")
            .addEventListener("submit", event => {

                event.preventDefault();

                const company =
                    document.getElementById("partnerCompany").value.trim();

                const country =
                    document.getElementById("partnerCountry").value.trim();

                const type =
                    document.getElementById("partnerType").value;

                const description =
                    document.getElementById("partnerDescription").value.trim();

                const reference = "BIZ-" + Date.now().toString(36).toUpperCase();

                document.getElementById("partnershipResult").textContent =
                    `PENGAJUAN KEMITRAAN SIMULASI

Nomor Referensi: ${reference}
Perusahaan: ${company}
Negara: ${country}
Jenis Kemitraan: ${type}
Deskripsi: ${description}

Status: Simulasi berhasil dibuat.

Pengajuan ini hanya demonstrasi dan tidak dikirim kepada perusahaan.`;

            });
    }

    /* =====================================================
       SHIPMENT TRACKING
    ===================================================== */

    function openTracking() {

        const shipments = {

            "AGM-DEMO-001": {
                product: "Jahe",
                destination: "Singapura",
                status: "Dalam Pengiriman",
                location: "Transit Internasional"
            },

            "AGM-DEMO-002": {
                product: "Cengkeh",
                destination: "India",
                status: "Persiapan Pengiriman",
                location: "Gudang Simulasi Indonesia"
            },

            "AGM-DEMO-003": {
                product: "Kayu Manis",
                destination: "Belanda",
                status: "Pengiriman Selesai",
                location: "Negara Tujuan"
            }
        };

        openModal("Shipment Tracking", `

            <form class="customer-form" id="trackingForm">

                <p class="customer-note">
                    Gunakan salah satu nomor pengiriman demonstrasi:
                    AGM-DEMO-001, AGM-DEMO-002, AGM-DEMO-003.
                </p>

                <div>

                    <label for="trackingNumber">
                        Nomor Pengiriman
                    </label>

                    <input id="trackingNumber"
                        type="text"
                        maxlength="50"
                        placeholder="AGM-DEMO-001"
                        required>

                </div>

                <button type="submit" class="customer-submit">
                    Lacak Pengiriman
                </button>

            </form>

            <div class="customer-result"
                id="trackingResult" role="status"></div>
        `);

        document.getElementById("trackingForm")
            .addEventListener("submit", event => {

                event.preventDefault();

                const number = document
                    .getElementById("trackingNumber")
                    .value.trim().toUpperCase();

                const result =
                    document.getElementById("trackingResult");

                const shipment = Object.hasOwn(shipments, number)
                    ? shipments[number]
                    : null;

                if (!shipment) {

                    result.textContent =
                        "Nomor pengiriman tidak ditemukan. Gunakan nomor demonstrasi yang tersedia.";

                    return;
                }

                result.textContent =
                    `SHIPMENT TRACKING — SIMULASI

Nomor Pengiriman: ${number}
Komoditas: ${shipment.product}
Negara Tujuan: ${shipment.destination}
Lokasi: ${shipment.location}
Status: ${shipment.status}

Informasi ini merupakan data fiktif, bukan pelacakan pengiriman aktual.`;

            });
    }

    /* =====================================================
       HELP CENTER & FAQ
    ===================================================== */

    function openFAQ() {

        const questions = [

            {
                question: "Apa itu Aromandala Global?",
                answer: "Aromandala Global merupakan perusahaan simulasi berbasis website yang menyajikan informasi komoditas botani dan analisis statistik ekspor Indonesia."
            },

            {
                question: "Dari mana sumber data ekspor?",
                answer: "Data berasal dari Badan Pusat Statistik Indonesia mengenai ekspor tanaman obat, aromatik, dan rempah-rempah tahun 2012–2025."
            },

            {
                question: "Apa saja komoditas yang tersedia?",
                answer: commodities.join(", ") + "."
            },

            {
                question: "Apakah saya dapat membeli produk?",
                answer: "Tidak. Website ini merupakan proyek akademik. Seluruh layanan penawaran bersifat simulasi."
            },

            {
                question: "Bagaimana cara meminta penawaran?",
                answer: "Buka Request for Quotation, pilih komoditas, isi jumlah kebutuhan dan negara tujuan, kemudian buat permintaan simulasi."
            },

            {
                question: "Bagaimana cara melacak pengiriman?",
                answer: "Buka Shipment Tracking dan masukkan nomor AGM-DEMO-001, AGM-DEMO-002, atau AGM-DEMO-003."
            },

            {
                question: "Apa yang dimaksud nilai FOB?",
                answer: "FOB adalah Free on Board. Dalam statistik ekspor, nilai FOB menunjukkan nilai barang ekspor hingga titik penyerahan di pelabuhan keberangkatan, tanpa biaya angkut internasional dan asuransi setelahnya."
            },

            {
                question: "Apakah data BPS merupakan penjualan perusahaan?",
                answer: "Tidak. Data BPS merupakan statistik ekspor nasional Indonesia, bukan transaksi Aromandala Global."
            },

            {
                question: "Apakah pengajuan disimpan atau dikirim?",
                answer: "Tidak. Formulir hanya menghasilkan ringkasan sementara di browser tanpa mengirimkan data ke server."
            }

        ];

        openModal("Help Center & FAQ", `

            <div class="customer-faq">

                ${questions.map(item => `

                    <details>

                        <summary>${item.question}</summary>

                        <p>${item.answer}</p>

                    </details>

                `).join("")}

            </div>

        `);
    }

    /* =====================================================
       SERVICE BUTTON HANDLER
    ===================================================== */

    document.querySelectorAll(".customer-btn[data-service]")
        .forEach(button => {

            button.addEventListener("click", () => {

                switch (button.dataset.service) {

                    case "chat":
                        openChat();
                        break;

                    case "quotation":
                        openQuotation();
                        break;

                    case "partnership":
                        openPartnership();
                        break;

                    case "tracking":
                        openTracking();
                        break;

                    case "faq":
                        openFAQ();
                        break;

                }

            });

        });

}

/* =========================================================
   INITIALIZE CUSTOMER SERVICE
========================================================= */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeCustomerService
    );

} else {

    initializeCustomerService();

}
