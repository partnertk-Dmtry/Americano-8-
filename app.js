const DEFAULT_PLAYERS = ["", "", "", "", "", "", "", ""];

// ========== НОВАЯ ЖЕРЕБЬЁВКА (каждый с каждым ровно 1 раз) ==========
function generateFixedSchedule() {
    return [
        {
            round: 1,
            matches: [
                { team1: [0, 1], team2: [2, 3], score1: null, score2: null, completed: false },
                { team1: [4, 5], team2: [6, 7], score1: null, score2: null, completed: false }
            ]
        },
        {
            round: 2,
            matches: [
                { team1: [0, 2], team2: [1, 4], score1: null, score2: null, completed: false },
                { team1: [3, 6], team2: [5, 7], score1: null, score2: null, completed: false }
            ]
        },
        {
            round: 3,
            matches: [
                { team1: [0, 3], team2: [2, 5], score1: null, score2: null, completed: false },
                { team1: [1, 6], team2: [4, 7], score1: null, score2: null, completed: false }
            ]
        },
        {
            round: 4,
            matches: [
                { team1: [0, 4], team2: [3, 7], score1: null, score2: null, completed: false },
                { team1: [1, 5], team2: [2, 6], score1: null, score2: null, completed: false }
            ]
        },
        {
            round: 5,
            matches: [
                { team1: [0, 5], team2: [4, 6], score1: null, score2: null, completed: false },
                { team1: [1, 3], team2: [2, 7], score1: null, score2: null, completed: false }
            ]
        },
        {
            round: 6,
            matches: [
                { team1: [0, 6], team2: [1, 7], score1: null, score2: null, completed: false },
                { team1: [2, 4], team2: [3, 5], score1: null, score2: null, completed: false }
            ]
        },
        {
            round: 7,
            matches: [
                { team1: [0, 7], team2: [5, 6], score1: null, score2: null, completed: false },
                { team1: [1, 2], team2: [3, 4], score1: null, score2: null, completed: false }
            ]
        }
    ];
}

// ========== ГЛОБАЛЬНОЕ СОСТОЯНИЕ ==========
let players = [...DEFAULT_PLAYERS];
let schedule = [];
let currentRound = 0;

// ========== ЗАГРУЗКА / СОХРАНЕНИЕ ==========
function loadData() {
    const savedPlayers = localStorage.getItem("americano_players");
    if (savedPlayers) {
        const p = JSON.parse(savedPlayers);
        if (p.length === 8) players = p;
    }
    
    localStorage.removeItem("americano_schedule");
    schedule = generateFixedSchedule();
    saveSchedule();
    
    const savedRound = localStorage.getItem("americano_current_round");
    if (savedRound !== null) {
        currentRound = parseInt(savedRound);
    } else {
        currentRound = 0;
    }
}

function saveSchedule() {
    localStorage.setItem("americano_schedule", JSON.stringify(schedule));
}

function savePlayers() {
    localStorage.setItem("americano_players", JSON.stringify(players));
}

function saveCurrentRound() {
    localStorage.setItem("americano_current_round", currentRound.toString());
}

function clearResultsOnly() {
    schedule.forEach(round => {
        round.matches.forEach(m => {
            m.score1 = null;
            m.score2 = null;
            m.completed = false;
        });
    });
    currentRound = 0;
    saveSchedule();
    saveCurrentRound();
    renderRoundNav();
    renderMatches(currentRound);
    renderStats();
}

function isRoundCompleted(roundIndex) {
    const round = schedule[roundIndex];
    if (!round) return false;
    return round.matches.every(m => m.completed);
}

