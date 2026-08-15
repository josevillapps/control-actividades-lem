// ============================================================
// Control de Actividades — La Estación Media
// Lee y escribe directamente sobre la Google Sheet configurada
// en config.js, usando Google Identity Services + Sheets API v4.
// ============================================================

const COLUMNS = [
  "ID", "Cliente", "Actividad", "Tipo", "Responsable",
  "Fecha planeada", "Fecha real", "Estado", "Notas", "Link entregable",
];

let accessToken = null;
let sheetTitle = null;   // nombre de la primera pestaña de la Sheet
let allRows = [];        // filas crudas (incluye header en índice 0), 1 fila = 1 array
let tokenClient = null;

const els = {
  signinArea: document.getElementById("signinArea"),
  userInfo: document.getElementById("userInfo"),
  signedOutView: document.getElementById("signedOutView"),
  signedInView: document.getElementById("signedInView"),
  loadingMsg: document.getElementById("loadingMsg"),
  errorMsg: document.getElementById("errorMsg"),
  clientBoard: document.getElementById("clientBoard"),
  globalCounts: document.getElementById("globalCounts"),
  refreshBtn: document.getElementById("refreshBtn"),
  addActivityBtn: document.getElementById("addActivityBtn"),
  sheetLink: document.getElementById("sheetLink"),
  modalOverlay: document.getElementById("modalOverlay"),
  modalTitle: document.getElementById("modalTitle"),
  activityForm: document.getElementById("activityForm"),
  cancelBtn: document.getElementById("cancelBtn"),
  f_cliente: document.getElementById("f_cliente"),
};

els.sheetLink.href = CONFIG.SHEET_LINK;

// ---------- Auth ----------

window.onload = () => {
  if (typeof google === "undefined" || !google.accounts || !google.accounts.oauth2) {
    showError(
      "No se pudo cargar el script de inicio de sesión de Google (accounts.google.com). " +
        "Verifica tu conexión a internet y recarga la página."
    );
    els.signinArea.innerHTML = "";
    return;
  }

  if (!CONFIG.GOOGLE_CLIENT_ID || CONFIG.GOOGLE_CLIENT_ID.startsWith("PEGA_AQUI")) {
    showError(
      "Falta configurar el Client ID de Google en config.js. Revisa el paso 3 y 4 del README."
    );
    els.signinArea.innerHTML = "";
    return;
  }

  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CONFIG.GOOGLE_CLIENT_ID,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    callback: async (response) => {
      if (response.error) {
        showError("No se pudo iniciar sesión: " + response.error);
        return;
      }
      accessToken = response.access_token;
      onSignedIn();
    },
  });

  renderSignInButton();
};

function renderSignInButton() {
  els.signinArea.innerHTML = "";
  const btn = document.createElement("button");
  btn.className = "btn btn-primary";
  btn.textContent = "Iniciar sesión con Google";
  btn.onclick = () => tokenClient.requestAccessToken();
  els.signinArea.appendChild(btn);
}

async function onSignedIn() {
  els.signedOutView.classList.add("hidden");
  els.signedInView.classList.remove("hidden");
  els.signinArea.innerHTML = "";
  const outBtn = document.createElement("button");
  outBtn.className = "btn btn-ghost";
  outBtn.textContent = "Cerrar sesión";
  outBtn.onclick = () => {
    accessToken = null;
    els.signedInView.classList.add("hidden");
    els.signedOutView.classList.remove("hidden");
    renderSignInButton();
  };
  els.signinArea.appendChild(outBtn);

  await loadData();
}

// ---------- Sheets API ----------

async function sheetsFetch(path, options = {}) {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${CONFIG.SPREADSHEET_ID}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Sheets API error ${res.status}: ${body}`);
  }
  return res.json();
}

async function ensureSheetTitle() {
  if (sheetTitle) return sheetTitle;
  const meta = await sheetsFetch("?fields=sheets.properties.title");
  sheetTitle = meta.sheets[0].properties.title;
  return sheetTitle;
}

async function loadData() {
  showLoading(true);
  showError(null);
  try {
    await ensureSheetTitle();
    const range = encodeURIComponent(`${sheetTitle}!A:J`);
    const data = await sheetsFetch(`/values/${range}`);
    allRows = data.values || [];
    render();
  } catch (err) {
    console.error(err);
    showError(err.message || "Error cargando la Sheet.");
  } finally {
    showLoading(false);
  }
}

async function writeRow(rowIndex1Based, rowValues) {
  // rowIndex1Based: número de fila en la Sheet (incluye encabezado en fila 1)
  const range = encodeURIComponent(`${sheetTitle}!A${rowIndex1Based}:J${rowIndex1Based}`);
  await sheetsFetch(`/values/${range}?valueInputOption=USER_ENTERED`, {
    method: "PUT",
    body: JSON.stringify({ values: [rowValues] }),
  });
}

async function appendRow(rowValues) {
  const range = encodeURIComponent(`${sheetTitle}!A:J`);
  await sheetsFetch(`/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
    method: "POST",
    body: JSON.stringify({ values: [rowValues] }),
  });
}

