lucide.createIcons();

const API_BASE_URL = "https://lablens-ai-backend-w05g.onrender.com";

let isHinglish = true;
let isSignupMode = false;
let currentBiomarkers = [];
let trendChart = null;

// Auth DOM elements
const authScreen = document.getElementById("authScreen");
const appWrapper = document.getElementById("appWrapper");
const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const nameField = document.getElementById("nameField");
const authForm = document.getElementById("authForm");
const authName = document.getElementById("authName");
const authIdentifier = document.getElementById("authIdentifier");
const authPassword = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profileAvatar = document.getElementById("profileAvatar");
const logoutBtn = document.getElementById("logoutBtn");

// Dashboard DOM elements
const navLinks = document.querySelectorAll(".nav-link");
const langToggle = document.getElementById("langToggle");
const langText = document.getElementById("langText");
const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const fileNameDisplay = document.getElementById("fileNameDisplay");
const testDateInput = document.getElementById("testDate");
const analyzeBtn = document.getElementById("analyzeBtn");
const biomarkerList = document.getElementById("biomarkerList");
const historyList = document.getElementById("historyList");
const trendSelector = document.getElementById("trendSelector");
const trendChangeNote = document.getElementById("trendChangeNote");
const reportMeta = document.getElementById("reportMeta");
const extractBadge = document.getElementById("extractBadge");

const kpiTotal = document.getElementById("kpiTotal");
const kpiNormal = document.getElementById("kpiNormal");
const kpiBorderline = document.getElementById("kpiBorderline");
const kpiAttention = document.getElementById("kpiAttention");

testDateInput.value = new Date().toISOString().split("T")[0];

// Session helpers
function getToken() {
    return localStorage.getItem("lablens_token");
}

function getAuthHeaders() {
    return { Authorization: `Bearer ${getToken()}` };
}

function saveSession(token, user) {
    localStorage.setItem("lablens_token", token);
    localStorage.setItem("lablens_user", JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem("lablens_token");
    localStorage.removeItem("lablens_user");
}

function showAuthError(msg) {
    const lower = msg.toLowerCase();

    if (lower.includes("not valid") || lower.includes("not found")) {
        authError.innerHTML = `
            <span>${msg}</span>
            <button type="button" id="switchToSignupBtn" class="block mt-1.5 text-teal-700 underline font-bold cursor-pointer">
                Click here to Create Account
            </button>
        `;
        document.getElementById("switchToSignupBtn").addEventListener("click", () => {
            setAuthMode(true);
            authName.focus();
        });
    } else if (lower.includes("already exists")) {
        authError.innerHTML = `
            <span>${msg}</span>
            <button type="button" id="switchToLoginBtn" class="block mt-1.5 text-teal-700 underline font-bold cursor-pointer">
                Click here to Login
            </button>
        `;
        document.getElementById("switchToLoginBtn").addEventListener("click", () => {
            setAuthMode(false);
            authPassword.focus();
        });
    } else {
        authError.textContent = msg;
    }

    authError.classList.remove("hidden");
}

function hideAuthError() {
    authError.classList.add("hidden");
}

function restoreAuthButton() {
    authSubmitBtn.disabled = false;
    authSubmitBtn.innerHTML = isSignupMode
        ? `<i data-lucide="user-plus" class="w-4 h-4"></i> Create Account`
        : `<i data-lucide="log-in" class="w-4 h-4"></i> Login to Dashboard`;
    lucide.createIcons();
}

// Switch between Login and Create Account tabs
function setAuthMode(signup) {
    isSignupMode = signup;
    hideAuthError();

    if (signup) {
        tabSignup.className = "py-2 text-xs font-bold rounded-lg bg-white text-teal-700 shadow-sm transition cursor-pointer";
        tabLogin.className = "py-2 text-xs font-bold rounded-lg text-slate-500 hover:text-slate-700 transition cursor-pointer";
        nameField.classList.remove("hidden");
        authName.required = true;
    } else {
        tabLogin.className = "py-2 text-xs font-bold rounded-lg bg-white text-teal-700 shadow-sm transition cursor-pointer";
        tabSignup.className = "py-2 text-xs font-bold rounded-lg text-slate-500 hover:text-slate-700 transition cursor-pointer";
        nameField.classList.add("hidden");
        authName.required = false;
    }
    restoreAuthButton();
}

tabLogin.addEventListener("click", () => setAuthMode(false));
tabSignup.addEventListener("click", () => setAuthMode(true));

// Handle Login / Signup submission
authForm.addEventListener("submit", async e => {
    e.preventDefault();
    hideAuthError();

    const endpoint = isSignupMode ? "/api/auth/signup" : "/api/auth/login";
    const payload = isSignupMode
        ? { full_name: authName.value.trim(), identifier: authIdentifier.value.trim(), password: authPassword.value }
        : { identifier: authIdentifier.value.trim(), password: authPassword.value };

    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = isSignupMode ? "Creating account..." : "Signing in...";

    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Authentication failed");

        saveSession(data.access_token, data.user);
        authForm.reset();
        enterDashboard(data.user);
    } catch (err) {
        showAuthError(err.message);
    } finally {
        restoreAuthButton();
    }
});

