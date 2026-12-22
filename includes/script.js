// ==========================================
// 1. CONFIGURATION & CONSTANTS
// ==========================================
// CONFIGURE: Supabase Dashboard > Project Settings > API Keys.
// Only use a publishable/anon key, NEVER a secret/service_role key.
const SO_GOLOS_SUPABASE_URL = "https://qzelhrjaeidxczpxlhah.supabase.co";
const SO_GOLOS_SUPABASE_KEY = "sb_publishable_TXuwNrqwsaLKoR3xFXJcag_OSbUJC6p";
const UNSYNCED_BACKUP_KEY = "golosAppData_v4_unsynced_backup";
let dbClient = null;
let dbUser = null;
let dbRevision = null;
let dbReady = false;
let dbWriteQueue = Promise.resolve();
let onSyncLock = () => {};

const STORAGE_KEY = "golosAppData_v4";
const IOS_BANNER_DISMISS_KEY = "so_golos_ios_banner_dismissed";

const NORMAL_GOAL_RATE = 0.50;
const DERBY_GOAL_RATE = 1.00;
const TEAM_KEYS = ["porto", "sporting", "benfica"];

const PARTICIPANTS = [
  "Paulo Machado",
  "Vitor Saraiva",
  "Vasco Faísca",
  "Tó Vivas",
  "Telmo Simão",
  "Márcio Jimbo",
  "Francisco Plirú",
  "Danny",
  "João Roma",
  "Carabina",
  "Ricardo Plirú",
  "Flávio"
];

const RED_BALL_IMG = `
  <svg class="red-ball-icon" viewBox="0 0 24 24" aria-label="Valor em falta" role="img">
    <title>Valor em falta</title>
    <defs>
      <radialGradient id="redBallGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#ff8a8a" />
        <stop offset="45%" stop-color="#ef4444" />
        <stop offset="100%" stop-color="#991b1b" />
      </radialGradient>
    </defs>
    <circle cx="12" cy="12" r="10.5" fill="url(#redBallGrad)" stroke="#7f1d1d" stroke-width="1" />
    <ellipse cx="8.5" cy="7.5" rx="2.5" ry="1.4" transform="rotate(-25 8.5 7.5)" fill="rgba(255,255,255,0.45)" />
  </svg>
`;

const SVG_LOCKED = '<path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5zm-3 5a3 3 0 1 1 6 0v3H9V6zm3 7a2 2 0 0 1 1 3.732V18a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 13z"/>';
const SVG_UNLOCKED = '<path d="M17 9V6a5 5 0 0 0-9.9-1 .999.999 0 1 0 1.98.28A3 3 0 0 1 15 6v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1zm-5 4a2 2 0 0 1 1 3.732V18a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 13z"/>';

// ==========================================
// 2. HELPERS & DEFAULT EMPTY DATA
// ==========================================
function isBigThreeDerby(adversario) {
  if (!adversario) return false;
  const norm = adversario.trim().toLowerCase();
  return TEAM_KEYS.some((club) => norm.includes(club));
}

function getMatchGoalRate(match) {
  return isBigThreeDerby(match.adversario) ? DERBY_GOAL_RATE : NORMAL_GOAL_RATE;
}

function createEmptyPaidMap() {
  return Object.fromEntries(PARTICIPANTS.map((p) => [p, false]));
}

const DEFAULT_DATA = {
  porto: {
    name: "FC Porto",
    matches: []
  },
  sporting: {
    name: "Sporting CP",
    matches: []
  },
  benfica: {
    name: "SL Benfica",
    matches: []
  },
  expenses: []
};

// ==========================================
// 3. STATE & STORAGE MANAGEMENT
// ==========================================
function hydrateDefaultPayments(data) {
  TEAM_KEYS.forEach((key) => {
    if (!data[key] || !Array.isArray(data[key].matches)) {
      data[key] = structuredClone(DEFAULT_DATA[key]);
    }
    data[key].matches.forEach((match) => {
      if (!match.paid || typeof match.paid !== "object") {
        match.paid = {};
      }
      PARTICIPANTS.forEach((p) => {
        if (typeof match.paid[p] === "undefined") {
          match.paid[p] = false;
        }
      });
    });
  });

  if (!Array.isArray(data.expenses)) {
    data.expenses = [];
  }
  return data;
}

function loadInitialData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return hydrateDefaultPayments(JSON.parse(raw));
    }
  } catch (err) {
    console.warn("Erro ao carregar dados locais:", err);
  }
  return hydrateDefaultPayments(structuredClone(DEFAULT_DATA));
}

const state = {
  data: loadInitialData(),
  currentTab: "resumo",
  isUnlocked: false,
  filters: {
    summaryStatus: "all",
    jornada: "all",
    status: "all",
    search: ""
  }
};

function saveData() {
  // Existing mutation functions remain synchronous. Serialize immutable snapshots
  // and commit to the server before updating the confirmed local cache.
  if (!dbReady || !dbClient || !dbUser || !state.isUnlocked) {
    uiFeedback.showToast("Edição indisponível sem ligação autenticada", "⚠️");
    return;
  }
  const snapshot = structuredClone(state.data);
  renderAll();
  dbWriteQueue = dbWriteQueue.then(async () => {
    if (!dbReady) throw new Error("Sincronização suspensa após falha anterior.");
    let query;
    if (dbRevision === null) {
      query = dbClient.from("app_state").insert({
        id: 1, owner_id: dbUser.id, data: snapshot, revision: 1
      }).select("revision");
    } else {
      query = dbClient.from("app_state")
        .update({ data: snapshot, revision: dbRevision + 1, updated_at: new Date().toISOString() })
        .eq("id", 1).eq("owner_id", dbUser.id).eq("revision", dbRevision)
        .select("revision");
    }
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length !== 1) throw new Error("Conflito: dados alterados noutro dispositivo.");
    dbRevision = data[0].revision;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    localStorage.removeItem(UNSYNCED_BACKUP_KEY);
  }).catch(err => {
    // Fail closed: preserve the unsaved version separately; never silently
    // overwrite the server or pretend it was saved.
    console.error("Falha na sincronização Supabase:", err);
    localStorage.setItem(UNSYNCED_BACKUP_KEY, JSON.stringify(snapshot));
    dbReady = false;
    onSyncLock();
    uiFeedback.showToast("Falha ao guardar. Backup local criado; recarregue e verifique os dados.", "⚠️");
  });
}