function computeStats() {
    const stats = {};
    for (let i = 0; i < 8; i++) {
        stats[i] = {
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            games: 0
        };
    }

    const pairCount = {};
    for (let i = 0; i < 8; i++) {
        for (let j = i + 1; j < 8; j++) {
            pairCount[i + ',' + j] = 0;
        }
    }

    const pairRoundCourt = {};
    const headToHead = {};

    schedule.forEach((round, roundIdx) => {
        round.matches.forEach((match, matchIdx) => {
            const key1 = match.team1[0] < match.team1[1] ? match.team1[0] + ',' + match.team1[1] : match.team1[1] + ',' + match.team1[0];
            const key2 = match.team2[0] < match.team2[1] ? match.team2[0] + ',' + match.team2[1] : match.team2[1] + ',' + match.team2[0];
            
            if (!pairRoundCourt[key1]) pairRoundCourt[key1] = [];
            pairRoundCourt[key1].push({ round: roundIdx + 1, court: matchIdx + 1 });
            
            if (!pairRoundCourt[key2]) pairRoundCourt[key2] = [];
            pairRoundCourt[key2].push({ round: roundIdx + 1, court: matchIdx + 1 });

            if (match.completed && match.score1 !== null && match.score2 !== null) {
                const t1 = match.team1;
                const t2 = match.team2;
                const s1 = parseInt(match.score1);
                const s2 = parseInt(match.score2);
                if (!isNaN(s1) && !isNaN(s2)) {
                    t1.forEach(p => {
                        stats[p].goalsFor += s1;
                        stats[p].goalsAgainst += s2;
                        stats[p].games++;
                    });
                    t2.forEach(p => {
                        stats[p].goalsFor += s2;
                        stats[p].goalsAgainst += s1;
                        stats[p].games++;
                    });

                    if (pairCount[key1] !== undefined) pairCount[key1]++;
                    if (pairCount[key2] !== undefined) pairCount[key2]++;

                    if (s1 > s2) {
                        t1.forEach(p => stats[p].wins++);
                        t2.forEach(p => stats[p].losses++);
                        t1.forEach(p1 => {
                            t2.forEach(p2 => {
                                const key = p1 < p2 ? p1 + ',' + p2 : p2 + ',' + p1;
                                if (!headToHead[key]) {
                                    headToHead[key] = { meetings: [], totalDiff: 0 };
                                }
                                const diff = s1 - s2;
                                headToHead[key].meetings.push({
                                    winner: p1,
                                    loser: p2,
                                    scoreWinner: s1,
                                    scoreLoser: s2,
                                    diff: diff
                                });
                                headToHead[key].totalDiff += diff;
                            });
                        });
                    } else if (s2 > s1) {
                        t2.forEach(p => stats[p].wins++);
                        t1.forEach(p => stats[p].losses++);
                        t2.forEach(p1 => {
                            t1.forEach(p2 => {
                                const key = p1 < p2 ? p1 + ',' + p2 : p2 + ',' + p1;
                                if (!headToHead[key]) {
                                    headToHead[key] = { meetings: [], totalDiff: 0 };
                                }
                                const diff = s2 - s1;
                                headToHead[key].meetings.push({
                                    winner: p1,
                                    loser: p2,
                                    scoreWinner: s2,
                                    scoreLoser: s1,
                                    diff: diff
                                });
                                headToHead[key].totalDiff += diff;
                            });
                        });
                    } else {
                        [...t1, ...t2].forEach(p => stats[p].draws++);
                    }
                }
            }
        });
    });

    const playersList = players.map((name, idx) => ({
        id: idx,
        name: name || `Игрок ${idx + 1}`,
        wins: stats[idx].wins,
        draws: stats[idx].draws,
        losses: stats[idx].losses,
        goalsFor: stats[idx].goalsFor,
        goalsAgainst: stats[idx].goalsAgainst,
        games: stats[idx].games,
        diff: stats[idx].goalsFor - stats[idx].goalsAgainst
    }));

    playersList.sort((a, b) => {
        if (a.diff !== b.diff) return b.diff - a.diff;
        
        const key = a.id < b.id ? a.id + ',' + b.id : b.id + ',' + a.id;
        if (headToHead[key]) {
            const h2h = headToHead[key];
            const meetings = h2h.meetings || [];
            
            let aWins = 0, bWins = 0;
            meetings.forEach(m => {
                if (m.winner === a.id) aWins++;
                else if (m.winner === b.id) bWins++;
            });
            
            if (aWins !== bWins) {
                return bWins - aWins;
            }
            
            if (h2h.totalDiff !== 0) {
                if (h2h.totalDiff > 0) return -1;
                if (h2h.totalDiff < 0) return 1;
            }
        }
        
        if (a.wins !== b.wins) return b.wins - a.wins;
        if (a.losses !== b.losses) return a.losses - b.losses;
        if (a.goalsFor !== b.goalsFor) return b.goalsFor - a.goalsFor;
        
        return 0;
    });

    return { players: playersList, pairCount, pairRoundCourt };
}

function renderPlayers() {
    const container = document.getElementById("playersList");
    if (!container) return;
    container.innerHTML = "";
    players.forEach((name, idx) => {
        const card = document.createElement("div");
        card.className = "player-card";
        const num = document.createElement("span");
        num.textContent = idx + 1;
        const input = document.createElement("input");
        input.type = "text";
        input.placeholder = `Игрок ${idx + 1}`;
        input.value = name;
        input.addEventListener("change", (e) => {
            players[idx] = e.target.value;
            savePlayers();
            renderPlayers();
            renderMatches(currentRound);
            renderStats();
        });
        card.appendChild(num);
        card.appendChild(input);
        container.appendChild(card);
    });
}