// Handle Logout
logoutBtn.addEventListener("click", () => {
    clearSession();
    appWrapper.classList.add("hidden");
    authScreen.classList.remove("hidden");
    resetDashboardToZero();
});

function enterDashboard(user) {
    const name = user.full_name || "User";
    profileName.textContent = name;
    profileEmail.textContent = user.contact || user.email || "Signed in";
    profileAvatar.textContent = name.charAt(0).toUpperCase();

    authScreen.classList.add("hidden");
    appWrapper.classList.remove("hidden");

    if (!trendChart) initChart();
    resetDashboardToZero();
    loadHistory();
    lucide.createIcons();
}

// Highlight active navbar option
function setActiveNav(targetId) {
    navLinks.forEach(link => {
        const isActive = link.dataset.nav === targetId;
        if (isActive) {
            link.classList.add("bg-teal-50", "text-teal-600");
            link.classList.remove("hover:bg-slate-50", "hover:text-slate-900");
        } else {
            link.classList.remove("bg-teal-50", "text-teal-600");
            link.classList.add("hover:bg-slate-50", "hover:text-slate-900");
        }
    });
}

navLinks.forEach(link => {
    link.addEventListener("click", () => setActiveNav(link.dataset.nav));
});

function initChart() {
    const ctx = document.getElementById("trendChart").getContext("2d");
    trendChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: [],
            datasets: [{
                label: "Biomarker Value",
                data: [],
                borderColor: "#0d9488",
                backgroundColor: "rgba(13, 148, 136, 0.08)",
                borderWidth: 3,
                fill: true,
                tension: 0.35,
                pointBackgroundColor: "#0d9488",
                pointHoverRadius: 7,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { grid: { color: "#f1f5f9" }, ticks: { font: { size: 10 } } },
                x: { grid: { display: false }, ticks: { font: { size: 10 } } }
            }
        }
    });
}