// ---------- Helpers de datos ----------

function getRecords() {
  // Convierte allRows (arrays crudos) en objetos { ID, Cliente, ... , _rowIndex }
  if (allRows.length === 0) return [];
  const header = allRows[0];
  const colIdx = {};
  header.forEach((h, i) => (colIdx[h.trim()] = i));

  const records = [];
  for (let i = 1; i < allRows.length; i++) {
    const raw = allRows[i];
    if (!raw || raw.length === 0) continue;
    const rec = { _rowIndex: i + 1 }; // 1-based incl. header
    COLUMNS.forEach((col) => {
      const idx = colIdx[col];
      rec[col] = idx !== undefined ? (raw[idx] || "") : "";
    });
    records.push(rec);
  }
  return records;
}

function todayStr() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function computeDisplayStatus(rec) {
  // Semáforo: respeta el Estado guardado, pero si sigue "Pendiente" y ya
  // pasó la fecha planeada, se muestra como Atrasada.
  const estado = (rec["Estado"] || "Pendiente").trim();
  const planeada = rec["Fecha planeada"];
  if (estado === "Pendiente" && planeada && planeada < todayStr()) {
    return "Atrasada";
  }
  return estado || "Pendiente";
}

function statusMeta(status) {
  if (status === "A tiempo") return { cls: "status-green", dot: "dot-green", label: "🟢 A tiempo" };
  if (status === "Atrasada") return { cls: "status-red", dot: "dot-red", label: "🔴 Atrasada" };
  return { cls: "status-amber", dot: "dot-amber", label: "🟡 Pendiente" };
}

// ---------- Render ----------

function render() {
  const records = getRecords();

  // Contadores globales
  const counts = { "A tiempo": 0, Atrasada: 0, Pendiente: 0 };
  records.forEach((r) => {
    const s = computeDisplayStatus(r);
    counts[s] = (counts[s] || 0) + 1;
  });
  els.globalCounts.innerHTML = `
    <span class="count-pill"><span class="dot dot-green"></span> ${counts["A tiempo"]} a tiempo</span>
    <span class="count-pill"><span class="dot dot-red"></span> ${counts["Atrasada"]} atrasadas</span>
    <span class="count-pill"><span class="dot dot-amber"></span> ${counts["Pendiente"]} pendientes</span>
  `;

  // Board por cliente
  els.clientBoard.innerHTML = "";
  CONFIG.CLIENTS.forEach((client) => {
    const clientRecords = records.filter((r) => (r["Cliente"] || "").trim() === client.name);
    els.clientBoard.appendChild(renderClientCard(client, clientRecords));
  });

  // Clientes en la sheet que no están en CONFIG (por si se agregan a mano)
  const knownNames = new Set(CONFIG.CLIENTS.map((c) => c.name));
  const extraNames = [...new Set(records.map((r) => (r["Cliente"] || "").trim()).filter((n) => n && !knownNames.has(n)))];
  extraNames.forEach((name) => {
    const clientRecords = records.filter((r) => (r["Cliente"] || "").trim() === name);
    els.clientBoard.appendChild(renderClientCard({ name, driveFolderUrl: null }, clientRecords));
  });

  // Select de clientes en el modal
  els.f_cliente.innerHTML = "";
  const allClientNames = [...CONFIG.CLIENTS.map((c) => c.name), ...extraNames];
  allClientNames.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    els.f_cliente.appendChild(opt);
  });
}

