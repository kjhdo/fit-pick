/* FITPICK — 웜업·쿨다운 동작 가이드 애니메이션 (v2.0 3D 해부학 2컷 + v1.4 실루엣 폴백)
   모든 웜업·쿨다운 항목은 data.js 의 ANIM_MAP 으로 아래 키에 매핑된다.

   설계
   - 막대기(stroke)가 아니라 **면(fill)** 으로 그린 인체. 굵기가 변하는 캡슐과 관절 원을 겹쳐
     하나의 실루엣으로 만든다(같은 fill 이 겹치면 이음매가 보이지 않는다).
   - 가까운 쪽 팔다리(.f1 밝음) / 먼 쪽(.f2 어두움)으로 겹침과 원근을 읽게 한다.
   - 뼈대는 관절에서 중첩 <g> 로 나눈다: thigh(고관절) > shin(무릎) > foot,
     arm(어깨) > fore(팔꿈치) > hand. transform-origin 은 anims.js 가 관절 좌표로 직접 박고,
     animation 이름·길이만 styles.css 가 준다 → 좌표와 CSS 가 어긋날 수 없다.
   - 타깃 근육은 라임 면(.tgt) + 글로우, 도구는 어두운 슬레이트(.eqf/.eqe).
   - 지면 y=142, viewBox 240×160, 선 사람 키 약 120px.

   키를 추가하면 data.js ANIM_MAP · styles.css · work/check_data.js 검사가 함께 본다. */

const ANIM_META = {
  "walk": { label: "걷기", parts: "심박 올리기 · 하체 전반" },
  "a-skip": { label: "A스킵", parts: "고관절 굴곡 · 러닝 준비" },
  "cat-cow": { label: "고양이–소", parts: "흉추 · 척추 가동" },
  "foam-roller": { label: "폼롤러 흉추 펴기", parts: "흉추 신전 · 가슴 열기" },
  "doorway": { label: "도어웨이 가슴", parts: "소흉근 · 전면 삼각근" },
  "band-er": { label: "밴드 외회전", parts: "회전근개 · 견갑 안정" },
  "band-pull-apart": { label: "밴드 풀어파트", parts: "후면 삼각 · 승모 중부" },
  "wall-slide": { label: "월 슬라이드", parts: "전거근 · 견갑 상방 회전" },
  "shoulder-circle": { label: "어깨 원 그리기", parts: "견갑 · 어깨 관절 가동" },
  "thread-needle": { label: "쓰레드 니들", parts: "흉추 회전 · 견갑 사이" },
  "thoracic-rotation": { label: "흉추 회전", parts: "흉추 회전 가동" },
  "hip-hinge": { label: "힙힌지", parts: "둔근 · 햄스트링 패턴" },
  "squat": { label: "맨몸 스쿼트", parts: "대퇴사두 · 둔근" },
  "leg-swing": { label: "레그 스윙", parts: "고관절 · 햄스트링" },
  "lunge": { label: "런지", parts: "둔근 · 대퇴사두" },
  "side-lunge": { label: "사이드 런지", parts: "내전근 · 둔근 중부" },
  "calf-raise": { label: "카프 레이즈", parts: "비복근 · 아킬레스" },
  "calf-stretch": { label: "종아리 스트레칭", parts: "비복근 · 아킬레스건" },
  "glute-bridge": { label: "글루트 브리지", parts: "대둔근 · 후면 사슬" },
  "quad-stretch": { label: "대퇴사두 스트레칭", parts: "대퇴 직근 · 힙플렉서" },
  "hamstring-stretch": { label: "햄스트링 스트레칭", parts: "햄스트링 · 둔근" },
  "figure4": { label: "둔근(4자) 스트레칭", parts: "둔근 · 이상근" },
  "lat-stretch": { label: "광배 스트레칭", parts: "광배근 · 흉추" },
  "neck-trap": { label: "목·승모 이완", parts: "상부 승모 · 경추 측면" },
  "crossbody": { label: "크로스바디 어깨", parts: "후면 삼각 · 견갑 후면" },
  "breathing": { label: "호흡 정리", parts: "흉곽 · 횡격막" },
  "pushup": { label: "푸시업", parts: "대흉근 · 삼두" }
};

/* ============================================================
   3D 해부학 2컷 이미지 (v2.0)
   - assets/poses/{자산}-1.webp(시작 자세) · {자산}-2.webp(피크 자세)
   - 웜업·쿨다운 27종은 anim 키를 그대로, 본 운동 39종은 "ex:" + 운동 id 를 키로 쓴다.
   - 동작이 사실상 같은 본 운동은 웜업 자산을 그대로 재사용한다(맨몸 스쿼트→squat 등).
   - 아래 SVG 실루엣은 이미지가 없을 때의 폴백으로 남긴다.
   ============================================================ */
