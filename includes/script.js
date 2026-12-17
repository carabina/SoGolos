    // ==========================================
    // CONFIGURAÇÃO DE CREDENCIAIS E TAXAS
    // ==========================================
    const AUTH = {
      user: "admin",
      pass: "1234"
    };

    const NORMAL_GOAL_RATE = 0.50; // 0,50 € por golo nos jogos normais
    const DERBY_GOAL_RATE = 1.00;  // 1,00 € por golo nos jogos entre FC Porto, Sporting CP e SL Benfica

    function isBigThreeDerby(adversario) {
      if (!adversario) return false;
      const norm = adversario.trim().toLowerCase();
      return (
        norm.includes("porto") ||
        norm.includes("sporting") ||
        norm.includes("benfica")
      );
    }

    function getMatchGoalRate(match) {
      return isBigThreeDerby(match.adversario) ? DERBY_GOAL_RATE : NORMAL_GOAL_RATE;
    }

    // Lista atualizada dos 12 participantes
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

    // Ícone SVG inline (imagem de bola vermelha 3D com brilho)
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

    // Construção das 34 jornadas completas (1ª e 2ª voltas)
    function build34Fixtures(teamName, firstRoundOpponents, startDateStr, specialNotesMap = {}) {
      const matches = [];
      const baseDate = new Date(startDateStr);

      for (let i = 0; i < 34; i++) {
        const isSecondRound = i >= 17;
        const oppIndex = i % 17;
        const baseOpp = firstRoundOpponents[oppIndex];
        const local = isSecondRound ? (baseOpp.local === "Casa" ? "Fora" : "Casa") : baseOpp.local;
        const matchDate = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
        const dateISO = matchDate.toISOString().slice(0, 10);
        const jNum = i + 1;
        const isDerby = isBigThreeDerby(baseOpp.adversario);
        const defaultNote = isDerby ? "Clássico/Derby (1,00 €/golo)" : "";
        const customNote = specialNotesMap[jNum] || defaultNote;

        matches.push({
          id: `${teamName.replace(/\s+/g, "")}_J${jNum}`,
          jornada: `J${jNum}`,
          data: dateISO,
          local: local,
          adversario: baseOpp.adversario,
          golos: 0,
          notas: customNote,
          paid: {}
        });
      }
      return matches;
    }

    const PORTO_17 = [
      { local: "Casa", adversario: "FC Alverca" },
      { local: "Fora", adversario: "Rio Ave FC" },
      { local: "Casa", adversario: "FC Arouca" },
      { local: "Fora", adversario: "Académico de Viseu" },
      { local: "Casa", adversario: "Moreirense FC" },
      { local: "Fora", adversario: "Casa Pia AC" },
      { local: "Casa", adversario: "SL Benfica" },
      { local: "Fora", adversario: "CS Marítimo" },
      { local: "Casa", adversario: "Gil Vicente FC" },
      { local: "Fora", adversario: "GD Estoril Praia" },
      { local: "Casa", adversario: "Sporting CP" },
      { local: "Fora", adversario: "CD Santa Clara" },
      { local: "Casa", adversario: "Estrela da Amadora" },
      { local: "Fora", adversario: "FC Famalicão" },
      { local: "Casa", adversario: "CD Nacional" },
      { local: "Fora", adversario: "SC Braga" },
      { local: "Casa", adversario: "Vitória SC" }
    ];

    const SPORTING_17 = [
      { local: "Casa", adversario: "Estrela da Amadora" },
      { local: "Fora", adversario: "Vitória SC" },
      { local: "Casa", adversario: "FC Alverca" },
      { local: "Fora", adversario: "Rio Ave FC" },
      { local: "Casa", adversario: "CD Nacional" },
      { local: "Fora", adversario: "FC Famalicão" },
      { local: "Casa", adversario: "FC Arouca" },
      { local: "Fora", adversario: "SC Braga" },
      { local: "Casa", adversario: "Académico de Viseu" },
      { local: "Fora", adversario: "Casa Pia AC" },
      { local: "Fora", adversario: "FC Porto" },
      { local: "Casa", adversario: "Moreirense FC" },
      { local: "Fora", adversario: "CS Marítimo" },
      { local: "Casa", adversario: "Gil Vicente FC" },
      { local: "Fora", adversario: "GD Estoril Praia" },
      { local: "Casa", adversario: "SL Benfica" },
      { local: "Fora", adversario: "CD Santa Clara" }
    ];

    const BENFICA_17 = [
      { local: "Casa", adversario: "Académico de Viseu" },
      { local: "Fora", adversario: "Casa Pia AC" },
      { local: "Casa", adversario: "Moreirense FC" },
      { local: "Fora", adversario: "GD Estoril Praia" },
      { local: "Casa", adversario: "CS Marítimo" },
      { local: "Fora", adversario: "Gil Vicente FC" },
      { local: "Fora", adversario: "FC Porto" },
      { local: "Casa", adversario: "Vitória SC" },
      { local: "Fora", adversario: "CD Santa Clara" },
      { local: "Casa", adversario: "FC Alverca" },
      { local: "Fora", adversario: "Estrela da Amadora" },
      { local: "Casa", adversario: "FC Famalicão" },
      { local: "Fora", adversario: "CD Nacional" },
      { local: "Casa", adversario: "SC Braga" },
      { local: "Fora", adversario: "Rio Ave FC" },
      { local: "Fora", adversario: "Sporting CP" },
      { local: "Casa", adversario: "FC Arouca" }
    ];

    const DEFAULT_DATA = {
      porto: {
        name: "FC Porto",
        matches: build34Fixtures("FCPorto", PORTO_17, "2026-08-10")
      },
      sporting: {
        name: "Sporting CP",
        matches: build34Fixtures("SportingCP", SPORTING_17, "2026-08-09")
      },
      benfica: {
        name: "SL Benfica",
        matches: build34Fixtures("SLBenfica", BENFICA_17, "2026-08-11", {
          3: "Jogo em atraso - 23/08/2026"
        })
      },
      expenses: []
    };

    function hydrateDefaultPayments(data) {
      ["porto", "sporting", "benfica"].forEach(key => {
        if (!data[key] || !Array.isArray(data[key].matches)) {
          data[key] = structuredClone(DEFAULT_DATA[key]);
        }
        data[key].matches.forEach(m => {
          if (!m.paid || typeof m.paid !== "object") {
            m.paid = {};
          }
          PARTICIPANTS.forEach(p => {
            if (typeof m.paid[p] === "undefined") {
              m.paid[p] = false;
            }
          });
        });
      });
      if (!Array.isArray(data.expenses)) {
        data.expenses = [];
      }
      return data;
    }

    const STORAGE_KEY = "golosAppData_v3";
    let loaded = JSON.parse(localStorage.getItem(STORAGE_KEY));
    let appData = loaded ? hydrateDefaultPayments(loaded) : hydrateDefaultPayments(structuredClone(DEFAULT_DATA));
    let currentTab = "resumo";
    let isUnlocked = false;

    // Filter state
    let filters = {
      summaryStatus: "all",
      jornada: "all",
      status: "all",
      search: ""
    };

    function saveData() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      renderAll();
    }

    function formatEuro(val) {
      return val.toFixed(2).replace(".", ",") + " €";
    }

    // ==========================================
    // LOCK / UNLOCK AUTHENTICATION
    // ==========================================
    const lockBtn = document.getElementById("lockBtn");
    const lockIcon = document.getElementById("lockIcon");
    const lockStatus = document.getElementById("lockStatus");
    const authModal = document.getElementById("authModal");
    const authForm = document.getElementById("authForm");
    const authError = document.getElementById("authError");

    const SVG_LOCKED = '<path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5zm-3 5a3 3 0 1 1 6 0v3H9V6zm3 7a2 2 0 0 1 1 3.732V18a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 13z"/>';
    const SVG_UNLOCKED = '<path d="M17 9V6a5 5 0 0 0-9.9-1 .999.999 0 1 0 1.98.28A3 3 0 0 1 15 6v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1zm-5 4a2 2 0 0 1 1 3.732V18a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 13z"/>';

    function setUnlocked(state) {
      isUnlocked = state;
      document.body.classList.toggle("edit-mode", isUnlocked);
      lockBtn.classList.toggle("unlocked", isUnlocked);
      lockStatus.classList.toggle("unlocked", isUnlocked);
      lockIcon.innerHTML = isUnlocked ? SVG_UNLOCKED : SVG_LOCKED;
      lockStatus.textContent = isUnlocked ? "Desbloqueado (Edição)" : "Bloqueado (Leitura)";
      lockBtn.title = isUnlocked ? "Bloquear edição" : "Desbloquear edição";
    }

    lockBtn.addEventListener("click", () => {
      if (isUnlocked) {
        setUnlocked(false);
      } else {
        authError.style.display = "none";
        authForm.reset();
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

    authForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const u = document.getElementById("usernameInput").value.trim();
      const p = document.getElementById("passwordInput").value;
      if (u === AUTH.user && p === AUTH.pass) {
        authModal.classList.remove("open");
        setUnlocked(true);
      } else {
        authError.style.display = "block";
      }
    });

    // ==========================================
    // TABS & FILTERS LISTENERS
    // ==========================================
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentTab = btn.dataset.tab;
        renderAll();
      });
    });

    document.getElementById("summaryStatusFilter").addEventListener("change", (e) => {
      filters.summaryStatus = e.target.value;
      renderAll();
    });

    document.getElementById("filterJornada").addEventListener("change", (e) => {
      filters.jornada = e.target.value;
      renderAll();
    });

    document.getElementById("filterStatus").addEventListener("change", (e) => {
      filters.status = e.target.value;
      renderAll();
    });

    document.getElementById("filterSearch").addEventListener("input", (e) => {
      filters.search = e.target.value.trim().toLowerCase();
      renderAll();
    });

    document.getElementById("clearFiltersBtn").addEventListener("click", () => {
      filters.jornada = "all";
      filters.status = "all";
      filters.search = "";
      document.getElementById("filterJornada").value = "all";
      document.getElementById("filterStatus").value = "all";
      document.getElementById("filterSearch").value = "";
      renderAll();
    });

    // ==========================================
    // CALCULATIONS & RENDERING - <td><strong>${stats.totalGoalsAll}</strong></td>
    // ==========================================
    function calculateStats() {
      let totalGoalsAll = 0;
      let totalPaidEur = 0;
      let totalPendingAll = 0;

      const teamStats = {};
      const userStats = {};

      PARTICIPANTS.forEach(p => {
        userStats[p] = {
          porto: 0,
          sporting: 0,
          benfica: 0,
          paid: 0,
          pending: 0
        };
      });

      ["porto", "sporting", "benfica"].forEach(key => {
        const team = appData[key];
        let goals = 0;
        let teamAccumulatedPerPerson = 0;

        team.matches.forEach(m => {
          const g = Number(m.golos);
          const rate = getMatchGoalRate(m);
          const costPerUser = g * rate;

          goals += g;
          teamAccumulatedPerPerson += costPerUser;

          PARTICIPANTS.forEach(p => {
            if (m.paid[p]) {
              userStats[p].paid += costPerUser;
              totalPaidEur += costPerUser;
            } else {
              userStats[p].pending += costPerUser;
              totalPendingAll += costPerUser;
            }
          });
        });

        PARTICIPANTS.forEach(p => {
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

      const totalExpensesEur = (appData.expenses || []).reduce((sum, exp) => sum + Number(exp.valor || 0), 0);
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

    function renderKPIs(stats) {
      const financeKpiGrid = document.getElementById("financeKpiGrid");
      const caixaColor = stats.totalInCaixa >= 0 ? "var(--success)" : "var(--danger)";

      financeKpiGrid.innerHTML = `
        <div class="kpi-card pagos">
          <div class="kpi-label">Total € Pagos</div>
          <div class="kpi-value" style="color:var(--accent)">${formatEuro(stats.totalPaidEur)}</div>
          <div class="kpi-sub">Por receber: ${formatEuro(stats.totalPendingAll)}</div>
        </div>
        <div class="kpi-card gastos">
          <div class="kpi-label">Total € Gastos</div>
          <div class="kpi-value" style="color:var(--danger)">− ${formatEuro(stats.totalExpensesEur)}</div>
          <div class="kpi-sub">${appData.expenses.length} despesa(s) registada(s)</div>
        </div>
        <div class="kpi-card caixa">
          <div class="kpi-label">Total € em Caixa</div>
          <div class="kpi-value" style="color:${caixaColor}">${formatEuro(stats.totalInCaixa)}</div>
          <div class="kpi-sub">Total € Pagos − Total € Gastos</div>
        </div>
      `;

      const teamKpiGrid = document.getElementById("teamKpiGrid");
      teamKpiGrid.innerHTML = `
        <div class="kpi-card porto">
          <div class="kpi-label">FC Porto</div>
          <div class="kpi-value">${stats.teamStats.porto.goals} Golos</div>
          <div class="kpi-sub">${formatEuro(stats.teamStats.porto.perPerson)} / pessoa (${stats.teamStats.porto.totalFixtures} jornadas)</div>
        </div>
        <div class="kpi-card sporting">
          <div class="kpi-label">Sporting CP</div>
          <div class="kpi-value">${stats.teamStats.sporting.goals} Golos</div>
          <div class="kpi-sub">${formatEuro(stats.teamStats.sporting.perPerson)} / pessoa (${stats.teamStats.sporting.totalFixtures} jornadas)</div>
        </div>
        <div class="kpi-card benfica">
          <div class="kpi-label">SL Benfica</div>
          <div class="kpi-value">${stats.teamStats.benfica.goals} Golos</div>
          <div class="kpi-sub">${formatEuro(stats.teamStats.benfica.perPerson)} / pessoa (${stats.teamStats.benfica.totalFixtures} jornadas)</div>
        </div>
      `;
    }

        function renderSummary(stats) {
      const table = document.getElementById("summaryTable");

      const filteredParticipants = PARTICIPANTS.filter(p => {
        const u = stats.userStats[p];
        if (filters.summaryStatus === "pending") return u.pending > 0.0001;
        if (filters.summaryStatus === "settled") return u.pending <= 0.0001;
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

      const rows = filteredParticipants.map(p => {
        const u = stats.userStats[p];
        const totalUser = u.porto + u.sporting + u.benfica;
        const hasPending = u.pending > 0.0001;
        return `
          <tr>
            <td>
              <span class="participant-cell">
                ${hasPending ? RED_BALL_IMG : ''}
                <strong>${p}</strong>
              </span>
            </td>
            <td>${formatEuro(u.porto)}</td>
            <td>${formatEuro(u.sporting)}</td>
            <td>${formatEuro(u.benfica)}</td>
            <td><strong>${formatEuro(totalUser)}</strong></td>
            <td><strong>|</strong></td>
            <td style="color:var(--success);font-weight:700">${formatEuro(u.paid)}</td>
            <td style="color:${hasPending ? 'var(--danger)' : 'var(--muted)'};font-weight:700">${formatEuro(u.pending)}</td>
          </tr>
        `;
      }).join("");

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
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      `;
    }

    function populateJornadaDropdown(team) {
      const select = document.getElementById("filterJornada");
      const currentVal = filters.jornada;
      const uniqueJornadas = [...new Set(team.matches.map(m => m.jornada))];

      select.innerHTML =
        `<option value="all">Todas as Jornadas (${uniqueJornadas.length})</option>` +
        uniqueJornadas.map(j => `<option value="${j}">${j}</option>`).join("");

      if (uniqueJornadas.includes(currentVal)) {
        select.value = currentVal;
      } else {
        select.value = "all";
        filters.jornada = "all";
      }
    }

    function getShortHeaderName(fullName) {
      const parts = fullName.trim().split(" ");
      if (parts.length === 1) return parts[0];
      if (parts[1].toLowerCase() === "plirú") {
        return `${parts[0].slice(0, 4)}. Plirú`;
      }
      return parts[0];
    }

    function renderTeam(teamKey) {
      const team = appData[teamKey];
      document.getElementById("teamTitle").textContent = `${team.name} — Calendário (${team.matches.length} Jornadas)`;

      populateJornadaDropdown(team);

      const indexedMatches = team.matches.map((m, idx) => ({ match: m, originalIdx: idx }));

      const filtered = indexedMatches.filter(({ match: m }) => {
        const g = Number(m.golos);
        const isDerby = isBigThreeDerby(m.adversario);
        const hasUnpaid = g > 0 && PARTICIPANTS.some(p => !m.paid[p]);
        const isAllPaid = g > 0 && PARTICIPANTS.every(p => !!m.paid[p]);

        if (filters.jornada !== "all" && m.jornada !== filters.jornada) return false;
        if (filters.search && !m.adversario.toLowerCase().includes(filters.search)) return false;

        if (filters.status === "with_goals" && g <= 0) return false;
        if (filters.status === "no_goals" && g !== 0) return false;
        if (filters.status === "unpaid" && !hasUnpaid) return false;
        if (filters.status === "all_paid" && !isAllPaid) return false;
        if (filters.status === "derby" && !isDerby) return false;

        return true;
      });

      document.getElementById("teamFilterCount").textContent =
        `A mostrar ${filtered.length} de ${team.matches.length} jogos`;

      const table = document.getElementById("teamTable");
      const participantHeaders = PARTICIPANTS.map(p => `<th title="${p}">${getShortHeaderName(p)}</th>`).join("");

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

      const rows = filtered.map(({ match: m, originalIdx: mIdx }) => {
        const rate = getMatchGoalRate(m);
        const isDerby = isBigThreeDerby(m.adversario);
        const cost = Number(m.golos) * rate;

        const userCells = PARTICIPANTS.map(p => {
          const isPaid = !!m.paid[p];
          const label = isPaid ? "Pago" : (cost === 0 ? "0,00 €" : "Em falta");
          const chipClass = isPaid ? "paid" : (cost === 0 ? "neutral" : "unpaid");
          return `
            <td>
              <span
                class="pay-chip ${chipClass}"
                onclick="togglePayment('${teamKey}', ${mIdx}, '${p.replace(/'/g, "\'")}')"
                title="${p}: clique em modo edição para alternar Pago / Em falta"
              >
                ${label}
              </span>
            </td>
          `;
        }).join("");

        return `
          <tr class="${isDerby ? 'derby-row' : ''}">
            <td><strong>${m.jornada}</strong></td>
            <td>${m.data}</td>
            <td>${m.local}</td>
            <td style="text-align:left;">
              ${m.adversario}
              ${isDerby ? '<span class="derby-badge">1,00 €/golo</span>' : ''}
            </td>
            <td>
              <div class="goal-cell">
                <button type="button" class="step-btn" onclick="changeGoals('${teamKey}', ${mIdx}, -1)">−</button>
                <span>${m.golos}</span>
                <button type="button" class="step-btn" onclick="changeGoals('${teamKey}', ${mIdx}, 1)">+</button>
              </div>
            </td>
            <td>${formatEuro(rate)}</td>
            <td><strong>${formatEuro(cost)}</strong></td>
            ${userCells}
            <td style="text-align:left;color:var(--muted);font-size:0.8rem;">${m.notas || "—"}</td>
            <td class="edit-only">
              <button type="button" class="btn btn-danger" onclick="deleteMatch('${teamKey}', ${mIdx})">Apagar</button>
            </td>
          </tr>
        `;
      }).join("");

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
      const expenses = appData.expenses || [];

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

      const rows = expenses.map((exp, idx) => `
        <tr>
          <td><strong>${exp.data}</strong></td>
          <td style="text-align:left;">${exp.descricao}</td>
          <td style="color:var(--danger);font-weight:700;">− ${formatEuro(Number(exp.valor))}</td>
          <td>${exp.notas || "—"}</td>
          <td class="edit-only">
            <button type="button" class="btn btn-danger" onclick="deleteExpense(${idx})">Apagar</button>
          </td>
        </tr>
      `).join("");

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
            <td colspan="2" style="text-align:right;">Total € Gastos:</td>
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

      const resumoView = document.getElementById("view-resumo");
      const teamView = document.getElementById("view-team");
      const despesasView = document.getElementById("view-despesas");

      resumoView.style.display = "none";
      teamView.style.display = "none";
      despesasView.style.display = "none";

      if (currentTab === "resumo") {
        resumoView.style.display = "block";
        renderSummary(stats);
      } else if (currentTab === "despesas") {
        despesasView.style.display = "block";
        renderExpenses(stats);
      } else {
        teamView.style.display = "block";
        renderTeam(currentTab);
      }
    }

    // ==========================================
    // EDIT ACTIONS (ONLY WHEN UNLOCKED)
    // ==========================================
    window.changeGoals = function(teamKey, matchIdx, delta) {
      if (!isUnlocked) return;
      const match = appData[teamKey].matches[matchIdx];
      match.golos = Math.max(0, Number(match.golos) + delta);
      saveData();
    };

    window.togglePayment = function(teamKey, matchIdx, participant) {
      if (!isUnlocked) return;
      const match = appData[teamKey].matches[matchIdx];
      match.paid[participant] = !match.paid[participant];
      saveData();
    };

    window.deleteMatch = function(teamKey, matchIdx) {
      if (!isUnlocked) return;
      if (confirm("Tem a certeza que pretende apagar este jogo?")) {
        appData[teamKey].matches.splice(matchIdx, 1);
        saveData();
      }
    };

    window.deleteExpense = function(expIdx) {
      if (!isUnlocked) return;
      if (confirm("Tem a certeza que pretende apagar esta despesa?")) {
        appData.expenses.splice(expIdx, 1);
        saveData();
      }
    };

    document.getElementById("addMatchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isUnlocked || currentTab === "resumo" || currentTab === "despesas") return;

      const paidMap = {};
      PARTICIPANTS.forEach(p => { paidMap[p] = false; });

      appData[currentTab].matches.push({
        id: Date.now(),
        jornada: document.getElementById("mJornada").value.trim(),
        data: document.getElementById("mData").value,
        local: document.getElementById("mLocal").value,
        adversario: document.getElementById("mAdversario").value.trim(),
        golos: Number(document.getElementById("mGolos").value),
        notas: document.getElementById("mNotas").value.trim(),
        paid: paidMap
      });

      e.target.reset();
      document.getElementById("mGolos").value = 1;
      saveData();
    });

    document.getElementById("addExpenseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!isUnlocked) return;

      appData.expenses.push({
        id: Date.now(),
        data: document.getElementById("eData").value,
        descricao: document.getElementById("eDescricao").value.trim(),
        valor: parseFloat(document.getElementById("eValor").value),
        notas: document.getElementById("eNotas").value.trim()
      });

      e.target.reset();
      saveData();
    });

    // ==========================================
    // EXPORT & IMPORT JSON BACKUPS (ONLY WHEN UNLOCKED)
    // ==========================================
    window.exportJSON = function() {
      if (!isUnlocked) return;
      const dateStamp = new Date().toISOString().slice(0, 10);
      const blob = new Blob([JSON.stringify(appData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `caixa-golos-backup-${dateStamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    window.triggerImportJSON = function() {
      if (!isUnlocked) return;
      const input = document.getElementById("importJsonInput");
      input.value = "";
      input.click();
    };

    document.getElementById("importJsonInput").addEventListener("change", (e) => {
      if (!isUnlocked) return;
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (!parsed || typeof parsed !== "object" || (!parsed.porto && !parsed.sporting && !parsed.benfica)) {
            alert("Ficheiro JSON inválido. Selecione um backup exportado desta aplicação.");
            return;
          }
          if (confirm("Substituir os dados atuais pelos dados do ficheiro importado?")) {
            appData = hydrateDefaultPayments(parsed);
            saveData();
            alert("Backup importado com sucesso!");
          }
        } catch (err) {
          alert("Erro ao ler o ficheiro JSON. Verifique se o ficheiro não está corrompido.");
        }
      };
      reader.readAsText(file);
    });

    window.resetDefaults = function() {
      if (!isUnlocked) return;
      if (confirm("Repor todas as 34 jornadas iniciais e limpar despesas?")) {
        appData = hydrateDefaultPayments(structuredClone(DEFAULT_DATA));
        saveData();
      }
    };

    (function generateAppleTouchIcon() {
      const canvas = document.createElement('canvas');
      canvas.width = 180;
      canvas.height = 180;
      const ctx = canvas.getContext('2d');

      // Dark slate background matching #0f172a theme-color (iOS rounds corners automatically)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 180, 180);

      // Subtle radial glow behind the ball
      const grad = ctx.createRadialGradient(90, 90, 10, 90, 90, 85);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 180, 180);

      // Render centered ⚽ emoji
      ctx.font = '112px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚽', 90, 96);

      document.getElementById('appleTouchIcon').href = canvas.toDataURL('image/png');
      const iconDataUrl = canvas.toDataURL('image/png');
      document.getElementById('appleTouchIcon').href = iconDataUrl;
      document.getElementById('faviconPng').href = iconDataUrl;
    })();

    // Re-trigger smooth view transition on every tab tap (including team-to-team switches)
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.panel').forEach((panel) => {
      if (panel.style.display !== 'none') {
        panel.style.animation = 'none';
        // Force reflow so the browser restarts the animation cleanly
        void panel.offsetHeight;
        panel.style.animation = '';
      }
    });

    // Optional: smoothly scroll back to the tabs/content area if scrolled far down
    if (window.scrollY > 180) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
});

