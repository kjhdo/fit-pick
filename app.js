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
    const r = saved.routine;
    const blocks = Array.isArray(r.warm) && r.warm.length && Array.isArray(r.cool) && r.cool.length;
    if (!r.items.length || !TEMPLATES[r.goal] || !blocks) saved.routine = null;
  } else {
    saved.routine = null;
  }
  const plainObj = o => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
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
    records: plainObj(saved.records),          // 운동 ID별 직전 기록(점짐적 과부하)
    prefs: plainObj(saved.prefs),              // 교체로 고른/뺀 종목 선호 점수
    recentSessions: Array.isArray(saved.recentSessions) ? saved.recentSessions.filter(x => x && typeof x.d === "string" && Array.isArray(x.ids)) : [],
    libPart: "all",
    libPlace: "all",
    libQuery: ""
  };
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        place: S.place, goal: S.goal, minutes: S.minutes, shoulder: S.shoulder,
        inbodyExtra: S.inbodyExtra, logs: S.logs, routine: S.routine, rot: S.rot, metric: S.metric,
        records: S.records, prefs: S.prefs, recentSessions: S.recentSessions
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
  function exMinutes(ex, sets, repsOverride) {
    if (ex.type === "cardio") {
      const m = parseInt(String(repsOverride != null ? repsOverride : ex.reps), 10) || 15;
      return m;
    }
    const rest = ex.rest || 60;
    if (ex.type === "time") {
      const sec = parseInt(String(repsOverride != null ? repsOverride : ex.reps), 10) || 40;
      return sets * (sec + rest) / 60;
    }
    const reps = parseInt(String(repsOverride != null ? repsOverride : ex.reps), 10) || 10;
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
      k += metOf(ex) * 3.5 * bodyW() / 200 * exMinutes(ex, it.sets, it.reps);
    }
    return Math.round(k);
  }

  /* ---------------- 웜업·쿨다운 블록 ---------------- */
  function sumMin(arr) { return arr.reduce((a, x) => a + (+x.m || 0), 0); }
  function minTxt(m) {
    const v = +m || 0;
    if (v >= 1) return `${Number.isInteger(v) ? v : v.toFixed(1)}분`;
    return `${Math.round(v * 60)}초`;
  }
  /* 어깨 보호 ON이면 SHOULDER_WARM(3분) + 기본 웜업(7분), OFF면 기본 + opt(3분) = 둘 다 10분 */
  function warmSteps(goal, place, shoulder) {
    const w = (WARMUP[goal] && WARMUP[goal][place]) || WARMUP.lower.gym;
    const base = w.base.map(x => ({ n: x.n, h: x.h, m: x.m, anim: x.anim, sh: false }));
    if (shoulder) {
      return SHOULDER_WARM.map(x => ({ n: x.n, h: x.h, m: x.m, anim: x.anim, sh: true })).concat(base);
    }
    return base.concat(w.opt.map(x => ({ n: x.n, h: x.h, m: x.m, anim: x.anim, sh: false })));
  }
  function coolSteps(goal, place) {
    const c = (COOLDOWN[goal] && COOLDOWN[goal][place]) || COOLDOWN.lower.gym;
    return c.map(x => ({ n: x.n, h: x.h, m: x.m, anim: x.anim }));
  }

  /* 라이브러리 운동 → 기본 세트·횟수·무게 (어깨 보호 모드 강도 조정 포함) */
  function baseItem(ex, place, shoulder) {
    let sets = ex.sets;
    let reps = ex.reps;
    let weight = ex.w[place] || 0;
    if (shoulder && ex.shoulder === "care") {
      // 어깨에 부담 가는 동작은 무게·세트·횟수를 함께 낮춘다 (맨몸도 강도 감소, 카디오는 시간 단위 유지)
      if (weight > 0) weight = Math.max(2.5, Math.round(weight * 0.8 / 2.5) * 2.5);
      if (sets >= 3) sets -= 1;
      const rn = parseInt(String(reps), 10);
      if (rn && ex.type !== "cardio") reps = Math.max(4, Math.round(rn * 0.8));
    }
    return { sets, reps, weight };
  }

  /* 2024 Fitness 시트 최고치(있는 항목만) — 직전 기록이 없을 때 참고 배지 */
  function sheetRef(ex) {
    const F = PD && PD.fitness2024;
    if (!F) return "";
    if (ex.id === "pushup" && F.pushMax) return `2024 시트 푸시업 최고 ${F.pushMax}회`;
    if ((ex.id === "bodyweight-squat" || ex.id === "squat") && F.squatMax) return `2024 시트 스쿼트 최고 ${F.squatMax}회`;
    if ((ex.id === "pull-up" || ex.id === "hanging-knee") && F.hangMax) return `2024 시트 행잉 최고 ${F.hangMax}회`;
    return "";
  }

  /* 직전 기록 기반 점증적 과부하 제안 */
  function loadPlan(ex, place, shoulder) {
    const base = baseItem(ex, place, shoulder);
    const rec = S.records[ex.id];
    if (!rec || !rec.last) {
      const ref = sheetRef(ex);
      return { ...base, note: ref ? `참고 · ${ref}` : "", tone: ref ? "ref" : "" };
    }
    const lastTxt = rec.weight > 0 ? `${rec.weight}kg` : (ex.type === "cardio" ? `${rec.reps || ""}분` : "맨몸");
    if (ex.type !== "cardio" && rec.weight > 0) base.weight = rec.weight;  // 기본값 대신 직전 무게
    if (shoulder && ex.shoulder === "care") {
      return { ...base, note: `🛡️ 보호 모드 · 직전 ${lastTxt} 유지`, tone: "hold" };
    }
    if (rec.backfilled) {
      return { ...base, note: `기록 · 직전 ${lastTxt} × ${rec.reps || "-"} → 같은 무게로`, tone: "hold" };
    }
    if (!rec.allCompleted) {
      return { ...base, note: `직전 ${lastTxt} · 세트 미완주 → 같은 무게로`, tone: "hold" };
    }
    if (ex.type === "cardio") {
      return { ...base, note: `직전 ${lastTxt} 완료 → 같은 강도 유지`, tone: "hold" };
    }
    if (base.weight > 0) {
      const step = ex.part === "legs" ? (base.weight >= 40 ? 5 : 2.5)
        : (String(ex.equip).indexOf("덤벨") >= 0 ? 2 : 2.5);
      const nw = Math.round((base.weight + step) / 2.5) * 2.5;
      return {
        ...base, weight: nw, tone: "up",
        note: `📈 직전 ${base.weight}kg×${rec.reps || "-"} 완수 → ${nw}kg 추천`
      };
    }
    if (ex.type === "time") {
      const sec = parseInt(String(base.reps), 10) || 30;
      return { ...base, reps: `${sec + 5}초`, tone: "up", note: `📈 직전 ${rec.reps || sec}초 완수 → ${sec + 5}초 추천` };
    }
    const rn = parseInt(String(base.reps), 10) || 10;
    return { ...base, reps: rn + 2, tone: "up", note: `📈 직전 ${rec.reps || rn}회 완수 → ${rn + 2}회 추천` };
  }

  /* 루틴 항목 생성 — 직전 무게·횟수(점증 제안 포함)를 입힌다 */
  function makeItem(ex, place, shoulder) {
    const p = loadPlan(ex, place, shoulder);
    return { id: ex.id, sets: p.sets, reps: p.reps, weight: p.weight, type: ex.type, note: p.note, tone: p.tone };
  }

  /* 종목 점수 — 최근 1~2회 한 종목은 뒤로, 교체로 고른 종목은 앞으로 */
  function rankPool(pool) {
    const recent = new Set();
    S.recentSessions.slice(0, 2).forEach(s => (s.ids || []).forEach(id => recent.add(id)));
    // 지난 세션의 첫(메인) 종목은 이어서 증량 추적, 나머지는 로테이션으로 뒤로
    const keep = (S.recentSessions[0] && S.recentSessions[0].ids && S.recentSessions[0].ids[0]) || null;
    return pool
      .map((id, i) => {
        let score = (pool.length - i) * 2;
        if (recent.has(id) && id !== keep) score -= 60;
        if (id === keep) score += 40;
        score += (S.prefs[id] || 0) * 25;
        return { id, score };
      })
      .sort((a, b) => b.score - a.score)
      .map(x => x.id);
  }

  function buildRoutine(rotate) {
    let pool = TEMPLATES[S.goal][S.place].slice();
    if (S.shoulder) pool = pool.filter(id => !EXMAP[id] || EXMAP[id].shoulder !== "avoid");
    if (rotate && pool.length > 3) S.rot = (S.rot + 1) % pool.length;
    if (S.rot) pool = pool.slice(S.rot).concat(pool.slice(0, S.rot));
    pool = rankPool(pool);
    const warm = warmSteps(S.goal, S.place, S.shoulder);
    const cool = coolSteps(S.goal, S.place);
    const warmMin = sumMin(warm), coolMin = sumMin(cool);
    // 고른 시간은 본 운동 시간 — 웜업 10분·쿨다운 10분은 별도로 더해진다 (총 약 50/65/80분)
    const budget = Math.max(8, S.minutes);
    const picked = [];
    let acc = 0, cardioPicked = false;
    for (const id of pool) {
      const ex = EXMAP[id];
      if (!ex) continue;
      const base = baseItem(ex, S.place, S.shoulder);   // 어깨 보호 강도 조정까지 반영한 실제 세트·횟수
      let d = exMinutes(ex, base.sets, base.reps);
      let reps = null;
      if (ex.type === "cardio") {
        if (cardioPicked) continue;                       // 유산소는 한 종목만
        const remain = budget - acc;
        if (remain < 8 && picked.length >= 2) continue;    // 자리가 없으면 유산소 생략
        const cap = Math.max(8, Math.round(budget * 0.5)); // 코어·근력 자리를 남긴다
        const alloc = Math.min(cap, Math.max(8, Math.round(remain)));
        if (alloc < d) { d = alloc; reps = `${d}분`; }
        cardioPicked = true;
      } else if (acc > 0 && Math.abs(budget - (acc + d)) > Math.abs(budget - acc)) {
        // 다음 종목을 넣으면 예산에서 더 멀어지면 멈춘다 — 남은 시간에 가장 가까운 구성
        break;
      }
      picked.push({ ex, reps });
      acc += d;
      if (acc >= budget) break;
    }
    const items = picked.map(p => {
      const it = makeItem(p.ex, S.place, S.shoulder);
      if (p.reps != null) it.reps = p.reps;   // 카디오는 본 운동 예산에 맞춘 시간으로
      return it;
    });
    return {
      goal: S.goal, place: S.place, minutes: S.minutes, shoulder: S.shoulder,
      warm, cool, warmMin, coolMin, items, created: Date.now()
    };
  }

  function routineMinutes(r) {
    let m = (+r.warmMin || 0) + (+r.coolMin || 0);
    for (const it of r.items) {
      const ex = EXMAP[it.id];
      if (ex) m += exMinutes(ex, it.sets, it.reps);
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
    const g = GOALS.find(x => x.id === r.goal) || GOALS[0];
    const totalMin = routineMinutes(r);
    const warmMin = Math.round(r.warmMin || 0);
    const coolMin = Math.round(r.coolMin || 0);
    const mainMin = Math.max(1, totalMin - warmMin - coolMin);
    const kcal = estKcal(r.items) + Math.round(2.8 * 3.5 * bodyW() / 200 * (warmMin + coolMin));
    const rows = r.items.map((it, i) => {
      const ex = EXMAP[it.id];
      if (!ex) return "";
      const repsTxt = ex.type === "cardio" ? String(it.reps)
        : ex.type === "time" ? (/초$/.test(String(it.reps)) ? String(it.reps) : `${it.reps}초`)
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
          ${it.note ? `<div class="ex-load ${it.tone || "ref"}">${it.note}</div>` : ""}
        </div>
        <div class="ex-right">${it.sets}세트 × ${repsTxt}<br>${weightTxt}</div>
        <button class="ex-swap" data-swap="${i}" aria-label="${ex.name} 교체" title="다른 운동으로 교체">🔄</button>
      </div>`;
    }).join("");

    const stepList = arr => `<ul class="stretch-list">${arr.map(x => {
      const key = x.anim || animKeyFor(x.n) || "walk";
      return `<li><button class="stretch-row" data-anim="${key}" data-name="${encodeURIComponent(x.n)}" data-how="${encodeURIComponent(x.h)}" aria-label="${x.n} 동작 애니메이션 보기">
        <span class="nm"><b>${x.n}</b><span class="how">${x.h}</span></span>
        <span class="m">${minTxt(x.m)}</span>
        <span class="guide">🎬 동작</span>
      </button></li>`;
    }).join("")}</ul>`;
    const shSteps = (r.warm || []).filter(x => x.sh);
    const baseSteps = (r.warm || []).filter(x => !x.sh);

    area.innerHTML = `<div class="card">
      <div class="routine-head">
        <div>
          <h3 class="routine-title">${g.icon} ${g.label} 루틴</h3>
          <div class="routine-meta">${placeLabel(r.place)} · 본 운동 ${r.items.length}종목 · 약 ${totalMin}분 · 예상 ${fmt(kcal)}kcal</div>
          <div class="routine-meta">웜업 ${warmMin}분 + 본 운동 ${mainMin}분 + 쿨다운 ${coolMin}분</div>
        </div>
        <span class="badge ${r.shoulder ? "lime" : "amber"}">${r.shoulder ? "🛡️ 보호 ON" : "보호 OFF"}</span>
      </div>
      <div class="routine-why">${g.why}${r.shoulder ? " 어깨 보호 모드로 주의 동작은 무게·세트를 낮추고 웜업 맨 앞에 어깨 스트레칭을 넣었습니다." : ""}</div>

      <div class="block">
        <div class="block-head"><b>🔥 웜업 ${warmMin}분</b><span class="tag">관절 가동 · 동적 스트레칭</span></div>
        ${shSteps.length ? `<div class="subblock shoulder">
          <div class="sub-head">🛡️ 어깨 스트레칭 · 견갑 안정화 ${minTxt(sumMin(shSteps))}<span>보호 모드 자동 삽입</span></div>
          ${stepList(shSteps)}
        </div>` : ""}
        <div class="sub-head">${shSteps.length ? `기본 웜업 ${minTxt(sumMin(baseSteps))}` : "동적 웜업 10분"}</div>
        ${stepList(baseSteps)}
      </div>

      <div class="block-label">💪 본 운동 ${mainMin}분 · ${r.items.length}종목<span class="hint">🔄 로 종목 교체</span></div>
      <div class="ex-list">${rows}</div>

      <div class="block cool">
        <div class="block-head"><b>🧘 쿨다운 스트레칭 ${coolMin}분</b><span class="tag">타깃 부위 정적 스트레칭</span></div>
        ${stepList(r.cool || [])}
        <div class="cool-note">30~45초 유지 × 2세트 · 통증이 아니라 ‘당김’까지만, 호흡하며</div>
      </div>

      <div class="note">📈 직전 기록이 있는 종목은 그 무게에서 이어서 시작하고, 세트를 모두 채웠다면 다음 루틴에서 증량을 제안합니다. 최근 1~2회 한 다른 종목은 로테이션을 위해 뒤로 밀립니다.</div>

      <div style="margin-top:14px;display:flex;gap:8px">
        <button class="btn btn-primary" style="flex:1" id="btnStart">▶ 운동 시작</button>
        <button class="btn btn-ghost" id="btnRegen" aria-label="다시 생성">↻</button>
      </div>
    </div>`;
    $$("#routineArea [data-swap]").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      openSwap(+b.dataset.swap, "routine");
    }));
    $("#btnStart").addEventListener("click", startWorkout);
    $("#btnRegen").addEventListener("click", () => { S.routine = buildRoutine(true); save(); renderRoutine(); toast("다른 구성을 제안했습니다."); });
    $$("#routineArea [data-anim]").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      openAnimGuide(b.dataset.anim, decodeURIComponent(b.dataset.name || ""), decodeURIComponent(b.dataset.how || ""));
    }));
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

  /* ---------------- 동작 애니메이션 가이드 ----------------
     웜업·쿨다운 항목을 누르면 anims.js 의 루프 SVG 를 모달로 보여준다.
     운동 시작 전 미리 보기와 플레이어 단계 카드가 같은 키를 쓴다. */
  function animCardHTML(key, opts) {
    const k = ANIM_SVG[key] ? key : "walk";
    const m = animMeta(k);
    const o = opts || {};
    return `<div class="anim-stage${o.big ? " big" : ""}">
      ${animSVG(k)}
      <span class="anim-live">● 루프</span>
      ${o.showMeta === false ? "" : `<div class="anim-cap"><b>${m.label}</b><span>${m.parts}</span></div>`}
    </div>`;
  }
  /* 3D 실시간 스포츠 마네킹 스테이지 (v2.1) — stage3d.js 가 컨테이너에 Three.js 캔버스를 붙여 60fps로 그린다.
     WebGL·Three.js 를 못 쓰면 anims.js 의 SVG 실루엣으로 폴백한다. */
  function poseCardHTML(key, opts) {
    const o = opts || {};
    const k = String(key || "walk");
    const baseKey = k.replace(/^ex:/, "");
    const m = animMeta(o.metaKey || baseKey);
    const label = o.label !== undefined ? o.label : m.label;
    const parts = o.parts !== undefined ? o.parts : m.parts;
    const has3d = !!(window.FIT3D && window.FIT3D.supported && window.FIT3D.supported());
    if (!has3d) return animCardHTML(ANIM_SVG[baseKey] ? baseKey : "walk", o);
    const showMeta = o.showMeta !== false;
    return `<div class="anim-stage stage3d${o.big ? " big" : ""}" data-stage3d="${k}">
      <span class="anim-live mint">● 3D 실시간</span>
      <span class="s3d-hint">↔ 드래그</span>
      ${showMeta ? `<div class="anim-cap"><b>${label || ""}</b><span>${parts || ""}</span></div>` : ""}
    </div>`;
  }
  function scan3D(rootEl) {
    try { if (window.FIT3D && window.FIT3D.scan) window.FIT3D.scan(rootEl); } catch (e) { /* 3D 실패는 화면을 막지 않는다 */ }
  }
  function release3D(rootEl) {
    try { if (window.FIT3D && window.FIT3D.release) window.FIT3D.release(rootEl); } catch (e) { /* ignore */ }
  }

  function openAnimGuide(key, name, how) {
    const k = ANIM_SVG[key] ? key : "walk";
    const m = animMeta(k);
    $("#animTitle").textContent = name || m.label || "동작 가이드";
    $("#animBody").innerHTML = `${poseCardHTML(k, { big: true, showMeta: false })}
      <div class="anim-tags">
        <span class="big-badge lime">${m.label}</span>
        <span class="big-badge">${m.parts}</span>
      </div>
      <p class="stretch-how">${how || ""}</p>
      <p class="stretch-sub">민트색으로 빛나는 부위가 이 동작이 겨냥하는 근육입니다. 실시간 3D 마네킹을 보며 같은 속도로 천천히 따라 해 보세요. 화면을 좌우로 드래그하면 각도를 돌려볼 수 있습니다.</p>`;
    $("#animModal").classList.remove("hidden");
    scan3D($("#animBody"));
  }
  function closeAnimGuide() {
    release3D($("#animBody"));
    $("#animModal").classList.add("hidden");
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

  /* 루틴 항목 → 플레이어 단계 */
  function mainStep(it, place) {
    const ex = EXMAP[it.id];
    if (!ex) return null;
    const repsNum = parseInt(String(it.reps), 10) || 0;
    return {
      kind: "main", id: it.id, name: ex.name, type: ex.type, rest: ex.rest, shoulder: ex.shoulder,
      part: ex.part, equip: ex.equip, target: ex.target, tips: ex.tips, yt: ex.yt, ytCh: ex.ytCh, ytTitle: ex.ytTitle,
      note: it.note || "", tone: it.tone || "",
      isTime: ex.type === "time", isCardio: ex.type === "cardio",
      sets: Array.from({ length: it.sets }, () => ({
        w: it.weight > 0 ? it.weight : "",
        r: repsNum || "",
        done: false
      }))
    };
  }
  function stretchStep(s, kind) { return { kind, name: s.n, how: s.h, min: s.m, anim: s.anim || animKeyFor(s.n), done: false }; }

  function startWorkout() {
    if (!S.routine) return;
    const r = S.routine;
    P.active = true;
    P.idx = 0;
    P.saved = false;
    P.finished = false;
    P.startedAt = Date.now();
    P.ex = []
      .concat((r.warm || []).map(s => stretchStep(s, s.sh ? "shoulder" : "warm")))
      .concat(r.items.map(it => mainStep(it, r.place)).filter(Boolean))
      .concat((r.cool || []).map(s => stretchStep(s, "cool")));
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
        ex: P.ex.map(e => ({
          kind: e.kind, id: e.id, name: e.name, how: e.how, min: e.min, anim: e.anim,
          done: !!e.done, sets: e.sets
        }))
      }));
    } catch (e) { /* ignore */ }
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
  function stepDone(e) { return e.sets ? e.sets.some(x => x.done) : !!e.done; }
  function readSession() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (!s || !Array.isArray(s.ex) || !s.ex.length) return null;
      if (Date.now() - s.at > 8 * 3600 * 1000) { clearSession(); return null; }
      if (!s.ex.some(stepDone)) return null;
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
      if (e.kind && e.kind !== "main") {
        return { kind: e.kind, name: e.name, how: e.how, min: e.min, anim: e.anim || animKeyFor(e.name), done: !!e.done };
      }
      const ex = EXMAP[e.id];
      if (!ex) return null;
      const base = mainStep({ id: e.id, sets: (e.sets || []).length || ex.sets, reps: ex.reps, weight: 0 }, s.place);
      return { ...base, sets: (e.sets || []).map(x => ({ w: x.w, r: x.r, done: !!x.done })) };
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
    const done = s.ex.reduce((a, e) => a + (e.sets ? e.sets.filter(x => x.done).length : (e.done ? 1 : 0)), 0);
    const total = s.ex.reduce((a, e) => a + (e.sets ? e.sets.length : 1), 0);
    area.innerHTML = `<div class="card tight" style="border-color:rgba(204,249,74,.35);background:rgba(204,249,74,.06)">
      <div class="switch-row">
        <div class="txt">
          <b>⏸ 진행 중인 운동이 있습니다</b>
          <span>${goalLabel(s.goal)} · ${done}/${total} 완료</span>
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

  /* 본 운동 세트 기준 */
  function isMain(e) { return (e.kind || "main") === "main"; }
  function totalSets() { return P.ex.filter(isMain).reduce((a, e) => a + e.sets.length, 0); }
  function doneSets() { return P.ex.filter(isMain).reduce((a, e) => a + e.sets.filter(s => s.done).length, 0); }
  /* 웜업·쿨다운 단계까지 포함한 진행도 */
  function totalUnits() { return P.ex.reduce((a, e) => a + (isMain(e) ? e.sets.length : 1), 0); }
  function doneUnits() { return P.ex.reduce((a, e) => a + (isMain(e) ? e.sets.filter(s => s.done).length : (e.done ? 1 : 0)), 0); }
  const BLOCK_LABEL = { warm: "웜업", shoulder: "어깨 준비", main: "본 운동", cool: "쿨다운" };
  function stepLabel() {
    const kind = P.ex[P.idx].kind || "main";
    const idxs = P.ex.map((e, i) => ((e.kind || "main") === kind ? i : -1)).filter(i => i >= 0);
    return `${kind === "shoulder" ? "🛡️ " : ""}${BLOCK_LABEL[kind]} ${idxs.indexOf(P.idx) + 1} / ${idxs.length}`;
  }

  function renderPlayer() {
    if (P.finished) { renderSummary(); return; }
    const cur = P.ex[P.idx];
    const units = totalUnits(), doneU = doneUnits();
    $("#pStep").textContent = stepLabel();
    $("#pBar").style.width = `${(units ? doneU / units : 0) * 100}%`;
    const pb = $("#playerBody"); if (pb) pb.scrollTop = 0;   // 종목을 바꾸면 상단 3D 가이드부터 보이게
    if (!isMain(cur)) { renderStretchPlayer(cur); return; }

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
      const complete = isMain(e) ? e.sets.every(s => s.done) : !!e.done;
      return `<i class="${complete ? "done" : i === P.idx ? "cur" : ""}"></i>`;
    }).join("");

    $("#playerBody").innerHTML = `
      ${poseCardHTML("ex:" + cur.id, { big: true, showMeta: false })}
      <div class="player-ex-name">${cur.name}</div>
      <div class="player-ex-meta">
        <span class="big-badge">${PART_LABEL[cur.part]}</span>
        <span class="big-badge">${cur.target}</span>
        <span class="big-badge">${cur.equip}</span>
        <span class="big-badge">휴식 ${cur.rest}s</span>
        ${badgeShoulder}
        <button class="big-badge swap-inline" id="btnSwapCurrent">🔄 교체</button>
      </div>
      ${cur.note ? `<div class="player-load ${cur.tone || "ref"}">${cur.note}</div>` : ""}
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
    scan3D($("#playerBody"));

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
    const swapBtn = $("#btnSwapCurrent");
    if (swapBtn) swapBtn.addEventListener("click", () => {
      const slot = S.routine ? S.routine.items.findIndex(it => it.id === cur.id) : -1;
      if (slot < 0) { toast("이 종목은 루틴에 없어 교체할 수 없습니다."); return; }
      openSwap(slot, "player");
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

  /* 웜업·쿨다운 단계 화면 */
  function renderStretchPlayer(cur) {
    const kind = cur.kind || "warm";
    const badge = kind === "shoulder"
      ? '<span class="big-badge lime">🛡️ 어깨 보호 준비</span>'
      : kind === "warm" ? '<span class="big-badge lime">🔥 웜업</span>'
        : '<span class="big-badge cyan">🧘 쿨다운</span>';
    const dots = P.ex.map((e, i) => {
      const complete = isMain(e) ? e.sets.every(s => s.done) : !!e.done;
      return `<i class="${complete ? "done" : i === P.idx ? "cur" : ""}"></i>`;
    }).join("");
    $("#playerBody").innerHTML = `
      ${poseCardHTML(cur.anim || animKeyFor(cur.name), { big: true, showMeta: false })}
      <div class="player-ex-name">${cur.name}</div>
      <div class="player-ex-meta">
        ${badge}
        <span class="big-badge">약 ${minTxt(cur.min)}</span>
        <span class="big-badge">${animMeta(cur.anim || animKeyFor(cur.name)).parts}</span>
        ${kind === "shoulder" ? '<span class="big-badge amber">통증 없는 범위까지</span>' : ""}
      </div>
      <div class="tips">
        <h4>${kind === "cool" ? "정적 스트레칭 · 호흡하며 유지" : "동적 준비 · 반동 없이"}</h4>
        <p class="stretch-how">${cur.how}</p>
        <p class="stretch-sub">${kind === "cool"
          ? "통증이 아니라 ‘당김’이 느껴지는 지점까지만. 숨을 내쉬며 30~45초 유지하세요."
          : "몸이 데워지는 느낌까지만. 통증이 있으면 범위를 줄이세요."}</p>
      </div>
      <div class="dot-nav">${dots}</div>
      <button class="btn ${cur.done ? "btn-ghost" : "btn-primary"} btn-block" id="btnStepDone">${cur.done ? "✓ 완료됨 (눌러서 취소)" : "완료하고 다음으로"}</button>
      <div class="player-nav">
        <button class="btn btn-ghost" id="btnPrev" ${P.idx === 0 ? "disabled" : ""}>← 이전</button>
        <button class="btn" id="btnNext" style="flex:1.4">${P.idx === P.ex.length - 1 ? "운동 마치기" : "건너뛰고 다음 →"}</button>
      </div>
      <button class="btn btn-ghost btn-block" id="btnFinishEarly" style="margin-top:8px">운동 종료하고 요약 보기</button>`;
    scan3D($("#playerBody"));
    $("#btnStepDone").addEventListener("click", toggleStepDone);
    $("#btnPrev").addEventListener("click", () => { if (P.idx > 0) { P.idx--; renderPlayer(); } });
    $("#btnNext").addEventListener("click", () => {
      if (P.idx === P.ex.length - 1) finishWorkout();
      else { P.idx++; renderPlayer(); }
    });
    $("#btnFinishEarly").addEventListener("click", () => {
      if (doneUnits() === 0 && !confirm("아직 완료한 단계가 없습니다. 그래도 종료할까요?")) return;
      finishWorkout();
    });
    saveSession();
  }

  function toggleStepDone() {
    const cur = P.ex[P.idx];
    if (cur.done) { cur.done = false; renderPlayer(); saveSession(); return; }
    cur.done = true;
    beep(1);
    const idx = P.idx;
    renderPlayer();
    saveSession();
    setTimeout(() => {
      if (!P.active || P.finished || P.idx !== idx) return;
      if (P.idx === P.ex.length - 1) finishWorkout();
      else { P.idx++; renderPlayer(); }
    }, 400);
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
    const stretch = { warm: { done: 0, total: 0 }, cool: { done: 0, total: 0 } };
    P.ex.forEach(e => {
      if (!isMain(e)) {
        const k = e.kind === "cool" ? "cool" : "warm";
        stretch[k].total++;
        if (e.done) {
          stretch[k].done++;
          kcal += 2.8 * 3.5 * bodyW() / 200 * (+e.min || 0);
        }
        return;
      }
      e.sets.forEach(s => {
        if (!s.done) return;
        const r = parseInt(String(s.r), 10) || 0;
        const w = parseFloat(String(s.w)) || 0;
        repsCount += r;
        if (!e.isCardio) volume += r * w;
      });
      const ex = EXMAP[e.id];
      if (!ex) return;
      const planned = exMinutes(ex, e.sets.length);
      const ratio = e.sets.filter(s => s.done).length / e.sets.length;
      kcal += metOf(ex) * 3.5 * bodyW() / 200 * planned * ratio;
    });
    kcal = Math.round(kcal);
    const minutes = Math.max(1, Math.round((Date.now() - P.startedAt) / 60000));
    const log = {
      id: "log_" + Date.now(),
      date: new Date().toISOString(),
      goal: S.routine.goal,
      goalLabel: goalLabel(S.routine.goal),
      place: S.routine.place,
      placeLabel: placeLabel(S.routine.place),
      minutes, sets: done, totalSets: total, volume, reps: repsCount, kcal,
      stretch,
      exercises: P.ex.filter(isMain).map(e => ({
        id: e.id,
        name: e.name,
        type: e.type,
        sets: e.sets.filter(s => s.done).map(s => ({ w: s.w || 0, r: s.r || 0 }))
      })).filter(e => e.sets.length)
    };
    if (done > 0) {
      updateRecords();
      S.logs.unshift(log);
      save();
    }
    clearSession();
    P.lastLog = log;
    renderPlayer();
  }

  /* ---------------- 종목별 직전 기록 누적 (점진적 과부하) ---------------- */
  function updateRecords() {
    const day = todayISO();
    const ids = [];
    P.ex.filter(isMain).forEach(e => {
      const done = e.sets.filter(s => s.done);
      if (!done.length) return;
      ids.push(e.id);
      const prev = S.records[e.id] || {};
      const rec = Object.assign({}, prev, { last: day, count: (prev.count || 0) + 1 });
      rec.allCompleted = done.length >= e.sets.length;
      const rs = done.map(s => parseInt(String(s.r), 10) || 0).filter(n => n > 0);
      if (e.isCardio) {
        if (rs.length) rec.reps = rs.reduce((a, b) => a + b, 0);
        if (rec.best == null) rec.best = 0;
      } else {
        const ws = done.map(s => parseFloat(String(s.w)) || 0);
        const maxW = Math.max(0, ...ws);
        if (maxW > 0) {
          rec.weight = maxW;
          rec.best = Math.max(prev.best || 0, maxW);
        } else if (rec.weight == null) rec.weight = 0;
        if (rs.length) rec.reps = Math.round(rs.reduce((a, b) => a + b, 0) / rs.length);
      }
      S.records[e.id] = rec;
    });
    if (ids.length) {
      S.recentSessions.unshift({ d: day, ids });
      S.recentSessions = S.recentSessions.slice(0, 3);
    }
  }

  /* 기존 완료 기록(로그)에서 직전 기록을 보충 — 보수적으로 allCompleted=false */
  function backfillRecords() {
    if (!S.logs.length) return;
    const byName = {};
    EX.forEach(e => { byName[e.name] = e.id; });
    S.logs.forEach(l => {
      const d = String(l.date || "").slice(0, 10);
      (l.exercises || []).forEach(x => {
        const id = x.id || byName[x.name];
        if (!id || S.records[id]) return;
        const sets = Array.isArray(x.sets) ? x.sets : [];
        const ws = sets.map(s => +s.w || 0);
        const rs = sets.map(s => parseInt(String(s.r), 10) || 0).filter(n => n > 0);
        S.records[id] = {
          last: d, weight: Math.max(0, ...ws), best: Math.max(0, ...ws),
          reps: rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) : 0,
          allCompleted: false, count: 1, backfilled: true
        };
      });
    });
  }

  function renderSummary() {
    release3D($("#playerBody"));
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
    const st = log.stretch;
    const stretchCard = st && (st.warm.total || st.cool.total)
      ? `<div class="card tight">
          <div class="card-head"><h3>웜업·쿨다운</h3><span class="hint">${st.warm.done + st.cool.done}/${st.warm.total + st.cool.total} 완료</span></div>
          <div class="summary-list">
            <div class="row"><span>🔥 웜업 스트레칭</span><span>${st.warm.done}/${st.warm.total}</span></div>
            <div class="row"><span>🧘 쿨다운 스트레칭</span><span>${st.cool.done}/${st.cool.total}</span></div>
          </div>
        </div>` : "";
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
      ${stretchCard}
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
    release3D($("#playerBody"));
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
      personal: PD, inbodyExtra: S.inbodyExtra, logs: S.logs,
      records: S.records, prefs: S.prefs, recentSessions: S.recentSessions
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
        if (data.records && typeof data.records === "object" && !Array.isArray(data.records)) S.records = data.records;
        if (data.prefs && typeof data.prefs === "object" && !Array.isArray(data.prefs)) S.prefs = data.prefs;
        if (Array.isArray(data.recentSessions)) {
          S.recentSessions = data.recentSessions.filter(x => x && typeof x.d === "string" && Array.isArray(x.ids));
        }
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

  /* ---------------- 운동 교체 (Swap) ---------------- */
  const SW = { slot: -1, from: "routine", part: "all", q: "", recIds: new Set() };

  function targetKeys(s) { return String(s || "").split(/[·,\s/]+/).filter(Boolean); }

  /* 같은 부위 · 장소 · 어깨 보호 기준 추천 (타깃 단어 겹침·장비 일치 가산) */
  function swapExcludedIds() {
    const set = new Set();
    if (!S.routine) return set;
    S.routine.items.forEach((it, i) => { if (i !== SW.slot) set.add(it.id); });
    return set;
  }
  function recommendFor(ex, place, limit) {
    const keys = targetKeys(ex.target);
    const taken = swapExcludedIds();
    return EX
      .filter(e => e.id !== ex.id && e.part === ex.part && !taken.has(e.id))
      .filter(e => !(S.shoulder && e.shoulder === "avoid"))
      .map(e => {
        const ek = targetKeys(e.target);
        let score = keys.filter(k => ek.some(x => x.indexOf(k) >= 0 || k.indexOf(x) >= 0)).length * 3;
        if (e.places.includes(place)) score += 4;
        if (e.type === ex.type) score += 2;
        if (ex.part === "cardio" && e.type !== "cardio") score -= 4;
        score += Math.max(0, S.prefs[e.id] || 0) * 2;
        return { e, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit || 6)
      .map(x => x.e);
  }

  function openSwap(slot, from) {
    const r = S.routine;
    if (!r || !r.items[slot]) return;
    SW.slot = slot; SW.from = from || "routine"; SW.part = "all"; SW.q = "";
    $("#swapModal").classList.remove("hidden");
    renderSwap();
  }
  function closeSwap() { $("#swapModal").classList.add("hidden"); }

  function swapRow(e, isRec) {
    const r = S.routine;
    const place = r.place;
    const blocked = S.shoulder && e.shoulder === "avoid";
    const noPlace = !e.places.includes(place);
    const plan = loadPlan(e, place, r.shoulder);
    const repTxt = e.type === "cardio" ? String(plan.reps)
      : e.type === "time" ? (/초$/.test(String(plan.reps)) ? String(plan.reps) : `${plan.reps}초`)
        : `${plan.reps}회`;
    return `<button class="swap-item" data-pick="${e.id}" ${blocked ? "disabled" : ""}>
      <div class="swap-main">
        <div class="t">${e.name}
          ${isRec ? '<span class="badge cyan">추천</span>' : ""}
          ${e.shoulder === "safe" ? '<span class="badge lime">어깨 안전</span>' : e.shoulder === "care" ? `<span class="badge amber">${S.shoulder ? "강도↓" : "주의"}</span>` : ""}
          ${blocked ? '<span class="badge amber">보호 모드 제외</span>' : ""}
          ${noPlace ? '<span class="badge">장비 확인</span>' : ""}
        </div>
        <div class="m">${PART_LABEL[e.part]} · ${e.equip} · ${plan.sets}세트 × ${repTxt}${plan.weight > 0 ? " · " + plan.weight + "kg" : ""} · ${e.target} · 약 ${Math.round(exMinutes(e, plan.sets))}분</div>
        ${plan.note ? `<div class="m note-lite">${plan.note}</div>` : ""}
      </div>
      <span class="swap-go">${blocked ? "불가" : "교체"}</span>
    </button>`;
  }

  function renderSwap() {
    const r = S.routine;
    const it = r && r.items[SW.slot];
    const cur = it ? EXMAP[it.id] : null;
    if (!cur) { closeSwap(); return; }
    const rec = recommendFor(cur, r.place, 6);
    SW.recIds = new Set(rec.map(e => e.id));
    $("#swapTitle").textContent = "운동 교체";
    $("#swapBody").innerHTML = `
      <div class="swap-cur">
        <div class="sc-top"><span class="state">현재</span><b>${cur.name}</b></div>
        <div class="sc-meta">${PART_LABEL[cur.part]} · ${cur.equip} · ${it.sets}세트 × ${it.reps}${cur.type === "cardio" ? "분" : cur.type === "time" ? "" : "회"}${it.weight > 0 ? " · " + it.weight + "kg" : ""} · ${cur.target}</div>
      </div>
      <div class="sub-head">🎯 같은 부위 추천<span>${placeLabel(r.place)} · 어깨 보호 ${S.shoulder ? "ON" : "OFF"}</span></div>
      <div class="swap-list">${rec.length ? rec.map(e => swapRow(e, true)).join("") : '<div class="swap-empty">같은 부위 추천이 없습니다 — 아래에서 검색하세요.</div>'}</div>
      <div class="sub-head" style="margin-top:16px">🔍 전체 라이브러리 ${EX.length}종<span>루틴에 있는 종목은 제외</span></div>
      <div class="search-box"><span class="mag">🔍</span><input id="swapSearch" type="search" placeholder="운동 이름·부위 검색 (예: 레그컬, 코어)" autocomplete="off"></div>
      <div class="chips" id="swapParts">${[["all", "전체"], ...Object.entries(PART_LABEL)].map(([k, v]) => `<button class="chip ${SW.part === k ? "active" : ""}" data-swap-part="${k}">${v}</button>`).join("")}</div>
      <div class="swap-list" id="swapFullList"></div>`;
    const si = $("#swapSearch");
    if (si) si.value = SW.q;
    renderSwapFull();
  }

  function renderSwapFull() {
    const r = S.routine;
    const it = r && r.items[SW.slot];
    const cur = it ? EXMAP[it.id] : null;
    const box = $("#swapFullList");
    if (!box || !cur) return;
    const q = SW.q.trim().toLowerCase();
    const taken = swapExcludedIds();
    const list = EX.filter(e => {
      if (e.id === cur.id || taken.has(e.id)) return false;
      if (SW.part !== "all" && e.part !== SW.part) return false;
      if (!q) return true;
      return (e.name + " " + e.en + " " + PART_LABEL[e.part] + " " + e.target + " " + e.equip).toLowerCase().includes(q);
    }).filter(e => q || SW.part !== "all" || !SW.recIds.has(e.id));
    box.innerHTML = list.length ? list.map(e => swapRow(e, false)).join("")
      : '<div class="swap-empty">검색 결과가 없습니다.</div>';
  }

  function doSwap(id) {
    const r = S.routine;
    if (!r || SW.slot < 0 || !r.items[SW.slot]) { closeSwap(); return; }
    const ex = EXMAP[id];
    if (!ex) return;
    if (S.shoulder && ex.shoulder === "avoid") { toast("어깨 보호 모드에서는 이 동작을 넣지 않습니다."); return; }
    const prevId = r.items[SW.slot].id;
    if (prevId === id) { closeSwap(); return; }
    if (r.items.some((it, i) => i !== SW.slot && it.id === id)) {
      toast("이미 루틴에 있는 종목입니다. 다른 운동을 골라주세요.");
      return;
    }
    const fromPlayer = SW.from === "player" && P.active && !P.finished;
    r.items[SW.slot] = makeItem(ex, r.place, r.shoulder);
    S.prefs[prevId] = (S.prefs[prevId] || 0) - 1;
    S.prefs[id] = (S.prefs[id] || 0) + 1;
    save();
    closeSwap();
    renderRoutine();
    if (fromPlayer) {
      const next = mainStep(r.items[SW.slot], r.place);
      if (next) { P.ex[P.idx] = next; renderPlayer(); saveSession(); }
    }
    const it = r.items[SW.slot];
    toast(`${ex.name}로 교체 · ${it.sets}세트 × ${it.reps}${ex.type === "cardio" ? "분" : ex.type === "time" ? "" : "회"}`);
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
    $("#btnSwapClose").addEventListener("click", closeSwap);
    $("#swapModal").addEventListener("click", e => { if (e.target.id === "swapModal") closeSwap(); });
    $("#swapBody").addEventListener("click", e => {
      const pick = e.target.closest("[data-pick]");
      if (pick) { if (!pick.disabled) doSwap(pick.dataset.pick); return; }
      const partBtn = e.target.closest("[data-swap-part]");
      if (partBtn) {
        SW.part = partBtn.dataset.swapPart;
        $$("#swapParts [data-swap-part]").forEach(b => b.classList.toggle("active", b === partBtn));
        renderSwapFull();
      }
    });
    $("#swapBody").addEventListener("input", e => {
      if (e.target && e.target.id === "swapSearch") { SW.q = e.target.value; renderSwapFull(); }
    });
    $("#videoModal").addEventListener("click", e => { if (e.target.id === "videoModal") closeVideo(); });
    $("#btnAnimClose").addEventListener("click", closeAnimGuide);
    $("#animModal").addEventListener("click", e => { if (e.target.id === "animModal") closeAnimGuide(); });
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
        if (!$("#swapModal").classList.contains("hidden")) closeSwap();
        else if (!$("#animModal").classList.contains("hidden")) closeAnimGuide();
        else if (!$("#videoModal").classList.contains("hidden")) closeVideo();
        else if (!$("#inbodyModal").classList.contains("hidden")) $("#inbodyModal").classList.add("hidden");
      }
    });
  }

  /* ---------------- init ---------------- */
  function init() {
    const before = Object.keys(S.records).length;
    backfillRecords();
    if (Object.keys(S.records).length !== before) save();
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