async function initSupabaseStore() {
  if (SO_GOLOS_SUPABASE_URL.startsWith("YOUR_") || SO_GOLOS_SUPABASE_KEY.startsWith("YOUR_")) {
    console.warn("Configure a URL e a chave publica Supabase em script.js");
    return;
  }
  try {
    const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
    dbClient = createClient(SO_GOLOS_SUPABASE_URL, SO_GOLOS_SUPABASE_KEY);
    const { data: { user }, error } = await dbClient.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") console.warn(error);
    await loadPublicSupabaseData();
    if (user) await loadSupabaseData(user);
  } catch (err) {
    console.warn("Supabase indisponível. Cache local em leitura:", err);
  }
}

async function loadPublicSupabaseData() {
  if (!dbClient) return;
  const { data, error } = await dbClient.from("app_state").select("data").eq("id", 1).maybeSingle();
  if (error) throw error;
  if (data && !state.isUnlocked) {
    state.data = hydrateDefaultPayments(data.data);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data)); }
    catch (err) { console.warn("Erro ao atualizar cache local:", err); }
    renderAll();
  }
}

async function loadSupabaseData(user) {
  dbReady = false;
  const { data, error } = await dbClient.from("app_state")
    .select("data, revision, owner_id").eq("id", 1).maybeSingle();
  if (error) throw error;
  if (data && data.owner_id !== user.id) throw new Error("Este utilizador não é o proprietário dos dados.");
  dbUser = user;
  dbRevision = data ? data.revision : null;
  if (data) {
    state.data = hydrateDefaultPayments(data.data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  } else {
    // First migration: local backup is displayed, but only an explicit
    // authenticated edit creates the first remote row.
    console.warn("Registo remoto vazio. Confirme o backup local antes da primeira gravação.");
  }
  dbReady = true;
  renderAll();
}


// ==========================================
// 4. FORMATTING & DOMAIN HELPERS
// ==========================================
function formatEuro(val) {
  return `${val.toFixed(2).replace(".", ",")} €`;
}

function parseLocalizedDecimal(rawVal) {
  if (typeof rawVal === "number") return rawVal;
  let str = String(rawVal ?? "")
    .trim()
    .replace(/[\s€]/g, "")
    .replace(/[,،٫，·]/g, ".");

  const parts = str.split(".");
  if (parts.length > 2) {
    const dec = parts.pop();
    str = `${parts.join("")}.${dec}`;
  }

  const parsed = parseFloat(str);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getShortHeaderName(fullName) {
  const parts = fullName.trim().split(" ");
  if (parts.length === 1) return parts[0];
  if (parts[1].toLowerCase() === "plirú") {
    return `${parts[0].slice(0, 4)}. Plirú`;
  }
  return parts[0];
}

function isIOSDevice() {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

// ==========================================
// 5. FEEDBACK, ANIMATIONS & HAPTICS
// ==========================================
const uiFeedback = (() => {
  const toast = document.createElement("div");
  toast.className = "ios-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);

  let toastTimer = null;

  function showToast(message, icon = "✅") {
    clearTimeout(toastTimer);
    toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    toast.classList.add("show");
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2200);
  }

  function animate(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }

  function haptic(pattern = "light") {
    try {
      if (isIOSDevice()) {
        const label = document.createElement("label");
        label.style.cssText = "position:fixed;top:-100px;left:-100px;opacity:0;pointer-events:none;";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.setAttribute("switch", "");
        label.appendChild(checkbox);
        document.body.appendChild(label);

        label.click();
        if (pattern === "error") {
          setTimeout(() => label.click(), 65);
          setTimeout(() => label.click(), 130);
        } else if (pattern === "success") {
          setTimeout(() => label.click(), 80);
        }

        setTimeout(() => label.remove(), 250);
      } else if (navigator.vibrate) {
        navigator.vibrate(pattern === "error" ? [30, 45, 30] : 15);
      }
    } catch (_) {
      // Fail silently on unsupported browsers
    }
  }

  return { showToast, animate, haptic };
})();

// ==========================================
// 6. CALCULATIONS
// ==========================================
function calculateStats() {
  let totalGoalsAll = 0;
  let totalPaidEur = 0;
  let totalPendingAll = 0;

  const teamStats = {};
  const userStats = Object.fromEntries(
    PARTICIPANTS.map((p) => [
      p,
      { porto: 0, sporting: 0, benfica: 0, paid: 0, pending: 0 }
    ])
  );

  TEAM_KEYS.forEach((key) => {
    const team = state.data[key];
    let goals = 0;
    let teamAccumulatedPerPerson = 0;

    team.matches.forEach((match) => {
      const g = Number(match.golos);
      const rate = getMatchGoalRate(match);
      const costPerUser = g * rate;

      goals += g;
      teamAccumulatedPerPerson += costPerUser;

      PARTICIPANTS.forEach((p) => {
        if (match.paid[p]) {
          userStats[p].paid += costPerUser;
          totalPaidEur += costPerUser;
        } else {
          userStats[p].pending += costPerUser;
          totalPendingAll += costPerUser;
        }
      });
    });

    PARTICIPANTS.forEach((p) => {
      userStats[p][key] = teamAccumulatedPerPerson;
    });

    totalGoalsAll += goals;
    teamStats[key] = {
      name: team.name,
      totalFixtures: team.matches.length,
      goals,
      perPerson: teamAccumulatedPerPerson
    };
  });

  const totalExpensesEur = (state.data.expenses || []).reduce(
    (sum, exp) => sum + Number(exp.valor || 0),
    0
  );
  const totalInCaixa = totalPaidEur - totalExpensesEur;

  return {
    totalGoalsAll,
    totalPaidEur,
    totalExpensesEur,
    totalInCaixa,
    totalPendingAll,
    teamStats,
    userStats
  };
}

// ==========================================
// 7. RENDERING
// ==========================================
function renderKPIs(stats) {
  const financeKpiGrid = document.getElementById("financeKpiGrid");
  const caixaColor = stats.totalInCaixa >= 0 ? "var(--success)" : "var(--danger)";

  financeKpiGrid.innerHTML = `
    <div class="kpi-card caixa">
      <div class="kpi-label">Total € em Caixa</div>
      <div class="kpi-value" style="color:${caixaColor}">${formatEuro(stats.totalInCaixa)}</div>
      <div class="kpi-sub">Total € Pagos − Total € Gastos</div>
    </div>
    <div class="kpi-card pagos">
      <div class="kpi-label">Total € Pagos</div>
      <div class="kpi-value" style="color:var(--accent)">${formatEuro(stats.totalPaidEur)}</div>
      <div class="kpi-sub">Por receber: ${formatEuro(stats.totalPendingAll)}</div>
    </div>
    <div class="kpi-card gastos">
      <div class="kpi-label">Total € Gastos</div>
      <div class="kpi-value" style="color:var(--danger)">− ${formatEuro(stats.totalExpensesEur)}</div>
      <div class="kpi-sub">${state.data.expenses.length} despesa(s) registada(s)</div>
    </div>
  `;

  const teamKpiGrid = document.getElementById("teamKpiGrid");
  teamKpiGrid.innerHTML = TEAM_KEYS.map((key) => {
    const t = stats.teamStats[key];
    return `
      <div class="kpi-card ${key}">
        <div class="kpi-label">${escapeHtml(t.name)}</div>
        <div class="kpi-value" style="color:var(--${key})">${t.goals} Golos</div>
        <div class="kpi-sub">${formatEuro(t.perPerson)} / pessoa (${t.totalFixtures} jogo(s))</div>
      </div>
    `;
  }).join("");
}

function renderSummary(stats) {
  const table = document.getElementById("summaryTable");

  const filteredParticipants = PARTICIPANTS.filter((p) => {
    const u = stats.userStats[p];
    if (state.filters.summaryStatus === "pending") return u.pending > 0.0001;
    if (state.filters.summaryStatus === "settled") return u.pending <= 0.0001;
    return true;
  });

  document.getElementById("summaryFilterCount").textContent =
    `A mostrar ${filteredParticipants.length} de ${PARTICIPANTS.length} participantes`;

  if (filteredParticipants.length === 0) {
    table.innerHTML = `
      <tbody>
        <tr>
          <td colspan="8" class="empty-state">
            Nenhum participante corresponde ao filtro selecionado.
          </td>
        </tr>
      </tbody>
    `;
    return;
  }

  const rows = filteredParticipants
    .map((p) => {
      const u = stats.userStats[p];
      const totalUser = u.porto + u.sporting + u.benfica;
      const hasPending = u.pending > 0.0001;

      return `
        <tr>
          <td>
            <span class="participant-cell">
              ${hasPending ? RED_BALL_IMG : ""}
              <strong>${escapeHtml(p)}</strong>
            </span>
          </td>
          <td>${formatEuro(u.porto)}</td>
          <td>${formatEuro(u.sporting)}</td>
          <td>${formatEuro(u.benfica)}</td>
          <td><strong>${formatEuro(totalUser)}</strong></td>
          <td><strong>|</strong></td>
          <td style="color:var(--success);font-weight:700">${formatEuro(u.paid)}</td>
          <td style="color:${hasPending ? "var(--danger)" : "var(--muted)"};font-weight:700">${formatEuro(u.pending)}</td>
          <td><strong>|</strong></td>
          <td></td>
        </tr>
      `;
    })
    .join("");

  table.innerHTML = `
    <thead>
      <tr>
        <th>Participante</th>
        <th>FC Porto</th>
        <th>Sporting CP</th>
        <th>SL Benfica</th>
        <th>Total Acumulado</th>
        <th>|</th>
        <th>Total Pago</th>
        <th>Em Falta</th>
        <th>|</th>
        <th></th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  `;
}

function jornadaNumber(value) {
  const match = String(value ?? "").trim().match(/^(?:jornada\s*|j\s*)?(\d+)$/i);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
}
function compareMatches(a, b) {
  const na = jornadaNumber(a.match.jornada), nb = jornadaNumber(b.match.jornada);
  if (na !== nb) return na - nb;
  const ja = String(a.match.jornada ?? ""), jb = String(b.match.jornada ?? "");
  const j = ja.localeCompare(jb, "pt", { numeric: true, sensitivity: "base" });
  if (j) return j;
  const d = String(a.match.data ?? "").localeCompare(String(b.match.data ?? ""));
  return d || a.originalIdx - b.originalIdx;
}

function populateJornadaDropdown(team) {
  const select = document.getElementById("filterJornada");
  const uniqueJornadas = [...new Set(team.matches.map((m) => m.jornada))]
    .sort((a, b) => jornadaNumber(a) - jornadaNumber(b) || String(a).localeCompare(String(b), "pt", { numeric: true }));

  select.innerHTML =
    `<option value="all">Todas as Jornadas (${uniqueJornadas.length})</option>` +
    uniqueJornadas.map((j) => `<option value="${escapeHtml(j)}">${escapeHtml(j)}</option>`).join("");

  if (uniqueJornadas.includes(state.filters.jornada)) {
    select.value = state.filters.jornada;
  } else {
    select.value = "all";
    state.filters.jornada = "all";
  }
}

function renderTeam(teamKey) {
  const team = state.data[teamKey];
  document.getElementById("teamTitle").textContent =
    `${team.name} — Jogos e Golos (${team.matches.length})`;

  populateJornadaDropdown(team);

  const { jornada, search, status } = state.filters;

  const filtered = team.matches
    .map((match, originalIdx) => ({ match, originalIdx }))
    .filter(({ match: m }) => {
      const g = Number(m.golos);
      const isDerby = isBigThreeDerby(m.adversario);
      const hasUnpaid = g > 0 && PARTICIPANTS.some((p) => !m.paid[p]);
      const isAllPaid = g > 0 && PARTICIPANTS.every((p) => Boolean(m.paid[p]));

      if (jornada !== "all" && m.jornada !== jornada) return false;
      if (search && !m.adversario.toLowerCase().includes(search)) return false;

      if (status === "with_goals" && g <= 0) return false;
      if (status === "no_goals" && g !== 0) return false;
      if (status === "unpaid" && !hasUnpaid) return false;
      if (status === "all_paid" && !isAllPaid) return false;
      if (status === "derby" && !isDerby) return false;

      return true;
    }).sort(compareMatches);

  document.getElementById("teamFilterCount").textContent =
    `A mostrar ${filtered.length} de ${team.matches.length} jogos`;

  const table = document.getElementById("teamTable");
  const participantHeaders = PARTICIPANTS.map(
    (p) => `<th title="${escapeHtml(p)}">${escapeHtml(getShortHeaderName(p))}</th>`
  ).join("");

  if (team.matches.length === 0) {
    table.innerHTML = `
      <tbody>
        <tr>
          <td colspan="${9 + PARTICIPANTS.length}" class="empty-state">
            Ainda não existem jogos registados para ${escapeHtml(team.name)}. Desbloqueie a edição para adicionar jogos.
          </td>
        </tr>
      </tbody>
    `;
    return;
  }

  if (filtered.length === 0) {
    table.innerHTML = `
      <tbody>
        <tr>
          <td colspan="${9 + PARTICIPANTS.length}" class="empty-state">
            Nenhum jogo corresponde aos filtros selecionados. Clique em "Limpar Filtros" para ver todos os jogos.
          </td>
        </tr>
      </tbody>
    `;
    return;
  }

  const rows = filtered
    .map(({ match: m, originalIdx: mIdx }) => {
      const rate = getMatchGoalRate(m);
      const isDerby = isBigThreeDerby(m.adversario);
      const cost = Number(m.golos) * rate;

      const allPaid = cost > 0 && PARTICIPANTS.every(p => Boolean(m.paid[p]));
      const userCells = PARTICIPANTS.map((p) => {
        const isPaid = Boolean(m.paid[p]);
        const label = cost === 0 ? "Sem Golos" : isPaid ? "Pago" : "Em falta";
        const chipClass = cost === 0 ? "neutral" : isPaid ? "paid" : "unpaid";

        return `
          <td>
            <span
              class="pay-chip ${chipClass}"
              data-action="${cost > 0 ? "toggle-payment" : ""}"
                ${cost === 0 ? 'aria-disabled="true"' : ''}
              data-team="${teamKey}"
              data-idx="${mIdx}"
              data-participant="${escapeHtml(p)}"
              title="${escapeHtml(p)}: ${cost === 0 ? "Sem golos, sem pagamento" : "Alternar Pago / Em falta em modo edição"}"
            >
              ${label}
            </span>
          </td>
        `;
      }).join("");

      return `
        <tr class="${isDerby ? "derby-row" : ""}">
          <td><strong>${escapeHtml(m.jornada)}</strong></td>
          <td>${escapeHtml(m.data)}</td>
          <td>${escapeHtml(m.local)}</td>
          <td style="text-align:left;">
            ${escapeHtml(m.adversario)}
            ${isDerby ? '<span class="derby-badge">1,00 €/golo</span>' : ""}
          </td>
          <td>
            <div class="goal-cell">
              <button type="button" class="step-btn" data-action="change-goals" data-team="${teamKey}" data-idx="${mIdx}" data-delta="-1">−</button>
              <span>${m.golos}</span>
              <button type="button" class="step-btn" data-action="change-goals" data-team="${teamKey}" data-idx="${mIdx}" data-delta="1">+</button>
            </div>
          </td>
          <td>${formatEuro(rate)}</td>
          <td><strong>${formatEuro(cost)}</strong></td>
          ${userCells}
          <td style="text-align:left;color:var(--muted);font-size:0.8rem;">${escapeHtml(m.notas || "—")}</td>
          <td class="edit-only">
            <button type="button" class="btn btn-primary" style="width:112px;height:28px;min-height:28px;padding:2px 6px;font-size:0.72rem;line-height:1.1;${cost <= 0 || allPaid ? 'background:#94a3b8;color:#fff;border-color:#94a3b8;opacity:.7;cursor:not-allowed;' : ''}" data-action="pay-all-match" data-team="${teamKey}" data-idx="${mIdx}" ${cost <= 0 || allPaid ? "disabled" : ""}>Pagar Todos</button>
            <button type="button" class="btn btn-danger" style="width:112px;height:28px;min-height:28px;padding:2px 6px;font-size:0.72rem;line-height:1.1;margin-left:12px" data-action="delete-match" data-team="${teamKey}" data-idx="${mIdx}">Apagar</button>
          </td>
        </tr>
      `;
    })
    .join("");

  table.innerHTML = `
    <thead>
      <tr>
        <th>Jornada</th>
        <th>Data</th>
        <th>Local</th>
        <th style="text-align:left;">Adversário</th>
        <th>Golos</th>
        <th>Taxa/Golo</th>
        <th>€/Pessoa</th>
        ${participantHeaders}
        <th style="text-align:left;">Notas</th>
        <th class="edit-only">Ações</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  `;
}

function renderExpenses(stats) {
  const table = document.getElementById("expensesTable");
  const expenses = state.data.expenses || [];

  if (expenses.length === 0) {
    table.innerHTML = `
      <tbody>
        <tr>
          <td colspan="5" class="empty-state">
            Ainda não existem despesas registadas.
          </td>
        </tr>
      </tbody>
    `;
    return;
  }

  const rows = expenses
    .map(
      (exp, idx) => `
      <tr>
        <td><strong>${escapeHtml(exp.data)}</strong></td>
        <td style="text-align:left;">${escapeHtml(exp.descricao)}</td>
        <td style="color:var(--danger);font-weight:700;">− ${formatEuro(Number(exp.valor))}</td>
        <td>${escapeHtml(exp.notas || "—")}</td>
        <td class="edit-only">
          <button type="button" class="btn btn-danger" data-action="delete-expense" data-idx="${idx}">Apagar</button>
        </td>
      </tr>
    `
    )
    .join("");

  table.innerHTML = `
    <thead>
      <tr>
        <th>Data</th>
        <th style="text-align:left;">Descrição</th>
        <th>Valor Gasto</th>
        <th>Notas</th>
        <th class="edit-only">Ações</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      <tr style="background:#f8fafc;font-weight:700;">
        <td colspan="2" style="text-align:left;">Total € Gastos:</td>
        <td style="color:var(--danger);">− ${formatEuro(stats.totalExpensesEur)}</td>
        <td></td>
        <td class="edit-only"></td>
      </tr>
    </tbody>
  `;
}

function renderAll() {
  const stats = calculateStats();
  renderKPIs(stats);

  const views = {
    resumo: document.getElementById("view-resumo"),
    team: document.getElementById("view-team"),
    despesas: document.getElementById("view-despesas")
  };

  Object.values(views).forEach((el) => {
    if (el) el.hidden = true;
  });

  if (state.currentTab === "resumo") {
    views.resumo.hidden = false;
    renderSummary(stats);
  } else if (state.currentTab === "despesas") {
    views.despesas.hidden = false;
    renderExpenses(stats);
  } else {
    views.team.hidden = false;
    renderTeam(state.currentTab);
  }
}

// ==========================================
// 8. ACTIONS & MUTATIONS
// ==========================================
function changeGoals(teamKey, matchIdx, delta, targetEl) {
  if (!state.isUnlocked) return;
  const match = state.data[teamKey]?.matches[matchIdx];
  if (!match) return;

  const oldGoals = Number(match.golos);
  if (!Number.isFinite(oldGoals) || !Number.isFinite(delta)) return;
  const nextGoals = Math.max(0, oldGoals + delta);
  if (nextGoals === oldGoals) return;
  match.golos = nextGoals;
  match.paid = createEmptyPaidMap();
  uiFeedback.haptic("light");
  saveData();

  if (targetEl) {
    const updatedCell = document.querySelector(
      `.step-btn[data-team="${teamKey}"][data-idx="${matchIdx}"]`
    )?.closest(".goal-cell");
    uiFeedback.animate(updatedCell, "ios-pop");
  }
}

function togglePayment(teamKey, matchIdx, participant) {
  if (!state.isUnlocked) return;
  const match = state.data[teamKey]?.matches[matchIdx];
  if (!match || !PARTICIPANTS.includes(participant) || Number(match.golos) <= 0) return;
  const willBePaid = !match.paid[participant];
  match.paid[participant] = willBePaid;
  uiFeedback.haptic(willBePaid ? "success" : "light");
  saveData();

  const updatedChip = document.querySelector(
    `.pay-chip[data-team="${teamKey}"][data-idx="${matchIdx}"][data-participant="${CSS.escape(participant)}"]`
  );
  uiFeedback.animate(updatedChip, "ios-pop");
}

function payAllMatch(teamKey, matchIdx) {
  if (!state.isUnlocked || !dbReady || !TEAM_KEYS.includes(teamKey)) return;
  const match = state.data[teamKey]?.matches[matchIdx];
  if (!match || Number(match.golos) <= 0) return;
  const missing = PARTICIPANTS.filter(p => !match.paid?.[p]);
  if (!missing.length) return;
  if (!confirm(`Marcar ${missing.length} pagamento(s) como pagos neste jogo?`)) return;
  if (!match.paid || typeof match.paid !== "object") match.paid = createEmptyPaidMap();
  missing.forEach(p => { match.paid[p] = true; });
  saveData();
  uiFeedback.showToast("Pagamentos marcados como pagos");
}

function openWhatsAppGroupCharge() {
  if (!state.isUnlocked) return;
  const formatDate = value => {
    const m = String(value ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : (value || "Data por definir");
  };
  const debts = PARTICIPANTS.map(participant => {
    const matches = TEAM_KEYS.flatMap(key => state.data[key].matches
      .filter(m => Number(m.golos) > 0 && !m.paid?.[participant])
      .map(match => ({ team: state.data[key].name, match, amount: Number(match.golos) * getMatchGoalRate(match) }))
    ).sort((a, b) => compareMatches({match:a.match,originalIdx:0},{match:b.match,originalIdx:0}));
    return { participant, matches, total: matches.reduce((n, item) => n + item.amount, 0) };
  }).filter(item => item.total > 0.0001);
  if (!debts.length) { uiFeedback.showToast("Sem pagamentos pendentes"); return; }
  const summary = debts.map(d => `${d.participant}: ${formatEuro(d.total)}`).join("\n");
  const detail = debts.map(d => {
    const lines = d.matches.map(x => `${x.team} | ${x.match.jornada || "Jornada por definir"} | ${formatDate(x.match.data)}: ${formatEuro(x.amount)}`).join("\n");
    return `*${d.participant}*\n${lines}\n*Em falta: ${formatEuro(d.total)}*`;
  }).join("\n\n");
  const message = `Boas, pessoal!\n\n[#] Resumo das dívidas\n${summary}\n\n[*] Detalhe por participante\n\n${detail}\n\nQuando puderem, tratem disso para mantermos a caixa em dia. Obrigado. Abraço!`;
  const link = document.createElement("a");
  link.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function deleteMatch(teamKey, matchIdx) {
  if (!state.isUnlocked) return;
  if (confirm("Tem a certeza que pretende apagar este jogo?")) {
    state.data[teamKey].matches.splice(matchIdx, 1);
    saveData();
  }
}

function deleteExpense(expIdx) {
  if (!state.isUnlocked) return;
  if (confirm("Tem a certeza que pretende apagar esta despesa?")) {
    state.data.expenses.splice(expIdx, 1);
    saveData();
  }
}

window.exportJSON = function () {
  if (!state.isUnlocked) return;
  const dateStamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `caixa-golos-backup-${dateStamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

window.triggerImportJSON = function () {
  if (!state.isUnlocked) return;
  const input = document.getElementById("importJsonInput");
  input.value = "";
  input.click();
};

window.resetDefaults = function () {
  if (!state.isUnlocked) return;
  if (confirm("Limpar todos os jogos e despesas registados?")) {
    state.data = hydrateDefaultPayments(structuredClone(DEFAULT_DATA));
    saveData();
  }
};

// ==========================================
// 9. AUTHENTICATION & LOCK UI
// ==========================================
function initAuth() {
  const lockBtn = document.getElementById("lockBtn");
  const lockIcon = document.getElementById("lockIcon");
  const lockStatus = document.getElementById("lockStatus");
  const authModal = document.getElementById("authModal");
  const modalBox = authModal?.querySelector(".modal");
  const authForm = document.getElementById("authForm");
  const authError = document.getElementById("authError");

  function setUnlocked(unlocked) {
    state.isUnlocked = unlocked;
    document.body.classList.toggle("edit-mode", unlocked);
    lockBtn.classList.toggle("unlocked", unlocked);
    lockStatus.classList.toggle("unlocked", unlocked);
    lockIcon.innerHTML = unlocked ? SVG_UNLOCKED : SVG_LOCKED;
    lockStatus.textContent = unlocked ? "Desbloqueado (Edição)" : "Bloqueado (Leitura)";
    lockBtn.title = unlocked ? "Bloquear edição" : "Desbloquear edição";
  }

  lockBtn.addEventListener("click", () => {
    if (state.isUnlocked) {
      setUnlocked(false);
    } else {
      authError.style.display = "none";
      authForm.reset();
      passwordField.type = "password";
      eyeButton?.setAttribute("aria-pressed", "false");
      eyeButton?.setAttribute("aria-label", "Mostrar palavra-passe");
      eyeButton.title = "Mostrar palavra-passe";
      document.getElementById("passwordEyeSlash").style.display = "none";
      authModal.classList.add("open");
      document.getElementById("usernameInput").focus();
    }
  });

  document.getElementById("cancelAuthBtn").addEventListener("click", () => {
    authModal.classList.remove("open");
  });

  authModal.addEventListener("click", (e) => {
    if (e.target === authModal) authModal.classList.remove("open");
  });

  onSyncLock = () => setUnlocked(false);
  const eyeButton = document.getElementById("togglePasswordVisibility");
  const passwordField = document.getElementById("passwordInput");
  eyeButton?.addEventListener("click", () => {
    const show = passwordField.type === "password";
    passwordField.type = show ? "text" : "password";
    eyeButton.setAttribute("aria-pressed", String(show));
    eyeButton.setAttribute("aria-label", show ? "Ocultar palavra-passe" : "Mostrar palavra-passe");
    eyeButton.title = show ? "Ocultar palavra-passe" : "Mostrar palavra-passe";
    document.getElementById("passwordEyeSlash").style.display = show ? "" : "none";
  });
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submit = authForm.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    const email = document.getElementById("usernameInput").value.trim();
    const passwordInput = document.getElementById("passwordInput");
    try {
      if (!dbClient) throw new Error("Supabase não configurado ou indisponível.");
      const { data, error } = await dbClient.auth.signInWithPassword({ email, password: passwordInput.value });
      if (error) throw error;
      await loadSupabaseData(data.user);
      authModal.classList.remove("open");
      setUnlocked(true);
      uiFeedback.showToast("Sessão Admin iniciada", "🔓");
    } catch (err) {
      authError.textContent = "Não foi possível autenticar ou carregar dados: " + err.message;
      authError.style.display = "block";
      uiFeedback.haptic("error");
      uiFeedback.animate(modalBox, "ios-shake");
    } finally {
      passwordInput.value = "";
      submit.disabled = false;
    }
  });
  initSupabaseStore();
}

// ==========================================
// 10. EVENT LISTENERS & NAVIGATION
// ==========================================
function restartActivePanelAnimation(slideClass = "") {
  document.querySelectorAll(".panel").forEach((panel) => {
    if (!panel.hidden) {
      panel.classList.remove("slide-from-right", "slide-from-left");
      panel.style.animation = "none";
      void panel.offsetHeight;
      panel.style.animation = "";
      if (slideClass) panel.classList.add(slideClass);
    }
  });
}

function initTabsAndSwipe() {
  const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.currentTab = btn.dataset.tab;
      if (TEAM_KEYS.includes(state.currentTab)) applyMatchDefaults();
      else if (state.currentTab === "despesas") applyExpenseDefaults();
      renderAll();
      restartActivePanelAnimation();

      if (window.scrollY > 180) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  const container = document.querySelector("main.container");
  if (!container || tabButtons.length === 0) return;

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  let ignoreSwipe = false;

  const SWIPE_MIN_DISTANCE = 55;
  const SWIPE_MAX_TIME = 500;

  container.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) {
        ignoreSwipe = true;
        return;
      }

      const target = e.target;
      const authModal = document.getElementById("authModal");
      const isModalOpen = authModal && authModal.classList.contains("open");

      if (
        isModalOpen ||
        target.closest(".table-wrap") ||
        target.closest("input, select, textarea, button")
      ) {
        ignoreSwipe = true;
        return;
      }

      ignoreSwipe = false;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartTime = Date.now();
    },
    { passive: true }
  );

  container.addEventListener(
    "touchend",
    (e) => {
      if (ignoreSwipe || e.changedTouches.length !== 1) return;

      const deltaX = e.changedTouches[0].clientX - touchStartX;
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      const elapsedTime = Date.now() - touchStartTime;

      if (
        elapsedTime > SWIPE_MAX_TIME ||
        Math.abs(deltaX) < SWIPE_MIN_DISTANCE ||
        Math.abs(deltaX) < Math.abs(deltaY) * 1.5
      ) {
        return;
      }

      const currentIndex = tabButtons.findIndex((btn) => btn.classList.contains("active"));
      if (currentIndex === -1) return;

      const direction = deltaX < 0 ? 1 : -1;
      const nextIndex = currentIndex + direction;

      if (nextIndex >= 0 && nextIndex < tabButtons.length) {
        tabButtons[nextIndex].click();
        restartActivePanelAnimation(direction === 1 ? "slide-from-right" : "slide-from-left");
      }
    },
    { passive: true }
  );
}

function todayLocalISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function applyMatchDefaults() {
  if (!TEAM_KEYS.includes(state.currentTab)) return;
  const values = state.data[state.currentTab].matches.map(m => jornadaNumber(m.jornada)).filter(Number.isFinite);
  document.getElementById("mJornada").value = `J${values.length ? Math.max(...values)+1 : 1}`;
  document.getElementById("mData").value = todayLocalISO();
  document.getElementById("mLocal").value = "Casa";
  document.getElementById("mGolos").value = "0";
}
function applyExpenseDefaults() {
  document.getElementById("eData").value = todayLocalISO();
}

function initFiltersAndForms() {
  document.getElementById("summaryStatusFilter").addEventListener("change", (e) => {
    state.filters.summaryStatus = e.target.value;
    renderAll();
  });

  document.getElementById("filterJornada").addEventListener("change", (e) => {
    state.filters.jornada = e.target.value;
    renderAll();
  });

  document.getElementById("filterStatus").addEventListener("change", (e) => {
    state.filters.status = e.target.value;
    renderAll();
  });

  const searchInput = document.getElementById("filterSearch");
  searchInput.addEventListener("input", (e) => {
    state.filters.search = e.target.value.trim().toLowerCase();
    renderAll();
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      searchInput.blur();
      uiFeedback.haptic("light");
    }
  });

  document.getElementById("clearFiltersBtn").addEventListener("click", () => {
    state.filters.jornada = "all";
    state.filters.status = "all";
    state.filters.search = "";
    document.getElementById("filterJornada").value = "all";
    document.getElementById("filterStatus").value = "all";
    searchInput.value = "";
    renderAll();
  });

  document.getElementById("whatsappGroupChargeBtn")?.addEventListener("click", openWhatsAppGroupCharge);
  document.querySelectorAll("[data-scroll-table]").forEach(button => button.addEventListener("click", () => {
    const wrap = document.getElementById(button.dataset.scrollTable)?.closest(".table-wrap");
    if (wrap) wrap.scrollTo({ left: button.dataset.scrollTo === "end" ? wrap.scrollWidth - wrap.clientWidth : 0, behavior: "smooth" });
  }));
  // Delegated table click actions
  document.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;

    const { action, team, idx, delta, participant } = actionEl.dataset;
    const numIdx = Number(idx);

    if (action === "change-goals") changeGoals(team, numIdx, Number(delta), actionEl);
    else if (action === "toggle-payment") togglePayment(team, numIdx, participant);
    else if (action === "pay-all-match") payAllMatch(team, numIdx);
    else if (action === "delete-match") deleteMatch(team, numIdx);
    else if (action === "delete-expense") deleteExpense(numIdx);
  });

  // Ensure initial default value for Golos Marcados is 0
  const mGolosInput = document.getElementById("mGolos");
  if (mGolosInput) {
    mGolosInput.value = 0;
  }

  // Add Match Form
  document.getElementById("addMatchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.isUnlocked || state.currentTab === "resumo" || state.currentTab === "despesas") {
      return;
    }

    const adversario = document.getElementById("mAdversario").value.trim();
    const rawNotas = document.getElementById("mNotas").value.trim();
    const defaultNote = isBigThreeDerby(adversario) ? "Clássico/Derby (1,00 €/golo)" : "";

    state.data[state.currentTab].matches.push({
      id: Date.now(),
      jornada: document.getElementById("mJornada").value.trim(),
      data: document.getElementById("mData").value,
      local: document.getElementById("mLocal").value,
      adversario,
      golos: Number(document.getElementById("mGolos").value),
      notas: rawNotas || defaultNote,
      paid: createEmptyPaidMap()
    });

    e.target.reset();
    applyMatchDefaults();
    saveData();
    uiFeedback.haptic("success");
    uiFeedback.showToast("Jogo adicionado com sucesso", "⚽");
  });

  // Ensure Expense Amount input works smoothly with iOS comma/decimal keyboards
  const eValorInput = document.getElementById("eValor");
  if (eValorInput.type === "number") {
    eValorInput.type = "text";
  }
  eValorInput.setAttribute("inputmode", "decimal");
  eValorInput.removeAttribute("pattern");

  eValorInput.addEventListener("input", () => {
    let clean = eValorInput.value
      .replace(/[,،٫，·]/g, ",")
      .replace(/[^0-9.,]/g, "");
    const firstSepIndex = clean.search(/[.,]/);
    if (firstSepIndex !== -1) {
      const sepChar = clean[firstSepIndex];
      const intPart = clean.slice(0, firstSepIndex);
      const decPart = clean
        .slice(firstSepIndex + 1)
        .replace(/[.,]/g, "")
        .slice(0, 2);
      clean = `${intPart}${sepChar}${decPart}`;
    }
    if (eValorInput.value !== clean) {
      eValorInput.value = clean;
    }
  });

  // Add Expense Form
  document.getElementById("addExpenseForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!state.isUnlocked) return;

    const valor = parseLocalizedDecimal(eValorInput.value);
    if (!Number.isFinite(valor) || valor <= 0) {
      uiFeedback.haptic("error");
      uiFeedback.animate(eValorInput, "ios-shake");
      uiFeedback.showToast("Introduza um valor válido superior a 0,00 €", "⚠️");
      eValorInput.focus();
      return;
    }

    state.data.expenses.push({
      id: Date.now(),
      data: document.getElementById("eData").value,
      descricao: document.getElementById("eDescricao").value.trim(),
      valor: Math.round(valor * 100) / 100,
      notas: document.getElementById("eNotas").value.trim()
    });

    e.target.reset();
    applyExpenseDefaults();
    saveData();
    uiFeedback.haptic("success");
    uiFeedback.showToast("Despesa registada na caixa", "💸");
  });

  // Import JSON Backup
  document.getElementById("importJsonInput").addEventListener("change", (e) => {
    if (!state.isUnlocked) return;
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (
          !parsed ||
          typeof parsed !== "object" ||
          (!parsed.porto && !parsed.sporting && !parsed.benfica)
        ) {
          alert("Ficheiro JSON inválido. Selecione um backup exportado desta aplicação.");
          return;
        }
        if (confirm("Substituir os dados atuais pelos dados do ficheiro importado?")) {
          state.data = hydrateDefaultPayments(parsed);
          saveData();
          alert("Backup importado com sucesso!");
        }
      } catch (_) {
        alert("Erro ao ler o ficheiro JSON. Verifique se o ficheiro não está corrompido.");
      }
    };
    reader.readAsText(file);
  });

  // Dismiss iOS virtual keyboard on any form submission
  document.addEventListener(
    "submit",
    (e) => {
      const form = e.target;
      if (!form) return;
      const active = document.activeElement;
      if (active && typeof active.blur === "function") active.blur();
      form.querySelectorAll("input, select, textarea").forEach((el) => el.blur());
    },
    true
  );

  // iOS "Seguinte" (enterkeyhint="next") focus progression
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const current = e.target;
    if (!current || !current.matches('input[enterkeyhint="next"], select[enterkeyhint="next"]')) {
      return;
    }

    const form = current.closest("form");
    if (!form) return;
    e.preventDefault();

    const focusables = Array.from(
      form.querySelectorAll(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])'
      )
    ).filter((el) => el.offsetParent !== null);

    const nextField = focusables[focusables.indexOf(current) + 1];
    if (nextField) {
      nextField.focus();
      nextField.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      current.blur();
    }
  });
}

// ==========================================
// 11. PWA, ICONS, NETWORK & IOS BANNER
// ==========================================
function initIosInstallBanner() {
  const banner = document.getElementById("iosInstallBanner");
  const closeBtn = document.getElementById("closeIosBannerBtn");
  if (!banner || !closeBtn) return;

  const isStandalone = () =>
    window.navigator.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    document.referrer.includes("android-app://");

  // Immediately hide if already running as an installed app
  if (isStandalone()) {
    banner.hidden = true;
    banner.style.display = "none";
    localStorage.setItem(IOS_BANNER_DISMISS_KEY, "true");
    return;
  }

  const ua = window.navigator.userAgent;
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  const isDismissed = localStorage.getItem(IOS_BANNER_DISMISS_KEY) === "true";

  if (isIOSDevice() && isSafari && !isDismissed) {
    setTimeout(() => {
      // Re-check standalone right before showing, in case iOS updated matchMedia after load
      if (isStandalone()) return;
      banner.hidden = false;
      banner.style.display = "flex";
    }, 1500);
  }

  // Hide immediately if display-mode transitions to standalone
  window.matchMedia("(display-mode: standalone)").addEventListener("change", (e) => {
    if (e.matches) {
      banner.hidden = true;
      banner.style.display = "none";
    }
  });

  closeBtn.addEventListener("click", () => {
    banner.hidden = true;
    banner.style.display = "none";
    localStorage.setItem(IOS_BANNER_DISMISS_KEY, "true");
  });
}


function initNetworkStatusPill() {
  const badge = document.getElementById("networkStatus");
  if (!badge) return;

  const textEl = badge.querySelector(".net-text");

  function updateNetworkUI() {
    const isOnline = navigator.onLine;
    badge.classList.toggle("online", isOnline);
    badge.classList.toggle("offline", !isOnline);
    if (textEl) textEl.textContent = isOnline ? "Online" : "Offline";
    badge.title = isOnline ? "Ligado à internet" : "Modo Offline (a usar cache local)";
  }

  window.addEventListener("online", updateNetworkUI);
  window.addEventListener("offline", updateNetworkUI);
  updateNetworkUI();
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((err) => console.warn("Service Worker registration failed:", err));
    });
  }
}

function hideAppLoader() {
  const loader = document.getElementById('appLoader');
  if (!loader) return;
  loader.classList.add('fade-out');
  setTimeout(() => loader.remove(), 350);
}

async function initApp() {
  // Minimum timer (800ms) so the transition feels smooth and deliberate
  const minTimer = new Promise((resolve) => setTimeout(resolve, 800));

  // Safety fallback: force-hide after 8 seconds if Supabase is slow/offline
  const safetyTimeout = setTimeout(hideAppLoader, 8000);

  try {
    // Wait for BOTH your Supabase fetch function and the minimum timer
    await Promise.all([
      loadDataFromSupabase(), // <-- Replace with your actual Supabase fetch function name
      minTimer
    ]);
  } catch (error) {
    console.error('Erro ao carregar dados do Supabase:', error);
  } finally {
    clearTimeout(safetyTimeout);
    hideAppLoader();
  }
}

// Start loading as soon as the DOM is ready
document.addEventListener('DOMContentLoaded', initApp);

// ==========================================
// 12. INITIALIZATION
// ==========================================
initAuth();
initTabsAndSwipe();
initFiltersAndForms();
applyExpenseDefaults();
initIosInstallBanner();
initNetworkStatusPill();
registerServiceWorker();
renderAll();