(function initTabSwipeGestures() {
  const container = document.querySelector('main.container');
  const tabButtons = Array.from(document.querySelectorAll('.tabs .tab-btn'));
  if (!container || tabButtons.length === 0) return;

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;
  let ignoreSwipe = false;

  const SWIPE_MIN_DISTANCE = 55; // Minimum px moved horizontally
  const SWIPE_MAX_TIME = 500;    // Maximum ms for a deliberate swipe

  container.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) {
      ignoreSwipe = true;
      return;
    }

    // Ignore swipes inside horizontally scrollable tables, inputs, or open modals
    const target = e.target;
    const authModal = document.getElementById('authModal');
    const isModalOpen = authModal && authModal.classList.contains('open');

    if (
      isModalOpen ||
      target.closest('.table-wrap') ||
      target.closest('input, select, textarea, button')
    ) {
      ignoreSwipe = true;
      return;
    }

    ignoreSwipe = false;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchStartTime = Date.now();
  }, { passive: true });

  container.addEventListener('touchend', (e) => {
    if (ignoreSwipe || e.changedTouches.length !== 1) return;

    const deltaX = e.changedTouches[0].clientX - touchStartX;
    const deltaY = e.changedTouches[0].clientY - touchStartY;
    const elapsedTime = Date.now() - touchStartTime;

    // Ensure gesture is fast, wide enough, and predominantly horizontal
    if (
      elapsedTime > SWIPE_MAX_TIME ||
      Math.abs(deltaX) < SWIPE_MIN_DISTANCE ||
      Math.abs(deltaX) < Math.abs(deltaY) * 1.5
    ) {
      return;
    }

    const currentIndex = tabButtons.findIndex((btn) => btn.classList.contains('active'));
    if (currentIndex === -1) return;

    // Swipe Left (deltaX < 0) -> Next Tab | Swipe Right (deltaX > 0) -> Previous Tab
    const direction = deltaX < 0 ? 1 : -1;
    const nextIndex = currentIndex + direction;

    if (nextIndex >= 0 && nextIndex < tabButtons.length) {
      // Trigger existing tab click logic
      tabButtons[nextIndex].click();

      // Apply directional slide animation to the newly active panel
      const slideClass = direction === 1 ? 'slide-from-right' : 'slide-from-left';
      document.querySelectorAll('.panel').forEach((panel) => {
        if (panel.style.display !== 'none') {
          panel.classList.remove('slide-from-right', 'slide-from-left');
          panel.style.animation = 'none';
          void panel.offsetHeight; // Force reflow
          panel.style.animation = '';
          panel.classList.add(slideClass);
        }
      });
    }
  }, { passive: true });
})();

