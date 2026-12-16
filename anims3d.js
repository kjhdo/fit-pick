/* =========================================================
   FITPICK v2.1 — 실시간 3D 마네킹 66종 모션 데이터 (stage3d.js 가 읽는다)
   키: 웜업·쿨다운 27종(anims.js ANIM_META 와 동일) + 본 운동 39종("ex:" 없이 id 그대로)
   프레임 t∈[0,1) · 보간은 코사인 이징(linear:true 면 선형)
   포즈 규약은 stage3d.js 상단 주석 참고 (단위: 도, 위치: m, y 는 선 자세 골반 기준 오프셋)
   view: { yaw(라디안, +면 카메라가 인체의 왼쪽/+x 쪽으로), elev, zoom, ty(시선 높이), tx, tz }
   ========================================================= */
(function () {
  const A = window.FIT3D_ANIMS = {};

  /* ===================== 웜업 · 쿨다운 27 ===================== */

  /* 걷기 — 제자리 걷기 */
  A.walk = {
    dur: 1.35, view: { yaw: 0.55 },
    targets: ["quads", "calves", "glutes"],
    base: { shL: [-16, 6, 0], shR: [-16, 6, 0], elL: 22, elR: 22 },
    frames: [
      { t: 0, p: { hipL: [26, 2, 0], knL: 5, anL: 6, hipR: [-16, 2, 0], knR: 26, anR: 12, shL: [-24, 6, 0], shR: [24, 6, 0], elR: 32, sy: 5, y: 0.0 } },
      { t: 0.25, p: { hipL: [4, 2, 0], knL: 8, anL: 2, hipR: [10, 2, 0], knR: 58, anR: 0, shL: [0, 6, 0], shR: [0, 6, 0], y: 0.022 } },
      { t: 0.5, p: { hipR: [26, 2, 0], knR: 5, anR: 6, hipL: [-16, 2, 0], knL: 26, anL: 12, shR: [24, 6, 0], shL: [-24, 6, 0], elL: 32, sy: -5, y: 0.0 } },
      { t: 0.75, p: { hipR: [4, 2, 0], knR: 8, anR: 2, hipL: [10, 2, 0], knL: 58, anL: 0, shL: [0, 6, 0], shR: [0, 6, 0], y: 0.022 } }
    ]
  };

  /* A스킵 — 제자리 스킵, 무릎 높이 + 팔 스윙 */
  A["a-skip"] = {
    dur: 1.0, view: { yaw: 0.5 },
    targets: ["quads", "calves", "glutes"],
    base: { sx: 4 },
    frames: [
      { t: 0, p: { hipL: [78, 4, 0], knL: 70, anL: 8, hipR: [4, 2, 0], knR: 8, anR: -18, shR: [42, 8, 0], elR: 88, shL: [-28, 8, 0], elL: 58, y: 0.01 } },
      { t: 0.25, p: { hipL: [35, 4, 0], knL: 48, hipR: [10, 2, 0], knR: 22, anR: -26, shR: [10, 8, 0], elR: 76, shL: [-8, 8, 0], elL: 70, y: 0.07 } },
      { t: 0.5, p: { hipR: [78, 4, 0], knR: 70, anR: 8, hipL: [4, 2, 0], knL: 8, anL: -18, shL: [42, 8, 0], elL: 88, shR: [-28, 8, 0], elR: 58, y: 0.01 } },
      { t: 0.75, p: { hipR: [35, 4, 0], knR: 48, hipL: [10, 2, 0], knL: 22, anL: -26, shL: [10, 8, 0], elL: 76, shR: [-8, 8, 0], elR: 70, y: 0.07 } }
    ]
  };

  /* 고양이–소 — 네발기기 자세에서 척추 굴곡↔신전 */
  A["cat-cow"] = {
    dur: 3.2, view: { yaw: 1.0, elev: 0.22, ty: 0.45, zoom: 1.06 },
    targets: ["back", "core"],
    base: { bx: 82, by: 0, x: 0.0, y: -0.455, z: -0.12, hipL: [90, 8, 0], hipR: [90, 8, 0], knL: 90, knR: 90, shL: [104, 12, 0], shR: [104, 12, 0], elL: 14, elR: 14, anL: 20, anR: 20 },
    frames: [
      { t: 0, p: { sx: 26, hx: 22, px: 8, y: -0.445 } },
      { t: 0.5, p: { sx: -18, hx: -26, px: -10, y: -0.46, shL: [100, 12, 0], shR: [100, 12, 0] } }
    ]
  };

  /* 폼롤러 흉추 펴기 — 등 아래 롤러, 무릎 세우고 위아래로 굴리기 */
  A["foam-roller"] = {
    dur: 2.8, view: { yaw: 1.1, elev: 0.22, ty: 0.42, zoom: 1.08 },
    targets: ["back", "chest"],
    prop: "foamRoller",
    base: { bx: -90, by: -90, x: 0.1, y: -0.84, hipL: [42, 8, 0], hipR: [42, 8, 0], knL: 95, knR: 95, anL: 0, anR: 0,
            shL: [118, 38, 22], shR: [118, 38, 22], elL: 118, elR: 118, hx: 6 },
    frames: [
      { t: 0, p: { x: 0.12, sx: -8 } },
      { t: 0.5, p: { x: -0.18, sx: 14 } }
    ]
  };

  /* 도어웨이 가슴 스트레칭 — 문틀에 팔을 대고 몸을 회전 */
  A.doorway = {
    dur: 3.2, view: { yaw: 0.42, elev: 0.14, ty: 1.0 },
    targets: ["chest", "shoulders"],
    prop: "doorway",
    base: { x: -0.12, shR: [10, 78, -60], elR: 82, shL: [-4, 12, 0], elL: 16, knL: 12, knR: 12, hx: -2 },
    frames: [
      { t: 0, p: { by: 0, sy: -10, z: 0, y: 0.0 } },
      { t: 0.5, p: { by: -10, sy: -22, z: 0.1, y: -0.02 } }
    ]
  };

  /* 밴드 외회전 — 팔꿈치를 몸에 붙이고 전완을 바깥으로 */
  A["band-er"] = {
    dur: 2.4, view: { yaw: 0.55 },
    targets: ["shoulders"],
    prop: "band",
    base: { shL: [4, 8, -35], shR: [4, 8, 35], elL: 92, elR: 92, knL: 3, knR: 3 },
    frames: [
      { t: 0, p: { shL: [4, 8, -32], shR: [4, 8, 32] } },
      { t: 0.5, p: { shL: [4, 8, 42], shR: [4, 8, -42], sy: -2 } }
    ]
  };

  /* 밴드 풀어파트 — 팔을 앞으로 뻗고 밴드를 가슴 높이에서 벌리기 */
  A["band-pull-apart"] = {
    dur: 2.4, view: { yaw: 0.5 },
    targets: ["back", "shoulders"],
    prop: "band",
    base: { sx: -3 },
    frames: [
      { t: 0, p: { shL: [86, 4, 0], shR: [86, 4, 0], elL: 16, elR: 16 } },
      { t: 0.5, p: { shL: [14, 82, 0], shR: [14, 82, 0], elL: 8, elR: 8, sx: -6, sy: 0 } }
    ]
  };

  /* 월 슬라이드 — 벽에 등을 대고 팔을 위로 미끄러뜨리기 */
  A["wall-slide"] = {
    dur: 2.8, view: { yaw: 0.5 },
    targets: ["shoulders", "back"],
    prop: "wall",
    base: { z: -0.12, knL: 10, knR: 10, anL: 4, anR: 4, shL: [8, 84, -20], shR: [8, 84, 20], elL: 90, elR: 90, hx: -4 },
    frames: [
      { t: 0, p: { shL: [8, 84, -20], shR: [8, 84, 20], elL: 90, elR: 90, shrug: 0.0 } },
      { t: 0.5, p: { shL: [18, 132, -20], shR: [18, 132, 20], elL: 22, elR: 22, shrug: 0.035, y: 0.025 } }
    ]
  };

  /* 어깨 원 그리기 — 팔을 크게 돌리기 */
  A["shoulder-circle"] = {
    dur: 2.8, view: { yaw: 0.42, zoom: 1.04 },
    targets: ["shoulders"],
    base: { elL: 8, elR: 8 },
    frames: [
      { t: 0, p: { shL: [18, 14, 0], shR: [18, 14, 0] } },
      { t: 0.25, p: { shL: [118, 22, 0], shR: [118, 22, 0] } },
      { t: 0.5, p: { shL: [168, 14, 0], shR: [168, 14, 0] } },
      { t: 0.75, p: { shL: [40, 70, 0], shR: [40, 70, 0] } }
    ]
  };

  /* 쓰레드 니들 — 네발기기에서 한 팔을 몸 밑으로 넣어 흉추 회전 */
  A["thread-needle"] = {
    dur: 3.2, view: { yaw: 0.95, elev: 0.28, ty: 0.44, zoom: 1.1 },
    targets: ["back", "shoulders"],
    base: { bx: 82, y: -0.455, z: -0.12, hipL: [90, 8, 0], hipR: [90, 8, 0], knL: 90, knR: 90, shL: [104, 12, 0], elL: 14, anL: 20, anR: 20 },
    frames: [
      { t: 0, p: { shR: [104, 12, 0], elR: 14, sy: 0, sx: 4, hx: 0 } },
      { t: 0.5, p: { shR: [118, -34, -20], elR: 22, sy: -30, sx: 14, hx: 14, hz: -12, shL: [100, 14, 0], y: -0.44 } }
    ]
  };

  /* 흉추 회전 — 네발기기에서 손을 머리 뒤로, 팔꿈치를 위로/아래로 */
  A["thoracic-rotation"] = {
    dur: 2.8, view: { yaw: 0.75, elev: 0.26, ty: 0.46, zoom: 1.08 },
    targets: ["back"],
    base: { bx: 82, y: -0.455, z: -0.12, hipL: [90, 8, 0], hipR: [90, 8, 0], knL: 90, knR: 90, anL: 20, anR: 20,
            shR: [104, 12, 0], elR: 14, shL: [22, 86, 40], elL: 128 },
    frames: [
      { t: 0, p: { sy: -28, sx: 8, hx: 6 } },
      { t: 0.5, p: { sy: 30, sx: 4, hx: -4 } }
    ]
  };

  /* 힙힌지 — 팔을 가슴 앞에 모으고 엉덩이를 뒤로 */
  A["hip-hinge"] = {
    dur: 2.8, view: { yaw: 1.02 },
    targets: ["hamstrings", "glutes"],
    base: { shL: [72, 4, 0], shR: [72, 4, 0], elL: 96, elR: 96, knL: 5, knR: 5 },
    frames: [
      { t: 0, p: { px: 0, z: 0, y: 0.0, knL: 5, knR: 5, sx: 0, hx: 0 } },
      { t: 0.5, p: { px: 72, z: -0.15, y: -0.05, knL: 18, knR: 18, sx: 8, hx: -18, shL: [78, 4, 0], shR: [78, 4, 0] } }
    ]
  };

  /* 맨몸 스쿼트 */
  A.squat = {
    dur: 2.8, view: { yaw: 0.62 },
    targets: ["quads", "glutes"],
    base: {},
    frames: [
      { t: 0, p: { y: 0, z: 0, hipL: [0, 6, 0], hipR: [0, 6, 0], knL: 2, knR: 2, anL: 0, anR: 0, sx: 2,
                   shL: [6, 10, 0], shR: [6, 10, 0], elL: 10, elR: 10, hx: -2 } },
      { t: 0.5, p: { y: -0.49, z: -0.25, hipL: [95, 12, 0], hipR: [95, 12, 0], knL: 115, knR: 115, anL: 20, anR: 20, sx: 28,
                     shL: [86, 10, 0], shR: [86, 10, 0], elL: 14, elR: 14, hx: -10 } }
    ]
  };

  /* 레그 스윙 — 한 다리를 앞뒤로 흔들기 */
  A["leg-swing"] = {
    dur: 1.8, view: { yaw: 1.05 },
    targets: ["hamstrings", "glutes"],
    base: { knR: 5, shL: [0, 22, 0], shR: [0, 22, 0], elL: 14, elR: 14 },
    frames: [
      { t: 0, p: { hipL: [62, 4, 0], knL: 6, anL: 4, sx: -4 } },
      { t: 0.5, p: { hipL: [-24, 4, 0], knL: 12, anL: 0, sx: 6 } }
    ]
  };

  /* 런지 — 앞다리 굽혔다 펴기 */
  A.lunge = {
    dur: 2.8, view: { yaw: 1.02 },
    targets: ["quads", "glutes"],
    base: { shL: [-4, 14, -10], shR: [-4, 14, -10], elL: 82, elR: 82, sx: 4, hx: -4 },
    frames: [
      { t: 0, p: { y: -0.14, hipL: [52, 4, 0], knL: 58, anL: 6, hipR: [-12, 4, 0], knR: 22, anR: 12 } },
      { t: 0.5, p: { y: -0.39, hipL: [85, 4, 0], knL: 90, anL: 5, hipR: [-16, 4, 0], knR: 42, anR: 18, sx: 8 } }
    ]
  };

  /* 사이드 런지 — 한쪽으로 앉으며 내전근 스트레칭 */
  A["side-lunge"] = {
    dur: 3.0, view: { yaw: 0.4 },
    targets: ["quads", "glutes"],
    base: { shL: [48, 12, 0], shR: [48, 12, 0], elL: 20, elR: 20, hx: -4 },
    frames: [
      { t: 0, p: { x: 0, y: 0, hipL: [0, 8, 0], hipR: [0, 8, 0], knL: 2, knR: 2, sx: 2 } },
      { t: 0.5, p: { x: 0.2, y: -0.3, hipL: [62, 34, 0], knL: 78, anL: 8, hipR: [4, 22, 0], knR: 4, anR: -6, sx: 22, sz: 6 } },
      { t: 1.0, p: { x: 0, y: 0, hipL: [0, 8, 0], hipR: [0, 8, 0], knL: 2, knR: 2, sx: 2 } }
    ]
  };

  /* 카프 레이즈 — 제자리 발뒤꿈치 들기 */
  A["calf-raise"] = {
    dur: 2.0, view: { yaw: 0.55 },
    targets: ["calves"],
    base: { shL: [0, 14, 0], shR: [0, 14, 0], elL: 10, elR: 10 },
    frames: [
      { t: 0, p: { y: 0, anL: 0, anR: 0 } },
      { t: 0.5, p: { y: 0.07, anL: -32, anR: -32 } }
    ]
  };

  /* 종아리 스트레칭 — 벽에 손을 대고 뒷다리 종아리 늘이기 */
  A["calf-stretch"] = {
    dur: 3.2, view: { yaw: 0.55, elev: 0.14 },
    targets: ["calves"],
    prop: "wall",
    propOpts: { z: 0.0 },
    base: { by: 90, x: -0.18, z: 0.0, shL: [78, 12, 0], shR: [78, 12, 0], elL: 16, elR: 16,
            hipL: [28, 4, 0], knL: 45, anL: 0, hipR: [-22, 2, 0], knR: 4, anR: 18, sx: 12, px: 6, hx: -4 },
    frames: [
      { t: 0, p: { sx: 8, px: 4, hipR: [-18, 2, 0], z: 0.02, y: -0.02 } },
      { t: 0.5, p: { sx: 18, px: 10, hipR: [-26, 2, 0], z: 0.08, y: -0.04 } }
    ]
  };

  /* 글루트 브리지 — 누워서 엉덩이 들기 */
  A["glute-bridge"] = {
    dur: 2.8, view: { yaw: 0.5, elev: 0.2, ty: 0.42, zoom: 1.0 },
    targets: ["glutes", "hamstrings", "core"],
    base: { bx: -90, by: -90, x: 0.12, y: -0.84, hipL: [42, 8, 0], hipR: [42, 8, 0], knL: 95, knR: 95, anL: 0, anR: 0,
            shL: [0, 14, 0], shR: [0, 14, 0], elL: 10, elR: 10, sx: 0 },
    frames: [
      { t: 0, p: { y: -0.84, hipL: [42, 8, 0], hipR: [42, 8, 0], knL: 95, knR: 95 } },
      { t: 0.5, p: { y: -0.53, hipL: [4, 8, 0], hipR: [4, 8, 0], knL: 85, knR: 85, sx: -8, px: -8 } }
    ]
  };

  /* 대퇴사두 스트레칭 — 서서 발목을 뒤로 잡고 허벅지 앞 늘이기 */
  A["quad-stretch"] = {
    dur: 3.2, view: { yaw: 1.05 },
    targets: ["quads"],
    base: { knR: 5, shR: [0, 26, 0], elR: 12, sx: 6, hx: 2, hipL: [-12, 2, 0], knL: 128, anL: 10,
            shL: [-34, 14, -10], elL: 46 },
    frames: [
      { t: 0, p: { px: 2, y: 0 } },
      { t: 0.5, p: { px: 8, y: -0.02, knL: 134, shL: [-40, 14, -10], elL: 52 } }
    ]
  };

  /* 햄스트링 스트레칭 — 바닥에 앉아 다리 뻗고 상체 숙이기 */
  A["hamstring-stretch"] = {
    dur: 3.4, view: { yaw: 0.95, elev: 0.2, ty: 0.5, zoom: 1.04 },
    targets: ["hamstrings"],
    base: { x: 0.0, y: -0.84, z: -0.3, hipL: [88, 6, 0], hipR: [88, 6, 0], knL: 0, knR: 0, anL: 18, anR: 18, sx: 14, hx: 6,
            shL: [64, 14, 0], shR: [64, 14, 0], elL: 10, elR: 10 },
    frames: [
      { t: 0, p: { sx: 12, hx: 4, shL: [58, 14, 0], shR: [58, 14, 0], elL: 20, elR: 20, px: 0 } },
      { t: 0.5, p: { sx: 44, hx: 16, shL: [82, 10, 0], shR: [82, 10, 0], elL: 6, elR: 6, px: 12 } }
    ]
  };

  /* 둔근(4자) 스트레칭 — 누워서 한쪽 발목을 반대 무릎에 올리고 당기기 */
  A.figure4 = {
    dur: 3.4, view: { yaw: 0.55, elev: 0.22, ty: 0.42, zoom: 0.98 },
    targets: ["glutes"],
    base: { bx: -90, by: -90, x: 0.1, y: -0.84, hipL: [72, 18, 0], knL: 68, hipR: [52, 26, 20], knR: 96, anL: 0, anR: 0,
            shL: [30, 16, 0], shR: [30, 16, 0], elL: 52, elR: 52, hx: 8 },
    frames: [
      { t: 0, p: { hipL: [62, 18, 0], knL: 58, shL: [24, 16, 0], shR: [24, 16, 0], y: -0.84 } },
      { t: 0.5, p: { hipL: [88, 22, 0], knL: 76, shL: [42, 14, 0], shR: [42, 14, 0], y: -0.81, hx: 14 } }
    ]
  };

  /* 광배 스트레칭 — 한 팔을 머리 위로 올려 옆으로 굽히기 */
  A["lat-stretch"] = {
    dur: 3.4, view: { yaw: 0.32, elev: 0.12 },
    targets: ["back"],
    base: { shL: [170, 12, 0], elL: 12, shR: [0, 10, 0], elR: 12, knL: 3, knR: 3 },
    frames: [
      { t: 0, p: { sz: 8, x: 0, y: 0.0, shL: [164, 14, 0] } },
      { t: 0.5, p: { sz: 26, x: -0.08, y: -0.01, shL: [176, 8, 0], hz: 12 } }
    ]
  };

  /* 목·승모 이완 — 고개를 옆으로 기울여 손으로 살짝 당기기 */
  A["neck-trap"] = {
    dur: 3.4, view: { yaw: 0.28, elev: 0.1, ty: 1.05, zoom: 0.86 },
    targets: ["shoulders", "back"],
    base: { shR: [138, 34, 30], elR: 118, shL: [0, 8, 0], elL: 10, knL: 2, knR: 2, shrug: -0.012 },
    frames: [
      { t: 0, p: { hz: 14, hy: 0 } },
      { t: 0.5, p: { hz: 30, hy: -4, shR: [142, 40, 30], elR: 124, sz: 4 } }
    ]
  };

  /* 크로스바디 어깨 스트레칭 */
  A.crossbody = {
    dur: 3.2, view: { yaw: 0.34 },
    targets: ["shoulders"],
    base: { shL: [72, -22, 0], elL: 26, shR: [62, 12, 0], elR: 86, sy: -8, knL: 2, knR: 2 },
    frames: [
      { t: 0, p: { shL: [70, -20, 0], sy: -6, shR: [58, 12, 0] } },
      { t: 0.5, p: { shL: [74, -40, 0], sy: -15, shR: [66, 14, 0], hx: 4 } }
    ]
  };

  /* 호흡 정리 — 팔을 옆으로 들어 올렸다 내리며 천천히 호흡 */
  A.breathing = {
    dur: 6.0, view: { yaw: 0.36 },
    targets: ["chest", "core"],
    base: { elL: 10, elR: 10, knL: 2, knR: 2 },
    frames: [
      { t: 0, p: { shL: [4, 8, 0], shR: [4, 8, 0], sx: 1, y: 0.0, hx: 0 } },
      { t: 0.4, p: { shL: [28, 78, 0], shR: [28, 78, 0], sx: -6, y: 0.015, hx: -6 } },
      { t: 0.55, p: { shL: [30, 82, 0], shR: [30, 82, 0], sx: -7, y: 0.018, hx: -6 } },
      { t: 0.92, p: { shL: [4, 8, 0], shR: [4, 8, 0], sx: 1, y: 0.0, hx: 0 } }
    ]
  };

  /* 푸시업 — 손바닥으로 바닥 밀기 */
  A.pushup = {
    dur: 2.6, view: { yaw: 0.5, elev: 0.22, ty: 0.42, zoom: 1.04 },
    targets: ["chest", "arms"],
    base: { bx: 76, by: 90, x: 0.06, y: -0.62, z: 0, shL: [96, 14, 0], shR: [96, 14, 0], elL: 6, elR: 6,
            hipL: [2, 6, 0], hipR: [2, 6, 0], knL: 4, knR: 4, anL: 30, anR: 30, sx: 2, hx: -24, shrug: 0 },
    frames: [
      { t: 0, p: { y: -0.62, bx: 76, shL: [96, 14, 0], shR: [96, 14, 0], elL: 6, elR: 6 } },
      { t: 0.5, p: { y: -0.79, bx: 83, shL: [76, 22, 0], shR: [76, 22, 0], elL: 96, elR: 96, hx: -16 } }
    ]
  };

  /* ===================== 본 운동 39 ===================== */

  /* 레그프레스 — 45° 레그프레스 머신에서 다리 밀기 */
  A["leg-press"] = {
    dur: 2.8, view: { yaw: 0.98, elev: 0.2, ty: 0.72, zoom: 1.16 },
    targets: ["quads", "glutes"],
    prop: "legPress",
    base: { bx: -26, x: 0, y: -0.43, z: -0.1, hipL: [104, 10, 0], hipR: [104, 10, 0], knL: 112, knR: 112, anL: 8, anR: 8,
            shL: [18, 26, 0], shR: [18, 26, 0], elL: 32, elR: 32, sx: 6, hx: 4 },
    frames: [
      { t: 0, p: { hipL: [104, 10, 0], hipR: [104, 10, 0], knL: 112, knR: 112 } },
      { t: 0.5, p: { hipL: [110, 10, 0], hipR: [110, 10, 0], knL: 24, knR: 24, anL: -8, anR: -8 } }
    ]
  };

  /* 핵스쿼트 — 등 패드에 기대 앉았다 서기 */
  A["hack-squat"] = {
    dur: 2.8, view: { yaw: 0.95, elev: 0.2, ty: 0.85, zoom: 1.16 },
    targets: ["quads", "glutes"],
    prop: "hackSquat",
    base: { bx: -12, z: -0.06, shL: [24, 38, 0], shR: [24, 38, 0], elL: 96, elR: 96, hx: -4 },
    frames: [
      { t: 0, p: { y: 0.0, z: -0.06, hipL: [8, 8, 0], hipR: [8, 8, 0], knL: 10, knR: 10, anL: 4, anR: 4 } },
      { t: 0.5, p: { y: -0.44, z: -0.2, hipL: [82, 10, 0], hipR: [82, 10, 0], knL: 104, knR: 104, anL: 22, anR: 22, sx: 8 } }
    ]
  };

  /* 바벨 백 스쿼트 */
  A["barbell-squat"] = {
    dur: 2.9, view: { yaw: 0.62 },
    targets: ["quads", "glutes"],
    prop: "barbellBack",
    base: { shL: [-28, 52, 0], shR: [-28, 52, 0], elL: 108, elR: 108, shrug: 0.012 },
    frames: [
      { t: 0, p: { y: 0, z: 0, hipL: [0, 8, 0], hipR: [0, 8, 0], knL: 2, knR: 2, anL: 0, anR: 0, sx: 2, hx: 0 } },
      { t: 0.5, p: { y: -0.5, z: -0.26, hipL: [98, 12, 0], hipR: [98, 12, 0], knL: 120, knR: 120, anL: 22, anR: 22, sx: 24, hx: -8 } }
    ]
  };

  /* 루마니안 데드리프트 — 바벨을 다리 앞으로 */
  A.rdl = {
    dur: 2.9, view: { yaw: 1.02, elev: 0.16 },
    targets: ["hamstrings", "glutes"],
    prop: "barbell",
    base: { shL: [8, 8, 0], shR: [8, 8, 0], elL: 6, elR: 6, knL: 8, knR: 8, hx: -6, shrug: 0 },
    frames: [
      { t: 0, p: { px: 0, z: 0, y: 0, sx: 2, knL: 8, knR: 8, shL: [8, 8, 0], shR: [8, 8, 0] } },
      { t: 0.5, p: { px: 76, z: -0.18, y: -0.1, sx: 6, knL: 22, knR: 22, hx: -22, shL: [12, 8, 0], shR: [12, 8, 0] } }
    ]
  };

  /* 레그컬 — 엎드려 누워 무릎 굽혔다 펴기 */
  A["leg-curl"] = {
    dur: 2.6, view: { yaw: 0.55, elev: 0.26, ty: 0.5, zoom: 1.15 },
    targets: ["hamstrings"],
    prop: "legCurlBench",
    base: { bx: 90, by: 90, x: 0.02, y: -0.4, z: 0, hipL: [8, 4, 0], hipR: [8, 4, 0], knL: 14, knR: 14,
            shL: [34, 22, 0], shR: [34, 22, 0], elL: 42, elR: 42, hx: -30 },
    frames: [
      { t: 0, p: { knL: 14, knR: 14, hipL: [8, 4, 0], hipR: [8, 4, 0] } },
      { t: 0.5, p: { knL: 108, knR: 108, hipL: [4, 4, 0], hipR: [4, 4, 0] } }
    ]
  };

  /* 레그익스텐션 — 앉아서 무릎 펴기 */
  A["leg-extension"] = {
    dur: 2.4, view: { yaw: 1.02, elev: 0.16, ty: 0.62, zoom: 1.1 },
    targets: ["quads"],
    prop: "legExtMachine",
    base: { y: -0.44, z: -0.02, hipL: [88, 8, 0], hipR: [88, 8, 0], shL: [8, 20, 0], shR: [8, 20, 0], elL: 46, elR: 46, hx: 2 },
    frames: [
      { t: 0, p: { knL: 96, knR: 96, anL: 4, anR: 4 } },
      { t: 0.5, p: { knL: 8, knR: 8, anL: 10, anR: 10, sx: -2 } }
    ]
  };

  /* 덤벨 런지 */
  A["db-lunge"] = {
    dur: 2.8, view: { yaw: 1.02 },
    targets: ["quads", "glutes"],
    prop: "dumbbells",
    base: { shL: [0, 10, 0], shR: [0, 10, 0], elL: 8, elR: 8, sx: 4, hx: -4, shrug: 0 },
    frames: [
      { t: 0, p: { y: -0.14, hipL: [52, 4, 0], knL: 58, anL: 6, hipR: [-12, 4, 0], knR: 22, anR: 12 } },
      { t: 0.5, p: { y: -0.39, hipL: [85, 4, 0], knL: 90, anL: 5, hipR: [-16, 4, 0], knR: 42, anR: 18, sx: 6 } }
    ]
  };

  /* 불가리안 스플릿 스쿼트 — 뒷발을 벤치에 */
  A.bulgarian = {
    dur: 2.8, view: { yaw: 1.02, elev: 0.16, ty: 0.72, zoom: 1.08 },
    targets: ["glutes", "quads"],
    prop: "dumbbells",
    bench: { cx: 0, cz: -0.74, top: 0.45, len: 1.0, alongZ: true },
    base: { x: 0, z: 0.06, shL: [0, 10, 0], shR: [0, 10, 0], elL: 8, elR: 8, hx: -2, sx: 4 },
    frames: [
      { t: 0, p: { y: -0.2, hipL: [56, 4, 0], knL: 56, anL: 6, hipR: [-18, 4, 0], knR: 72, anR: 0, sx: 4 } },
      { t: 0.5, p: { y: -0.4, hipL: [86, 4, 0], knL: 96, anL: 8, hipR: [-24, 4, 0], knR: 96, anR: 0, sx: 12 } }
    ]
  };

  /* 힙쓰러스트 — 벤치에 등을 대고 바벨 힙 익스텐션 */
  A["hip-thrust"] = {
    dur: 2.8, view: { yaw: 0.5, elev: 0.22, ty: 0.5, zoom: 1.12 },
    targets: ["glutes", "hamstrings"],
    prop: "barbellHip",
    bench: { cx: 0.42, cz: 0, top: 0.45, len: 0.95, alongZ: false },
    base: { bx: -90, by: -90, x: 0.1, y: -0.82, z: 0, hipL: [50, 8, 0], hipR: [50, 8, 0], knL: 94, knR: 94, anL: 0, anR: 0,
            shL: [28, 36, 0], shR: [28, 36, 0], elL: 104, elR: 104, hx: -4 },
    frames: [
      { t: 0, p: { y: -0.82, hipL: [50, 8, 0], hipR: [50, 8, 0], knL: 94, knR: 94, px: 0 } },
      { t: 0.5, p: { y: -0.44, hipL: [8, 8, 0], hipR: [8, 8, 0], knL: 86, knR: 86, sx: -4, px: -8 } }
    ]
  };

  /* 시티드로우 — 앉아서 케이블 핸들 당기기 */
  A["seated-row"] = {
    dur: 2.6, view: { yaw: 1.02, elev: 0.16, ty: 0.7, zoom: 1.14 },
    targets: ["back", "arms"],
    prop: "seatedRow",
    base: { y: -0.43, z: -0.02, hipL: [84, 12, 0], hipR: [84, 12, 0], knL: 32, knR: 32, anL: 12, anR: 12, hx: 0 },
    frames: [
      { t: 0, p: { sx: 24, px: 6, shL: [76, 10, 0], shR: [76, 10, 0], elL: 8, elR: 8 } },
      { t: 0.5, p: { sx: -4, px: -4, shL: [14, 16, 0], shR: [14, 16, 0], elL: 110, elR: 110, hx: -2, shrug: 0.0 } }
    ]
  };

  /* 랫풀다운 — 머리 위 바를 가슴 앞으로 당기기 */
  A["lat-pulldown"] = {
    dur: 2.6, view: { yaw: 0.62, elev: 0.16, ty: 1.0, zoom: 1.2 },
    targets: ["back", "arms"],
    prop: "latPulldown",
    base: { y: -0.44, z: -0.02, hipL: [86, 10, 0], hipR: [86, 10, 0], knL: 84, knR: 84, anL: 4, anR: 4, hx: -6 },
    frames: [
      { t: 0, p: { shL: [164, 24, 0], shR: [164, 24, 0], elL: 14, elR: 14, sx: -2, shrug: 0.03 } },
      { t: 0.5, p: { shL: [98, 30, 0], shR: [98, 30, 0], elL: 92, elR: 92, sx: -8, hx: 2, shrug: 0.0 } }
    ]
  };

  /* 원암 덤벨로우 — 벤치에 손·무릎 대고 한 팔로 당기기 */
  A["db-row"] = {
    dur: 2.4, view: { yaw: 0.88, elev: 0.2, ty: 0.68, zoom: 1.14 },
    targets: ["back", "arms"],
    prop: "dumbbellR",
    bench: { cx: 0.02, cz: 0.35, top: 0.45, len: 1.0, alongZ: true },
    base: { x: -0.08, z: -0.02, y: -0.4, px: 64, sx: 10, hx: -18,
            hipL: [82, 14, 0], knL: 96, anL: 10, hipR: [58, 6, 0], knR: 112, anR: 26,
            shL: [96, 8, 0], elL: 4, shR: [-6, 10, 0], elR: 10, sy: -6 },
    frames: [
      { t: 0, p: { shR: [-8, 10, 0], elR: 10, sy: -6, sx: 10 } },
      { t: 0.5, p: { shR: [38, 24, 0], elR: 102, sy: -12, sx: 12 } }
    ]
  };

  /* 인버티드 로우 — 낮은 바 아래에서 가슴을 바 쪽으로 */
  A["inverted-row"] = {
    dur: 2.6, view: { yaw: 0.55, elev: 0.24, ty: 0.55, zoom: 1.14 },
    targets: ["back", "arms"],
    prop: "lowBar",
    base: { bx: -70, by: -90, x: -0.18, y: -0.66, z: -0.12, hipL: [4, 8, 0], hipR: [4, 8, 0], knL: 6, knR: 6, anL: 22, anR: 22,
            shL: [96, 14, 0], shR: [96, 14, 0], elL: 8, elR: 8, sx: 0, hx: -6 },
    frames: [
      { t: 0, p: { y: -0.66, shL: [96, 14, 0], shR: [96, 14, 0], elL: 8, elR: 8 } },
      { t: 0.5, p: { y: -0.5, bx: -76, shL: [82, 22, 0], shR: [82, 22, 0], elL: 92, elR: 92, sx: -6 } }
    ]
  };

  /* 풀업 — 철봉에 매달려 당기기 */
  A["pull-up"] = {
    dur: 2.8, view: { yaw: 0.55, elev: 0.1, ty: 1.12, zoom: 1.22 },
    targets: ["back", "arms"],
    prop: "pullupRig",
    base: { x: 0, y: -0.03, z: 0.02, shL: [176, 16, 0], shR: [176, 16, 0], elL: 8, elR: 8, hipL: [4, 6, 0], hipR: [4, 6, 0], knL: 8, knR: 8, hx: -8, shrug: 0.02 },
    frames: [
      { t: 0, p: { y: -0.03, shL: [176, 16, 0], shR: [176, 16, 0], elL: 8, elR: 8, sx: 2 } },
      { t: 0.5, p: { y: 0.24, shL: [118, 26, 0], shR: [118, 26, 0], elL: 102, elR: 102, sx: -6, hx: -2, knL: 26, knR: 26 } }
    ]
  };

  /* 페이스풀 — 로프를 얼굴 쪽으로 당기며 바깥으로 벌리기 */
  A["face-pull"] = {
    dur: 2.4, view: { yaw: 1.0, elev: 0.16, ty: 0.92, zoom: 1.08 },
    targets: ["shoulders", "back"],
    prop: "cableStack",
    propOpts: { z: 0.92, mid: 1.42 },
    base: { z: -0.05, sx: 2, knL: 6, knR: 6, hx: -2 },
    frames: [
      { t: 0, p: { shL: [86, 10, 0], shR: [86, 10, 0], elL: 14, elR: 14 } },
      { t: 0.5, p: { shL: [68, 74, -10], shR: [68, 74, 10], elL: 112, elR: 112, sx: -4, sy: 0 } }
    ]
  };

  /* 덤벨 슈러그 — 어깨 으쓱 */
  A.shrug = {
    dur: 1.8, view: { yaw: 0.5 },
    targets: ["shoulders", "back"],
    prop: "dumbbells",
    base: { shL: [0, 10, 0], shR: [0, 10, 0], elL: 8, elR: 8, knL: 2, knR: 2 },
    frames: [
      { t: 0, p: { shrug: -0.005, sx: 0 } },
      { t: 0.5, p: { shrug: 0.06, sx: -3, hx: -2 } }
    ]
  };

  /* 플랭크 — 전완으로 버티기(호흡 흔들림만) */
  A.plank = {
    dur: 4.0, view: { yaw: 0.5, elev: 0.22, ty: 0.34, zoom: 1.08 },
    targets: ["core"],
    base: { bx: 78, by: 90, x: 0.0, y: -0.63, z: 0, shL: [58, 14, 0], shR: [58, 14, 0], elL: 96, elR: 96,
            hipL: [2, 6, 0], hipR: [2, 6, 0], knL: 2, knR: 2, anL: 30, anR: 30, sx: 0, hx: -22, px: 4 },
    frames: [
      { t: 0, p: { y: -0.632, sx: 0 } },
      { t: 0.5, p: { y: -0.624, sx: -2, hx: -24 } }
    ]
  };

  /* 사이드플랭크 — 옆으로 누워 전완으로 버티기 */
  A["side-plank"] = {
    dur: 4.0, view: { yaw: 0.42, elev: 0.24, ty: 0.36, zoom: 1.1 },
    targets: ["core"],
    base: { bx: 0, by: 0, bz: -90, x: 0.02, y: -0.8, z: 0, shL: [6, 76, 0], elL: 92, shR: [-10, 12, 0], elR: 76,
            hipL: [0, 8, 0], hipR: [0, 8, 0], knL: 4, knR: 4, anL: 16, anR: 16, sx: 0, sz: -4, hx: -4, hz: -6 },
    frames: [
      { t: 0, p: { y: -0.8, sz: -4 } },
      { t: 0.5, p: { y: -0.782, sz: -7, shL: [10, 76, 0] } }
    ]
  };

  /* 데드버그 — 누워서 반대 팔·다리 뻗기 */
  A.deadbug = {
    dur: 3.6, view: { yaw: 0.5, elev: 0.24, ty: 0.42, zoom: 0.98 },
    targets: ["core"],
    base: { bx: -90, by: -90, x: 0.08, y: -0.84, hipL: [90, 10, 0], hipR: [90, 10, 0], knL: 92, knR: 92, anL: 0, anR: 0,
            shL: [86, 12, 0], shR: [86, 12, 0], elL: 6, elR: 6, hx: 0 },
    frames: [
      { t: 0, p: { hipL: [90, 10, 0], knL: 92, hipR: [90, 10, 0], knR: 92, shL: [86, 12, 0], shR: [86, 12, 0], elL: 6, elR: 6, sx: 0 } },
      { t: 0.5, p: { hipR: [22, 8, 0], knR: 14, hipL: [92, 10, 0], knL: 94, shL: [168, 14, 0], elL: 8, shR: [86, 12, 0], elR: 6, sx: 6, hx: 8 } }
    ]
  };

  /* 버드독 — 네발기기에서 반대 팔·다리 뻗기 */
  A["bird-dog"] = {
    dur: 3.4, view: { yaw: 1.0, elev: 0.26, ty: 0.46, zoom: 1.1 },
    targets: ["core", "back", "glutes"],
    base: { bx: 82, y: -0.455, z: -0.1, hipL: [90, 8, 0], hipR: [90, 8, 0], knL: 90, knR: 90, anL: 20, anR: 20,
            shL: [104, 12, 0], shR: [104, 12, 0], elL: 14, elR: 14, sx: 2, hx: 0 },
    frames: [
      { t: 0, p: { hipL: [90, 8, 0], knL: 90, hipR: [90, 8, 0], knR: 90, shL: [104, 12, 0], elL: 14, shR: [104, 12, 0], elR: 14, sy: 0 } },
      { t: 0.35, p: { hipL: [2, 4, 0], knL: 4, anL: -6, hipR: [90, 8, 0], knR: 90, shR: [172, 10, 0], elR: 4, shL: [104, 12, 0], elL: 14, sy: 4, sx: -4, hx: -6 } },
      { t: 0.65, p: { hipL: [2, 4, 0], knL: 4, anL: -6, hipR: [90, 8, 0], knR: 90, shR: [172, 10, 0], elR: 4, shL: [104, 12, 0], elL: 14, sy: 4, sx: -4, hx: -6 } },
      { t: 1.0, p: { hipL: [90, 8, 0], knL: 90, hipR: [90, 8, 0], knR: 90, shL: [104, 12, 0], elL: 14, shR: [104, 12, 0], elR: 14, sy: 0 } }
    ]
  };

  /* 행잉 니레이즈 — 철봉에 매달려 무릎 올리기 */
  A["hanging-knee"] = {
    dur: 2.8, view: { yaw: 0.55, elev: 0.1, ty: 1.12, zoom: 1.22 },
    targets: ["core"],
    prop: "pullupRig",
    base: { x: 0, y: -0.03, z: 0.02, shL: [176, 16, 0], shR: [176, 16, 0], elL: 8, elR: 8, hx: 0, shrug: 0.02 },
    frames: [
      { t: 0, p: { hipL: [4, 6, 0], hipR: [4, 6, 0], knL: 6, knR: 6, y: -0.03, px: -4, sx: 0 } },
      { t: 0.5, p: { hipL: [98, 8, 0], hipR: [98, 8, 0], knL: 104, knR: 104, y: -0.02, px: 16, sx: 8, hx: 10, elL: 14, elR: 14 } }
    ]
  };

  /* 케이블 크런치 — 무릎 꿇고 로프를 머리 옆으로 당기며 복부 말기 */
  A["cable-crunch"] = {
    dur: 2.8, view: { yaw: 1.0, elev: 0.16, ty: 0.85, zoom: 1.14 },
    targets: ["core"],
    prop: "cableStack",
    propOpts: { z: 0.95 },
    base: { x: 0, y: -0.5, z: -0.05, hipL: [0, 8, 0], hipR: [0, 8, 0], knL: 100, knR: 100, anL: -30, anR: -30,
            shL: [152, 16, 0], shR: [152, 16, 0], elL: 58, elR: 58, hx: 0 },
    frames: [
      { t: 0, p: { sx: 2, hx: 0, px: 0, shL: [152, 16, 0], shR: [152, 16, 0], elL: 58, elR: 58 } },
      { t: 0.5, p: { sx: 46, hx: 14, px: 14, shL: [104, 20, 0], shR: [104, 20, 0], elL: 74, elR: 74, y: -0.54 } }
    ]
  };

  /* 슈퍼맨 — 엎드려 팔·다리 들기 */
  A.superman = {
    dur: 3.0, view: { yaw: 0.5, elev: 0.26, ty: 0.34, zoom: 1.12 },
    targets: ["back", "glutes"],
    base: { bx: 90, by: 90, x: -0.02, y: -0.84, z: 0.02, hipL: [0, 6, 0], hipR: [0, 6, 0], knL: 2, knR: 2, anL: -24, anR: -24,
            shL: [178, 12, 0], shR: [178, 12, 0], elL: 4, elR: 4, sx: 0, hx: 0 },
    frames: [
      { t: 0, p: { y: -0.84, sx: 4, hx: 4, hipL: [0, 6, 0], hipR: [0, 6, 0], knL: 2, knR: 2 } },
      { t: 0.5, p: { y: -0.82, sx: -26, hx: -22, hipL: [-22, 8, 0], hipR: [-22, 8, 0], knL: 4, knR: 4, shL: [172, 14, 0], shR: [172, 14, 0] } }
    ]
  };

  /* 체스트프레스 머신 — 앉아서 앞으로 밀기 */
  A["chest-press"] = {
    dur: 2.4, view: { yaw: 0.66, elev: 0.16, ty: 0.82, zoom: 1.16 },
    targets: ["chest", "arms"],
    prop: "chestPress",
    base: { y: -0.43, z: 0.0, hipL: [86, 10, 0], hipR: [86, 10, 0], knL: 86, knR: 86, anL: 4, anR: 4, hx: 0, sx: 0 },
    frames: [
      { t: 0, p: { shL: [58, 42, 0], shR: [58, 42, 0], elL: 104, elR: 104, sx: 0 } },
      { t: 0.5, p: { shL: [88, 10, 0], shR: [88, 10, 0], elL: 8, elR: 8, sx: -4 } }
    ]
  };

  /* 덤벨 플로어 프레스 — 누워서 덤벨 밀기 */
  A["floor-press"] = {
    dur: 2.6, view: { yaw: 0.5, elev: 0.26, ty: 0.42, zoom: 1.0 },
    targets: ["chest", "arms"],
    prop: "dumbbells",
    base: { bx: -90, by: -90, x: 0.1, y: -0.84, hipL: [42, 10, 0], hipR: [42, 10, 0], knL: 95, knR: 95, anL: 0, anR: 0, hx: 0 },
    frames: [
      { t: 0, p: { shL: [70, 30, 0], shR: [70, 30, 0], elL: 98, elR: 98, y: -0.84 } },
      { t: 0.5, p: { shL: [90, 12, 0], shR: [90, 12, 0], elL: 8, elR: 8, y: -0.82, sx: -4 } }
    ]
  };

  /* 인클라인 워크 — 트레드밀 경사 걷기 */
  A["incline-walk"] = {
    dur: 1.3, view: { yaw: 0.62, elev: 0.16, ty: 0.86, zoom: 1.16 },
    targets: ["quads", "calves", "glutes"],
    prop: "treadmill",
    base: { by: 90, x: -0.05, y: 0.14, sx: 5, shL: [-14, 6, 0], shR: [-14, 6, 0], elL: 22, elR: 22, hx: -2 },
    frames: [
      { t: 0, p: { hipL: [30, 2, 0], knL: 5, anL: 6, hipR: [-18, 2, 0], knR: 28, anR: 12, shL: [-26, 6, 0], shR: [24, 6, 0], elR: 32, sy: 5, y: 0.14 } },
      { t: 0.25, p: { hipL: [4, 2, 0], knL: 8, hipR: [12, 2, 0], knR: 60, anR: 0, shL: [0, 6, 0], shR: [0, 6, 0], y: 0.165 } },
      { t: 0.5, p: { hipR: [30, 2, 0], knR: 5, anR: 6, hipL: [-18, 2, 0], knL: 28, anL: 12, shR: [24, 6, 0], shL: [-26, 6, 0], elL: 32, sy: -5, y: 0.14 } },
      { t: 0.75, p: { hipR: [4, 2, 0], knR: 8, hipL: [12, 2, 0], knL: 60, anL: 0, shL: [0, 6, 0], shR: [0, 6, 0], y: 0.165 } }
    ]
  };

  /* 러닝 — 트레드밀 달리기 */
  A.running = {
    dur: 0.9, view: { yaw: 0.62, elev: 0.16, ty: 0.86, zoom: 1.18 },
    targets: ["quads", "calves", "hamstrings", "glutes"],
    prop: "treadmill",
    base: { by: 90, x: -0.05, y: 0.14, sx: 10, hx: -6 },
    frames: [
      { t: 0, p: { hipL: [62, 4, 0], knL: 86, anL: 6, hipR: [-26, 4, 0], knR: 58, anR: 14, shR: [44, 8, 0], elR: 92, shL: [-42, 8, 0], elL: 86, y: 0.16, sy: 6 } },
      { t: 0.25, p: { hipL: [16, 4, 0], knL: 24, hipR: [10, 4, 0], knR: 96, anR: 0, shR: [4, 8, 0], elR: 90, shL: [-4, 8, 0], elL: 90, y: 0.23, sy: 0 } },
      { t: 0.5, p: { hipR: [62, 4, 0], knR: 86, anR: 6, hipL: [-26, 4, 0], knL: 58, anL: 14, shL: [44, 8, 0], elL: 92, shR: [-42, 8, 0], elR: 86, y: 0.16, sy: -6 } },
      { t: 0.75, p: { hipR: [16, 4, 0], knR: 24, hipL: [10, 4, 0], knL: 96, anL: 0, shL: [4, 8, 0], elL: 90, shR: [-4, 8, 0], elR: 90, y: 0.23, sy: 0 } }
    ]
  };

  /* 실내 사이클 — 페달 돌리기 */
  A.cycle = {
    dur: 1.2, view: { yaw: 0.95, elev: 0.16, ty: 0.78, zoom: 1.16 },
    targets: ["quads", "calves"],
    prop: "bike",
    base: { by: 90, x: -0.2, y: -0.02, sx: 26, hx: -18, px: 12,
            shL: [66, 14, 0], shR: [66, 14, 0], elL: 24, elR: 24, anL: 6, anR: 6 },
    frames: [
      { t: 0, p: { hipL: [78, 8, 0], knL: 104, hipR: [42, 8, 0], knR: 38 } },
      { t: 0.25, p: { hipL: [62, 8, 0], knL: 64, hipR: [58, 8, 0], knR: 76 } },
      { t: 0.5, p: { hipL: [42, 8, 0], knL: 38, hipR: [78, 8, 0], knR: 104 } },
      { t: 0.75, p: { hipL: [58, 8, 0], knL: 76, hipR: [62, 8, 0], knR: 64 } }
    ]
  };

  /* 로잉머신 — 캐치↔피니시 */
  A.rower = {
    dur: 2.4, view: { yaw: 0.95, elev: 0.18, ty: 0.72, zoom: 1.18 },
    targets: ["back", "quads", "arms"],
    prop: "rower",
    base: { by: 90, y: -0.47, z: 0, sx: 30, hx: -4, hipL: [96, 10, 0], hipR: [96, 10, 0], knL: 112, knR: 112, anL: 12, anR: 12,
            shL: [80, 12, 0], shR: [80, 12, 0], elL: 10, elR: 10 },
    frames: [
      { t: 0, p: { x: -0.42, sx: 36, px: 8, hipL: [98, 10, 0], hipR: [98, 10, 0], knL: 114, knR: 114, shL: [84, 12, 0], shR: [84, 12, 0], elL: 8, elR: 8, hx: -2 } },
      { t: 0.42, p: { x: -0.02, sx: -14, px: -6, hipL: [18, 10, 0], hipR: [18, 10, 0], knL: 14, knR: 14, shL: [22, 16, 0], shR: [22, 16, 0], elL: 116, elR: 116, hx: 2 } },
      { t: 0.56, p: { x: -0.02, sx: -16, px: -6, hipL: [16, 10, 0], hipR: [16, 10, 0], knL: 12, knR: 12, shL: [20, 16, 0], shR: [20, 16, 0], elL: 120, elR: 120, hx: 2 } },
      { t: 1.0, p: { x: -0.42, sx: 36, px: 8, hipL: [98, 10, 0], hipR: [98, 10, 0], knL: 114, knR: 114, shL: [84, 12, 0], shR: [84, 12, 0], elL: 8, elR: 8, hx: -2 } }
    ]
  };

  /* ===================== 별칭(같은 동작 재사용) ===================== */
  A["ex:bodyweight-squat"] = A.squat;
  A["ex:squat"] = A["barbell-squat"];
  A["ex:lunge"] = A["db-lunge"];
  A["ex:glute-bridge"] = A["glute-bridge"];
  A["ex:hip-hinge"] = A["hip-hinge"];
  A["ex:calf-raise"] = A["calf-raise"];
  A["ex:band-pull-apart"] = A["band-pull-apart"];
  A["ex:band-er"] = A["band-er"];
  A["ex:pushup"] = A.pushup;
  A["ex:wall-slide"] = A["wall-slide"];
  A["ex:thread-needle"] = A["thread-needle"];
  A["ex:pec-stretch"] = A.doorway;

  /* 벤치가 필요한 소품(불가리안·덤벨로우 등)은 def.bench 로 함께 만든다 */
})();