function resetDashboardToZero() {
    currentBiomarkers = [];
    kpiTotal.textContent = "0 Tests";
    kpiNormal.textContent = "0";
    kpiBorderline.textContent = "0";
    kpiAttention.textContent = "0";

    reportMeta.textContent = "Upload a blood report to view breakdown";
    extractBadge.textContent = "No Report Loaded";
    extractBadge.className = "text-xs font-semibold bg-slate-100 text-slate-500 px-3 py-1 rounded-full border border-slate-200";

    biomarkerList.innerHTML = `
        <div class="text-center py-12 px-4 border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
            <div class="w-12 h-12 mx-auto mb-3 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400">
                <i data-lucide="file-search" class="w-6 h-6"></i>
            </div>
            <p class="text-sm font-semibold text-slate-700">No Report Analyzed Yet</p>
            <p class="text-xs text-slate-400 mt-1">Upload a PDF or image report above to see color-coded biomarkers and AI explanations.</p>
        </div>
    `;

    trendSelector.innerHTML = `<option value="">No data yet</option>`;
    if (trendChart) {
        trendChart.data.labels = [];
        trendChart.data.datasets[0].data = [];
        trendChart.update();
    }

    trendChangeNote.className = "text-xs font-bold text-slate-500 flex items-center gap-1";
    trendChangeNote.innerHTML = `<i data-lucide="activity" class="w-3.5 h-3.5"></i> Waiting for report`;
    lucide.createIcons();
}

function getMarkerPosition(value, minRef, maxRef) {
    if (minRef == null || maxRef == null || maxRef === minRef) return 50;
    const range = maxRef - minRef;
    const extendedMin = minRef - range * 0.5;
    const extendedMax = maxRef + range * 0.5;
    const percent = ((value - extendedMin) / (extendedMax - extendedMin)) * 100;
    return Math.max(4, Math.min(96, percent));
}

function getStatusStyles(status) {
    if (status === "normal") {
        return {
            card: "bg-emerald-50/20 border-emerald-100",
            badge: "bg-emerald-100 text-emerald-700",
            label: "Normal",
            dot: "border-emerald-700 ring-emerald-300",
            box: "border-emerald-50",
            icon: "check-circle",
            iconColor: "text-emerald-500"
        };
    }
    if (status === "borderline") {
        return {
            card: "bg-amber-50/20 border-amber-100",
            badge: "bg-amber-100 text-amber-700",
            label: "Borderline",
            dot: "border-amber-700 ring-amber-300",
            box: "border-amber-50",
            icon: "alert-circle",
            iconColor: "text-amber-500"
        };
    }
    return {
        card: "bg-rose-50/20 border-rose-100",
        badge: "bg-rose-100 text-rose-700",
        label: status === "low" ? "Low" : "High",
        dot: "border-rose-700 ring-rose-300",
        box: "border-rose-50",
        icon: "info",
        iconColor: "text-rose-500"
    };
}

function renderKPIs(biomarkers) {
    kpiTotal.textContent = `${biomarkers.length} Tests`;
    kpiNormal.textContent = biomarkers.filter(b => b.status === "normal").length;
    kpiBorderline.textContent = biomarkers.filter(b => b.status === "borderline").length;
    kpiAttention.textContent = biomarkers.filter(b => b.status === "low" || b.status === "high").length;
}