(function initIosInstallBanner() {
  const banner = document.getElementById('iosInstallBanner');
  const closeBtn = document.getElementById('closeIosBannerBtn');
  if (!banner || !closeBtn) return;

  const DISMISS_KEY = 'so_golos_ios_banner_dismissed';

  // 1. Detect iOS / iPadOS
  const ua = window.navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // 2. Detect Mobile Safari (exclude Chrome/Firefox/Edge on iOS)
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);

  // 3. Check if already installed & launched as standalone PWA
  const isStandalone = window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;

  // 4. Check if user previously dismissed the banner
  const isDismissed = localStorage.getItem(DISMISS_KEY) === 'true';

  if (isIOS && isSafari && !isStandalone && !isDismissed) {
    // Show smoothly after 1.5 seconds so initial load feels clean
    setTimeout(() => {
      banner.style.display = 'flex';
    }, 1500);
  }

  closeBtn.addEventListener('click', () => {
    banner.style.display = 'none';
    localStorage.setItem(DISMISS_KEY, 'true');
  });
})();

(function initNetworkStatusPill() {
  const badge = document.getElementById('networkStatus');
  if (!badge) return;

  const textEl = badge.querySelector('.net-text');

  function updateNetworkUI() {
    const isOnline = navigator.onLine;
    badge.classList.toggle('online', isOnline);
    badge.classList.toggle('offline', !isOnline);
    if (textEl) {
      textEl.textContent = isOnline ? 'Online' : 'Offline';
    }
    badge.title = isOnline
      ? 'Ligado à internet'
      : 'Modo Offline (a usar cache local)';
  }

  window.addEventListener('online', updateNetworkUI);
  window.addEventListener('offline', updateNetworkUI);

  // Set initial state on page load
  updateNetworkUI();
})();