function renderClientCard(client, records) {
  const card = document.createElement("div");
  card.className = "client-card";

  const counts = { "A tiempo": 0, Atrasada: 0, Pendiente: 0 };
  records.forEach((r) => (counts[computeDisplayStatus(r)] += 1));

  const header = document.createElement("div");
  header.className = "client-card-header";
  header.innerHTML = `
    <h2>${escapeHtml(client.name)}</h2>
    <div class="client-card-stats">
      <span class="count-pill"><span class="dot dot-green"></span> ${counts["A tiempo"]}</span>
      <span class="count-pill"><span class="dot dot-red"></span> ${counts["Atrasada"]}</span>
      <span class="count-pill"><span class="dot dot-amber"></span> ${counts["Pendiente"]}</span>
      ${client.driveFolderUrl ? `<a class="btn btn-ghost" target="_blank" rel="noopener" href="${client.driveFolderUrl}">📁 Entregables</a>` : ""}
    </div>
  `;
  card.appendChild(header);

  const scroll = document.createElement("div");
  scroll.className = "table-scroll";

  if (records.length === 0) {
    scroll.innerHTML = `<div class="empty-row">Sin actividades registradas todavía.</div>`;
  } else {
    const table = document.createElement("table");
    table.className = "activity-table";
    table.innerHTML = `
      <thead>
        <tr>
          <th>Actividad</th>
          <th>Responsable</th>
          <th>Fecha planeada</th>
          <th>Fecha real</th>
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector("tbody");
    records.forEach((rec) => {
      const status = computeDisplayStatus(rec);
      const meta = statusMeta(status);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <div class="activity-name">${escapeHtml(rec["Actividad"])}</div>
          ${rec["Tipo"] ? `<div class="activity-notes">${escapeHtml(rec["Tipo"])}</div>` : ""}
          ${rec["Notas"] ? `<div class="activity-notes">${escapeHtml(rec["Notas"])}</div>` : ""}
          ${rec["Link entregable"] ? `<div class="activity-notes"><a href="${escapeAttr(rec["Link entregable"])}" target="_blank" rel="noopener">Ver entregable ↗</a></div>` : ""}
        </td>
        <td>${escapeHtml(rec["Responsable"])}</td>
        <td>${escapeHtml(rec["Fecha planeada"])}</td>
        <td>${escapeHtml(rec["Fecha real"])}</td>
        <td><span class="status-pill ${meta.cls}">${meta.label}</span></td>
        <td class="row-actions">
          <button class="icon-btn" data-action="edit">Editar</button>
        </td>
      `;
      tr.querySelector('[data-action="edit"]').onclick = () => openModal(rec);
      tbody.appendChild(tr);
    });
    scroll.appendChild(table);
  }

  card.appendChild(scroll);
  return card;
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
function escapeAttr(str) {
  return String(str || "").replace(/"/g, "&quot;");
}

// ---------- Modal: crear / editar ----------

let editingRowIndex = null;

function openModal(rec) {
  els.activityForm.reset();
  if (rec) {
    editingRowIndex = rec._rowIndex;
    els.modalTitle.textContent = "Editar actividad";
    document.getElementById("f_id").value = rec["ID"];
    els.f_cliente.value = rec["Cliente"];
    document.getElementById("f_actividad").value = rec["Actividad"];
    document.getElementById("f_tipo").value = rec["Tipo"];
    document.getElementById("f_responsable").value = rec["Responsable"];
    document.getElementById("f_fecha_planeada").value = rec["Fecha planeada"];
    document.getElementById("f_fecha_real").value = rec["Fecha real"];
    document.getElementById("f_estado").value = rec["Estado"] || "Pendiente";
    document.getElementById("f_notas").value = rec["Notas"];
    document.getElementById("f_link").value = rec["Link entregable"];
  } else {
    editingRowIndex = null;
    els.modalTitle.textContent = "Nueva actividad";
    document.getElementById("f_estado").value = "Pendiente";
  }
  els.modalOverlay.classList.remove("hidden");
}

function closeModal() {
  els.modalOverlay.classList.add("hidden");
}

els.addActivityBtn.onclick = () => openModal(null);
els.cancelBtn.onclick = closeModal;
els.modalOverlay.onclick = (e) => { if (e.target === els.modalOverlay) closeModal(); };
els.refreshBtn.onclick = () => loadData();

function nextId() {
  const records = getRecords();
  let max = 0;
  records.forEach((r) => {
    const m = /ACT-(\d+)/.exec(r["ID"] || "");
    if (m) max = Math.max(max, parseInt(m[1], 10));
  });
  return `ACT-${String(max + 1).padStart(3, "0")}`;
}

els.activityForm.onsubmit = async (e) => {
  e.preventDefault();
  const saveBtn = document.getElementById("saveBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Guardando…";

  const rowValues = [
    editingRowIndex ? document.getElementById("f_id").value : nextId(),
    els.f_cliente.value,
    document.getElementById("f_actividad").value,
    document.getElementById("f_tipo").value,
    document.getElementById("f_responsable").value,
    document.getElementById("f_fecha_planeada").value,
    document.getElementById("f_fecha_real").value,
    document.getElementById("f_estado").value,
    document.getElementById("f_notas").value,
    document.getElementById("f_link").value,
  ];

  try {
    if (editingRowIndex) {
      await writeRow(editingRowIndex, rowValues);
    } else {
      await appendRow(rowValues);
    }
    closeModal();
    await loadData();
  } catch (err) {
    console.error(err);
    showError(err.message || "No se pudo guardar la actividad.");
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Guardar";
  }
};

// ---------- UI utils ----------

function showLoading(on) {
  els.loadingMsg.classList.toggle("hidden", !on);
}
function showError(msg) {
  if (!msg) {
    els.errorMsg.classList.add("hidden");
    els.errorMsg.textContent = "";
  } else {
    els.errorMsg.classList.remove("hidden");
    els.errorMsg.textContent = msg;
  }
}
