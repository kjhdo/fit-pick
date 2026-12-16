/* =========================================================
   FITPICK app — 루틴 생성 · 워크아웃 플레이어 · 인바디 차트 · 기록
   ========================================================= */
(() => {
  "use strict";

  const KEY = "fitpick.v1";
  const PERSONAL_KEY = "fitpick.personal";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const EXMAP = Object.fromEntries(EX.map(e => [e.id, e]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = n => Number(n).toLocaleString("ko-KR");
  const todayISO = () => {
    const d = new Date();
    const p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const dowKR = ["일", "월", "화", "수", "목", "금", "토"];
  const dateKR = iso => {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${y}년 ${m}월 ${d}일 ${dowKR[dt.getDay()]}요일`;
  };
  const shortDate = iso => {
    const [, m, d] = iso.split("-").map(Number);
    return `${m}/${d}`;
  };
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null") || {}; } catch (e) { return {}; }
  }
  const saved = load();
  // 저장된 루틴 검증 — 사라진 종목 ID나 손상된 값이 있으면 버린다
  if (saved.routine && Array.isArray(saved.routine.items)) {
    saved.routine.items = saved.routine.items.filter(it => it && EXMAP[it.id]);
    if (!saved.routine.items.length || !TEMPLATES[saved.routine.goal]) saved.routine = null;
  } else {
    saved.routine = null;
  }
  const S = {
    place: saved.place === "home" ? "home" : "gym",
    goal: GOALS.some(g => g.id === saved.goal) ? saved.goal : "lower",
    minutes: [30, 45, 60].includes(saved.minutes) ? saved.minutes : 45,
    shoulder: saved.shoulder !== false,
    inbodyExtra: Array.isArray(saved.inbodyExtra) ? saved.inbodyExtra.filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && +r.w > 0 && +r.m > 0 && +r.f > 0) : [],
    logs: Array.isArray(saved.logs) ? saved.logs.filter(l => l && typeof l.date === "string") : [],
    routine: saved.routine,
    rot: Number.isFinite(saved.rot) ? saved.rot : 0,
    metric: ["w", "m", "f"].includes(saved.metric) ? saved.metric : "w",
    libPart: "all",
    libPlace: "all",
    libQuery: ""
  };
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        place: S.place, goal: S.goal, minutes: S.minutes, shoulder: S.shoulder,
        inbodyExtra: S.inbodyExtra, logs: S.logs, routine: S.routine, rot: S.rot, metric: S.metric
      }));
    } catch (e) { /* storage full or blocked */ }
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  /* ---------------- 개인 데이터 (앱에 포함하지 않고 1회 임포트) ---------------- */
  function validPersonal(p) {
    return !!(p && typeof p === "object" && p.inbody && typeof p.inbody === "object"
      && Array.isArray(p.history) && p.history.length
      && p.history.every(h => h && /^\d{4}-\d{2}-\d{2}$/.test(h.d)
        && isFinite(+h.w) && isFinite(+h.m) && isFinite(+h.f))
      && isFinite(+p.inbody.weight));
  }
  function loadPersonal() {
    try {
      const p = JSON.parse(localStorage.getItem(PERSONAL_KEY) || "null");
      if (!validPersonal(p)) return null;
      if (!Array.isArray(p.garmin)) p.garmin = [];
      if (!p.profile || typeof p.profile !== "object") p.profile = {};
      return p;
    } catch (e) { return null; }
  }
  let PD = loadPersonal();
  function savePersonal() {
    try {
      if (PD) localStorage.setItem(PERSONAL_KEY, JSON.stringify(PD));
      else localStorage.removeItem(PERSONAL_KEY);
    } catch (e) { /* ignore */ }
  }
  const hasInbody = () => !!(PD && validPersonal(PD));
  const bodyW = () => {
    if (!hasInbody()) return 70;
    const l = latest();
    return l ? +l.w || 70 : 70;
  };

  /* ---------------- InBody helpers ---------------- */
  function inbodyAll() {
    const base = hasInbody() ? PD.history.map(h => ({
      d: h.d, w: +h.w, m: +h.m, f: +h.f,
      fm: h.fm != null ? +h.fm : +(+h.w * +h.f / 100).toFixed(1)
    })) : [];
    const extra = S.inbodyExtra.map(r => ({
      d: r.d, w: +r.w, m: +r.m, f: +r.f,
      fm: r.fm != null ? +r.fm : +(+r.w * +r.f / 100).toFixed(1), custom: true
    }));
    return base.concat(extra).sort((a, b) => a.d.localeCompare(b.d));
  }
  function latest() {
    const all = inbodyAll();
    if (!all.length) return null;
    const l = all[all.length - 1];
    const h = PD && PD.profile && +PD.profile.height ? +PD.profile.height : 170;
    return {
      ...l, fatMass: l.fm != null ? l.fm : +(l.w * l.f / 100).toFixed(1),
      bmi: +(l.w / Math.pow(h / 100, 2)).toFixed(1)
    };
  }

  /* ---------------- routine building ---------------- */
  function exMinutes(ex, sets) {
    if (ex.type === "cardio") {
      const m = parseInt(String(ex.reps), 10) || 15;
      return m;
    }
    const rest = ex.rest || 60;
    if (ex.type === "time") {
      const sec = parseInt(String(ex.reps), 10) || 40;
      return sets * (sec + rest) / 60;
    }
    const reps = parseInt(String(ex.reps), 10) || 10;
    return sets * (reps * 3 + rest) / 60;
  }
  function metOf(ex) {
    if (ex.part === "cardio") return ex.id === "running" ? 9.5 : ex.id === "incline-walk" ? 6.5 : 7;
    if (ex.part === "mobility") return 2.8;
    return 5;
  }
  function estKcal(list) {
    let k = 0;
    for (const it of list) {
      const ex = EXMAP[it.id];
      if (!ex) continue;
      k += metOf(ex) * 3.5 * bodyW() / 200 * exMinutes(ex, it.sets);
    }
    return Math.round(k);
  }

  function buildRoutine(rotate) {
    let pool = TEMPLATES[S.goal][S.place].slice();
    if (S.shoulder) pool = pool.filter(id => !EXMAP[id] || EXMAP[id].shoulder !== "avoid");
    if (rotate && pool.length > 3) S.rot = (S.rot + 1) % pool.length;
    if (S.rot) pool = pool.slice(S.rot).concat(pool.slice(0, S.rot));
    // 고른 시간에 맞춰 종목 수를 계산 (워밍업·정리 10분 제외, 최소 3종목)
    const budget = Math.max(15, S.minutes - 10);
    let acc = 0, count = 0;
    for (const id of pool) {
      const ex = EXMAP[id];
      if (!ex) continue;
      const d = exMinutes(ex, ex.sets);
      if (count >= 3 && acc + d > budget) break;
      acc += d; count++;
    }
    const picked = pool.slice(0, count).map(id => EXMAP[id]).filter(Boolean);
    const items = picked.map(ex => {
      let sets = ex.sets;
      let reps = ex.reps;
      let weight = ex.w[S.place] || 0;
      if (S.shoulder && ex.shoulder === "care") {
        // 어깨에 부담 가는 동작은 무게·세트·횟수를 함께 낮춘다 (맨몸도 강도 감소)
        if (weight > 0) weight = Math.max(2.5, Math.round(weight * 0.8 / 2.5) * 2.5);
        if (sets >= 3) sets -= 1;
        const rn = parseInt(String(reps), 10);
        if (rn) reps = Math.max(4, Math.round(rn * 0.8));
      }
      return { id: ex.id, sets, reps, weight, type: ex.type };
    });
    return { goal: S.goal, place: S.place, minutes: S.minutes, shoulder: S.shoulder, items, created: Date.now() };
  }

  function routineMinutes(r) {
    let m = 5 + 5; // 워밍업 + 정리
    for (const it of r.items) {
      const ex = EXMAP[it.id];
      if (ex) m += exMinutes(ex, it.sets);
    }
    return Math.round(m);
  }

  function goalLabel(id) { const g = GOALS.find(x => x.id === id); return g ? g.label : id; }
  function placeLabel(p) { return p === "home" ? "홈트" : "헬스장"; }

  /* ---------------- render: hero + controls ---------------- */
  function renderHero() {
    const l = hasInbody() ? latest() : null;
    $("#heroDate").textContent = dateKR(todayISO());
    $("#hScore").textContent = l && PD.inbody.score != null ? PD.inbody.score : "—";
    $("#hWeight").textContent = l ? l.w.toFixed(1) : "—";
    $("#hFat").textContent = l ? l.f.toFixed(1) : "—";
    $("#hGoal").textContent = l && PD.inbody.targetWeight != null ? (+PD.inbody.targetWeight).toFixed(1) : "—";
    const sub = $("#brandSub");
    if (sub) sub.textContent = (PD && PD.profile && PD.profile.name) ? `${PD.profile.name}님 트레이닝` : "my training lab";
    document.title = (PD && PD.profile && PD.profile.name)
      ? `FITPICK — ${PD.profile.name}님 맞춤 운동`
      : "FITPICK — 인바디 기반 맞춤 운동";
  }

  function renderDataPrompt() {
    const el = $("#dataArea");
    if (!el) return;
    if (hasInbody()) { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="card tight" style="border-color:rgba(204,249,74,.3);background:rgba(204,249,74,.05)">
      <div class="switch-row">
        <div class="txt">
          <b>📥 내 인바디·가민 데이터 불러오기</b>
          <span>개인 수치는 이 기기에만 저장됩니다 (1회 임포트)</span>
        </div>
      </div>
      <div class="row-2" style="margin-top:10px">
        <button class="btn btn-primary btn-sm" id="btnImportData">JSON 파일 선택</button>
        <button class="btn btn-ghost btn-sm" id="btnImportHelp">불러오는 방법</button>
      </div>
    </div>`;
    $("#btnImportData").addEventListener("click", () => $("#filePersonal").click());
    $("#btnImportHelp").addEventListener("click", () => {
      toast("대화로 받은 fitpick-personal 파일을 선택하면 인바디·가민 기록이 채워집니다.");
    });
  }

  function fatLabel(f) {
    if (f < 10) return "낮음";
    if (f < 20) return "정상";
    if (f < 25) return "경도비만";
    return "비만";
  }
  function bmiLabel(b) {
    if (b < 18.5) return "저체중";
    if (b < 23) return "정상";
    if (b < 25) return "과체중";
    return "비만";
  }

  function renderControls() {
    $$("#segPlace button").forEach(b => b.classList.toggle("active", b.dataset.place === S.place));
    $$("#segTime button").forEach(b => b.classList.toggle("active", +b.dataset.min === S.minutes));
    $("#swShoulder").classList.toggle("on", S.shoulder);
    $("#swShoulder").setAttribute("aria-checked", String(S.shoulder));
    $("#shoulderPill").classList.toggle("on", S.shoulder);
    $("#shoulderPill").textContent = S.shoulder ? "🛡️ 어깨 보호 ON" : "⚠️ 어깨 보호 OFF";
    $("#shoulderDesc").textContent = S.shoulder
      ? "오버헤드·딥스·비하인드넥 제외 · 주의 동작 강도↓"
      : "모든 동작 허용 — 통증 시 켜세요";
  }

  function renderGoals() {
    const wrap = $("#chipGoals");
    wrap.innerHTML = GOALS.map(g =>
      `<button class="chip ${g.id === S.goal ? "active" : ""}" data-goal="${g.id}">${g.icon} ${g.label}</button>`
    ).join("");
  }

  /* ---------------- render: routine ---------------- */
  function badgeFor(ex) {
    if (!S.shoulder && ex.shoulder === "avoid") return '<span class="badge amber">보호 필요</span>';
    if (ex.shoulder === "safe") return '<span class="badge lime">어깨 안전</span>';
    if (ex.shoulder === "care") return `<span class="badge amber">${S.shoulder ? "강도↓" : "주의"}</span>`;
    return "";
  }

  function renderRoutine() {
    const area = $("#routineArea");
    const r = S.routine;
    if (!r) {
      area.innerHTML = `<div class="card" style="text-align:center;padding:26px 16px">
        <div style="font-size:30px;opacity:.5">🏋️</div>
        <p class="muted small" style="margin:10px 0 0">장소·목표·시간을 고른 뒤 <b style="color:var(--lime)">루틴 생성</b>을 눌러주세요.</p>
      </div>`;
      return;
    }
    const g = GOALS.find(x => x.id === r.goal);
    const totalMin = routineMinutes(r);
    const kcal = estKcal(r.items);
    const rows = r.items.map((it, i) => {
      const ex = EXMAP[it.id];
      if (!ex) return "";
      const repsTxt = ex.type === "cardio" ? String(it.reps)
        : ex.type === "time" ? `${it.reps}`
        : `${it.reps}회`;
      const weightTxt = it.weight > 0 ? `<span class="kg">${it.weight}kg</span>` : (ex.type === "cardio" ? "" : "맨몸");
      return `<div class="ex-row" data-exrow="${i}">
        <div class="ex-num">${i + 1}</div>
        <div>
          <div class="ex-name">${ex.name}</div>
          <div class="ex-sub">
            <span>${ex.target}</span>
            ${badgeFor(ex)}
          </div>
        </div>
        <div class="ex-right">${it.sets}세트 × ${repsTxt}<br>${weightTxt}</div>
      </div>`;
    }).join("");

    area.innerHTML = `<div class="card">
      <div class="routine-head">
        <div>
          <h3 class="routine-title">${g.icon} ${g.label} 루틴</h3>
          <div class="routine-meta">${placeLabel(r.place)} · ${r.items.length}종목 · 약 ${totalMin}분 · 예상 ${fmt(kcal)}kcal</div>
        </div>
        <span class="badge ${r.shoulder ? "lime" : "amber"}">${r.shoulder ? "🛡️ 보호 ON" : "보호 OFF"}</span>
      </div>
      <div class="routine-why">${g.why}${r.shoulder ? " 어깨 보호 모드로 주의 동작은 무게·세트를 낮춰 구성했습니다." : ""}</div>
      <div class="warmup">
        <b>워밍업 5분</b>
        <ul>${WARMUP[r.goal].map(w => `<li>${w}</li>`).join("")}</ul>
      </div>
      <div class="ex-list">${rows}</div>
      <div class="note">마무리: ${COOLDOWN[r.goal]}</div>
      <div style="margin-top:14px;display:flex;gap:8px">
        <button class="btn btn-primary" style="flex:1" id="btnStart">▶ 운동 시작</button>
        <button class="btn btn-ghost" id="btnRegen" aria-label="다시 생성">↻</button>
      </div>
    </div>`;
    $("#btnStart").addEventListener("click", startWorkout);
    $("#btnRegen").addEventListener("click", () => { S.routine = buildRoutine(true); save(); renderRoutine(); toast("다른 구성을 제안했습니다."); });
    $$("#routineArea [data-exrow]").forEach(row => {
      row.addEventListener("click", () => {
        const it = r.items[+row.dataset.exrow];
        const ex = EXMAP[it.id];
        if (ex) openVideo(ex);
      });
    });
  }

  /* ---------------- render: body (인바디) ---------------- */
  function renderBodyEmpty() {
    $("#scoreArea").innerHTML = `<div class="card" style="text-align:center;padding:26px 16px">
      <div style="font-size:32px;opacity:.55">📊</div>
      <h3 style="margin:10px 0 6px;font-size:15px">인바디 데이터가 아직 없습니다</h3>
      <p class="small muted" style="margin:0 0 14px">대화로 받은 개인 데이터 파일(fitpick-personal JSON)을 한 번 불러오면<br>인바디 8회 추이·목표 게이지·부위별 분석이 채워집니다.</p>
      <button class="btn btn-primary btn-sm" id="btnImportBody">JSON 파일 선택</button>
      <p class="tiny muted" style="margin:12px 0 0">이후에는 앱 안에서 새 기록을 직접 추가할 수 있습니다.</p>
    </div>`;
    $("#btnImportBody").addEventListener("click", () => $("#filePersonal").click());
    const addBtn = $("#btnAddInbody");
    if (addBtn) addBtn.classList.add("hidden");
    $("#goalRows").innerHTML = `<div class="tiny muted">데이터를 불러오면 목표 진행이 표시됩니다.</div>`;
    $("#bodySvg").innerHTML = `<svg class="body-svg" viewBox="0 0 140 122">${bodyFigure(0, "muscle")}${bodyFigure(70, "fat")}</svg>`;
    $("#bodyLegend").innerHTML = `<div class="row"><span class="nm">—</span><span class="muted">데이터 없음</span><span></span></div>`;
    $("#chartArea").innerHTML = `<div class="tiny muted" style="padding:16px 4px">인바디 기록을 불러오면 8회 추이 차트가 그려집니다.</div>`;
    $("#histArea").innerHTML = "";
    if ($("#segDevice")) $("#segDevice").textContent = "";
    if ($("#bodyExtra")) $("#bodyExtra").innerHTML = "";
  }

  function renderScore() {
    const l = latest();
    const I = PD.inbody;
    const R = 46, C = 2 * Math.PI * R;
    const score = isFinite(+I.score) ? +I.score : null;
    const pct = score != null ? score / 100 : 0;
    const adjustM = (I.targetMuscle - I.muscle);
    $("#scoreArea").innerHTML = `
      <div class="score-card">
        <div class="ring">
          <svg width="108" height="108" viewBox="0 0 108 108">
            <circle cx="54" cy="54" r="${R}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="9"></circle>
            <circle cx="54" cy="54" r="${R}" fill="none" stroke="#ccf94a" stroke-width="9" stroke-linecap="round"
              stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct)).toFixed(1)}"></circle>
          </svg>
          <div class="ring-label"><div><b>${score != null ? score : "—"}</b><span>인바디 점수</span></div></div>
        </div>
        <div>
          <div class="tiny muted" style="margin-bottom:6px">${I.measured || ""}${I.device ? " · " + I.device : ""}${l.custom ? ` · 최신 ${l.d} 직접 입력` : ""}</div>
          <div class="metrics">
            <div class="metric"><div class="k">체중</div><div class="v">${l.w.toFixed(1)}<small>kg</small></div><div class="d down">${(l.w - I.targetWeight).toFixed(1)}kg 남음</div></div>
            <div class="metric"><div class="k">골격근량</div><div class="v">${l.m.toFixed(1)}<small>kg</small></div><div class="d up">${adjustM > 0 ? "+" : ""}${adjustM.toFixed(1)}kg 목표</div></div>
            <div class="metric"><div class="k">체지방량</div><div class="v">${l.fatMass.toFixed(1)}<small>kg</small></div><div class="d down">${(+I.targetFat - l.fatMass).toFixed(1)}kg 남음</div></div>
            <div class="metric"><div class="k">체지방률</div><div class="v">${l.f.toFixed(1)}<small>%</small></div><div class="d down">${fatLabel(l.f)}</div></div>
            <div class="metric"><div class="k">BMI</div><div class="v">${l.bmi}<small></small></div><div class="d down">${bmiLabel(l.bmi)}</div></div>
            <div class="metric"><div class="k">기초대사량</div><div class="v">${I.bmr ? fmt(I.bmr) : "—"}<small>kcal</small></div><div class="d muted tiny">${I.recKcal ? "권장 " + fmt(I.recKcal) : ""}</div></div>
          </div>
        </div>
      </div>`;
  }

  function renderGoalsProgress() {
    const l = latest();
    const I = PD.inbody;
    const gm = $("#goalMeasured");
    if (gm) gm.textContent = I.measured ? `${I.measured} 측정` : "";
    const rows = [
      { name: "체중", now: l.w, base: +I.weight, target: +I.targetWeight, unit: "kg", goodDir: -1 },
      { name: "골격근량", now: l.m, base: +I.muscle, target: +I.targetMuscle, unit: "kg", goodDir: 1 },
      { name: "체지방량", now: l.fatMass, base: +I.fatMass, target: +I.targetFat, unit: "kg", goodDir: -1 }
    ];
    $("#goalRows").innerHTML = rows.map(r => {
      const span = Math.abs(r.target - r.base) || 1;
      const moved = (r.now - r.base) * r.goodDir;
      const pct = clamp(moved / span * 100, 0, 100);
      const left = (r.target - r.now) * r.goodDir;
      return `<div class="goal-item">
        <div class="top">
          <span>${r.name} <span class="now">${r.base} → ${r.target}${r.unit}</span></span>
          <span>${left <= 0 ? "✅ 달성" : left.toFixed(1) + r.unit + " 남음"}</span>
        </div>
        <div class="bar"><i style="width:${Math.max(2, pct)}%"></i></div>
        <div class="tiny muted" style="margin-top:4px">현재 ${r.now.toFixed(1)}${r.unit} · 측정 대비 ${pct.toFixed(0)}% 진행</div>
      </div>`;
    }).join("");
  }

  function bodyFigure(x, mode) {
    const isFat = mode === "fat";
    const cTrunk = isFat ? "#ffb84d" : "#ccf94a";
    const cArm = isFat ? "#ffb84d" : "#ccf94a";
    const cLeg = "#ccf94a";
    const dim = isFat ? "#3a4351" : "#3a4351";
    return `<g transform="translate(${x},0)" opacity="0.96">
      <circle cx="35" cy="13" r="8" fill="${dim}"></circle>
      <rect x="30" y="21" width="10" height="7" rx="3" fill="${dim}"></rect>
      <path d="M23 29 q12 -4 24 0 l5 32 q-17 6 -34 0 z" fill="${cTrunk}" opacity="${isFat ? 0.85 : 0.9}"></path>
      <rect x="12" y="31" width="8.5" height="35" rx="4.2" fill="${cArm}" opacity="${isFat ? 0.85 : 0.75}"></rect>
      <rect x="49.5" y="31" width="8.5" height="35" rx="4.2" fill="${cArm}" opacity="${isFat ? 0.85 : 0.75}"></rect>
      <rect x="25" y="63" width="9.5" height="40" rx="4.7" fill="${cLeg}" opacity="0.8"></rect>
      <rect x="35.5" y="63" width="9.5" height="40" rx="4.7" fill="${cLeg}" opacity="0.8"></rect>
      <text x="35" y="116" text-anchor="middle" font-size="8" font-weight="700" fill="#8b96a5">${isFat ? "체지방" : "근육"}</text>
    </g>`;
  }

  function renderBodyDiagram() {
    $("#bodySvg").innerHTML = `<svg class="body-svg" viewBox="0 0 140 122">
      ${bodyFigure(0, "muscle")}
      ${bodyFigure(70, "fat")}
    </svg>`;
    const parts = [["왼팔", "lArm"], ["오른팔", "rArm"], ["몸통", "trunk"], ["왼다리", "lLeg"], ["오른다리", "rLeg"]];
    const segM = PD.inbody.segMuscle || {}, segF = PD.inbody.segFat || {};
    $("#bodyLegend").innerHTML = parts.map(([label]) => {
      const ms = segM[label] || "—", fs = segF[label] || "—";
      const short = v => v === "표준이상" ? "표준↑" : v;
      return `<div class="row">
        <span class="nm"><span class="dot" style="background:${fs === "표준이상" ? "#ffb84d" : "#ccf94a"}"></span>${label}</span>
        <span class="${ms === "표준" ? "norm" : "over"}">근육 ${short(ms)}</span>
        <span class="${fs === "표준" ? "norm" : "over"}">지방 ${short(fs)}</span>
      </div>`;
    }).join("");
  }

  function metricDef() {
    const I = PD.inbody;
    const fatTarget = I.targetFat != null ? +I.targetFat
      : +((+I.fatMass + +I.adjustFat) / +I.targetWeight * 100).toFixed(1);
    return {
      w: { label: "체중", unit: "kg", get: d => d.w, target: +I.targetWeight, better: -1, dec: 1 },
      m: { label: "골격근량", unit: "kg", get: d => d.m, target: +I.targetMuscle, better: 1, dec: 1 },
      f: { label: "체지방률", unit: "%", get: d => d.f, target: fatTarget, better: -1, dec: 1 }
    };
  }

  function renderChart() {
    const M = metricDef()[S.metric];
    const data = inbodyAll();
    const W = 320, H = 172, PL = 30, PR = 14, PT = 18, PB = 24;
    const vals = data.map(M.get);
    let min = Math.min(...vals), max = Math.max(...vals);
    const includeTarget = M.target > min - (max - min) && M.target < max + (max - min);
    if (includeTarget) { min = Math.min(min, M.target); max = Math.max(max, M.target); }
    const pad = Math.max((max - min) * 0.25, 0.6);
    min -= pad; max += pad;
    const x = i => PL + (W - PL - PR) * (data.length === 1 ? 0.5 : i / (data.length - 1));
    const y = v => PT + (H - PT - PB) * (1 - (v - min) / (max - min));
    const pts = data.map((d, i) => [x(i), y(M.get(d))]);
    const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    const area = `${line} L${pts[pts.length - 1][0].toFixed(1)},${H - PB} L${pts[0][0].toFixed(1)},${H - PB} Z`;
    const yTicks = 3;
    let grid = "";
    for (let i = 0; i <= yTicks; i++) {
      const v = min + (max - min) * i / yTicks;
      const yy = y(v);
      grid += `<line class="grid-line" x1="${PL}" y1="${yy.toFixed(1)}" x2="${W - PR}" y2="${yy.toFixed(1)}"></line>
               <text class="axis-text" x="${PL - 6}" y="${(yy + 3).toFixed(1)}" text-anchor="end">${v.toFixed(M.dec)}</text>`;
    }
    const labelStep = Math.ceil(data.length / 5);
    let xlab = data.map((d, i) => (i % labelStep === 0 || i === data.length - 1)
      ? `<text class="axis-text" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${shortDate(d.d)}</text>` : "").join("");
    const dots = pts.map((p, i) => {
      const last = i === pts.length - 1;
      return `<circle class="${last ? "pt-last" : "pt"}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${last ? 4.6 : 3.2}"></circle>`;
    }).join("");
    const targetLine = includeTarget
      ? `<line class="target-line" x1="${PL}" y1="${y(M.target).toFixed(1)}" x2="${W - PR}" y2="${y(M.target).toFixed(1)}"></line>
         <text class="target-text" x="${W - PR}" y="${(y(M.target) - 4).toFixed(1)}" text-anchor="end">목표 ${M.target}${M.unit}</text>` : "";
    const lastV = vals[vals.length - 1], firstV = vals[0];
    const diff = lastV - firstV;
    const good = diff * M.better > 0;
    const cls = Math.abs(diff) < 0.05 ? "warn" : good ? "good" : "bad";
    const sign = diff > 0 ? "+" : "";

    $("#chartArea").innerHTML = `
      <div class="chart-head">
        <div class="chart-big">${lastV.toFixed(M.dec)}<small>${M.unit}</small></div>
        <div class="delta ${cls}">${sign}${diff.toFixed(M.dec)}${M.unit} · ${data.length}회</div>
      </div>
      <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ccf94a" stop-opacity="0.28"></stop>
            <stop offset="100%" stop-color="#ccf94a" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
        ${grid}
        ${targetLine}
        <path class="area" d="${area}"></path>
        <path class="line" d="${line}"></path>
        ${dots}
        ${xlab}
      </svg>`;

    const rows = data.slice().reverse().map(d => `
      <div class="hist-item">
        <span>${d.d.slice(2)}</span>
        <span>${d.w.toFixed(1)}kg</span>
        <span>${d.m.toFixed(1)}kg</span>
        <span><b>${d.f.toFixed(1)}%</b></span>
      </div>`).join("");
    $("#histArea").innerHTML = `<div class="hist-list">
      <div class="hist-item head"><span>측정일</span><span>체중</span><span>골격근</span><span>체지방률</span></div>
      ${rows}
    </div>`;
  }

  function renderBody() {
    if (!hasInbody()) { renderBodyEmpty(); return; }
    const addBtn = $("#btnAddInbody");
    if (addBtn) addBtn.classList.remove("hidden");
    renderScore();
    renderGoalsProgress();
    renderBodyDiagram();
    renderChart();
    const notes = (PD && Array.isArray(PD.notes)) ? PD.notes : [];
    const extra = $("#bodyExtra");
    if (extra) {
      extra.innerHTML = notes.length ? `<div class="card">
        <div class="card-head"><h3>분석 메모</h3><span class="hint">데이터 기준</span></div>
        <ul style="margin:0;padding-left:16px;font-size:12px;color:var(--text-2);line-height:1.6">${notes.map(n => `<li>${n}</li>`).join("")}</ul>
      </div>` : "";
    }
  }

  /* ---------------- render: log ---------------- */
  function weekStart() {
    const d = new Date();
    const day = (d.getDay() + 6) % 7; // 월요일 시작
    const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    s.setHours(0, 0, 0, 0);
    return s;
  }
  function renderLog() {
    const ws = weekStart().getTime();
    const weekCount = S.logs.filter(l => new Date(l.date).getTime() >= ws).length;
    const volume = S.logs.reduce((a, l) => a + (l.volume || 0), 0);
    const days = [...new Set(S.logs.map(l => ymd(new Date(l.date))))].sort().reverse();
    let streak = 0;
    if (days.length) {
      const cur = new Date(); cur.setHours(0, 0, 0, 0);
      const set = new Set(days);
      if (!set.has(ymd(cur))) cur.setDate(cur.getDate() - 1);
      while (set.has(ymd(cur))) { streak++; cur.setDate(cur.getDate() - 1); }
    }
    $("#logStats").innerHTML = `
      <div class="stat-box"><b>${weekCount}</b><span>이번 주 운동</span></div>
      <div class="stat-box"><b>${fmt(volume)}</b><span>누적 볼륨 kg</span></div>
      <div class="stat-box"><b>${streak}</b><span>연속 일수</span></div>`;

    $("#logCount").textContent = S.logs.length ? `${S.logs.length}건` : "";
    if (!S.logs.length) {
      $("#logList").innerHTML = `<div class="log-empty"><span class="ico">📋</span>아직 기록이 없습니다.<br>오늘의 운동을 시작하면 자동으로 저장됩니다.</div>`;
    } else {
      $("#logList").innerHTML = S.logs.slice(0, 20).map(l => {
        const d = new Date(l.date);
        const hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0");
        return `<div class="log-item">
          <div class="top">
            <div>
              <div class="name">${l.goalLabel} · ${l.placeLabel}</div>
              <div class="date">${dateKR(ymd(d))} ${hh}:${mm}</div>
            </div>
            <button class="icon-btn" data-del="${l.id}" aria-label="기록 삭제" style="width:30px;height:30px;font-size:12px">✕</button>
          </div>
          <div class="stats">
            <span>⏱ ${l.minutes}분</span>
            <span>🔢 ${l.sets}세트</span>
            ${l.volume ? `<span>🏋️ ${fmt(l.volume)}kg</span>` : ""}
            <span>🔥 ${l.kcal}kcal</span>
          </div>
        </div>`;
      }).join("");
      $$("#logList [data-del]").forEach(b => b.addEventListener("click", () => {
        const id = b.dataset.del;
        if (!confirm("이 운동 기록을 삭제할까요?")) return;
        S.logs = S.logs.filter(l => l.id !== id);
        save(); renderLog(); toast("기록을 삭제했습니다.");
      }));
    }

    const GL = (PD && Array.isArray(PD.garmin)) ? PD.garmin : [];
    const gc = $("#garminCount");
    if (gc) gc.textContent = GL.length ? `${GL.length}건` : "";
    const gn = $("#garminNote");
    if (gn) gn.textContent = GL.length ? "connect.garmin.com 활동 목록 기준. 거리·페이스·심박은 가민 원본 값입니다." : "";
    $("#garminList").innerHTML = GL.length ? GL.map(g => {
      const isRun = String(g.type).toLowerCase().indexOf("run") >= 0;
      const title = g.name || (isRun ? `${g.dist}km 러닝` : `근력 ${g.sets}세트`);
      const meta = isRun
        ? `${g.dist}km · ${g.time} · ${g.pace}/km · 상승 ${g.ascent}m`
        : `${g.sets}세트 · ${g.time} · 평균 ${String(g.hr || "").split(" / ")[0]}bpm`;
      return `<div class="garmin-item">
        <div class="g-ico ${isRun ? "run" : "gym"}">${isRun ? "🏃" : "🏋️"}</div>
        <div class="g-main">
          <div class="t">${title}</div>
          <div class="m">${String(g.date).slice(2)} · ${meta}</div>
        </div>
        <div class="g-meta">${isRun ? `${g.hr}bpm` : `${g.kcal}kcal`}</div>
      </div>`;
    }).join("")
      : `<div class="log-empty"><span class="ico">⌚</span>가민 활동은 개인 데이터 파일로 가져옵니다.<br>파일을 불러오면 최근 활동이 여기에 표시됩니다.</div>`;

    const F = (PD && PD.fitness2024) ? PD.fitness2024 : null;
    if (!F) {
      $("#fitPeriod").textContent = "";
      $("#fitStats").innerHTML = `<div class="mini" style="grid-column:span 3"><b>—</b><span>시트 데이터 없음 (개인 데이터 파일로 불러오기)</span></div>`;
      $("#monthBars").innerHTML = "";
      $("#fitRecent").innerHTML = "";
    } else {
      $("#fitPeriod").textContent = `${F.from} ~ ${F.to}`;
      $("#fitStats").innerHTML = `
        <div class="mini"><b>${F.activeDays}</b><span>운동일 / ${F.rows}일</span></div>
        <div class="mini"><b>${F.runSessions}</b><span>러닝 세션</span></div>
        <div class="mini"><b>${F.runKm}</b><span>누적 km</span></div>
        <div class="mini"><b>${F.hangMax}</b><span>행잉 최고</span></div>
        <div class="mini"><b>${F.pushMax}</b><span>푸시업 최고</span></div>
        <div class="mini"><b>${F.squatMax}</b><span>스쿼트 최고</span></div>`;
      const maxM = Math.max(...Object.values(F.monthly));
      $("#monthBars").innerHTML = Object.entries(F.monthly).map(([k, v]) => `
        <div class="mb"><em>${v}</em><i style="height:${Math.max(8, v / maxM * 100)}%"></i><span>${k.slice(5)}월</span></div>`).join("");
      $("#fitRecent").innerHTML = `<div class="hist-item head"><span>날짜</span><span style="grid-column:span 3">기록</span></div>` +
        F.recent.map(r => `<div class="hist-item" style="grid-template-columns:64px 1fr"><span>${r.d.slice(5)}</span><span style="color:var(--text-2)">${r.t}</span></div>`).join("");
    }
  }

  /* ---------------- render: library ---------------- */
  function renderLibFilters() {
    const parts = [["all", "전체"], ...Object.entries(PART_LABEL)];
    $("#libParts").innerHTML = parts.map(([k, v]) =>
      `<button class="chip ${S.libPart === k ? "active" : ""}" data-part="${k}">${v}</button>`).join("");
    $("#libPlaces").innerHTML = [["all", "🏢+🏠 전체"], ["gym", "🏢 헬스장"], ["home", "🏠 홈트"]]
      .map(([k, v]) => `<button class="chip ${S.libPlace === k ? "active" : ""}" data-lplace="${k}">${v}</button>`).join("");
  }

  function renderLib() {
    renderLibFilters();
    const q = S.libQuery.trim().toLowerCase();
    const list = EX.filter(e => {
      if (S.libPart !== "all" && e.part !== S.libPart) return false;
      if (S.libPlace !== "all" && !e.places.includes(S.libPlace)) return false;
      if (!q) return true;
      return (e.name + " " + e.en + " " + PART_LABEL[e.part] + " " + e.target + " " + e.equip).toLowerCase().includes(q);
    });
    if (!list.length) {
      $("#libList").innerHTML = `<div class="lib-empty">검색 결과가 없습니다.</div>`;
      return;
    }
    $("#libList").innerHTML = list.map(e => `
      <div class="lib-item">
        <div class="lib-main">
          <div class="t">${e.name}
            <span class="badge">${PART_LABEL[e.part]}</span>
            <span class="badge ${e.shoulder === "safe" ? "lime" : "amber"}">${e.shoulder === "safe" ? "어깨 안전" : e.shoulder === "care" ? "주의" : "보호"}</span>
          </div>
          <div class="m">${e.equip} · ${e.places.map(placeLabel).join("/")} · ${e.sets}세트 × ${e.reps}${e.type === "cardio" ? "" : "회"} · ${e.target}</div>
        </div>
        <button class="vid-btn" data-vid="${e.id}">🎥 영상</button>
      </div>`).join("");
    $$("#libList [data-vid]").forEach(b => b.addEventListener("click", () => openVideo(EXMAP[b.dataset.vid])));
  }

  /* ---------------- video modal ---------------- */
  let currentVideoId = null;
  function openVideo(ex) {
    currentVideoId = ex.yt;
    $("#videoTitle").textContent = ex.name;
    const offline = navigator.onLine === false;
    $("#videoFrame").innerHTML = offline
      ? `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px;text-align:center;background:#0f1319">
           <div style="font-size:26px">📶</div>
           <div class="small" style="color:var(--text-2)">오프라인 상태입니다.<br>영상은 연결되면 재생됩니다.</div>
         </div>`
      : `<iframe src="https://www.youtube.com/embed/${ex.yt}?autoplay=1&rel=0&playsinline=1"
      title="${ex.name} 시범 영상" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    $("#videoMeta").innerHTML = `<b>${ex.ytTitle || ""}</b>
      ${ex.ytCh || ""} · <a href="https://www.youtube.com/watch?v=${ex.yt}" target="_blank" rel="noopener">유튜브에서 열기</a>
      <div style="margin-top:6px">${ex.tips[0]}</div>
      <a class="btn btn-ghost btn-block" style="margin-top:10px" href="https://www.youtube.com/watch?v=${ex.yt}" target="_blank" rel="noopener">▶ 유튜브 앱에서 보기</a>
      <div class="tiny muted" style="margin-top:8px">임베드 재생이 안 되면 위 버튼으로 유튜브에서 바로 여세요.</div>`;
    $("#videoModal").classList.remove("hidden");
  }
  function closeVideo() {
    $("#videoModal").classList.add("hidden");
    $("#videoFrame").innerHTML = "";
    currentVideoId = null;
  }

  /* ---------------- workout player ---------------- */
  const P = {
    active: false, idx: 0, ex: [], startedAt: 0, tick: null,
    restT: null, restLeft: 0, restTotal: 0, restRunning: false, saved: false, finished: false
  };

  function startWorkout() {
    if (!S.routine) return;
    P.active = true;
    P.idx = 0;
    P.saved = false;
    P.finished = false;
    P.startedAt = Date.now();
    P.ex = S.routine.items.map(it => {
      const ex = EXMAP[it.id];
      if (!ex) return null;
      const repsNum = parseInt(String(it.reps), 10) || 0;
      return {
        id: it.id, name: ex.name, type: ex.type, rest: ex.rest, shoulder: ex.shoulder,
        part: ex.part, equip: ex.equip, target: ex.target, tips: ex.tips, yt: ex.yt, ytCh: ex.ytCh, ytTitle: ex.ytTitle,
        isTime: ex.type === "time", isCardio: ex.type === "cardio",
        sets: Array.from({ length: it.sets }, () => ({
          w: it.weight > 0 ? it.weight : "",
          r: repsNum || "",
          done: false
        }))
      };
    }).filter(Boolean);
    openPlayer();
  }

  function openPlayer() {
    $("#player").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    renderPlayer();
    clearInterval(P.tick);
    P.tick = setInterval(() => {
      const s = Math.floor((Date.now() - P.startedAt) / 1000);
      $("#pElapsed").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    }, 1000);
    beep(0);
    saveSession();
  }

  /* 진행 중인 운동은 localStorage에 저장해 새로고침·앱 전환에도 이어진다 */
  const SESSION_KEY = "fitpick.session";
  function saveSession() {
    if (!P.active || P.finished) return;
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        at: Date.now(), idx: P.idx, startedAt: P.startedAt,
        goal: S.routine ? S.routine.goal : S.goal,
        place: S.routine ? S.routine.place : S.place,
        ex: P.ex.map(e => ({ id: e.id, sets: e.sets }))
      }));
    } catch (e) { /* ignore */ }
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
  function readSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (!s || !Array.isArray(s.ex) || !s.ex.length) return null;
      if (Date.now() - s.at > 8 * 3600 * 1000) { clearSession(); return null; }
      if (!s.ex.some(e => e.sets.some(x => x.done))) return null;
      return s;
    } catch (e) { return null; }
  }
  function resumeSession(s) {
    P.active = true;
    P.idx = clamp(s.idx || 0, 0, s.ex.length - 1);
    P.startedAt = s.startedAt || Date.now();
    P.saved = false;
    P.finished = false;
    P.ex = s.ex.map(e => {
      const ex = EXMAP[e.id];
      if (!ex) return null;
      return {
        id: e.id, name: ex.name, type: ex.type, rest: ex.rest, shoulder: ex.shoulder,
        part: ex.part, equip: ex.equip, target: ex.target, tips: ex.tips, yt: ex.yt, ytCh: ex.ytCh, ytTitle: ex.ytTitle,
        isTime: ex.type === "time", isCardio: ex.type === "cardio",
        sets: e.sets.map(x => ({ w: x.w, r: x.r, done: !!x.done }))
      };
    }).filter(Boolean);
    if (!P.ex.length) { P.active = false; clearSession(); return; }
    $("#resumeArea").innerHTML = "";
    openPlayer();
    toast("진행 중인 운동을 이어갑니다.");
  }
  function renderResumeCard() {
    const area = $("#resumeArea");
    if (!area) return;
    const s = readSession();
    if (!s) { area.innerHTML = ""; return; }
    const done = s.ex.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
    const total = s.ex.reduce((a, e) => a + e.sets.length, 0);
    area.innerHTML = `<div class="card tight" style="border-color:rgba(204,249,74,.35);background:rgba(204,249,74,.06)">
      <div class="switch-row">
        <div class="txt">
          <b>⏸ 진행 중인 운동이 있습니다</b>
          <span>${goalLabel(s.goal)} · ${done}/${total}세트 완료</span>
        </div>
      </div>
      <div class="row-2" style="margin-top:10px">
        <button class="btn btn-primary btn-sm" id="btnResume">이어서 하기</button>
        <button class="btn btn-ghost btn-sm" id="btnDropSession">기록 버리기</button>
      </div>
    </div>`;
    $("#btnResume").addEventListener("click", () => resumeSession(s));
    $("#btnDropSession").addEventListener("click", () => { clearSession(); renderResumeCard(); toast("진행 중이던 운동을 정리했습니다."); });
  }

  function totalSets() { return P.ex.reduce((a, e) => a + e.sets.length, 0); }
  function doneSets() { return P.ex.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0); }

  function renderPlayer() {
    if (P.finished) { renderSummary(); return; }
    const cur = P.ex[P.idx];
    const total = P.ex.length;
    const allSets = totalSets(), done = doneSets();
    $("#pStep").textContent = `운동 ${P.idx + 1} / ${total}`;
    $("#pBar").style.width = `${(allSets ? done / allSets : 0) * 100}%`;

    const badgeShoulder = cur.shoulder === "safe"
      ? '<span class="big-badge lime">🛡️ 어깨 안전</span>'
      : cur.shoulder === "care" ? `<span class="big-badge amber">${S.shoulder ? "보호 모드 · 강도↓" : "어깨 주의"}</span>` : "";

    const head = cur.isTime ? "초" : "횟수";
    const wHead = cur.isCardio ? "분" : "무게(kg)";

    let setRows = "";
    if (cur.isCardio) {
      const s = cur.sets[0];
      setRows = `<div class="set-head"><span>#</span><span>시간(분)</span><span>강도</span><span></span></div>
        <div class="set-row ${s.done ? "done" : "current"}">
          <div class="set-no">1</div>
          <input class="set-in" type="number" inputmode="numeric" value="${s.r}" data-set="0" data-field="r" ${s.done ? "disabled" : ""} aria-label="시간(분)">
          <input class="set-in" type="text" inputmode="text" value="${s.w}" data-set="0" data-field="w" placeholder="경사·속도" ${s.done ? "disabled" : ""} aria-label="강도">
          <button class="set-check ${s.done ? "on" : ""}" data-check="0" aria-label="완료">${s.done ? "✓" : "<span class='chk-off'>✓</span>"}</button>
        </div>`;
    } else {
      setRows = `<div class="set-head"><span>세트</span><span>${wHead}</span><span>${head}</span><span>완료</span></div>` +
        cur.sets.map((s, i) => `
          <div class="set-row ${s.done ? "done" : ""} ${!s.done && cur.sets.findIndex(x => !x.done) === i ? "current" : ""}">
            <div class="set-no">${i + 1}</div>
            <input class="set-in" type="number" inputmode="decimal" value="${s.w}" data-set="${i}" data-field="w" ${s.done ? "disabled" : ""} aria-label="세트 ${i + 1} 무게">
            <input class="set-in" type="number" inputmode="numeric" value="${s.r}" data-set="${i}" data-field="r" ${s.done ? "disabled" : ""} aria-label="세트 ${i + 1} ${head}">
            <button class="set-check ${s.done ? "on" : ""}" data-check="${i}" aria-label="세트 ${i + 1} 완료">${s.done ? "✓" : "<span class='chk-off'>✓</span>"}</button>
          </div>`).join("");
    }

    const dots = P.ex.map((e, i) => {
      const complete = e.sets.every(s => s.done);
      return `<i class="${complete ? "done" : i === P.idx ? "cur" : ""}"></i>`;
    }).join("");

    $("#playerBody").innerHTML = `
      <div class="player-ex-name">${cur.name}</div>
      <div class="player-ex-meta">
        <span class="big-badge">${PART_LABEL[cur.part]}</span>
        <span class="big-badge">${cur.target}</span>
        <span class="big-badge">${cur.equip}</span>
        <span class="big-badge">휴식 ${cur.rest}s</span>
        ${badgeShoulder}
      </div>
      <div class="tips">
        <h4>자세 포인트</h4>
        <ol>${cur.tips.map(t => `<li>${t}</li>`).join("")}</ol>
      </div>
      <div class="set-table">${setRows}</div>
      <div class="dot-nav">${dots}</div>
      <div class="player-nav">
        <button class="btn btn-ghost" id="btnPrev" ${P.idx === 0 ? "disabled" : ""}>← 이전</button>
        <button class="btn" id="btnNext" style="flex:1.4">${P.idx === P.ex.length - 1 ? "운동 마치기" : "다음 운동 →"}</button>
      </div>
      <button class="btn btn-ghost btn-block" id="btnFinishEarly" style="margin-top:8px">운동 종료하고 요약 보기</button>`;

    $$("#playerBody .set-in").forEach(inp => {
      const handler = () => {
        const i = +inp.dataset.set;
        const f = inp.dataset.field;
        const raw = inp.value;
        if (inp.type === "text") {
          P.ex[P.idx].sets[i][f] = raw;            // 유산소 강도는 문자열 그대로 보관
        } else {
          P.ex[P.idx].sets[i][f] = raw === "" || isNaN(+raw) ? "" : +raw;
        }
        saveSession();
      };
      inp.addEventListener("input", handler);
      inp.addEventListener("change", handler);
    });
    $$("#playerBody [data-check]").forEach(btn => {
      btn.addEventListener("click", () => toggleSet(+btn.dataset.check));
    });
    $("#btnPrev").addEventListener("click", () => { if (P.idx > 0) { stopRest(false); P.idx--; renderPlayer(); } });
    $("#btnNext").addEventListener("click", () => {
      stopRest(false);
      if (P.idx === P.ex.length - 1) { P.finished = false; finishWorkout(); }
      else { P.idx++; renderPlayer(); }
    });
    $("#btnFinishEarly").addEventListener("click", () => {
      if (doneSets() === 0 && !confirm("아직 완료한 세트가 없습니다. 그래도 종료할까요?")) return;
      finishWorkout();
    });
  }

  function toggleSet(i) {
    const cur = P.ex[P.idx];
    const set = cur.sets[i];
    if (set.done) { set.done = false; stopRest(false); renderPlayer(); saveSession(); return; }
    set.done = true;
    beep(1);
    const isLast = cur.sets.every(s => s.done);
    const isLastEx = P.idx === P.ex.length - 1;
    const idx = P.idx;
    renderPlayer();
    saveSession();
    if (isLast) {
      if (isLastEx) {
        setTimeout(() => { if (P.active && !P.finished && P.ex[idx].sets.every(s => s.done)) finishWorkout(); }, 400);
      } else {
        setTimeout(() => { if (P.active && !P.finished && P.idx === idx) { P.idx++; renderPlayer(); } }, 650);
      }
      return;
    }
    if (!cur.isCardio && cur.rest > 0) startRest(cur.rest, i + 2);
  }

  let audioCtx = null;
  function beep(kind) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.connect(g); g.connect(audioCtx.destination);
      o.type = "sine";
      o.frequency.value = kind === 1 ? 880 : 660;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, audioCtx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.18);
      o.start(); o.stop(audioCtx.currentTime + 0.2);
      if (navigator.vibrate) navigator.vibrate(kind === 1 ? 30 : [40, 40, 40]);
    } catch (e) { /* audio not available */ }
  }

  function startRest(sec, nextSet) {
    P.restTotal = sec;
    P.restLeft = sec;
    P.restRunning = true;
    $("#restPanel").classList.remove("hidden");
    $("#restTitle").textContent = "휴식 중";
    $("#restSub").textContent = `${nextSet}세트 준비 · ${P.ex[P.idx].name}`;
    updateRestUI();
    clearInterval(P.restT);
    P.restT = setInterval(() => {
      P.restLeft--;
      if (P.restLeft <= 0) { stopRest(true); return; }
      updateRestUI();
    }, 1000);
  }
  function updateRestUI() {
    const C = 2 * Math.PI * 27;
    $("#restTime").textContent = Math.max(0, P.restLeft);
    const frac = clamp(P.restLeft / P.restTotal, 0, 1);
    $("#restArc").style.strokeDashoffset = (C * (1 - frac)).toFixed(1);
    $("#restArc").style.stroke = P.restLeft <= 5 ? "#ffb84d" : "#ccf94a";
  }
  function stopRest(done) {
    clearInterval(P.restT);
    P.restRunning = false;
    $("#restPanel").classList.add("hidden");
    if (done) beep(2);
  }
  $$("#restPanel [data-rest]").forEach(b => b.addEventListener("click", () => {
    const v = b.dataset.rest;
    if (v === "skip") { stopRest(false); return; }
    if (v === "-15") { P.restLeft = Math.max(1, P.restLeft - 15); P.restTotal = Math.max(P.restTotal, P.restLeft); updateRestUI(); }
    if (v === "+15") { P.restLeft += 15; P.restTotal += 15; updateRestUI(); }
  }));

  function finishWorkout() {
    if (!P.active) return;
    stopRest(false);
    clearInterval(P.tick);
    P.finished = true;
    const total = totalSets(), done = doneSets();
    let volume = 0, repsCount = 0, kcal = 0;
    P.ex.forEach(e => e.sets.forEach(s => {
      if (!s.done) return;
      const r = parseInt(String(s.r), 10) || 0;
      const w = parseFloat(String(s.w)) || 0;
      repsCount += r;
      if (!e.isCardio) volume += r * w;
    }));
    const minutes = Math.max(1, Math.round((Date.now() - P.startedAt) / 60000));
    const plannedMin = S.routine.items.reduce((a, it) => a + exMinutes(EXMAP[it.id], it.sets), 0) || 1;
    P.ex.forEach(e => {
      const ex = EXMAP[e.id];
      const planned = exMinutes(ex, e.sets.length);
      const ratio = e.sets.filter(s => s.done).length / e.sets.length;
      kcal += metOf(ex) * 3.5 * bodyW() / 200 * planned * ratio;
    });
    kcal = Math.round(kcal);
    const log = {
      id: "log_" + Date.now(),
      date: new Date().toISOString(),
      goal: S.routine.goal,
      goalLabel: goalLabel(S.routine.goal),
      place: S.routine.place,
      placeLabel: placeLabel(S.routine.place),
      minutes, sets: done, totalSets: total, volume, reps: repsCount, kcal,
      exercises: P.ex.map(e => ({
        name: e.name,
        type: e.type,
        sets: e.sets.filter(s => s.done).map(s => ({ w: s.w || 0, r: s.r || 0 }))
      })).filter(e => e.sets.length)
    };
    if (done > 0) { S.logs.unshift(log); save(); }
    clearSession();
    P.lastLog = log;
    renderPlayer();
  }

  function renderSummary() {
    const log = P.lastLog || { minutes: 0, sets: 0, totalSets: totalSets(), volume: 0, kcal: 0, exercises: [] };
    $("#pStep").textContent = "운동 완료";
    $("#pBar").style.width = "100%";
    const rows = log.exercises.length
      ? log.exercises.map(e => {
        const sum = e.sets.reduce((a, s) => a + (+s.r || 0), 0);
        const unit = e.type === "cardio" ? "분" : e.type === "time" ? "초" : "회";
        return `<div class="row"><span>${e.name}</span><span>${e.sets.length}세트 · ${sum}${unit}</span></div>`;
      }).join("")
      : `<div class="row"><span>완료한 세트가 없습니다</span><span>-</span></div>`;
    $("#playerBody").innerHTML = `
      <div class="summary-hero">
        <div class="ico">${log.sets ? "🔥" : "📝"}</div>
        <h2>${log.sets ? "오늘 운동 완료" : "운동을 정리했습니다"}</h2>
        <p>${log.goalLabel || goalLabel(S.routine.goal)} · ${log.placeLabel || placeLabel(S.routine.place)}</p>
      </div>
      <div class="summary-grid">
        <div class="cell"><b>${log.minutes}분</b><span>운동 시간</span></div>
        <div class="cell"><b>${log.sets}세트</b><span>완료 세트</span></div>
        <div class="cell"><b>${fmt(log.volume)}kg</b><span>총 볼륨</span></div>
        <div class="cell"><b>${log.kcal}kcal</b><span>예상 소모</span></div>
      </div>
      <div class="card tight">
        <div class="card-head"><h3>운동별 기록</h3><span class="hint">${log.exercises.length}종목</span></div>
        <div class="summary-list">${rows}</div>
      </div>
      <p class="note">${log.sets ? "기록은 자동 저장되었습니다. 기록 탭에서 언제든 볼 수 있습니다." : "완료한 세트가 없어 기록을 저장하지 않았습니다."}</p>
      <div style="margin-top:14px">
        <button class="btn btn-primary btn-block" id="btnSummaryDone">확인</button>
      </div>`;
    $("#btnSummaryDone").addEventListener("click", closePlayer);
  }

  function closePlayer() {
    P.active = false;
    P.finished = false;
    stopRest(false);
    clearInterval(P.tick);
    clearSession();
    $("#player").classList.add("hidden");
    document.body.style.overflow = "";
    renderResumeCard();
    renderLog();
    if (P.lastLog && P.lastLog.sets) toast(`운동 저장 완료 · ${P.lastLog.sets}세트 ${fmt(P.lastLog.volume)}kg`);
  }

  /* ---------------- inbody add ---------------- */
  function openInbodyModal() {
    $("#ibDate").value = todayISO();
    ["ibWeight", "ibMuscle", "ibFatPct", "ibFatMass"].forEach(id => $("#" + id).value = "");
    $("#inbodyModal").classList.remove("hidden");
  }
  function saveInbody() {
    const d = $("#ibDate").value;
    const w = parseFloat($("#ibWeight").value);
    const m = parseFloat($("#ibMuscle").value);
    const f = parseFloat($("#ibFatPct").value);
    let fm = parseFloat($("#ibFatMass").value);
    if (!d || !(w > 0) || !(m > 0) || !(f > 0)) { toast("날짜·체중·골격근량·체지방률을 모두 입력하세요."); return; }
    if (f >= 60) { toast("체지방률을 다시 확인해 주세요 (0~60%)."); return; }
    if (!(fm > 0)) fm = +(w * f / 100).toFixed(1);
    // 같은 날짜 기록이 있으면 중복 생성 대신 교체
    const dup = S.inbodyExtra.findIndex(r => r.d === d);
    if (dup >= 0) S.inbodyExtra.splice(dup, 1);
    S.inbodyExtra.push({ d, w, m, f, fm });
    S.inbodyExtra.sort((a, b) => a.d.localeCompare(b.d));
    save();
    $("#inbodyModal").classList.add("hidden");
    renderHero(); renderBody();
    toast(`${d} 기록을 추가했습니다.`);
  }

  /* ---------------- backup / restore ---------------- */
  function backup() {
    const data = {
      app: "FITPICK", type: "backup", version: 1, exportedAt: new Date().toISOString(),
      personal: PD, inbodyExtra: S.inbodyExtra, logs: S.logs
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fitpick-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast("백업 파일을 내려받았습니다.");
  }

  /* 개인 데이터 파일(인바디·가민·시트) 임포트 — 공개 저장소에는 올리지 않는다 */
  function normalizePersonal(p) {
    if (!validPersonal(p)) return null;
    const I = p.inbody;
    if (I.targetFat == null && isFinite(+I.fatMass) && isFinite(+I.adjustFat)) {
      I.targetFat = +((+I.fatMass + +I.adjustFat).toFixed(1));
    }
    if (!Array.isArray(p.garmin)) p.garmin = [];
    if (!p.profile || typeof p.profile !== "object") p.profile = {};
    if (!Array.isArray(p.notes)) p.notes = [];
    return p;
  }
  function importPersonal(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { toast("JSON 파일을 읽을 수 없습니다."); return; }
      const cand = data && data.personal ? data.personal : data;
      const p = normalizePersonal(cand);
      if (!p) { toast("FITPICK 개인 데이터 파일이 아닙니다."); return; }
      const l = p.history[p.history.length - 1];
      if (!confirm(`인바디 ${p.history.length}회 · 마지막 측정 ${l.d} (${l.w}kg)\n이 데이터를 이 기기에 불러올까요?`)) return;
      PD = p;
      savePersonal();
      renderHero(); renderDataPrompt(); renderBody(); renderLog(); renderControls();
      toast(`개인 데이터를 불러왔습니다 · 인바디 ${p.history.length}회`);
    };
    reader.readAsText(file);
  }
  function restore(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || (!Array.isArray(data.logs) && !Array.isArray(data.inbodyExtra))) throw new Error("bad");
        if (!confirm("현재 기록을 백업 파일 내용으로 덮어쓸까요?")) return;
        const logs = Array.isArray(data.logs)
          ? data.logs.filter(l => l && typeof l.date === "string" && typeof l.goalLabel === "string")
          : [];
        const extra = Array.isArray(data.inbodyExtra)
          ? data.inbodyExtra.filter(r => r && /^\d{4}-\d{2}-\d{2}$/.test(r.d) && +r.w > 0 && +r.m > 0 && +r.f > 0)
          : [];
        S.logs = logs;
        S.inbodyExtra = extra;
        if (data.personal) {
          const p = normalizePersonal(data.personal);
          if (p) { PD = p; savePersonal(); }
        }
        save(); renderHero(); renderBody(); renderLog();
        toast(`복원 완료 · 기록 ${S.logs.length}건`);
      } catch (e) {
        toast("백업 파일을 읽을 수 없습니다.");
      }
    };
    reader.readAsText(file);
  }

  /* ---------------- tabs ---------------- */
  function setTab(tab) {
    $$(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    ["today", "body", "log", "lib"].forEach(t => {
      $("#view-" + t).classList.toggle("hidden", t !== tab);
    });
    if (tab === "body") renderBody();
    if (tab === "log") renderLog();
    if (tab === "lib") renderLib();
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  /* ---------------- events ---------------- */
  function bind() {
    $("#chipGoals").addEventListener("click", e => {
      const b = e.target.closest("[data-goal]");
      if (!b) return;
      S.goal = b.dataset.goal; save(); renderGoals();
    });
    $("#segPlace").addEventListener("click", e => {
      const b = e.target.closest("[data-place]");
      if (!b) return;
      S.place = b.dataset.place; save(); renderControls();
    });
    $("#segTime").addEventListener("click", e => {
      const b = e.target.closest("[data-min]");
      if (!b) return;
      S.minutes = +b.dataset.min; save(); renderControls();
    });
    const toggleShoulder = () => {
      S.shoulder = !S.shoulder; save(); renderControls();
      toast(S.shoulder ? "어깨 보호 모드 ON — 주의 동작 무게를 낮춥니다." : "어깨 보호 모드 OFF — 통증이 있으면 다시 켜세요.");
      if (S.routine) { S.routine = buildRoutine(); save(); renderRoutine(); }
    };
    $("#swShoulder").addEventListener("click", toggleShoulder);
    $("#shoulderPill").addEventListener("click", toggleShoulder);
    $("#btnGenerate").addEventListener("click", () => {
      S.routine = buildRoutine(); save(); renderRoutine();
      const m = routineMinutes(S.routine);
      toast(`${goalLabel(S.goal)} 루틴 ${S.routine.items.length}종목 · 약 ${m}분`);
      setTimeout(() => {
        const el = $("#routineArea");
        if (el) window.scrollTo({ top: el.offsetTop - 70, behavior: "smooth" });
      }, 60);
    });
    $("#segMetric").addEventListener("click", e => {
      const b = e.target.closest("[data-metric]");
      if (!b) return;
      S.metric = b.dataset.metric; save();
      $$("#segMetric button").forEach(x => x.classList.toggle("active", x === b));
      renderChart();
    });
    $("#tabbar").addEventListener("click", e => {
      const b = e.target.closest(".tab");
      if (b) setTab(b.dataset.tab);
    });
    $("#btnAddInbody").addEventListener("click", openInbodyModal);
    $("#btnInbodyClose").addEventListener("click", () => $("#inbodyModal").classList.add("hidden"));
    $("#btnInbodySave").addEventListener("click", saveInbody);
    $("#btnVideoClose").addEventListener("click", closeVideo);
    $("#videoModal").addEventListener("click", e => { if (e.target.id === "videoModal") closeVideo(); });
    $("#inbodyModal").addEventListener("click", e => { if (e.target.id === "inbodyModal") $("#inbodyModal").classList.add("hidden"); });
    $("#btnPlayerClose").addEventListener("click", () => {
      if (P.finished) { closePlayer(); return; }
      if (doneSets() === 0 && !confirm("운동을 종료할까요? 완료한 세트가 없습니다.")) return;
      if (doneSets() > 0) finishWorkout(); else closePlayer();
    });
    $("#btnPlayerVideo").addEventListener("click", () => {
      const cur = P.ex[P.idx];
      if (cur) openVideo({ yt: cur.yt, name: cur.name, ytCh: cur.ytCh, ytTitle: cur.ytTitle, tips: cur.tips });
    });
    $("#filePersonal").addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      if (f) importPersonal(f);
      e.target.value = "";
    });
    $("#btnBackup").addEventListener("click", backup);
    $("#btnRestore").addEventListener("click", () => $("#fileRestore").click());
    $("#fileRestore").addEventListener("change", e => {
      const f = e.target.files && e.target.files[0];
      if (f) restore(f);
      e.target.value = "";
    });
    $("#libSearch").addEventListener("input", e => { S.libQuery = e.target.value; renderLib(); });
    $("#libParts").addEventListener("click", e => {
      const b = e.target.closest("[data-part]");
      if (!b) return;
      S.libPart = b.dataset.part; renderLib();
    });
    $("#libPlaces").addEventListener("click", e => {
      const b = e.target.closest("[data-lplace]");
      if (!b) return;
      S.libPlace = b.dataset.lplace; renderLib();
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        if (!$("#videoModal").classList.contains("hidden")) closeVideo();
        else if (!$("#inbodyModal").classList.contains("hidden")) $("#inbodyModal").classList.add("hidden");
      }
    });
  }

  /* ---------------- init ---------------- */
  function init() {
    renderHero();
    renderControls();
    renderGoals();
    renderRoutine();
    renderDataPrompt();
    renderResumeCard();
    setTab("today");
    bind();
    if ("serviceWorker" in navigator) {
      const hadController = !!navigator.serviceWorker.controller;
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
      });
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (hadController) toast("새 버전이 준비되었습니다. 다음 실행 때 적용됩니다.");
      });
    }
  }
  init();
})();