function renderRoundNav() {
    const container = document.getElementById("roundNav");
    if (!container) return;
    container.innerHTML = "";
    for (let i = 0; i < 7; i++) {
        const btn = document.createElement("button");
        btn.className = "round-nav-btn";
        btn.textContent = i + 1;
        if (i === currentRound) {
            btn.classList.add("active");
        }
        if (isRoundCompleted(i)) {
            btn.classList.add("completed");
        }
        btn.addEventListener("click", () => {
            currentRound = i;
            saveCurrentRound();
            renderRoundNav();
            renderMatches(currentRound);
        });
        container.appendChild(btn);
    }
}

function renderMatches(roundIndex) {
    const container = document.getElementById("roundsContainer");
    if (!container) return;
    container.innerHTML = "";

    if (!schedule || schedule.length === 0 || roundIndex >= schedule.length) {
        container.innerHTML = "<div style='text-align:center;padding:20px;'>Нет расписания</div>";
        return;
    }

    const round = schedule[roundIndex];
    const block = document.createElement("div");
    block.className = "round-block";

    const title = document.createElement("div");
    title.className = "round-title";
    title.textContent = `Раунд ${round.round}`;
    block.appendChild(title);

    const courts = document.createElement("div");
    courts.className = "courts-grid";

    round.matches.forEach((match, matchIdx) => {
        const court = document.createElement("div");
        court.className = "court-card";

        const label = document.createElement("div");
        label.className = "court-label";
        label.textContent = `Корт ${matchIdx + 1}`;
        court.appendChild(label);

        const matchContainer = document.createElement("div");
        matchContainer.className = "match-container";

        const matchRow = document.createElement("div");
        matchRow.className = "match-row";

        const teams = document.createElement("div");
        teams.className = "match-teams";

        const team1 = document.createElement("div");
        team1.className = "team-players";
        match.team1.forEach((p, idx) => {
            const tag = document.createElement("span");
            tag.className = "player-tag";
            tag.textContent = players[p] || `Игрок ${p+1}`;
            team1.appendChild(tag);
            if (idx === 0 && match.team1.length > 1) {
                const dash = document.createElement("span");
                dash.className = "dash";
                dash.textContent = "-";
                team1.appendChild(dash);
            }
        });
        teams.appendChild(team1);

        const vs = document.createElement("span");
        vs.className = "vs-small";
        vs.textContent = "vs";
        teams.appendChild(vs);

        const team2 = document.createElement("div");
        team2.className = "team-players";
        match.team2.forEach((p, idx) => {
            const tag = document.createElement("span");
            tag.className = "player-tag";
            tag.textContent = players[p] || `Игрок ${p+1}`;
            team2.appendChild(tag);
            if (idx === 0 && match.team2.length > 1) {
                const dash = document.createElement("span");
                dash.className = "dash";
                dash.textContent = "-";
                team2.appendChild(dash);
            }
        });
        teams.appendChild(team2);

        matchRow.appendChild(teams);
        matchContainer.appendChild(matchRow);

        const scoreRow = document.createElement("div");
        scoreRow.className = "match-score-row";

        const scoreGroup = document.createElement("div");
        scoreGroup.className = "score-input-group";

        const input1 = document.createElement("input");
        input1.type = "number";
        input1.placeholder = "";
        input1.value = match.score1 !== null && match.score1 !== undefined ? match.score1 : "";
        input1.min = 0;

        const colon = document.createElement("span");
        colon.className = "score-colon";
        colon.textContent = ":";

        const input2 = document.createElement("input");
        input2.type = "number";
        input2.placeholder = "";
        input2.value = match.score2 !== null && match.score2 !== undefined ? match.score2 : "";
        input2.min = 0;

        function updateScoreColors() {
            const v1 = parseInt(input1.value);
            const v2 = parseInt(input2.value);
            input1.classList.remove('win');
            input2.classList.remove('win');
            if (!isNaN(v1) && !isNaN(v2) && v1 !== v2) {
                if (v1 > v2) {
                    input1.classList.add('win');
                } else {
                    input2.classList.add('win');
                }
            }
        }

        function saveMatchScore() {
            const v1 = parseInt(input1.value);
            const v2 = parseInt(input2.value);
            if (!isNaN(v1) && !isNaN(v2) && (v1 >= 0 && v2 >= 0)) {
                match.score1 = v1;
                match.score2 = v2;
                match.completed = true;
                saveSchedule();
                updateScoreColors();
                renderRoundNav();
                renderStats();
            } else if (input1.value === "" && input2.value === "") {
                match.score1 = null;
                match.score2 = null;
                match.completed = false;
                saveSchedule();
                renderRoundNav();
                renderStats();
            }
        }

        input1.addEventListener("input", () => {
            updateScoreColors();
            saveMatchScore();
        });
        input2.addEventListener("input", () => {
            updateScoreColors();
            saveMatchScore();
        });

        input1.addEventListener("blur", saveMatchScore);
        input2.addEventListener("blur", saveMatchScore);

        setTimeout(updateScoreColors, 50);

        scoreGroup.appendChild(input1);
        scoreGroup.appendChild(colon);
        scoreGroup.appendChild(input2);
        scoreRow.appendChild(scoreGroup);
        matchContainer.appendChild(scoreRow);

        court.appendChild(matchContainer);
        courts.appendChild(court);
    });

    block.appendChild(courts);
    container.appendChild(block);
}