(function initIosKeyboardDismissalWithHaptics() {
  // 1. Native iOS Taptic Engine helper (uses iOS 17.4+ switch haptic + Android/Web fallback)
  function triggerNativeHaptic(pattern = 'light') {
    try {
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (isIOS) {
        const label = document.createElement('label');
        label.style.cssText = 'position:fixed;top:-100px;left:-100px;opacity:0;pointer-events:none;';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.setAttribute('switch', '');
        label.appendChild(checkbox);
        document.body.appendChild(label);

        // Clicking the label fires a real system Taptic Engine pulse on iOS
        label.click();
        if (pattern === 'error') {
          setTimeout(() => label.click(), 65);
          setTimeout(() => label.click(), 130);
        } else if (pattern === 'success') {
          setTimeout(() => label.click(), 80);
        }

        setTimeout(() => label.remove(), 250);
      } else if (navigator.vibrate) {
        navigator.vibrate(pattern === 'error' ? [30, 45, 30] : 15);
      }
    } catch (_) {
      // Fail silently on unsupported browsers
    }
  }

  // Expose globally so steppers or payment chips can also trigger haptics
  window.triggerNativeHaptic = triggerNativeHaptic;

  // 2. Dismiss iOS keyboard + fire tactile haptic on Login & Add-Goal form submissions
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form) return;

    const active = document.activeElement;
    const hadKeyboardOpen = active && /^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName);

    // Blur active field and all form inputs to dismiss the iOS virtual keyboard immediately
    if (active && typeof active.blur === 'function') {
      active.blur();
    }
    form.querySelectorAll('input, select, textarea').forEach((el) => el.blur());

    // Trigger appropriate haptic pulse for Login (#authForm) and Add-Goal (#addMatchForm)
    if (form.id === 'authForm') {
      setTimeout(() => {
        triggerNativeHaptic(isUnlocked ? 'success' : 'error');
      }, 10);
    } else if (form.id === 'addMatchForm' || form.id === 'addExpenseForm') {
      triggerNativeHaptic('success');
    } else if (hadKeyboardOpen) {
      triggerNativeHaptic('light');
    }
  }, true);

  // 3. Dismiss keyboard + light haptic when pressing Enter on the Adversário search filter
  const searchInput = document.getElementById('filterSearch');
  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        searchInput.blur();
        triggerNativeHaptic('light');
      }
    });
  }
})();