function renderBiomarkers(biomarkers) {
    currentBiomarkers = biomarkers;
    renderKPIs(biomarkers);

    if (!biomarkers.length) {
        biomarkerList.innerHTML = `<p class="text-sm text-slate-400 text-center py-8">No biomarkers found in this report.</p>`;
        return;
    }

    extractBadge.textContent = "Verified Extract";
    extractBadge.className = "text-xs font-semibold bg-teal-50 text-teal-700 px-3 py-1 rounded-full border border-teal-100";

    biomarkerList.innerHTML = biomarkers.map(item => {
        const s = getStatusStyles(item.status);
        const pos = getMarkerPosition(item.value, item.min_ref, item.max_ref);
        const rangeText = (item.min_ref != null && item.max_ref != null)
            ? `${item.min_ref} - ${item.max_ref} ${item.unit || ""}`
            : (item.max_ref != null ? `< ${item.max_ref} ${item.unit || ""}` : `> ${item.min_ref} ${item.unit || ""}`);
        const explanation = isHinglish
            ? `<strong>Hinglish:</strong> ${item.explanation_hi || item.explanation_en}`
            : `<strong>English:</strong> ${item.explanation_en}`;

        return `
        <div class="${s.card} border rounded-xl p-4 transition hover:shadow-sm">
            <div class="flex items-start justify-between mb-2">
                <div>
                    <h4 class="font-bold text-slate-800 text-sm sm:text-base">${item.name}</h4>
                    <p class="text-xs text-slate-400">Normal Range: ${rangeText}</p>
                </div>
                <span class="${s.badge} text-xs font-bold px-2.5 py-1 rounded-full">${s.label} (${item.value} ${item.unit || ""})</span>
            </div>
            <div class="my-3">
                <div class="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Low</span>
                    <span class="font-bold text-slate-700">Normal (${rangeText})</span>
                    <span>High</span>
                </div>
                <div class="h-2 w-full bg-slate-100 rounded-full overflow-hidden relative">
                    <div class="absolute top-0 left-0 h-full w-[25%] bg-rose-500 rounded-l-full"></div>
                    <div class="absolute top-0 left-[25%] h-full w-[50%] bg-emerald-500"></div>
                    <div class="absolute top-0 left-[75%] h-full w-[25%] bg-amber-500 rounded-r-full"></div>
                    <div style="left: ${pos}%;" class="absolute top-0 w-2 h-2 rounded-full bg-white border ${s.dot} ring-2 -translate-x-1/2"></div>
                </div>
            </div>
            <p class="text-xs sm:text-sm text-slate-600 bg-white/70 p-2.5 rounded-lg border ${s.box} flex items-start gap-2">
                <i data-lucide="${s.icon}" class="w-4 h-4 ${s.iconColor} shrink-0 mt-0.5"></i>
                <span>${explanation}</span>
            </p>
        </div>`;
    }).join("");

    updateTrendDropdown(biomarkers);
    lucide.createIcons();
}

function updateTrendDropdown(biomarkers) {
    const uniqueNames = [...new Set(biomarkers.map(b => b.name))];
    if (!uniqueNames.length) return;
    trendSelector.innerHTML = uniqueNames
        .map(name => `<option value="${name}">${name}</option>`)
        .join("");
    fetchAndRenderTrend(uniqueNames[0]);
}

async function fetchAndRenderTrend(biomarkerName) {
    if (!biomarkerName) return;
    try {
        const res = await fetch(`${API_BASE_URL}/api/trends/${encodeURIComponent(biomarkerName)}`, {
            headers: getAuthHeaders()
        });
        if (res.status === 401) return logoutBtn.click();
        const data = await res.json();
        const points = data.trends || [];

        const labels = points.map(p => p.test_date);
        const values = points.map(p => p.value);
        const unit = points[0]?.unit || "";

        trendChart.data.labels = labels;
        trendChart.data.datasets[0].label = `${biomarkerName} (${unit})`;
        trendChart.data.datasets[0].data = values;
        trendChart.update();

        trendChangeNote.className = "text-xs font-bold text-teal-600 flex items-center gap-1";
        if (values.length >= 2) {
            const diff = (values[values.length - 1] - values[0]).toFixed(2);
            const sign = diff > 0 ? "+" : "";
            trendChangeNote.innerHTML = `<i data-lucide="trending-up" class="w-3.5 h-3.5"></i> ${sign}${diff} ${unit} over ${values.length} reports`;
        } else {
            trendChangeNote.innerHTML = `<i data-lucide="activity" class="w-3.5 h-3.5"></i> Upload more reports to see trend`;
        }
        lucide.createIcons();
    } catch (err) {
        console.error("Trend fetch failed:", err);
    }
}