const POSE_ASSET = {
  /* ── 웜업·쿨다운 27종 ── */
  "walk": "walk", "a-skip": "a-skip", "cat-cow": "cat-cow", "foam-roller": "foam-roller",
  "doorway": "doorway", "band-er": "band-er", "band-pull-apart": "band-pull-apart",
  "wall-slide": "wall-slide", "shoulder-circle": "shoulder-circle", "thread-needle": "thread-needle",
  "thoracic-rotation": "thoracic-rotation", "hip-hinge": "hip-hinge", "squat": "squat",
  "leg-swing": "leg-swing", "lunge": "lunge", "side-lunge": "side-lunge", "calf-raise": "calf-raise",
  "calf-stretch": "calf-stretch", "glute-bridge": "glute-bridge", "quad-stretch": "quad-stretch",
  "hamstring-stretch": "hamstring-stretch", "figure4": "figure4", "lat-stretch": "lat-stretch",
  "neck-trap": "neck-trap", "crossbody": "crossbody", "breathing": "breathing", "pushup": "pushup",

  /* ── 본 운동 39종 ── */
  "ex:leg-press": "ex-leg-press", "ex:hack-squat": "ex-hack-squat", "ex:squat": "ex-squat",
  "ex:bodyweight-squat": "squat", "ex:rdl": "ex-rdl", "ex:leg-curl": "ex-leg-curl",
  "ex:leg-extension": "ex-leg-extension", "ex:lunge": "ex-lunge", "ex:bulgarian": "ex-bulgarian",
  "ex:hip-thrust": "ex-hip-thrust", "ex:glute-bridge": "glute-bridge", "ex:calf-raise": "calf-raise",
  "ex:hip-hinge": "hip-hinge", "ex:seated-row": "ex-seated-row", "ex:lat-pulldown": "ex-lat-pulldown",
  "ex:db-row": "ex-db-row", "ex:inverted-row": "ex-inverted-row", "ex:pull-up": "ex-pull-up",
  "ex:face-pull": "ex-face-pull", "ex:shrug": "ex-shrug", "ex:band-pull-apart": "band-pull-apart",
  "ex:band-er": "band-er", "ex:plank": "ex-plank", "ex:side-plank": "ex-side-plank",
  "ex:deadbug": "ex-deadbug", "ex:bird-dog": "ex-bird-dog", "ex:hanging-knee": "ex-hanging-knee",
  "ex:cable-crunch": "ex-cable-crunch", "ex:superman": "ex-superman", "ex:pushup": "pushup",
  "ex:chest-press": "ex-chest-press", "ex:floor-press": "ex-floor-press", "ex:incline-walk": "ex-incline-walk",
  "ex:running": "ex-running", "ex:cycle": "ex-cycle", "ex:rower": "ex-rower",
  "ex:wall-slide": "wall-slide", "ex:thread-needle": "thread-needle", "ex:pec-stretch": "doorway"
};

/* 이미지 두 장의 경로. 매핑이 없으면 null → 화면은 SVG 실루엣으로 폴백한다. */
function poseFrames(key) {
  const a = POSE_ASSET[key];
  return a ? [`assets/poses/${a}-1.webp`, `assets/poses/${a}-2.webp`] : null;
}

/* ============================================================
   그리기 도구
   ============================================================ */
const rd = v => Math.round(v * 10) / 10;
const pt = p => `${rd(p[0])} ${rd(p[1])}`;
const org = p => `${rd(p[0])}px ${rd(p[1])}px`;
const add = (p, dx, dy) => [p[0] + dx, p[1] + dy];
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/* 굵기가 변하는 캡슐(사지 한 마디) */
function cap(a, b, ra, rb, cls = "f1") {
  const [x1, y1] = a, [x2, y2] = b;
  let dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  if (L < 0.01) { dx = 0; dy = -1; L = 1; }
  const nx = -dy / L, ny = dx / L;
  const A = [x1 + nx * ra, y1 + ny * ra], B = [x2 + nx * rb, y2 + ny * rb];
  const C = [x2 - nx * rb, y2 - ny * rb], D = [x1 - nx * ra, y1 - ny * ra];
  return `<path class="${cls}" d="M${pt(A)}L${pt(B)}A${rd(rb)} ${rd(rb)} 0 0 0 ${pt(C)}L${pt(D)}A${rd(ra)} ${rd(ra)} 0 0 0 ${pt(A)}Z"/>`;
}
const disc = (p, r, cls = "f1") => `<circle class="${cls}" cx="${rd(p[0])}" cy="${rd(p[1])}" r="${rd(r)}"/>`;
const foot = (a, dir = 1, cls = "f1", up = 0) =>
  cap([a[0] - 2.4 * dir, a[1] + 2.6], [a[0] + 9.5 * dir, a[1] + 3.6 - up], 4.3, 3.4, cls === "f1" ? "fl" : cls);
const hand = (w, cls = "f1") => disc(add(w, 0, 2.6), 3.9, cls === "f1" ? "fl" : cls);
const G = (cls, o, body) => `<g class="${cls}"${o ? ` style="transform-origin:${org(o)}"` : ""}>${body}</g>`;

/* 사지 그룹 ---------------------------------------------------- */
const leg = (hip, knee, ankle, dir, c0, ids, extra = "", tgt = "") => {
  const c = c0 === "f1" ? "fl" : c0;
  return `<g class="${ids[0]}" style="transform-origin:${org(hip)}">
    ${cap(hip, knee, 8.6, 6.5, c)}${disc(knee, 6.5, c)}${tgt}
    <g class="${ids[1]}" style="transform-origin:${org(knee)}">
      ${cap(knee, ankle, 6.4, 4.5, c)}${disc(ankle, 4.6, c)}
      <g class="${ids[0].replace("thigh", "ft")}" style="transform-origin:${org(ankle)}">${foot(ankle, dir, c)}</g>${extra}
    </g>
  </g>`;
};
const arm = (sh, el, wr, c0, ids, extra = "", tgt = "") => {
  const c = c0 === "f1" ? "fl" : c0;
  return `<g class="${ids[0]}" style="transform-origin:${org(sh)}">
    ${cap(sh, el, 5.8, 4.7, c)}${disc(el, 4.8, c)}${tgt ? `<g class="armTgt">${tgt}</g>` : ""}
    <g class="${ids[1]}" style="transform-origin:${org(el)}">
      ${cap(el, wr, 4.7, 3.6, c)}${hand(wr, c)}${extra}
    </g>
  </g>`;
};