(function initSteppersAndChipsHaptics() {
  function pulsePop(el) {
    if (!el) return;
    el.classList.remove('ios-pop');
    void el.offsetWidth; // Force reflow to replay animation
    el.classList.add('ios-pop');
  }

  document.addEventListener('click', (e) => {
    if (!isUnlocked) return;

    const stepBtn = e.target.closest('.step-btn');
    if (stepBtn) {
      if (typeof window.triggerNativeHaptic === 'function') {
        window.triggerNativeHaptic('light');
      }
      pulsePop(stepBtn.closest('.goal-cell'));
      return;
    }

    const payChip = e.target.closest('.pay-chip');
    if (payChip) {
      // Check current state before togglePayment flips it
      const wasPaid = payChip.classList.contains('paid');
      if (typeof window.triggerNativeHaptic === 'function') {
        window.triggerNativeHaptic(wasPaid ? 'light' : 'success');
      }
      pulsePop(payChip);
    }
  });
})();


(function initIosEnterKeyFocusProgression() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;

    const current = e.target;
    if (!current || !current.matches('input[enterkeyhint="next"], select[enterkeyhint="next"]')) {
      return;
    }

    const form = current.closest('form');
    if (!form) return;

    // Prevent premature form submission when pressing "Seguinte"
    e.preventDefault();

    // Collect all visible, enabled focusable controls in the current form
    const focusables = Array.from(
      form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])')
    ).filter((el) => el.offsetParent !== null);

    const currentIndex = focusables.indexOf(current);
    const nextField = focusables[currentIndex + 1];

    if (nextField) {
      nextField.focus();
      // Keep the newly focused input smoothly centered above the iOS keyboard
      nextField.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      current.blur();
    }
  });
})();