async function loadHistory() {
    try {
        const res = await fetch(`${API_BASE_URL}/api/reports`, {
            headers: getAuthHeaders()
        });
        if (res.status === 401) return logoutBtn.click();
        if (!res.ok) throw new Error("Failed to fetch history");
        const data = await res.json();
        const reports = data.reports || [];

        if (!reports.length) {
            historyList.innerHTML = `<p class="text-xs text-slate-400">No reports uploaded yet.</p>`;
            return;
        }

        historyList.innerHTML = reports.map(r => `
            <div onclick="loadSingleReport('${r.id}')" class="flex items-center justify-between p-3 bg-slate-50 hover:bg-teal-50/40 rounded-xl border border-slate-100 transition cursor-pointer">
                <div class="flex items-center gap-3">
                    <div class="bg-teal-100 text-teal-700 p-2 rounded-lg">
                        <i data-lucide="file-check" class="w-4 h-4"></i>
                    </div>
                    <div>
                        <p class="text-xs font-bold text-slate-800">${r.lab_name || "Blood Report"}</p>
                        <span class="text-[10px] text-slate-400">${r.test_date}</span>
                    </div>
                </div>
                <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400"></i>
            </div>
        `).join("");

        lucide.createIcons();
    } catch {
        historyList.innerHTML = `<p class="text-xs text-slate-400">No reports uploaded yet.</p>`;
    }
}

async function loadSingleReport(reportId) {
    try {
        const res = await fetch(`${API_BASE_URL}/api/report/${reportId}`, {
            headers: getAuthHeaders()
        });
        if (res.status === 401) return logoutBtn.click();
        const data = await res.json();
        if (data.report) {
            reportMeta.textContent = `${data.report.lab_name} • ${data.report.test_date}`;
            renderBiomarkers(data.biomarkers || []);
            setActiveNav("dashboardSection");
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    } catch (err) {
        console.error("Report fetch failed:", err);
    }
}

langToggle.addEventListener("click", () => {
    isHinglish = !isHinglish;
    langText.textContent = isHinglish ? "English / Hinglish" : "English Only";
    if (currentBiomarkers.length) renderBiomarkers(currentBiomarkers);
});

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("dragover", e => {
    e.preventDefault();
    dropZone.classList.add("border-teal-500", "bg-teal-50/40");
});
dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("border-teal-500", "bg-teal-50/40");
});
dropZone.addEventListener("drop", e => {
    e.preventDefault();
    dropZone.classList.remove("border-teal-500", "bg-teal-50/40");
    if (e.dataTransfer.files.length > 0) {
        fileInput.files = e.dataTransfer.files;
        fileNameDisplay.textContent = fileInput.files[0].name;
        fileNameDisplay.className = "text-[11px] text-teal-600 font-semibold mt-1";
    }
});

fileInput.addEventListener("change", () => {
    if (fileInput.files.length > 0) {
        fileNameDisplay.textContent = fileInput.files[0].name;
        fileNameDisplay.className = "text-[11px] text-teal-600 font-semibold mt-1";
    }
});

analyzeBtn.addEventListener("click", async () => {
    if (fileInput.files.length === 0) {
        alert("Pehle koi blood report PDF ya photo select karein.");
        return;
    }

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);
    formData.append("test_date", testDateInput.value || new Date().toISOString().split("T")[0]);

    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = `<svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg> Decoding Report...`;

    try {
        const res = await fetch(`${API_BASE_URL}/api/analyze-report`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: formData
        });

        if (res.status === 401) return logoutBtn.click();
        if (!res.ok) {
            const errData = await res.json();
            throw new Error(errData.detail || "Analysis failed");
        }

        const result = await res.json();
        reportMeta.textContent = `${result.lab_name} • ${result.test_date}`;
        renderBiomarkers(result.biomarkers);
        await loadHistory();
    } catch (err) {
        alert(`Error: ${err.message}`);
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = `<i data-lucide="sparkles" class="w-4 h-4"></i> Analyze Report`;
        lucide.createIcons();
    }
});

trendSelector.addEventListener("change", e => {
    fetchAndRenderTrend(e.target.value);
});

// Restore session on page load
const savedToken = getToken();
const savedUser = localStorage.getItem("lablens_user");
if (savedToken && savedUser) {
    enterDashboard(JSON.parse(savedUser));
} else {
    setAuthMode(false);
}