/* 몸통 실루엣 -------------------------------------------------- */
function body(o) {
  const sh = o.sh, hip = o.hip, head = o.head, hr = o.headR || 9.6;
  const headBits = `${cap(head, sh, hr * 0.5, 6.4)}${disc(head, hr, "hd")}`;
  const headMarkup = o.headPivot
    ? `<g class="head" style="transform-origin:${org(o.headPivot)}">${headBits}</g>`
    : headBits;
  const wa = o.waist || mid(sh, hip);
  const cw = o.chestW || 9.8, ww = o.waistW || 8.6, pw = o.pelvisW || 10, sw = o.shoulderW || 7.4;
  return `
    ${cap([sh[0] - sw, sh[1]], [sh[0] + sw, sh[1]], 8.4, 8.4)}
    ${cap(add(sh, 0, 1), wa, cw, ww)}
    ${cap(wa, hip, ww, pw)}
    ${cap([hip[0] - 6, hip[1]], [hip[0] + 6, hip[1]], 8.6, 8.6)}
    ${headMarkup}`;
}

/* 완성된 사람: 먼팔 → 먼다리 → 몸통(+가까운팔) → 가까운다리 순서로 겹친다.
   o = {hip, knee, ankle, sh, el, wr, head, dir, far:{...}, chestW/waistW/pelvisW,
        chestTgt, thighTgt, legExtra} */
function figure(o) {
  const dir = o.dir === -1 ? -1 : 1;
  const far = Object.assign({
    hip: add(o.hip, -3.5, 1), knee: add(o.knee, -3.5, 1), ankle: add(o.ankle, -3.5, 1),
    sh: add(o.sh, -3.5, 0), el: add(o.el, -3.5, 0), wr: add(o.wr, -3.5, 0)
  }, o.far || {});
  const hipC = o.hipC || mid(o.hip, far.hip);
  const trunkTgt = o.chestTgt ? `<g class="chestTgt">${o.chestTgt}</g>` : "";
  return G("fig", null, `
    ${leg(far.hip, far.knee, far.ankle, dir, "f2", ["thighA", "shinA"], "", o.thighTgtFar || "")}
    ${G("trunk", hipC, `
      ${arm(far.sh, far.el, far.wr, "f2", ["armA", "foreA"], "", o.armTgtFar || "")}
      ${body({ sh: o.sh, hip: hipC, head: o.head, headR: o.headR, chestW: o.chestW, waistW: o.waistW, pelvisW: o.pelvisW, shoulderW: o.shoulderW, headPivot: o.headPivot })}
      ${trunkTgt}
      ${arm(o.sh, o.el, o.wr, "f1", ["armB", "foreB"], o.foreExtra || "", o.armTgt || "")}
    `)}
    ${leg(o.hip, o.knee, o.ankle, dir, "f1", ["thighB", "shinB"], o.legExtra || "", o.thighTgt || "")}
  `);
}

/* 도구 --------------------------------------------------------- */
const ground = (x1 = 24, x2 = 216) => `<path class="floor" d="M${x1} 142 H${x2}"/>`;
const mat = (x = 24, w = 192) => `<path class="eqf" d="M${x} 140 H${x + w} V150 H${x} Z"/>`;
const doorFrame = () => `
  <path class="eqe" d="M24 16 H60 V142 H24 Z"/>
  <path class="eqf" d="M48 16 H58 V142 H48 Z"/>
  <path class="eqf" d="M58 16 H100 V30 H58 Z"/>
  <path class="eqe" d="M58 28 H100 V34 H58 Z"/>`;
const wall = (x = 30, w = 12) => `
  <path class="eqe" d="M${x - 7} 14 H${x + w} V142 H${x - 7} Z"/>
  <path class="eqf" d="M${x} 18 H${x + w - 2} V140 H${x} Z"/>`;
const roller = (p, r = 11) => `
  <circle class="eqe" cx="${p[0]}" cy="${p[1]}" r="${r}"/>
  <circle class="eqf" cx="${p[0]}" cy="${p[1]}" r="${r - 4.5}"/>`;
const band = (a, b, sag = 6) => {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag];
  return `<path class="eqb" d="M${pt(a)}Q${pt(m)} ${pt(b)}"/>`;
};
const bench = (x1, x2, top) => `
  <path class="eqf" d="M${x1} ${top} H${x2} V${top + 6} H${x1} Z"/>
  <path class="eqe" d="M${x1 + 6} ${top + 6} H${x1 + 12} V142 H${x1 + 6} Z"/>
  <path class="eqe" d="M${x2 - 12} ${top + 6} H${x2 - 6} V142 H${x2 - 12} Z"/>`;
const arc = d => `<path class="ghost" d="${d}"/>`;

const animFrame = (key, inner) =>
  `<svg class="anim-svg a-${key}" viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${(ANIM_META[key] || {}).label || key} 동작 가이드">${inner}</svg>`;

/* ============================================================
   동작별 그림 — 모두 지면 y=142, 키(viewBox 240×160)
   ============================================================ */