(function initIosHapticFeedback() {
  // Create reusable iOS pill toast element
  const toast = document.createElement('div');
  toast.className = 'ios-toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);

  let toastTimer = null;

  window.showIosToast = function(message, icon = '✅') {
    clearTimeout(toastTimer);
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2200);
  };

  function triggerAnim(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth; // Force reflow to restart animation cleanly
    el.classList.add(className);
  }

  // 1. Login Form: Shake modal on wrong password, show toast + pop lock on unlock
  const authForm = document.getElementById('authForm');
  const modalBox = document.querySelector('#authModal .modal');
  const lockBtn = document.getElementById('lockBtn');

  if (authForm) {
    authForm.addEventListener('submit', () => {
      // Wait 1 tick so existing auth check runs first
      setTimeout(() => {
        if (isUnlocked) {
          triggerAnim(lockBtn, 'ios-pop');
          showIosToast('Modo de edição desbloqueado', '🔓');
        } else if (modalBox) {
          triggerAnim(modalBox, 'ios-shake');
          if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
        }
      }, 0);
    });
  }

  // 2. Add Match Form: Confirm new match with iOS toast
  const addMatchForm = document.getElementById('addMatchForm');
  if (addMatchForm) {
    addMatchForm.addEventListener('submit', () => {
      setTimeout(() => {
        showIosToast('Jogo adicionado com sucesso', '⚽');
      }, 0);
    });
  }

  // 3. Add Expense Form: Confirm new expense with iOS toast
  const addExpenseForm = document.getElementById('addExpenseForm');
  if (addExpenseForm) {
    addExpenseForm.addEventListener('submit', () => {
      setTimeout(() => {
        showIosToast('Despesa registada na caixa', '💸');
      }, 0);
    });
  }

  // 4. Tactile pop when tapping goal steppers (+ / −) or payment chips
  document.addEventListener('click', (e) => {
    const stepBtn = e.target.closest('.step-btn');
    if (stepBtn) {
      const cell = stepBtn.closest('.goal-cell');
      triggerAnim(cell, 'ios-pop');
    }
  });
})();


    // Inicializar página
    renderAll();

    // Register Service Worker for offline PWA support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((err) => console.warn('Service Worker registration failed:', err));
  });
}