// ========== ИСПРАВЛЕННАЯ ФУНКЦИЯ renderStats ==========
function renderStats() {
    const stats = computeStats();

    const tbody = document.getElementById("resultsBody");
    if (tbody) {
        tbody.innerHTML = "";
        stats.players.forEach((p, idx) => {
            const tr = document.createElement("tr");
            const place = idx + 1;
            let placeClass = "";
            if (place === 1) placeClass = "gold";
            else if (place === 2) placeClass = "silver";
            else if (place === 3) placeClass = "bronze";

            const winsClass = p.wins > 0 ? 'win' : '';
            const lossesClass = p.losses > 0 ? 'lose' : '';
            const wnlString = `<span class="${winsClass}">${p.wins}</span>-${p.draws}-<span class="${lossesClass}">${p.losses}</span>`;

            const goalsForClass = p.goalsFor > 0 ? 'win' : '';
            const goalsAgainstClass = p.goalsAgainst > 0 ? 'lose' : '';
            const goalsString = `<span class="${goalsForClass}">${p.goalsFor}</span>-<span class="${goalsAgainstClass}">${p.goalsAgainst}</span>`;

            let diffClass = '';
            if (p.diff > 0) diffClass = 'positive';
            else if (p.diff < 0) diffClass = 'negative';
            const diffString = `<span class="${diffClass}">${p.diff > 0 ? '+' : ''}${p.diff}</span>`;

            tr.innerHTML = `
                <td class="${placeClass} col-place">${place}</td>
                <td class="col-name">${p.name}</td>
                <td class="col-wnl">${wnlString}</td>
                <td class="col-goals">${goalsString}</td>
                <td class="col-diff">${diffString}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    const dateEl = document.getElementById("tournamentDate");
    if (dateEl) {
        const now = new Date();
        dateEl.textContent = now.toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
    }

    const partnersDiv = document.getElementById("partnersInfo");
    if (partnersDiv) {
        partnersDiv.innerHTML = "";
        const pairRoundCourt = stats.pairRoundCourt || {};
        for (let i = 0; i < 8; i++) {
            for (let j = i + 1; j < 8; j++) {
                const key = i + ',' + j;
                const count = stats.pairCount[key] || 0;
                const info = pairRoundCourt[key] || [];
                const name1 = players[i] || `Игрок ${i+1}`;
                const name2 = players[j] || `Игрок ${j+1}`;
                
                let displayText = `${name1} - ${name2}`;
                if (info.length > 0) {
                    const sortedInfo = info.sort((a, b) => a.round - b.round);
                    const parts = sortedInfo.map(p => `раунд ${p.round} - корт ${p.court}`);
                    displayText += ` — ${parts.join('; ')}`;
                } else {
                    displayText += ` — не сыграли`;
                }
                
                const div = document.createElement("div");
                div.className = "pair-item";
                if (count === 1) {
                    div.classList.add("ok");
                } else {
                    div.classList.add("error");
                }
                div.textContent = displayText;
                partnersDiv.appendChild(div);
            }
        }
    }
}

function newTournament() {
    if (confirm("Очистить результаты всех матчей? Имена игроков и расписание сохранятся.")) {
        clearResultsOnly();
    }
}

function togglePartners() {
    const container = document.getElementById("partnersContainer");
    const btn = document.getElementById("showPartnersBtn");
    if (container.classList.contains("hidden")) {
        container.classList.remove("hidden");
        btn.textContent = "Скрыть пары";
    } else {
        container.classList.add("hidden");
        btn.textContent = "Показать пары";
    }
}

function exportJPEG() {
    const panel = document.getElementById("statsPanel");
    panel.classList.add('export-mode');

    const tempContainer = document.createElement('div');
    tempContainer.style.cssText = `
        padding: 16px;
        background: #1a5276;
        border-radius: 8px;
        max-width: 480px;
        margin: 0 auto;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    `;
    
    const dateEl = document.getElementById("tournamentDate");
    const tableEl = document.getElementById("resultsTable");
    
    const dateClone = dateEl.cloneNode(true);
    const tableClone = tableEl.cloneNode(true);
    
    tempContainer.appendChild(dateClone);
    tempContainer.appendChild(tableClone);

    const style = document.createElement('style');
    style.textContent = `
        .results-table { width: 100%; border-collapse: collapse; color: #ecf0f1; font-size: 12px; }
        .results-table th { 
            background: #f1c40f; 
            color: #1a5276; 
            padding: 8px 6px; 
            text-align: center;
            font-weight: bold;
        }
        .results-table td { 
            padding: 6px; 
            text-align: center; 
            border-bottom: 1px solid rgba(255,255,255,0.2);
            color: #ecf0f1;
        }
        .results-table .gold { color: #f1c40f; font-weight: bold; }
        .results-table .silver { color: #bdc3c7; font-weight: bold; }
        .results-table .bronze { color: #e67e22; font-weight: bold; }
        .results-table .win { color: #2ecc71; font-weight: 600; }
        .results-table .lose { color: #e74c3c; font-weight: 600; }
        .results-table .positive { color: #2ecc71; font-weight: 600; }
        .results-table .negative { color: #e74c3c; font-weight: 600; }
        .tournament-date { text-align: center; color: rgba(255,255,255,0.6); margin-bottom: 8px; font-size: 11px; }
        .title { text-align: center; font-size: 20px; font-weight: bold; color: #f1c40f; margin-bottom: 2px; }
        .subtitle { text-align: center; color: rgba(255,255,255,0.5); margin-bottom: 12px; font-size: 12px; }
        .col-place { width: 24px; min-width: 24px; max-width: 24px; }
        .col-name { width: auto; min-width: 40px; text-align: left; padding-left: 4px; }
        .col-wnl { width: 40px; min-width: 40px; }
        .col-goals { width: 40px; min-width: 40px; }
        .col-diff { width: 30px; min-width: 30px; }
    `;
    tempContainer.prepend(style);

    const titleDiv = document.createElement('div');
    titleDiv.className = 'title';
    titleDiv.textContent = 'Американо 8';
    tempContainer.prepend(titleDiv);

    const subDiv = document.createElement('div');
    subDiv.className = 'subtitle';
    subDiv.textContent = '8 игроков · 7 раундов · 2 корта';
    tempContainer.prepend(subDiv);

    document.body.appendChild(tempContainer);

    html2canvas(tempContainer, {
        scale: 2.5,
        backgroundColor: '#1a5276',
        allowTaint: false,
        useCORS: true,
        logging: false,
        width: 480,
        height: tempContainer.scrollHeight + 30
    }).then(canvas => {
        document.body.removeChild(tempContainer);
        panel.classList.remove('export-mode');
        const link = document.createElement('a');
        link.download = 'Американо8_результаты.jpg';
        link.href = canvas.toDataURL('image/jpeg', 0.95);
        link.click();
    }).catch(err => {
        document.body.removeChild(tempContainer);
        panel.classList.remove('export-mode');
        alert('Ошибка при создании изображения: ' + err.message);
    });
}

function initTabs() {
    const btns = document.querySelectorAll(".tab-btn");
    const panels = {
        players: document.getElementById("playersPanel"),
        matches: document.getElementById("matchesPanel"),
        stats: document.getElementById("statsPanel")
    };
    btns.forEach(btn => {
        btn.addEventListener("click", () => {
            const tab = btn.dataset.tab;
            btns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            Object.values(panels).forEach(p => p.classList.remove("active"));
            if (tab === "players") panels.players.classList.add("active");
            if (tab === "matches") panels.matches.classList.add("active");
            if (tab === "stats") panels.stats.classList.add("active");
        });
    });
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
}

function init() {
    loadData();
    renderPlayers();
    renderRoundNav();
    renderMatches(currentRound);
    renderStats();
    initTabs();

    document.getElementById("newTournamentBtn")?.addEventListener("click", newTournament);
    document.getElementById("showPartnersBtn")?.addEventListener("click", togglePartners);
    document.getElementById("exportJpegBtn")?.addEventListener("click", exportJPEG);
}

init();