const ANIM_SVG = {
  /* 1. 걷기 — 트레드밀, 팔·다리 교대 */
  "walk": animFrame("walk", `
    ${ground(20, 220)}
    <g class="belt">
      <path class="eqf" d="M38 136 H202 V148 Q202 152 198 152 H42 Q38 152 38 148 Z"/>
      <path class="eqe" d="M38 142 H202"/>
    </g>
    ${figure({
      hip: [122, 88], sh: [120, 50], head: [117, 28], dir: 1,
      knee: [136, 108], ankle: [143, 132],
      el: [112, 72], wr: [103, 90],
      far: { hip: [115, 88], knee: [104, 110], ankle: [97, 132], sh: [116, 51], el: [126, 71], wr: [134, 87] },
      chestW: 9.6, waistW: 8.2, pelvisW: 9.6, shoulderW: 6.6,
      thighTgt: `<path class="tgt" d="M126 92 q9 5 8 16 q-11 0 -13 -11 Z"/>`
    })}`),

  /* 2. A스킵 — 무릎 높이 들고 반대 팔 앞으로 */
  "a-skip": animFrame("a-skip", `
    ${ground(20, 220)}
    ${figure({
      hip: [120, 88], sh: [118, 50], head: [115, 28], dir: 1,
      knee: [146, 84], ankle: [136, 106],
      el: [110, 72], wr: [104, 90],
      far: { hip: [114, 88], knee: [112, 112], ankle: [110, 134], sh: [115, 51], el: [128, 66], wr: [139, 53] },
      chestW: 9.6, waistW: 8.2, pelvisW: 9.6, shoulderW: 6.6,
      thighTgt: `<path class="tgt" d="M124 90 q12 -1 18 0 q-1 9 -8 9 q-9 0 -12 -7 Z"/>`
    })}
    ${arc("M98 100 Q96 116 106 128")}`),

  /* 3. 고양이–소 — 네발 자세, 척추 굴곡·신전 */
  "cat-cow": animFrame("cat-cow", `
    ${mat(16, 208)}
    ${G("far", null, `
      ${cap([64, 130], [70, 110], 5, 4.4, "f2")}${hand([64, 130], "f2")}
      ${cap([170, 132], [158, 116], 5.6, 6.6, "f2")}${cap([158, 116], [166, 130], 5.6, 4.2, "f2")}
      ${foot([166, 130], -1, "f2")}
    `)}
    ${G("pelvis", [154, 108], `
      ${cap([154, 108], [168, 122], 7.6, 6, "f1")}
      ${G("spine", [154, 108], `
        <path class="tgt" d="M152 101 q-30 -7 -58 1 q3 8 7 8 q24 -6 51 -1 Z"/>
        ${cap([154, 108], [120, 104], 7, 7.4, "f1")}
        ${G("chest", [120, 104], `
          ${cap([120, 104], [86, 104], 7.8, 6.8, "f1")}${disc([86, 104], 6.8, "f1")}
          ${G("head", [86, 104], `
            ${cap([86, 104], [74, 102], 5.2, 5.4, "f1")}${disc([67, 100], 8.8, "hd")}
          `)}
          ${G("armB", [84, 108], `
            ${cap([84, 108], [68, 122], 5, 4.4, "fl")}
            <g class="foreB">${cap([68, 122], [62, 130], 4.4, 3.6, "fl")}${hand([61, 132], "fl")}</g>
          `)}
        `)}
      `)}
    `)}
    ${arc("M102 68 Q124 54 148 68")}`),

  /* 4. 폼롤러 흉추 펴기 — 등 아래 원통, 머리·가슴이 뒤로 열린다 */
  "foam-roller": animFrame("foam-roller", `
    ${mat(16, 208)}
    ${roller([118, 131], 10)}
    ${G("legFar", [160, 122], `
      ${cap([160, 122], [182, 106], 7, 5.6, "f2")}
      <g class="shinA">${cap([182, 106], [176, 128], 5.6, 4.2, "f2")}${foot([176, 128], -1, "f2")}</g>
    `)}
    ${G("trunk", [150, 118], `
      ${cap([150, 118], [122, 114], 8.4, 7.8, "f1")}
      ${G("upper", [122, 116], `
        ${cap([122, 116], [102, 110], 7.8, 7.2, "f1")}
        <path class="tgt" d="M126 110 q-11 -8 -24 -2 q9 11 26 10 Z"/>
        ${G("head", [100, 108], `
          ${cap([100, 108], [90, 104], 4.6, 4.8, "f1")}${disc([84, 101], 8.4, "hd")}
        `)}
        ${G("armA", [96, 108], `
          ${cap([96, 108], [84, 96], 4.8, 4.2, "f2")}
          <g class="foreA">${cap([84, 96], [72, 92], 4.2, 3.4, "f2")}${hand([70, 91], "f2")}</g>
        `)}
        ${G("armB", [102, 112], `
          ${cap([102, 112], [90, 100], 5, 4.2, "fl")}
          <g class="foreB">${cap([90, 100], [78, 96], 4.2, 3.4, "fl")}${hand([76, 95], "fl")}</g>
        `)}
      `)}
    `)}
    ${G("legNear", [156, 122], `
      ${cap([156, 122], [178, 104], 7.4, 5.8, "fl")}
      <g class="shinB">${cap([178, 104], [172, 128], 5.8, 4.2, "fl")}${foot([172, 128], -1, "fl")}</g>
    `)}
    ${arc("M78 100 Q68 110 78 120")}`),

  /* 5. 도어웨이 가슴 */
  "doorway": animFrame("doorway", `
    ${ground(20, 220)}
    ${doorFrame()}
    ${figure({
      hip: [116, 100], sh: [108, 60], head: [106, 38], dir: -1,
      knee: [108, 120], ankle: [102, 136],
      el: [64, 60], wr: [62, 38],
      far: { hip: [120, 100], knee: [122, 120], ankle: [118, 136], sh: [108, 61], el: [110, 82], wr: [112, 100] },
      chestW: 10.4, waistW: 8.8, pelvisW: 10, shoulderW: 7,
      chestTgt: `<path class="tgt" d="M104 56 q-14 1 -20 10 q11 8 22 5 Z"/>`
    })}
    ${arc("M76 78 Q68 92 76 104")}`),

  /* 6. 밴드 외회전 — 팔꿈치를 옆구리에 고정, 전완이 바깥으로 */
  "band-er": animFrame("band-er", `
    ${ground(20, 220)}
    <path class="eqe" d="M38 76 h12 v10 h-12 Z"/>
    <path class="eqf" d="M40 80 h8 v52 h-8 Z"/>
    <g class="bandMove" style="transform-origin:48px 84px">${band([48, 84], [106, 80], 7)}</g>
    ${figure({
      hip: [122, 90], sh: [124, 52], head: [126, 32], dir: 1,
      knee: [118, 114], ankle: [116, 134],
      el: [138, 74], wr: [108, 80],
      far: { hip: [116, 90], knee: [112, 114], ankle: [110, 134], sh: [118, 53], el: [116, 76], wr: [118, 94] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7.2,
      armTgt: `<path class="tgt" d="M132 60 q-9 3 -8 12 q9 2 12 -8 Z"/>`
    })}
    ${arc("M106 78 Q103 71 109 64")}`),

  /* 7. 밴드 풀어파트 */
  "band-pull-apart": animFrame("band-pull-apart", `
    ${ground(20, 220)}
    <g class="bandGrp">${band([82, 64], [158, 64], 6)}</g>
    ${figure({
      hip: [120, 90], sh: [120, 52], head: [120, 32], dir: 1,
      knee: [112, 114], ankle: [110, 134],
      el: [100, 60], wr: [82, 64],
      far: { hip: [128, 90], knee: [130, 114], ankle: [132, 134], sh: [120, 53], el: [140, 60], wr: [158, 64] },
      chestW: 10.4, waistW: 8.8, pelvisW: 10, shoulderW: 7.4,
      chestTgt: `<path class="tgt" d="M104 46 q16 -6 32 0 q-9 8 -16 8 q-7 0 -16 -8 Z"/>`
    })}
    ${arc("M66 48 Q56 58 62 70")}${arc("M176 48 Q186 58 180 70")}`),

  /* 8. 월 슬라이드 — 등 대고 팔을 W→Y */
  "wall-slide": animFrame("wall-slide", `
    ${ground(20, 220)}
    ${wall(46, 10)}
    ${figure({
      hip: [80, 92], sh: [78, 54], head: [80, 34], dir: 1,
      knee: [76, 116], ankle: [74, 136],
      el: [64, 64], wr: [66, 46],
      far: { hip: [84, 92], knee: [86, 116], ankle: [88, 136], sh: [78, 55], el: [72, 70], wr: [74, 52] },
      chestW: 9.8, waistW: 8.6, pelvisW: 9.8, shoulderW: 6.8,
      armTgt: `<path class="tgt" d="M70 56 q-7 -1 -10 5 q5 6 11 4 Z"/>`
    })}
    ${arc("M56 60 Q48 42 62 32")}`),

  /* 9. 어깨 원 그리기 */
  "shoulder-circle": animFrame("shoulder-circle", `
    ${ground(20, 220)}
    <ellipse class="ghost ring" cx="104" cy="76" rx="27" ry="25"/>
    <ellipse class="ghost ring" cx="138" cy="76" rx="27" ry="25"/>
    ${figure({
      hip: [120, 90], sh: [120, 52], head: [120, 32], dir: 1,
      knee: [112, 114], ankle: [110, 134],
      el: [106, 74], wr: [104, 94],
      far: { hip: [128, 90], knee: [132, 114], ankle: [134, 134], sh: [120, 53], el: [136, 74], wr: [138, 94] },
      chestW: 10.4, waistW: 8.8, pelvisW: 10, shoulderW: 7.4,
      chestTgt: `<path class="tgt" d="M108 44 q12 -7 24 0 q-8 7 -12 7 q-4 0 -12 -7 Z"/>`
    })}`),

  /* 10. 쓰레드 니들 */
  "thread-needle": animFrame("thread-needle", `
    ${mat(16, 208)}
    ${cap([174, 132], [162, 116], 5.6, 6.6, "f2")}${cap([162, 116], [170, 130], 5.6, 4.2, "f2")}
    ${foot([170, 130], -1, "f2")}
    ${G("pelvis", [160, 110], `
      ${cap([160, 110], [172, 124], 7.6, 6, "f1")}
      ${G("spine", [160, 110], `
        <path class="tgt" d="M158 103 q-28 -7 -54 2 q3 9 8 8 q22 -7 46 -2 Z"/>
        ${cap([160, 110], [124, 108], 7, 7.4, "f1")}
        ${G("chest", [124, 108], `
          ${cap([124, 108], [96, 112], 7.8, 7, "f1")}
          ${G("head", [96, 112], `
            ${cap([96, 112], [88, 112], 4.8, 5, "f1")}${disc([82, 118], 8.2, "hd")}
          `)}
          ${G("reach", [104, 116], `
            ${cap([104, 116], [118, 128], 5, 4.4, "fl")}
            <g class="foreB" style="transform-origin:${org([118, 128])}">${cap([118, 128], [98, 130], 4.4, 3.6, "fl")}${hand([96, 131], "fl")}</g>
            <path class="tgt" d="M112 102 q11 7 6 17 q-11 -1 -13 -13 Z"/>
          `)}
        `)}
      `)}
    `)}
    ${G("supportArm", null, `
      ${cap([96, 112], [90, 124], 5, 4.4, "f2")}
      <g class="foreA">${cap([90, 124], [94, 133], 4.4, 3.6, "f2")}${hand([95, 134], "f2")}</g>
    `)}
    ${arc("M86 122 Q108 134 128 126")}`),

  /* 11. 흉추 회전 — 앉아서 손을 머리 뒤로, 상체 비틀기 */
  "thoracic-rotation": animFrame("thoracic-rotation", `
    ${mat(16, 208)}
    ${cap([150, 124], [178, 118], 7, 5.8, "f2")}${cap([178, 118], [184, 132], 5.8, 4.2, "f2")}
    ${foot([184, 132], -1, "f2")}
    ${G("trunk", [112, 124], `
      ${G("twist", [112, 124], `
        ${cap([112, 124], [112, 102], 10, 9.4, "f1")}
        ${cap([112, 102], [112, 80], 9.4, 8.6, "f1")}
        ${cap([101, 84], [123, 84], 7, 7, "f1")}
        ${cap([112, 80], [114, 70], 4.8, 5.4, "f1")}${disc([115, 61], 8.6, "hd")}
        ${G("armA", [102, 86], `
          ${cap([102, 86], [88, 74], 5, 4.4, "f2")}
          <g class="foreA">${cap([88, 74], [104, 66], 4.4, 3.6, "f2")}${hand([106, 65], "f2")}</g>
        `)}
        ${G("armB", [122, 86], `
          ${cap([122, 86], [140, 76], 5.2, 4.4, "fl")}
          <g class="foreB">${cap([140, 76], [124, 66], 4.4, 3.6, "fl")}${hand([122, 64], "fl")}</g>
          <path class="tgt" d="M104 90 q14 -5 21 4 q-12 7 -21 2 Z"/>
        `)}
      `)}
    `)}
    <g class="legsSeated">
      ${cap([116, 126], [146, 112], 8, 6.2, "fl")}
      ${G("shinB", [146, 112], `${cap([146, 112], [150, 130], 6.2, 4.4, "fl")}${foot([150, 130], -1, "fl")}`)}
    </g>
    ${arc("M82 66 Q76 84 88 98")}`),

  /* 12. 힙힌지 */
  "hip-hinge": animFrame("hip-hinge", `
    ${ground(20, 220)}
    ${figure({
      hip: [122, 88], sh: [120, 50], head: [119, 29], dir: 1,
      knee: [118, 112], ankle: [116, 134],
      el: [118, 72], wr: [116, 90],
      far: { hip: [116, 88], knee: [113, 112], ankle: [111, 134], sh: [118, 51], el: [121, 72], wr: [120, 90] },
      chestW: 9.8, waistW: 8.4, pelvisW: 9.8, shoulderW: 6.8,
      thighTgt: `<path class="tgt" d="M124 94 q10 4 10 14 q-11 2 -14 -8 Z"/>`,
      chestTgt: `<path class="tgt" d="M126 86 q12 -1 14 -10 q-15 -2 -18 7 Z"/>`
    })}
    ${arc("M156 74 Q166 58 156 44")}`),

  /* 13. 맨몸 스쿼트 — 엉덩이를 뒤·아래로, 무릎 앞으로, 발은 지면 고정 */
  "squat": animFrame("squat", `
    ${ground(20, 220)}
    ${figure({
      hip: [120, 88], sh: [120, 50], head: [120, 30], dir: 1,
      knee: [118, 112], ankle: [116, 134],
      el: [110, 72], wr: [106, 90],
      far: { hip: [116, 88], knee: [114, 112], ankle: [112, 134], sh: [118, 51], el: [108, 72], wr: [104, 90] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7,
      thighTgt: `<path class="tgt" d="M124 92 q10 6 6 18 q-12 0 -13 -12 Z"/>`
    })}
    ${arc("M158 70 Q168 84 158 96")}`),

  /* 14. 레그 스윙 — 벽 잡고 한 다리 앞뒤로 */
  "leg-swing": animFrame("leg-swing", `
    ${ground(20, 220)}
    ${wall(28, 10)}
    ${G("swing", [112, 92], `
      ${cap([112, 92], [134, 110], 8.4, 6.3, "f2")}${disc([134, 110], 6.3, "f2")}
      <path class="tgt" d="M118 98 q10 4 14 12 q-9 6 -17 -2 Z"/>
      <g class="shinS">${cap([134, 110], [144, 132], 6.3, 4.5, "f2")}${foot([144, 132], 1, "f2")}</g>
    `)}
    ${figure({
      hip: [112, 92], sh: [110, 54], head: [111, 34], dir: 1,
      knee: [112, 116], ankle: [111, 136],
      el: [90, 66], wr: [70, 62],
      far: { hip: [108, 92], knee: [108, 116], ankle: [107, 136], sh: [110, 55], el: [108, 76], wr: [106, 94] },
      chestW: 9.8, waistW: 8.6, pelvisW: 9.8, shoulderW: 6.8
    })}
    ${arc("M156 118 Q164 134 152 140")}`),

  /* 15. 런지 */
  "lunge": animFrame("lunge", `
    ${ground(20, 220)}
    ${figure({
      hip: [120, 88], sh: [120, 50], head: [120, 30], dir: 1,
      knee: [140, 110], ankle: [144, 132],
      el: [120, 72], wr: [120, 90],
      far: { hip: [120, 88], knee: [98, 112], ankle: [82, 130], sh: [118, 51], el: [116, 72], wr: [116, 90] },
      chestW: 9.8, waistW: 8.4, pelvisW: 9.8, shoulderW: 6.8,
      thighTgt: `<path class="tgt" d="M124 90 q12 6 10 16 q-12 0 -14 -10 Z"/>`
    })}
    ${arc("M166 112 Q172 126 162 136")}`),

  /* 16. 사이드 런지 */
  "side-lunge": animFrame("side-lunge", `
    ${ground(20, 220)}
    ${figure({
      hip: [122, 90], sh: [122, 52], head: [122, 32], dir: 1,
      knee: [150, 104], ankle: [148, 132],
      el: [146, 66], wr: [158, 74],
      far: { hip: [112, 90], knee: [92, 106], ankle: [86, 132], sh: [112, 53], el: [100, 68], wr: [88, 76] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7.4,
      thighTgt: `<path class="tgt" d="M112 96 q6 10 -2 18 q-10 -6 -8 -18 Z"/>`
    })}
    ${arc("M106 104 Q96 116 102 128")}`),

  /* 17. 카프 레이즈 — 발끝으로 상승, 종아리 수축 */
  "calf-raise": animFrame("calf-raise", `
    ${ground(20, 220)}
    <path class="eqf" d="M96 137 H182 V142 H96 Z"/>
    ${figure({
      hip: [122, 86], sh: [122, 48], head: [122, 28], dir: 1,
      knee: [120, 110], ankle: [120, 132],
      el: [114, 70], wr: [112, 88],
      far: { hip: [116, 86], knee: [113, 110], ankle: [112, 132], sh: [120, 49], el: [112, 70], wr: [110, 88] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7,
      legExtra: `<path class="tgt" d="M114 108 q7 3 7 15 q-8 1 -9 -7 Z"/>`
    })}
    <path class="ghost" d="M192 126 L192 108"/>`),

  /* 17-b. 종아리 스트레칭 */
  "calf-stretch": animFrame("calf-stretch", `
    ${ground(20, 220)}
    ${wall(28, 10)}
    ${figure({
      hip: [110, 92], sh: [100, 54], head: [95, 34], dir: -1,
      knee: [110, 114], ankle: [108, 134],
      el: [78, 60], wr: [62, 58],
      far: { hip: [118, 92], knee: [136, 112], ankle: [152, 132], sh: [100, 55], el: [82, 62], wr: [68, 60] },
      chestW: 9.6, waistW: 8.4, pelvisW: 9.6, shoulderW: 6.6
    })}
    <path class="tgt" d="M136 116 q9 2 9 13 q-9 2 -12 -6 Z"/>
    ${arc("M136 124 Q124 128 118 134")}`),

  /* 18. 글루트 브리지 — 어깨는 바닥, 골반을 들어 몸통·허벅지가 한 선 */
  "glute-bridge": animFrame("glute-bridge", `
    ${mat(16, 208)}
    ${G("legFar", [160, 134], `
      ${cap([140, 112], [162, 108], 6.6, 5.4, "f2")}
      <g class="shinA">${cap([162, 108], [158, 134], 5.4, 4.2, "f2")}${foot([158, 134], 1, "f2")}</g>
    `)}
    ${G("hips", [94, 130], `
      ${cap([140, 112], [116, 122], 8.6, 8.2, "f1")}
      ${cap([116, 122], [96, 130], 8.2, 6.6, "f1")}
      ${cap([96, 130], [80, 132], 6.2, 5.4, "f1")}${disc([72, 133], 8.2, "hd")}
      <path class="tgt" d="M132 106 q14 0 16 10 q-14 5 -22 -4 Z"/>
      ${G("armA", [98, 132], `
        ${cap([98, 132], [116, 137], 4.6, 4, "f2")}
        <g class="foreA">${cap([116, 137], [134, 138], 4, 3.2, "f2")}</g>
      `)}
      ${G("armB", [100, 136], `
        ${cap([100, 136], [118, 140], 4.8, 4, "fl")}
        <g class="foreB">${cap([118, 140], [136, 141], 4, 3.2, "fl")}</g>
      `)}
    `)}
    ${G("legsNear", [162, 134], `
      ${cap([140, 112], [164, 106], 7.2, 5.8, "fl")}
      <g class="shinB">${cap([164, 106], [162, 134], 5.8, 4.2, "fl")}${foot([162, 134], 1, "fl")}</g>
    `)}
    <path class="ghost" d="M150 96 L150 108"/>`),

  /* 19. 대퇴사두 스트레칭 */
  "quad-stretch": animFrame("quad-stretch", `
    ${ground(20, 220)}
    ${G("thighQ", [124, 88], `
      ${cap([124, 88], [124, 112], 8.6, 6.5, "f1")}
      ${G("shinQ", [124, 112], `
        ${cap([124, 112], [146, 100], 6.4, 4.6, "f1")}${disc([124, 112], 6.5, "f1")}
        ${foot([146, 100], 1, "f1", 1)}
      `)}
    `)}
    ${figure({
      hip: [118, 88], sh: [122, 50], head: [123, 30], dir: 1,
      knee: [116, 112], ankle: [114, 134],
      el: [136, 72], wr: [146, 92],
      far: { hip: [114, 88], knee: [110, 112], ankle: [108, 134], sh: [120, 51], el: [110, 72], wr: [108, 90] },
      chestW: 10, waistW: 8.6, pelvisW: 10, shoulderW: 6.8,
      thighTgt: `<path class="tgt" d="M118 98 q11 1 13 11 q-12 2 -17 -7 Z"/>`
    })}
    ${arc("M158 110 Q166 104 160 96")}`),

  /* 20. 햄스트링 스트레칭 */
  "hamstring-stretch": animFrame("hamstring-stretch", `
    ${ground(20, 220)}
    ${bench(150, 214, 108)}
    ${G("legFar", [96, 92], `
      ${cap([96, 92], [92, 114], 8, 6.2, "f2")}
      <g class="shinA">${cap([92, 114], [90, 134], 6.2, 4.5, "f2")}${foot([90, 134], 1, "f2")}</g>
    `)}
    ${cap([100, 92], [152, 106], 7, 5.2, "f2")}${foot([152, 106], 1, "f2")}
    ${figure({
      hip: [96, 92], sh: [94, 54], head: [96, 34], dir: 1,
      knee: [96, 114], ankle: [94, 134],
      el: [104, 74], wr: [120, 88],
      far: { hip: [100, 92], knee: [100, 114], ankle: [98, 134], sh: [94, 55], el: [100, 75], wr: [112, 88] },
      chestW: 9.6, waistW: 8.4, pelvisW: 9.6, shoulderW: 6.6
    })}
    <path class="tgt" d="M108 96 q22 2 36 10 q-6 6 -15 2 q-12 -4 -19 -6 Z"/>
    ${arc("M68 70 Q58 84 66 96")}`),

  /* 21. 둔근(4자) 스트레칭 */
  "figure4": animFrame("figure4", `
    ${mat(16, 208)}
    ${G("trunk", [102, 128], `
      ${cap([102, 128], [102, 108], 10, 9.2, "f1")}
      ${cap([102, 108], [104, 90], 9.2, 8.4, "f1")}
      ${cap([92, 92], [114, 92], 7, 7, "f1")}
      ${cap([104, 90], [108, 80], 4.8, 5.2, "f1")}${disc([110, 72], 8.8, "hd")}
      ${G("armA", [94, 94], `
        ${cap([94, 94], [110, 110], 5, 4.4, "f2")}
        <g class="foreA">${cap([110, 110], [126, 118], 4.4, 3.6, "f2")}</g>
      `)}
      ${G("armB", [112, 94], `
        ${cap([112, 94], [126, 110], 5.2, 4.4, "fl")}
        <g class="foreB">${cap([126, 110], [140, 116], 4.4, 3.6, "fl")}</g>
      `)}
    `)}
    ${cap([110, 130], [148, 118], 7, 5.6, "fl")}${disc([148, 118], 5.6, "fl")}
    ${G("crossed", [148, 118], `
      ${cap([148, 118], [126, 112], 5.4, 4.4, "fl")}${disc([124, 112], 4, "fl")}
      <path class="tgt" d="M128 106 q10 -1 14 7 q-9 6 -17 1 Z"/>
    `)}
    ${arc("M84 96 Q74 110 82 122")}`),

  /* 22. 광배 스트레칭 — 한 팔을 머리 위로 넘겨 옆으로 숙임 */
  "lat-stretch": animFrame("lat-stretch", `
    ${ground(20, 220)}
    ${figure({
      hip: [120, 90], sh: [120, 52], head: [120, 32], dir: 1,
      knee: [114, 114], ankle: [112, 134],
      el: [136, 34], wr: [156, 20],
      far: { hip: [126, 90], knee: [132, 114], ankle: [134, 134], sh: [120, 53], el: [112, 76], wr: [110, 94] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7.2,
      armTgt: `<path class="tgt" d="M128 56 q-14 8 -16 26 q11 2 16 -10 Z"/>`
    })}
    ${arc("M168 30 Q180 52 168 66")}`),

  /* 23. 목·승모 이완 */
  "neck-trap": animFrame("neck-trap", `
    ${ground(24, 216)}
    ${figure({
      hip: [120, 90], sh: [120, 52], head: [120, 30], headR: 10, headPivot: [120, 48], dir: 1,
      knee: [112, 114], ankle: [110, 134],
      el: [132, 74], wr: [128, 94],
      far: { hip: [128, 90], knee: [132, 114], ankle: [134, 134], sh: [120, 53], el: [108, 74], wr: [110, 94] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7.2,
      armTgt: `<path class="tgt" d="M126 46 q11 -4 15 5 q-8 6 -15 3 Z"/>`
    })}
    ${G("pullArm", [132, 55], `
      ${cap([132, 55], [150, 42], 5.2, 4.4, "fl")}
      ${G("foreP", [150, 42], `
        ${cap([150, 42], [134, 26], 4.4, 3.6, "fl")}${disc([132, 25], 4, "fl")}
      `)}
    `)}
    ${arc("M148 12 Q158 18 152 28")}`),

  /* 24. 크로스바디 어깨 */
  "crossbody": animFrame("crossbody", `
    ${ground(24, 216)}
    ${figure({
      hip: [120, 90], sh: [120, 52], head: [120, 32], dir: 1,
      knee: [112, 114], ankle: [110, 134],
      el: [96, 60], wr: [72, 68],
      far: { hip: [128, 90], knee: [132, 114], ankle: [134, 134], sh: [120, 53], el: [112, 76], wr: [110, 94] },
      chestW: 10.2, waistW: 8.8, pelvisW: 10, shoulderW: 7.2,
      armTgt: `<path class="tgt" d="M134 50 q8 8 1 18 q-9 -5 -5 -16 Z"/>`
    })}
    ${arc("M62 58 Q54 66 62 76")}`),

  /* 25. 호흡 정리 — 4초 들숨 / 6초 날숨, 손은 배 위 */
  "breathing": animFrame("breathing", `
    ${ground(24, 216)}
    ${G("ribs", [120, 74], `<ellipse class="tgt halo" cx="120" cy="74" rx="18" ry="20"/>`)}
    ${figure({
      hip: [120, 92], sh: [120, 52], head: [120, 30], dir: 1,
      knee: [114, 116], ankle: [112, 134],
      el: [106, 76], wr: [116, 86],
      far: { hip: [126, 92], knee: [132, 116], ankle: [134, 134], sh: [120, 53], el: [134, 76], wr: [124, 86] },
      chestW: 11, waistW: 9, pelvisW: 10.2, shoulderW: 7.6
    })}
    <g class="barwrap"><path class="eq bar" d="M78 152 L162 152"/></g>
    <text class="lab in" x="120" y="149">들숨 4초</text>
    <text class="lab out" x="120" y="149">날숨 6초</text>`),

  /* 26. 푸시업 */
  "pushup": animFrame("pushup", `
    ${mat(16, 208)}
    ${G("legFar", [186, 130], `
      ${cap([186, 130], [156, 134], 6.6, 7.8, "f2")}${foot([156, 136], -1, "f2")}
    `)}
    ${G("body", [80, 98], `
      ${cap([80, 98], [120, 108], 8.8, 9.6, "f1")}
      ${cap([120, 108], [152, 120], 9.6, 8.4, "f1")}
      ${cap([80, 98], [72, 90], 6.2, 5.6, "f1")}${disc([66, 86], 8.6, "hd")}
      <path class="tgt" d="M88 100 q16 4 24 12 q-15 5 -26 -3 Z"/>
      ${G("armA", [82, 100], `
        ${cap([82, 100], [84, 118], 5, 4.4, "f2")}
        <g class="foreA" style="transform-origin:${org([84, 118])}">${cap([84, 118], [78, 132], 4.4, 3.6, "f2")}${hand([76, 134], "f2")}</g>
      `)}
      ${G("armB", [78, 100], `
        ${cap([78, 100], [82, 118], 5.2, 4.4, "fl")}${disc([82, 118], 4.6, "fl")}
        <g class="foreB" style="transform-origin:${org([82, 118])}">${cap([82, 118], [74, 132], 4.4, 3.6, "fl")}${hand([72, 134], "fl")}</g>
      `)}
    `)}
    ${cap([152, 132], [182, 138], 6.2, 4.8, "fl")}${foot([182, 138], 1, "fl")}
    ${arc("M52 114 Q46 126 56 134")}`)
};

function animSVG(key) {
  return ANIM_SVG[key] || ANIM_SVG.walk;
}
function animMeta(key) {
  return ANIM_META[key] || { label: "", parts: "" };
}
