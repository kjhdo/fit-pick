/* =========================================================
   FITPICK v2.1 — 실시간 3D 스포츠 마네킹 스테이지 (Three.js r149, vendor/three.min.js 로컬)
   - 매끈한 무광 슬레이트 마네킹(구·테이퍼 실린더 조합) + 타겟 근육 민트 emissive
   - 3점 스튜디오 조명 + 차콜 배경(#181b20) + 원형 그리드 바닥 매트
   - 66종(웜업·쿨다운 27 + 본 운동 39) 사인/이징 키프레임 모션 (anims3d.js 의 FIT3D_ANIMS)
   - 터치/마우스 가로 드래그로 뷰 회전(touch-action: pan-y → 세로 스크롤 방해 없음)
   - 화면 밖/숨김: IntersectionObserver 로 rAF 일시정지, DOM 이탈·닫힘 시 WebGL 해제
   외부 API: window.FIT3D = { supported, scan, release, mount }
   ========================================================= */
(function () {
  "use strict";
  const T = window.THREE;
  if (!T) return;
  try { if (T.ColorManagement) T.ColorManagement.legacyMode = false; } catch (e) { /* r149 color management */ }

  const DEG = Math.PI / 180;
  const HIP_Y = 0.96;                 // 선 자세 골반 중심 높이
  const MINT = 0x2ee6a6;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 공유 지오메트리 캐시 (마운트 간 재사용, dispose하지 않음) ---------- */
  const GC = {};
  const gSphere = () => GC.sphere || (GC.sphere = new T.SphereGeometry(1, 24, 16));
  function gCyl(rt, rb, h) {
    const k = "c" + rt + "_" + rb + "_" + h;
    return GC[k] || (GC[k] = new T.CylinderGeometry(rt, rb, h, 18));
  }
  function gBox(w, h, d) {
    const k = "b" + w + "_" + h + "_" + d;
    return GC[k] || (GC[k] = new T.BoxGeometry(w, h, d));
  }
  function gTor(r, t) {
    const k = "t" + r + "_" + t;
    return GC[k] || (GC[k] = new T.TorusGeometry(r, t, 8, 24));
  }

  /* ---------- 재질 ---------- */
  function makeMaterials() {
    const m = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, metalness: 0.06 }, o || {}));
    return {
      /* 인체 — 매끈한 무광 슬레이트 그레이(#8b95a5 ~ #aeb7c4) */
      base: m(0x8b95a5), head: m(0x99a4b4), neck: m(0x8b95a5),
      chest: m(0x97a2b3), core: m(0x8e99aa), back: m(0x8b95a5),
      shoulders: m(0x9ba6b6), arms: m(0x939eaf), forearms: m(0x9ca7b7),
      glutes: m(0x909aab), quads: m(0x95a0b1), hamstrings: m(0x8a94a5), calves: m(0x929dae),
      /* 소품 — 다크 메탈릭 */
      metal: m(0x58647a, { roughness: 0.62, metalness: 0.25 }),
      metalHi: m(0x808fa6, { roughness: 0.52, metalness: 0.3 }),
      rubber: m(0x252b34, { roughness: 0.96, metalness: 0.02 }),
      pad: m(0x445062, { roughness: 0.88, metalness: 0.04 }),
      padHi: m(0x637182, { roughness: 0.85, metalness: 0.05 }),
      band: m(0x2a9d8f, { roughness: 0.7, metalness: 0.05, emissive: 0x0d3b36, emissiveIntensity: 0.5 }),
      wall: m(0x4d5869, { roughness: 0.94, metalness: 0.02 }),
      floor: m(0x262f3c, { roughness: 0.97, metalness: 0.02 }),
      mat: m(0x303b4a, { roughness: 0.95, metalness: 0.02 })
    };
  }

  /* ---------- 인체 리그 ---------------------------------------------------
     좌표계: 서 있는 자세에서 카메라(+z) 쪽이 정면, 인체의 왼쪽이 +x.
     root(골반 중심, 이동·전신 회전) ─ pelvis(몸통 기울기) ─ spineLow ─ spineMid ─ spineUp ─ neck ─ head
                                                       └ shoulderL/R ─ elbowL/R ─ wristL/R ─ gripL/R
     root ─ hipL/R ─ kneeL/R ─ ankleL/R
     관절 각도 규약(포즈 객체):
       shL/shR:[flex, abduct, twist]  flex+ = 팔을 앞으로/위로, abduct+ = 옆으로 벌리기
       elL/elR: 굴곡+ / wrL/wrR: 손목 / hipL/hpR:[flex, abduct, rot] flex+ = 허벅지를 앞으로
       knL/knR: 무릎 굴곡+ / anL/anR: 발목 배측굴곡+(발끝 들기)
       sx/sy/sz: 척추 전굴+/좌회전+/오른쪽 사이드굴곡+ · px/pz: 골반 전경/옆굽힘
       bx/by/bz: 전신 pitch(전굴+)/yaw(좌회전+)/roll · hx/hy/hz: 고개(숙임+/좌회전/기울임)
     ---------------------------------------------------------------------- */
  function buildFigure(M) {
    const R = {};
    const reg = {};
    const track = (mesh, region) => { (reg[region] || (reg[region] = [])).push(mesh); return mesh; };
    const sph = (parent, region, sx, sy, sz, x, y, z) => {
      const mesh = new T.Mesh(gSphere(), M[region]);
      mesh.scale.set(sx, sy, sz); mesh.position.set(x, y, z);
      mesh.castShadow = true; parent.add(mesh); return track(mesh, region);
    };
    const cyl = (parent, region, rt, rb, h, x, y, z) => {
      const mesh = new T.Mesh(gCyl(rt, rb, h), M[region]);
      mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return track(mesh, region);
    };
    const grp = (parent, x, y, z, order) => {
      const g = new T.Group(); g.position.set(x, y, z);
      if (order) g.rotation.order = order;
      parent.add(g); return g;
    };

    R.root = new T.Group(); R.root.rotation.order = "YXZ";
    R.pelvis = grp(R.root, 0, 0, 0, "ZXY");

    /* 골반·둔근 */
    sph(R.pelvis, "base", 0.155, 0.115, 0.115, 0, 0.0, 0);
    sph(R.pelvis, "glutes", 0.088, 0.098, 0.088, 0.066, -0.045, -0.052);
    sph(R.pelvis, "glutes", 0.088, 0.098, 0.088, -0.066, -0.045, -0.052);

    /* 척추 */
    R.spineLow = grp(R.pelvis, 0, 0.085, 0, "YXZ");
    sph(R.spineLow, "core", 0.132, 0.128, 0.104, 0, 0.055, 0.004);
    R.spineMid = grp(R.spineLow, 0, 0.145, 0, "YXZ");
    sph(R.spineMid, "chest", 0.168, 0.152, 0.118, 0, 0.088, 0);
    sph(R.spineMid, "back", 0.078, 0.13, 0.062, 0.092, 0.088, -0.07);
    sph(R.spineMid, "back", 0.078, 0.13, 0.062, -0.092, 0.088, -0.07);
    R.spineUp = grp(R.spineMid, 0, 0.2, 0, "YXZ");
    sph(R.spineUp, "chest", 0.192, 0.086, 0.104, 0, 0.0, 0.004);
    sph(R.spineUp, "back", 0.112, 0.062, 0.078, 0, 0.052, -0.022);

    /* 목·머리 */
    R.neck = grp(R.spineUp, 0, 0.066, 0, "YXZ");
    cyl(R.neck, "neck", 0.05, 0.058, 0.095, 0, 0.04, 0);
    R.head = grp(R.neck, 0, 0.082, 0, "YXZ");
    sph(R.head, "head", 0.1, 0.122, 0.112, 0, 0.104, 0.006);
    /* 목 뒤 승모 살짝 */
    sph(R.spineUp, "back", 0.086, 0.05, 0.07, 0.055, 0.062, -0.03);
    sph(R.spineUp, "back", 0.086, 0.05, 0.07, -0.055, 0.062, -0.03);

    /* 팔 — 좌(+x)/우(-x) */
    ["L", "R"].forEach(side => {
      const s = side === "L" ? 1 : -1;
      const sh = grp(R.spineUp, 0.19 * s, 0.015, 0, "ZXY");
      sph(sh, "shoulders", 0.078, 0.074, 0.08, 0, -0.006, 0);
      cyl(sh, "arms", 0.056, 0.044, 0.285, 0, -0.1425, 0);
      const el = grp(sh, 0, -0.285, 0);
      sph(el, "arms", 0.046, 0.046, 0.046, 0, 0, 0);
      cyl(el, "forearms", 0.044, 0.032, 0.26, 0, -0.125, 0);
      const wr = grp(el, 0, -0.255, 0);
      sph(wr, "forearms", 0.04, 0.038, 0.034, 0, -0.005, 0);
      const hand = sph(wr, "forearms", 0.036, 0.055, 0.028, 0, -0.05, 0.004);
      hand.castShadow = true;
      const grip = grp(wr, 0, -0.078, 0.006);
      R["sh" + side] = sh; R["el" + side] = el; R["wr" + side] = wr; R["grip" + side] = grip;
      R["sh" + side + "BaseY"] = sh.position.y;
    });

    /* 다리 */
    ["L", "R"].forEach(side => {
      const s = side === "L" ? 1 : -1;
      const hip = grp(R.root, 0.095 * s, -0.05, 0, "ZXY");
      sph(hip, "quads", 0.086, 0.09, 0.088, 0, -0.02, 0);
      cyl(hip, "quads", 0.088, 0.06, 0.43, 0, -0.215, 0);
      sph(hip, "hamstrings", 0.062, 0.152, 0.058, 0, -0.2, -0.042);
      const kn = grp(hip, 0, -0.43, 0);
      sph(kn, "quads", 0.06, 0.058, 0.06, 0, 0, 0.006);
      cyl(kn, "calves", 0.056, 0.036, 0.42, 0, -0.21, 0);
      sph(kn, "calves", 0.048, 0.1, 0.046, 0, -0.115, -0.03);
      const an = grp(kn, 0, -0.42, 0);
      sph(an, "base", 0.048, 0.034, 0.115, 0, -0.02, 0.052);
      R["hip" + side] = hip; R["kn" + side] = kn; R["an" + side] = an;
    });

    R.reg = reg;
    return R;
  }

  /* ---------- 포즈 벡터(35개 실수) 변환 ---------- */
  const FIELDS = ["x", "y", "z", "bx", "by", "bz", "sx", "sy", "sz", "px", "pz", "hx", "hy", "hz",
    "shLx", "shLa", "shLy", "shRx", "shRa", "shRy", "elL", "elR", "wrL", "wrR",
    "hipLx", "hipLa", "hipLy", "hipRx", "hipRa", "hipRy", "knL", "knR", "anL", "anR", "shrug"];
  const NF = FIELDS.length;
  function poseToVec(o, out) {
    const v = out || new Float32Array(NF);
    if (!o) { v.fill(0); return v; }
    v[0] = o.x || 0; v[1] = o.y || 0; v[2] = o.z || 0;
    v[3] = o.bx || 0; v[4] = o.by || 0; v[5] = o.bz || 0;
    v[6] = o.sx || 0; v[7] = o.sy || 0; v[8] = o.sz || 0;
    v[9] = o.px || 0; v[10] = o.pz || 0;
    v[11] = o.hx || 0; v[12] = o.hy || 0; v[13] = o.hz || 0;
    const shL = o.shL || [0, 0, 0], shR = o.shR || [0, 0, 0];
    v[14] = shL[0] || 0; v[15] = shL[1] || 0; v[16] = shL[2] || 0;
    v[17] = shR[0] || 0; v[18] = shR[1] || 0; v[19] = shR[2] || 0;
    v[20] = o.elL || 0; v[21] = o.elR || 0; v[22] = o.wrL || 0; v[23] = o.wrR || 0;
    const hL = o.hipL || [0, 0, 0], hR = o.hipR || [0, 0, 0];
    v[24] = hL[0] || 0; v[25] = hL[1] || 0; v[26] = hL[2] || 0;
    v[27] = hR[0] || 0; v[28] = hR[1] || 0; v[29] = hR[2] || 0;
    v[30] = o.knL || 0; v[31] = o.knR || 0; v[32] = o.anL || 0; v[33] = o.anR || 0;
    v[34] = o.shrug || 0;
    return v;
  }
  function mergePose(base, extra) {
    if (!extra) return base || {};
    if (!base) return extra;
    const o = {};
    for (const k in base) o[k] = base[k];
    for (const k in extra) {
      const val = extra[k];
      if (Array.isArray(val) && Array.isArray(o[k])) o[k] = [val[0] || 0, val[1] || 0, val[2] || 0];
      else o[k] = val;
    }
    return o;
  }

  let curPose = new Float32Array(NF);
  function applyPose(R, v) {
    R.root.position.set(v[0], HIP_Y + v[1], v[2]);
    R.root.rotation.set(v[3] * DEG, v[4] * DEG, v[5] * DEG);
    R.pelvis.rotation.set(v[9] * DEG, 0, v[10] * DEG);
    const sx = v[6] * DEG, sy = v[7] * DEG, sz = v[8] * DEG;
    R.spineLow.rotation.set(sx * 0.34, sy * 0.34, sz * 0.34);
    R.spineMid.rotation.set(sx * 0.34, sy * 0.34, sz * 0.34);
    R.spineUp.rotation.set(sx * 0.32, sy * 0.32, sz * 0.32);
    R.neck.rotation.set(v[11] * 0.4 * DEG, v[12] * 0.4 * DEG, v[13] * 0.35 * DEG);
    R.head.rotation.set(v[11] * 0.6 * DEG, v[12] * 0.6 * DEG, v[13] * 0.4 * DEG);

    /* 어깨: [flex, abduct, twist] */
    R.shL.rotation.set(-v[14] * DEG, v[16] * DEG, v[15] * DEG);
    R.shR.rotation.set(-v[17] * DEG, v[19] * DEG, -v[18] * DEG);
    R.shL.position.y = R.shLBaseY + v[34];
    R.shR.position.y = R.shRBaseY + v[34];
    R.elL.rotation.x = -v[20] * DEG; R.elR.rotation.x = -v[21] * DEG;
    R.wrL.rotation.x = -v[22] * DEG; R.wrR.rotation.x = -v[23] * DEG;
    /* 고관절: [flex, abduct, rot] */
    R.hipL.rotation.set(-v[24] * DEG, v[26] * DEG, v[25] * DEG);
    R.hipR.rotation.set(-v[27] * DEG, v[29] * DEG, -v[28] * DEG);
    R.knL.rotation.x = v[30] * DEG; R.knR.rotation.x = v[31] * DEG;
    R.anL.rotation.x = -v[32] * DEG; R.anR.rotation.x = -v[33] * DEG;
  }

  /* ---------- 애니메이션 컴파일 ---------- */
  function compileAnim(def) {
    if (!def) return null;
    const base = def.base || null;
    const src = def.frames && def.frames.length ? def.frames : [{ t: 0, p: base || {} }];
    const frames = src.map(f => ({ t: f.t, v: poseToVec(mergePose(base, f.p)) }));
    frames.sort((a, b) => a.t - b.t);
    if (frames[frames.length - 1].t < 0.999) frames.push({ t: 1, v: frames[0].v });
    return { dur: def.dur || 2.4, frames, view: def.view || {}, targets: def.targets || [], prop: def.prop || null, def };
  }
  function samplePose(anim, ph) {
    const fr = anim.frames;
    let i = 0;
    while (i < fr.length - 2 && ph >= fr[i + 1].t) i++;
    const a = fr[i], b = fr[i + 1];
    const span = b.t - a.t || 1;
    let u = clamp((ph - a.t) / span, 0, 1);
    if (anim.def.linear !== true) u = 0.5 - 0.5 * Math.cos(Math.PI * u);
    for (let k = 0; k < NF; k++) curPose[k] = a.v[k] + (b.v[k] - a.v[k]) * u;
    return curPose;
  }

  /* =========================================================
     소품(기구) — 다크 메탈릭 3D 메쉬
     각 빌더는 마운트 객체 m 을 받아 (scene 에 붙이고) update(ph, t) 또는 null 반환
     ========================================================= */
  const V3 = () => new T.Vector3();
  const _a = V3(), _b = V3(), _c = V3();
  const UP = new T.Vector3(0, 1, 0);

  function helperGrp(m) { const g = new T.Group(); m.scene.add(g); return g; }
  function bx(parent, mat, w, h, d, x, y, z, rx, ry, rz) {
    const mesh = new T.Mesh(gBox(w, h, d), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx) mesh.rotation.x = rx; if (ry) mesh.rotation.y = ry; if (rz) mesh.rotation.z = rz;
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function cy(parent, mat, rt, rb, h, x, y, z, rx, ry, rz, seg) {
    const k = "cy" + rt + "_" + rb + "_" + h + "_" + (seg || 18);
    const geo = GC[k] || (GC[k] = new T.CylinderGeometry(rt, rb, h, seg || 18));
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (rx) mesh.rotation.x = rx; if (ry) mesh.rotation.y = ry; if (rz) mesh.rotation.z = rz;
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function sp(parent, mat, r, x, y, z, sx, sy, sz) {
    const mesh = new T.Mesh(gSphere(), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.scale.set(r * (sx || 1), r * (sy || 1), r * (sz || 1));
    mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  function tor(parent, mat, R, t, x, y, z, rx, ry, rz) {
    const mesh = new T.Mesh(gTor(R, t), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    mesh.rotation.set(rx || 0, ry || 0, rz || 0);
    mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  /* 두 점 사이를 잇는 막대(밴드·케이블). 길이 1 원기둥을 늘여 쓴다 */
  function strap(m, mat, r) {
    const geo = new T.CylinderGeometry(r, r, 1, 8);
    const mesh = new T.Mesh(geo, mat); mesh.castShadow = false; m.scene.add(mesh);
    return {
      mesh,
      setFromWorld(a, b) {
        _c.subVectors(b, a); const len = _c.length();
        if (len < 1e-4) { mesh.visible = false; return; }
        mesh.visible = true;
        mesh.position.copy(a).addScaledVector(_c, 0.5);
        mesh.scale.set(1, len, 1);
        mesh.quaternion.setFromUnitVectors(UP, _c.normalize());
      }
    };
  }
  function worldPos(m, obj, out) { obj.getWorldPosition(out); return out; }
  function midWorld(m, o1, o2, out) {
    worldPos(m, o1, _a); worldPos(m, o2, _b); return out.copy(_a).add(_b).multiplyScalar(0.5);
  }

  /* 공통 소품들 */
  function dBell(m) {
    const g = new T.Group();
    const M = m.M;
    cy(g, M.metalHi, 0.014, 0.014, 0.15, 0, 0, 0, 0, 0, Math.PI / 2, 12);
    cy(g, M.metal, 0.05, 0.05, 0.04, 0.082, 0, 0, 0, 0, 0, Math.PI / 2, 18);
    cy(g, M.metal, 0.05, 0.05, 0.04, -0.082, 0, 0, 0, 0, 0, Math.PI / 2, 18);
    cy(g, M.metalHi, 0.02, 0.02, 0.045, 0.06, 0, 0, 0, 0, 0, Math.PI / 2, 10);
    cy(g, M.metalHi, 0.02, 0.02, 0.045, -0.06, 0, 0, 0, 0, 0, Math.PI / 2, 10);
    return g;
  }
  function attachDumbbells(m, opts) {
    const o = opts || {};
    const L = dBell(m), Rr = dBell(m);
    if (o.rotZ) { L.rotation.z = o.rotZ; Rr.rotation.z = o.rotZ; }
    if (o.rotX) { L.rotation.x = o.rotX; Rr.rotation.x = o.rotX; }
    if (o.oneHand === "L") { m.R.gripL.add(L); return null; }
    if (o.oneHand === "R") { m.R.gripR.add(Rr); return null; }
    m.R.gripL.add(L); m.R.gripR.add(Rr);
    return null;
  }
  function makeBarbell(m, plateR, barLen) {
    const g = new T.Group();
    const M = m.M, pr = plateR || 0.19, len = barLen || 1.55;
    cy(g, M.metalHi, 0.014, 0.014, len, 0, 0, 0, 0, 0, Math.PI / 2, 12);
    [-1, 1].forEach(s => {
      cy(g, M.metal, 0.021, 0.021, 0.13, s * (len / 2 - 0.13), 0, 0, 0, 0, Math.PI / 2, 12);
      cy(g, M.rubber, pr, pr, 0.045, s * (len / 2 - 0.045), 0, 0, 0, 0, Math.PI / 2, 22);
      cy(g, M.metalHi, 0.045, 0.045, 0.06, s * (len / 2 - 0.045), 0, 0, 0, 0, Math.PI / 2, 14);
    });
    return g;
  }
  /* 바벨을 양 손 사이에 매 프레임 배치 */
  function handBarbell(m, opts) {
    const o = opts || {};
    const bar = makeBarbell(m, o.plateR, o.len);
    m.scene.add(bar);
    return {
      update() {
        worldPos(m, m.R.gripL, _a); worldPos(m, m.R.gripR, _b);
        _c.copy(_a).add(_b).multiplyScalar(0.5);
        bar.position.copy(_c);
        _a.sub(_b);             // L - R 방향 → 바 X축
        if (_a.lengthSq() > 1e-6) {
          _a.normalize();
          bar.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), _a);
        }
      }
    };
  }
  function makeBand(m, r) {
    const M = m.M;
    const s1 = strap(m, M.band, r || 0.013);
    return {
      update() {
        worldPos(m, m.R.gripL, _a); worldPos(m, m.R.gripR, _b);
        s1.setFromWorld(_a, _b);
      }
    };
  }
  function makeRope(m, anchor) {
    /* 손 사이 로프 + 앵커(도르래)까지 케이블 */
    const M = m.M;
    const rope = strap(m, M.metalHi, 0.016);
    const cable = strap(m, M.metal, 0.007);
    return {
      update() {
        worldPos(m, m.R.gripL, _a); worldPos(m, m.R.gripR, _b);
        rope.setFromWorld(_a, _b);
        _c.copy(_a).add(_b).multiplyScalar(0.5);
        const an = anchor(); cable.setFromWorld(an, _c);
      }
    };
  }

  /* 공용 평면 벤치. spec: { cx, cz, top, len, alongZ, wide } */
  function benchMesh(m, spec) {
    const s = spec || {};
    const cx = s.cx || 0, cz = s.cz || 0, topY = s.top || 0.45, L = s.len || 1.1, w = s.wide || 0.3, th = 0.055;
    const g = new T.Group(); g.position.set(cx, 0, cz); m.scene.add(g);
    if (s.alongZ) {
      bx(g, m.M.pad, w, th, L, 0, topY - th / 2, 0);
      bx(g, m.M.metal, 0.06, topY - th, 0.06, 0, (topY - th) / 2, L * 0.32);
      bx(g, m.M.metal, 0.06, topY - th, 0.06, 0, (topY - th) / 2, -L * 0.32);
      bx(g, m.M.metal, w * 0.8, 0.04, 0.05, 0, 0.02, L * 0.32);
      bx(g, m.M.metal, w * 0.8, 0.04, 0.05, 0, 0.02, -L * 0.32);
    } else {
      bx(g, m.M.pad, L, th, w, 0, topY - th / 2, 0);
      bx(g, m.M.metal, 0.06, topY - th, 0.06, L * 0.33, (topY - th) / 2, 0);
      bx(g, m.M.metal, 0.06, topY - th, 0.06, -L * 0.33, (topY - th) / 2, 0);
      bx(g, m.M.metal, 0.05, 0.04, w * 0.85, L * 0.33, 0.02, 0);
      bx(g, m.M.metal, 0.05, 0.04, w * 0.85, -L * 0.33, 0.02, 0);
    }
    return g;
  }
  /* 좌석 + 등받이 */
  function seatMesh(m, cx, cz, seatY, backZ, backH, opts) {
    const o = opts || {};
    const g = new T.Group(); m.scene.add(g);
    const M = m.M;
    bx(g, M.pad, 0.42, 0.07, 0.42, cx, seatY - 0.035, cz);
    cy(g, M.metal, 0.03, 0.03, seatY - 0.07, cx, (seatY - 0.07) / 2, cz, 0, 0, 0, 10);
    bx(g, M.metal, 0.34, 0.04, 0.04, cx, 0.02, cz);
    if (backZ !== null && backZ !== undefined) {
      const bh = backH || 0.55;
      const b = bx(g, M.pad, 0.4, bh, 0.07, cx, seatY + bh / 2 - 0.04, backZ, -0.16);
      cy(g, M.metal, 0.028, 0.028, bh, cx, seatY + bh / 2 - 0.04, backZ - 0.06, -0.16, 0, 0, 10);
      return b;
    }
    return g;
  }

  /* ---------- 소품 빌더 표 ---------- */
  const PROPS = {
    dumbbells(m) { return attachDumbbells(m, m.def.propOpts); },
    dumbbellsLow(m) { return attachDumbbells(m, { rotZ: 0 }); },
    dumbbellL(m) { return attachDumbbells(m, { oneHand: "L" }); },
    dumbbellR(m) { return attachDumbbells(m, { oneHand: "R" }); },
    barbell(m) { return handBarbell(m, m.def.propOpts); },
    barbellBack(m) {
      const bar = makeBarbell(m, 0.17, 1.5);
      bar.position.set(0, 0.095, -0.025);
      m.R.spineUp.add(bar);
      return null;
    },
    barbellHip(m) {
      const bar = makeBarbell(m, 0.16, 1.3);
      bar.position.set(0, 0.085, 0.0);
      m.R.root.add(bar);
      return null;
    },
    band(m) { return makeBand(m, 0.013); },
    wall(m) {
      const g = helperGrp(m);
      bx(g, m.M.wall, 1.9, 2.35, 0.06, 0, 1.175, 0);
      bx(g, m.M.metalHi, 1.96, 0.05, 0.12, 0, 2.35, 0);
      bx(g, m.M.metalHi, 0.05, 2.35, 0.1, 0.93, 1.175, 0);
      bx(g, m.M.metalHi, 0.05, 2.35, 0.1, -0.93, 1.175, 0);
      bx(g, m.M.metal, 1.9, 0.08, 0.09, 0, 0.04, 0.01);
      g.position.z = m.def.propOpts && m.def.propOpts.z !== undefined ? m.def.propOpts.z : -0.4;
      return null;
    },
    doorway(m) {
      const g = helperGrp(m);
      const M = m.M;
      const z = (m.def.propOpts && m.def.propOpts.z) || 0.16;
      bx(g, M.metalHi, 0.09, 2.2, 0.16, 0.54, 1.1, z);
      bx(g, M.metalHi, 0.09, 2.2, 0.16, -0.54, 1.1, z);
      bx(g, M.metalHi, 1.17, 0.09, 0.16, 0, 2.2, z);
      bx(g, M.metal, 0.7, 0.05, 0.05, 0, 2.165, z - 0.05);
      bx(g, M.metal, 0.05, 0.12, 0.05, 0.44, 1.02, z + 0.09);   // 손잡이
      return null;
    },
    foamRoller(m) {
      const g = helperGrp(m);
      const roll = cy(g, m.M.padHi, 0.075, 0.075, 0.34, 0, 0.075, 0, 0, 0, Math.PI / 2, 20);
      cy(g, m.M.metal, 0.03, 0.03, 0.345, 0, 0.075, 0, 0, 0, Math.PI / 2, 10);
      return {
        update() {
          /* 등 아래 고정된 롤러 — 몸이 위에서 굴러간다 */
          roll.position.set(0.25, 0.075, 0.0);
        }
      };
    },
    stepBox(m) {
      const g = helperGrp(m);
      bx(g, m.M.pad, 0.62, 0.1, 0.46, 0, 0.05, 0.1);
      bx(g, m.M.metal, 0.66, 0.03, 0.5, 0, 0.015, 0.1);
      return null;
    },
    bench(m) {
      benchMesh(m, m.def.propOpts || {});
      return null;
    },
    legPress(m) {
      const g = helperGrp(m);
      const M = m.M;
      /* 시트 + 등받이 */
      bx(g, M.pad, 0.5, 0.09, 0.48, 0, 0.52, 0.0, 0, 0, 0);
      bx(g, M.pad, 0.5, 0.62, 0.09, 0, 0.83, -0.32, -0.32);
      bx(g, M.metal, 0.6, 0.06, 0.6, 0, 0.06, 0);
      bx(g, M.metal, 0.07, 0.5, 0.07, 0, 0.28, 0.16);
      bx(g, M.metal, 0.07, 0.5, 0.07, 0, 0.28, -0.22);
      /* 레일 + 발판(45°) */
      bx(g, M.metalHi, 0.14, 0.1, 1.25, 0.44, 0.25, 0.35, -0.62);
      bx(g, M.metalHi, 0.14, 0.1, 1.25, -0.44, 0.25, 0.35, -0.62);
      bx(g, M.metal, 0.95, 0.06, 0.72, 0, 0.67, 0.93, -0.75);
      bx(g, M.rubber, 0.78, 0.03, 0.58, 0, 0.705, 0.915, -0.75);
      bx(g, M.metal, 0.95, 0.5, 0.05, 0, 0.3, -0.45);
      return null;
    },
    hackSquat(m) {
      const g = helperGrp(m);
      const M = m.M;
      bx(g, M.metal, 1.15, 0.08, 1.1, 0, 0.05, 0.05);
      bx(g, M.metal, 0.07, 1.6, 0.1, 0.62, 0.85, -0.22, 0.35);
      bx(g, M.metal, 0.07, 1.6, 0.1, -0.62, 0.85, -0.22, 0.35);
      bx(g, M.pad, 0.56, 1.1, 0.07, 0, 0.82, -0.34, 0.35);       // 등 기대는 패드
      bx(g, M.pad, 0.64, 0.08, 0.22, 0, 1.3, -0.06, 0.35);       // 어깨 패드
      bx(g, M.metal, 0.98, 0.45, 0.06, 0, 0.5, 0.42, -0.55);     // 발판 프레임
      bx(g, M.rubber, 0.86, 0.04, 0.62, 0, 0.54, 0.36, -0.55);
      return null;
    },
    legCurlBench(m) {
      const g = helperGrp(m);
      const M = m.M;
      bx(g, M.pad, 1.5, 0.07, 0.36, 0.15, 0.49, 0.0);            // 몸 대는 패드 (x 축)
      bx(g, M.padHi, 0.3, 0.07, 0.36, 0.92, 0.5, 0, 0, 0, -0.5);  // 무릎 컷 패드
      bx(g, M.metal, 0.07, 0.45, 0.07, 0.72, 0.225, 0.12);
      bx(g, M.metal, 0.07, 0.45, 0.07, 0.72, 0.225, -0.12);
      bx(g, M.metal, 0.07, 0.45, 0.07, -0.38, 0.225, 0.12);
      bx(g, M.metal, 0.07, 0.45, 0.07, -0.38, 0.225, -0.12);
      bx(g, M.metal, 0.05, 0.05, 0.5, 0.72, 0.03, 0);
      bx(g, M.metal, 0.05, 0.05, 0.5, -0.38, 0.03, 0);
      /* 레버 암 + 롤러 패드 (발끝 뒤) */
      cy(g, M.metal, 0.035, 0.035, 0.34, 0.96, 0.3, 0.16, 0, 0, 0, 10);
      cy(g, M.metal, 0.035, 0.035, 0.34, 0.96, 0.3, -0.16, 0, 0, 0, 10);
      return null;
    },
    legExtMachine(m) {
      const g = helperGrp(m);
      const M = m.M;
      seatMesh(m, 0, 0.0, 0.47, -0.23, 0.55);
      bx(g, M.metal, 0.5, 0.07, 0.6, 0, 0.05, 0.02);
      /* 무게 스택(카메라 반대쪽 -x) */
      bx(g, M.metal, 0.3, 0.9, 0.16, -0.46, 0.47, 0.36);
      bx(g, M.metalHi, 0.34, 0.06, 0.2, -0.46, 0.95, 0.36);
      /* 정강이 앞 롤러 패드 — 양 발목에 붙어 무릎과 함께 움직인다 */
      const mkPad = an => {
        const pad = cy(an, M.padHi, 0.06, 0.06, 0.24, 0, 0.02, 0.1, 0, 0, Math.PI / 2, 14);
        cy(an, M.metal, 0.02, 0.02, 0.3, 0, 0.02, 0.1, 0, 0, Math.PI / 2, 8);
        return pad;
      };
      mkPad(m.R.anL); mkPad(m.R.anR);
      return null;
    },
    latPulldown(m) {
      const g = helperGrp(m);
      const M = m.M;
      seatMesh(m, 0, 0.0, 0.47, -0.24, 0.5);
      /* 등 뒤 타워 + 머리 위 암 + 도르래(인체를 가리지 않게 뒤쪽) */
      bx(g, M.metal, 0.34, 2.15, 0.2, 0, 1.075, -0.6);
      bx(g, M.metalHi, 0.38, 0.07, 0.24, 0, 2.16, -0.6);
      bx(g, M.metal, 0.12, 0.1, 0.82, 0, 2.02, -0.22);
      cy(g, M.metalHi, 0.06, 0.06, 0.05, 0, 1.98, 0.08, Math.PI / 2, 0, 0, 16);
      /* 허벅지 고정 패드 */
      cy(g, M.padHi, 0.055, 0.055, 0.42, 0, 0.72, 0.26, 0, 0, Math.PI / 2, 14);
      bx(g, M.metal, 0.04, 0.4, 0.04, 0.18, 0.52, 0.2);
      bx(g, M.metal, 0.04, 0.4, 0.04, -0.18, 0.52, 0.2);
      bx(g, M.metal, 0.56, 0.05, 0.5, 0, 0.04, 0.1);
      /* 동적 바 + 케이블 */
      const bar = new T.Group(); m.scene.add(bar);
      cy(bar, M.metalHi, 0.016, 0.016, 1.05, 0, 0, 0, 0, 0, Math.PI / 2, 12);
      cy(bar, M.metal, 0.02, 0.02, 0.14, 0.5, -0.045, 0, 0, 0, 0.6, 10);
      cy(bar, M.metal, 0.02, 0.02, 0.14, -0.5, -0.045, 0, 0, 0, -0.6, 10);
      const cable = strap(m, M.metal, 0.007);
      const pulley = new T.Vector3(0, 1.98, 0.08);
      return {
        update() {
          worldPos(m, m.R.gripL, _a); worldPos(m, m.R.gripR, _b);
          _c.copy(_a).add(_b).multiplyScalar(0.5);
          bar.position.copy(_c);
          _a.sub(_b).normalize();
          bar.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), _a);
          cable.setFromWorld(pulley, _c);
        }
      };
    },
    seatedRow(m) {
      const g = helperGrp(m);
      const M = m.M;
      seatMesh(m, 0, 0.05, 0.47, null);
      bx(g, M.metal, 0.5, 0.07, 0.62, 0, 0.05, 0.1);
      /* 발판 */
      bx(g, M.metal, 0.56, 0.5, 0.06, 0, 0.3, 0.52, -0.35);
      bx(g, M.rubber, 0.46, 0.4, 0.03, 0, 0.31, 0.49, -0.35);
      /* 앞 로우 퓰리 스택 */
      bx(g, M.metal, 0.4, 0.34, 0.42, 0, 0.17, 1.0);
      bx(g, M.metalHi, 0.44, 0.05, 0.46, 0, 0.36, 1.0);
      cy(g, M.metalHi, 0.06, 0.06, 0.07, 0, 0.3, 0.8, 0, 0, Math.PI / 2, 16);
      const pulley = new T.Vector3(0, 0.3, 0.78);
      /* 손잡이 바 + 케이블 */
      const handle = new T.Group(); m.scene.add(handle);
      cy(handle, M.metalHi, 0.016, 0.016, 0.3, 0, 0, 0, Math.PI / 2, 0, 0, 10);
      cy(handle, M.metal, 0.016, 0.016, 0.14, 0.17, 0, 0, 0, 0, Math.PI / 2, 10);
      cy(handle, M.metal, 0.016, 0.016, 0.14, -0.17, 0, 0, 0, 0, Math.PI / 2, 10);
      const cable = strap(m, M.metal, 0.007);
      return {
        update() {
          midWorld(m, m.R.gripL, m.R.gripR, handle.position);
          cable.setFromWorld(pulley, handle.position);
        }
      };
    },
    chestPress(m) {
      const g = helperGrp(m);
      const M = m.M;
      seatMesh(m, 0, 0.0, 0.47, -0.24, 0.56);
      bx(g, M.metal, 0.62, 0.08, 0.62, 0, 0.05, 0.06);
      /* 양옆 타워 + 레버 암 + 손잡이 */
      [1, -1].forEach(s => {
        bx(g, M.metal, 0.1, 1.25, 0.26, 0.52 * s, 0.67, 0.14);
        bx(g, M.metalHi, 0.14, 0.08, 0.3, 0.52 * s, 1.3, 0.14);
        bx(g, M.metal, 0.05, 0.05, 0.55, 0.42 * s, 1.02, -0.04, 0.3);
        cy(g, M.metalHi, 0.024, 0.024, 0.16, 0.4 * s, 0.99, -0.26, 0, 0, 0, 10);
        bx(g, M.padHi, 0.07, 0.3, 0.09, 0.42 * s, 1.02, -0.04);
      });
      return null;
    },
    cableStack(m) {
      const o = m.def.propOpts || {};
      const g = helperGrp(m);
      const M = m.M;
      const z = o.z !== undefined ? o.z : 0.85;
      bx(g, M.metal, 0.36, 2.05, 0.24, 0, 1.025, z);
      bx(g, M.metalHi, 0.42, 0.08, 0.3, 0, 2.08, z);
      bx(g, M.metal, 0.42, 0.06, 0.34, 0, 0.03, z);
      if (o.mid) {
        /* 미드 풀리(페이스 풀): 가슴 높이 도르래 */
        cy(g, M.metalHi, 0.055, 0.055, 0.05, 0, o.mid, z - 0.14, 0, 0, Math.PI / 2, 14);
        const anchor = new T.Vector3(0, o.mid, z - 0.14);
        return makeRope(m, () => anchor);
      }
      /* 하이 풀리(케이블 크런치) */
      cy(g, M.metalHi, 0.06, 0.06, 0.05, 0, 1.95, z - 0.14, 0, 0, Math.PI / 2, 14);
      const anchor = new T.Vector3(0, 1.95, z - 0.14);
      return makeRope(m, () => anchor);
    },
    pullupRig(m) {
      const g = helperGrp(m);
      const M = m.M;
      bx(g, M.metal, 0.1, 2.25, 0.1, 0.62, 1.125, 0);
      bx(g, M.metal, 0.1, 2.25, 0.1, -0.62, 1.125, 0);
      cy(g, M.metalHi, 0.022, 0.022, 1.34, 0, 2.14, 0, 0, 0, Math.PI / 2, 14);
      bx(g, M.metal, 0.14, 0.08, 0.6, 0.62, 0.04, 0);
      bx(g, M.metal, 0.14, 0.08, 0.6, -0.62, 0.04, 0);
      bx(g, M.metal, 0.5, 0.05, 0.08, 0.36, 2.19, -0.16);
      bx(g, M.metal, 0.5, 0.05, 0.08, -0.36, 2.19, -0.16);
      return null;
    },
    lowBar(m) {
      const g = helperGrp(m);
      const M = m.M;
      bx(g, M.metal, 0.09, 1.35, 0.09, 0.62, 0.675, 0.12);
      bx(g, M.metal, 0.09, 1.35, 0.09, -0.62, 0.675, 0.12);
      cy(g, M.metalHi, 0.02, 0.02, 1.34, 0, 0.98, 0.12, 0, 0, Math.PI / 2, 14);
      bx(g, M.metal, 0.24, 0.07, 0.5, 0.62, 0.035, 0.12);
      bx(g, M.metal, 0.24, 0.07, 0.5, -0.62, 0.035, 0.12);
      return null;
    },
    treadmill(m) {
      const g = helperGrp(m);
      const M = m.M;
      /* 벨트 데크 (x 축, 콘솔은 +x) */
      bx(g, M.metal, 1.7, 0.12, 0.74, -0.05, 0.06, 0);
      bx(g, M.rubber, 1.5, 0.035, 0.55, -0.08, 0.135, 0);
      bx(g, M.metalHi, 0.05, 0.05, 0.74, 0.75, 0.1, 0);
      /* 기둥 + 콘솔 + 손잡이 */
      bx(g, M.metal, 0.09, 1.22, 0.09, 0.64, 0.68, 0.3);
      bx(g, M.metal, 0.09, 1.22, 0.09, 0.64, 0.68, -0.3);
      bx(g, M.metalHi, 0.12, 0.32, 0.62, 0.7, 1.35, 0);
      bx(g, M.pad, 0.04, 0.22, 0.44, 0.77, 1.36, 0);
      bx(g, M.metalHi, 0.42, 0.045, 0.05, 0.5, 1.02, 0.33);
      bx(g, M.metalHi, 0.42, 0.045, 0.05, 0.5, 1.02, -0.33);
      return null;
    },
    bike(m) {
      const g = helperGrp(m);
      const M = m.M;
      /* 베이스 + 플라이휠(앞쪽 +x) + 시트 + 핸들바 */
      bx(g, M.metal, 1.15, 0.07, 0.12, 0, 0.05, 0.32);
      bx(g, M.metal, 1.15, 0.07, 0.12, 0, 0.05, -0.32);
      bx(g, M.metal, 0.08, 0.9, 0.08, 0.4, 0.5, 0);
      bx(g, M.metal, 0.08, 0.55, 0.08, -0.3, 0.3, 0);
      /* 플라이휠 */
      cy(g, M.metalHi, 0.23, 0.23, 0.06, 0.38, 0.36, 0, 0, 0, Math.PI / 2, 24);
      cy(g, M.metal, 0.09, 0.09, 0.075, 0.38, 0.36, 0, 0, 0, Math.PI / 2, 16);
      /* 크랭크 */
      cy(g, M.metal, 0.025, 0.025, 0.4, 0.1, 0.36, 0, Math.PI / 2, 0, 0, 10);
      bx(g, M.metalHi, 0.04, 0.3, 0.04, 0.1, 0.36, 0.16);
      bx(g, M.metalHi, 0.04, 0.3, 0.04, 0.1, 0.36, -0.16, 0, 0, 0);
      /* 시트 */
      bx(g, M.pad, 0.34, 0.07, 0.2, -0.27, 0.97, 0, 0, 0, 0);
      bx(g, M.metal, 0.06, 0.38, 0.06, -0.27, 0.76, 0);
      /* 핸들바 */
      bx(g, M.metal, 0.07, 0.62, 0.07, 0.5, 1.28, 0);
      cy(g, M.metalHi, 0.02, 0.02, 0.5, 0.58, 1.58, 0, Math.PI / 2, 0, 0, 12);
      bx(g, M.metal, 0.18, 0.025, 0.025, 0.49, 1.58, 0.25);
      bx(g, M.metal, 0.18, 0.025, 0.025, 0.49, 1.58, -0.25);
      bx(g, M.metalHi, 0.06, 0.24, 0.24, 0.62, 1.25, 0);
      return null;
    },
    rower(m) {
      const g = helperGrp(m);
      const M = m.M;
      /* 레일 + 플라이휠 하우징(+x) + 풋플레이트 + 시트 */
      bx(g, M.metal, 1.9, 0.07, 0.16, -0.15, 0.14, 0);
      bx(g, M.metal, 0.3, 0.1, 0.4, -0.35, 0.07, 0);
      bx(g, M.metal, 0.3, 0.1, 0.4, 0.8, 0.07, 0);
      cy(g, M.metalHi, 0.24, 0.24, 0.34, 0.75, 0.34, 0, 0, 0, Math.PI / 2, 24);
      cy(g, M.metal, 0.09, 0.09, 0.36, 0.75, 0.34, 0, 0, 0, Math.PI / 2, 16);
      bx(g, M.pad, 0.36, 0.07, 0.34, -0.2, 0.36, 0);             // 시트 (레일 위)
      bx(g, M.metal, 0.06, 0.16, 0.06, -0.2, 0.27, 0);
      bx(g, M.metal, 0.28, 0.44, 0.06, 0.32, 0.36, 0.12, -0.3);  // 풋플레이트
      bx(g, M.metal, 0.28, 0.44, 0.06, 0.32, 0.36, -0.12, -0.3);
      /* 핸들 + 체인 */
      const handle = new T.Group(); m.scene.add(handle);
      cy(handle, M.metalHi, 0.018, 0.018, 0.26, 0, 0, 0, Math.PI / 2, 0, 0, 10);
      const chain = strap(m, M.metal, 0.008);
      const anchor = new T.Vector3(0.6, 0.38, 0);
      return {
        update() {
          midWorld(m, m.R.gripL, m.R.gripR, handle.position);
          chain.setFromWorld(anchor, handle.position);
        }
      };
    }
  };

  /* ---------- WebGL 렌더러 — 앱에서는 하나를 공유한다 ----------
     스테이지는 화면에 하나만 보이므로(모달·플레이어) 렌더러/컨텍스트 하나를 새 스테이지 컨테이너로
     옮겨 쓴다. 종목을 연속으로 넘겨도 WebGL 컨텍스트가 쌓이거나 생성에 실패하지 않는다.
     (디버그 컨택트시트는 opts.shared === false 로 독립 렌더러를 만든다) */
  let sharedRenderer = null;
  let activeMount = null;
  let drag = null;

  function createRenderer() {
    let r;
    try {
      r = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      r.domElement.className = "s3d-canvas";
      r.domElement.style.touchAction = "pan-y";
    } catch (err) { return null; }
    return r;
  }
  function getSharedRenderer() {
    if (!sharedRenderer) sharedRenderer = createRenderer();
    return sharedRenderer;
  }

  /* 드래그 — 공유 캔버스에 한 번만 등록하고 activeMount 를 움직인다.
     touch-action: pan-y 이므로 가로 드래그만 잡고 세로 스와이프는 페이지 스크롤로 남긴다. */
  function bindSharedCanvas(renderer) {
    if (renderer._fit3dBound) return;
    renderer._fit3dBound = true;
    const c = renderer.domElement;
    c.addEventListener("pointerdown", e => {
      const m = activeMount;
      if (!m || m.disposed) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === "mouse" };
      c.classList.add("dragging");
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    c.addEventListener("pointermove", e => {
      const m = activeMount;
      if (!drag || !m || m.disposed || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.mouse && Math.abs(dy) > Math.abs(dx) * 1.4) return;
      drag.x = e.clientX; drag.y = e.clientY;
      m.userYaw = clamp(m.userYaw - dx * 0.011, -1.15, 1.15);
      if (drag.mouse) m.userElev = clamp(m.userElev + dy * 0.006, -0.12, 0.55);
      if (!m.running) { m.updateCamera(); m.frame(m.frozen ? m.phase : 0, performance.now() / 1000); }
    });
    const end = e => { if (drag && e.pointerId === drag.id) { drag = null; c.classList.remove("dragging"); } };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
  }

  /* ---------- 스테이지(마운트) 생성 ---------- */
  const mounts = new Set();

  function makeLights(scene) {
    const hemi = new T.HemisphereLight(0x9fb2d4, 0x0b0d11, 0.62);
    scene.add(hemi);
    const key = new T.DirectionalLight(0xfff6ea, 1.45);
    key.position.set(2.4, 4.2, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -2.4; key.shadow.camera.right = 2.4;
    key.shadow.camera.top = 2.8; key.shadow.camera.bottom = -1.0;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 14;
    key.shadow.bias = -0.0016; key.shadow.normalBias = 0.025;
    scene.add(key);
    const rim = new T.DirectionalLight(0x7fcfff, 0.82);
    rim.position.set(-2.6, 2.8, -3.0);
    scene.add(rim);
    const fill = new T.DirectionalLight(0xbcd2ff, 0.34);
    fill.position.set(-2.4, 1.1, 2.6);
    scene.add(fill);
  }

  function makeFloor(scene, M) {
    const g = new T.Group(); scene.add(g);
    const disc = new T.Mesh(new T.CircleGeometry(2.5, 64), M.floor);
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.0; disc.receiveShadow = true;
    g.add(disc);
    const mat = new T.Mesh(new T.CircleGeometry(1.25, 56), M.mat);
    mat.rotation.x = -Math.PI / 2; mat.position.y = 0.003; mat.receiveShadow = true;
    g.add(mat);
    const grid = new T.PolarGridHelper(2.05, 12, 5, 64, 0x4a596e, 0x35414f);
    grid.position.y = 0.006;
    grid.material.transparent = true; grid.material.opacity = 0.55; grid.material.depthWrite = false;
    g.add(grid);
    /* 민트 액센트 링 */
    const ring = new T.Mesh(new T.RingGeometry(1.26, 1.275, 72), new T.MeshBasicMaterial({ color: 0x2ee6a6, transparent: true, opacity: 0.5, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.007;
    g.add(ring);
    return g;
  }

  function fallback(el, key) {
    el.dataset.stage3dFailed = "1";
    const base = String(key).replace(/^ex:/, "");
    try {
      const svg = typeof window.animSVG === "function" ? window.animSVG(base) : "";
      el.innerHTML = `<div class="s3d-fallback">${svg}<span class="anim-live">● 루프</span></div>`;
    } catch (e) { el.innerHTML = ""; }
  }

  function resolveAnim(key) {
    const defs = window.FIT3D_ANIMS || {};
    const k = String(key || "walk");
    let def = defs[k];
    if (!def && k.indexOf("ex:") === 0) def = defs[k.slice(3)];
    if (!def) def = defs.walk;
    return def || null;
  }
  function resolveTargets(key) {
    const d = resolveAnim(key);
    if (d && d.targets && d.targets.length) return d.targets;
    const tg = window.FIT3D_TARGETS || {};
    const k = String(key || "");
    let t = tg[k];
    if (!t && k.indexOf("ex:") === 0) t = tg[k.slice(3)];
    if (!t) t = tg.walk;
    return t || ["quads"];
  }

  function mount(el, opts) {
    if (el._fit3dMount) return el._fit3dMount;
    const o = opts || {};
    const key = o.key || el.dataset.stage3d || "walk";
    const def = resolveAnim(key);
    if (!def) { fallback(el, key); return null; }

    const shared = o.shared !== false;
    let renderer;
    if (shared) {
      renderer = getSharedRenderer();
      if (!renderer) { fallback(el, key); return null; }
      bindSharedCanvas(renderer);
    } else {
      renderer = createRenderer();
      if (!renderer) { fallback(el, key); return null; }
    }

    const M = makeMaterials();
    const scene = new T.Scene();
    scene.background = new T.Color(24 / 255, 27 / 255, 32 / 255);   // #181b20 (선형 그대로)
    const camera = new T.PerspectiveCamera(34, 1.3, 0.1, 40);
    makeLights(scene);
    makeFloor(scene, M);
    const R = buildFigure(M);
    scene.add(R.root);

    const anim = compileAnim(def);
    const m = {
      el, key, def, anim, renderer, scene, camera, R, M, canvas: renderer.domElement, shared,
      userYaw: 0, userElev: 0, running: false, raf: 0, disposed: false,
      t0: performance.now(), pausedAt: 0, visible: true, phase: o.phase || 0, frozen: !!o.frozen,
      dist: 3.6, w: 0, h: 0
    };
    el.appendChild(m.canvas);
    el._fit3dMount = m;
    if (shared) activeMount = m;

    /* 타겟 민트 하이라이트 */
    const targets = resolveTargets(key);
    m.hlMats = [];
    targets.forEach(reg => {
      const mat = M[reg];
      if (!mat || m.hlMats.indexOf(mat) >= 0) return;
      mat.emissive = new T.Color(MINT);
      mat.emissiveIntensity = 0.0;
      if (mat.color) mat.color.setHex(0x6f8e88);
      m.hlMats.push(mat);
    });
    m.targets = targets;

    /* 소품 */
    try {
      if (def.bench) benchMesh(m, def.bench);
      const pb = def.prop && PROPS[def.prop];
      m.prop = pb ? pb(m) : null;
    } catch (err) { m.prop = null; }

    /* 1) 포즈 적용 → 2) 카메라 → 3) 소품 update → 4) 렌더 */
    function frame(ph, tsec) {
      applyPose(R, samplePose(anim, ph));
      /* 민트 하이라이트 호흡 */
      const pulse = 0.56 + 0.2 * Math.sin(tsec * 3.4);
      for (let i = 0; i < m.hlMats.length; i++) m.hlMats[i].emissiveIntensity = pulse;
      R.root.updateMatrixWorld(true);
      if (m.prop && m.prop.update) m.prop.update(ph, tsec);
      renderer.render(scene, camera);
    }
    m.frame = frame;

    function updateCamera() {
      const v = def.view || {};
      const yaw = (v.yaw !== undefined ? v.yaw : 0.44) + m.userYaw;
      const elev = clamp((v.elev !== undefined ? v.elev : 0.15) + m.userElev, 0.02, 0.9);
      const tx = v.tx || 0, ty = v.ty !== undefined ? v.ty : 0.92, tz = v.tz || 0;
      camera.position.set(
        tx + m.dist * Math.sin(yaw) * Math.cos(elev),
        ty + m.dist * Math.sin(elev),
        tz + m.dist * Math.cos(yaw) * Math.cos(elev)
      );
      camera.lookAt(tx, ty, tz);
    }
    m.updateCamera = updateCamera;

    function resize() {
      const w = el.clientWidth || 300, h = el.clientHeight || 220;
      if (w === m.w && h === m.h) return;
      m.w = w; m.h = h;
      if (shared && activeMount !== m) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      const v = def.view || {};
      const zoom = v.zoom || 1;
      const tanHalf = Math.tan(camera.fov * DEG / 2);
      const halfH = 0.98 * zoom, halfW = 1.02 * zoom;
      m.dist = Math.max(halfH / tanHalf, halfW / (tanHalf * aspect)) * 1.04;
      camera.updateProjectionMatrix();
      updateCamera();
      if (!m.running) frame(m.frozen ? m.phase : ((performance.now() - m.t0) / 1000 / anim.dur) % 1, performance.now() / 1000);
    }
    m.resize = resize;
    /* 공유 렌더러가 다른 마운트로 옮겨간 뒤 다시 이 마운트가 활성화되면 크기를 다시 맞춘다 */
    m.claim = function () {
      if (!shared) return;
      activeMount = m;
      m.w = 0; m.h = 0;
      resize();
    };

    function loop(now) {
      if (m.disposed || !m.running) return;
      m.raf = requestAnimationFrame(loop);
      const tsec = (now - m.t0) / 1000;
      const ph = m.frozen ? m.phase : ((tsec / anim.dur) % 1);
      frame(ph, tsec);
    }
    m.loop = loop;

    function start() {
      if (m.running || m.disposed || m.frozen) return;
      m.running = true;
      m.t0 = performance.now() - (m.phaseResume || 0) * 1000;
      m.raf = requestAnimationFrame(loop);
    }
    function stop() {
      if (!m.running) return;
      m.phaseResume = ((performance.now() - m.t0) / 1000) % anim.dur;
      m.running = false;
      cancelAnimationFrame(m.raf);
    }
    m.start = start; m.stop = stop;

    /* 리사이즈 */
    if (window.ResizeObserver) {
      m.ro = new ResizeObserver(() => {
        if (m.disposed) return;
        if (shared) { if (activeMount === m) resize(); else { m.w = 0; m.h = 0; } }
        else resize();
      });
      m.ro.observe(el);
    }
    m.onWinResize = () => resize();
    window.addEventListener("resize", m.onWinResize);

    /* 화면 밖/숨김 → rAF 일시정지 */
    if (window.IntersectionObserver) {
      m.io = new IntersectionObserver(entries => {
        const ent = entries[entries.length - 1];
        m.visible = ent.isIntersecting && ent.intersectionRatio > 0.01;
        if (m.visible) start(); else stop();
      }, { threshold: [0, 0.02] });
      m.io.observe(el);
    }
    const onVis = () => { if (document.hidden) stop(); else if (m.visible) start(); };
    document.addEventListener("visibilitychange", onVis);
    m.onVis = onVis;

    /* 첫 프레임 */
    resize();
    frame(m.frozen ? m.phase : 0, 0);
    if (!o.frozen) start();

    mounts.add(m);
    return m;
  }

  function dispose(m) {
    if (!m || m.disposed) return;
    m.disposed = true;
    cancelAnimationFrame(m.raf);
    try { if (m.io) m.io.disconnect(); } catch (e) { /* ignore */ }
    try { if (m.ro) m.ro.disconnect(); } catch (e) { /* ignore */ }
    window.removeEventListener("resize", m.onWinResize);
    document.removeEventListener("visibilitychange", m.onVis);
    if (activeMount === m) activeMount = null;
    Object.keys(m.M).forEach(k => { try { m.M[k].dispose(); } catch (e) { /* ignore */ } });
    /* 공유 렌더러는 유지하고, 독립 렌더러(디버그)만 해제한다. 캔버스는 DOM에서 떼어 낸다 */
    try { if (m.canvas.parentNode === m.el) m.canvas.remove(); } catch (e) { /* ignore */ }
    if (!m.shared) {
      try { m.renderer.dispose(); m.renderer.forceContextLoss(); } catch (e) { /* ignore */ }
    }
    if (m.el && m.el._fit3dMount === m) m.el._fit3dMount = null;
    mounts.delete(m);
  }

  function scan(rootEl) {
    /* DOM에서 떨어진 마운트 정리 */
    mounts.forEach(m => { if (!m.el.isConnected) dispose(m); });
    const scope = rootEl || document;
    const list = scope.querySelectorAll ? scope.querySelectorAll("[data-stage3d]") : [];
    list.forEach(el => {
      if (el._fit3dMount || el.dataset.stage3dFailed) return;
      mount(el);
    });
    /* rootEl 자체가 스테이지인 경우 */
    if (scope.matches && scope.matches("[data-stage3d]") && !scope._fit3dMount && !scope.dataset.stage3dFailed) mount(scope);
    /* 공유 렌더러는 하나뿐 — rootEl 이 지정되면 그 밖의 이전 마운트는 접어서 캔버스를 회수한다 */
    if (rootEl && rootEl.contains) {
      mounts.forEach(m => { if (m.shared && !rootEl.contains(m.el)) dispose(m); });
      const live = Array.from(mounts).filter(m => rootEl.contains(m.el) && !m.disposed);
      if (live.length && activeMount !== live[live.length - 1]) live[live.length - 1].claim();
    }
  }
  function release(rootEl) {
    mounts.forEach(m => {
      if (!rootEl) { dispose(m); return; }
      if (m.el === rootEl || (rootEl.contains && rootEl.contains(m.el))) dispose(m);
    });
    mounts.forEach(m => { if (!m.el.isConnected) dispose(m); });
  }

  /* 페이지 이탈/숨김 시 DOM에서 사라진 마운트 자동 해제 */
  if (window.MutationObserver) {
    const mo = new MutationObserver(() => { mounts.forEach(m => { if (!m.el.isConnected) dispose(m); }); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }

  let webglOK = null;
  function supported() {
    if (webglOK === null) {
      try {
        const c = document.createElement("canvas");
        webglOK = !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
      } catch (e) { webglOK = false; }
    }
    return webglOK;
  }

  window.FIT3D = {
    supported, scan, release, mount, dispose,
    _mounts: mounts,
    debugCount: () => mounts.size
  };
})();
