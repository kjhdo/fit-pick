/* FITPICK — 웜업·쿨다운 동작 가이드 애니메이션
   모든 웜업·쿨다운 항목은 data.js 의 ANIM_MAP 으로 아래 키에 매핑된다.
   각 SVG 는 인체 실루엣 + 관절 그룹이고, styles.css 의 @keyframes 로
   2~3초 무한 루프한다. 라임색(.tgt)이 그 동작이 겨냥하는 부위다.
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

const animFrame = (key, inner) =>
  `<svg class="anim-svg a-${key}" viewBox="0 0 240 160" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${(ANIM_META[key] || {}).label || key} 동작 가이드">${inner}</svg>`;

const ANIM_SVG = {
  /* ---------- 심폐 예열 ---------- */
  "walk": animFrame("walk", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq belt" d="M34 152 H206"/>
    <g class="fig">
      <circle class="hd" cx="118" cy="33" r="9"/>
      <path class="ln" d="M118 43 L116 86"/>
      <g class="arm-b"><path class="ln2" d="M117 54 L109 74 L103 92"/></g>
      <g class="arm-f"><path class="tgt" d="M117 54 L127 74 L133 90"/></g>
      <g class="leg-b"><path class="ln" d="M116 86 L106 112 L98 138"/></g>
      <g class="leg-f"><path class="tgt" d="M116 86 L128 110 L134 138"/></g>
    </g>`),

  "a-skip": animFrame("a-skip", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <g class="fig">
      <circle class="hd" cx="115" cy="31" r="9"/>
      <path class="ln" d="M115 41 L113 85"/>
      <g class="arm-b"><path class="ln2" d="M114 52 L104 70 L101 86"/></g>
      <g class="arm-f"><path class="ln2" d="M114 52 L127 66 L132 80"/></g>
      <g class="leg-b"><path class="ln" d="M113 85 L104 111 L97 137"/></g>
      <g class="leg-f"><path class="tgt" d="M113 85 L137 93 L126 113"/></g>
    </g>
    <path class="ghost" d="M96 60 L96 92"/>`),

  /* ---------- 흔추·어깨 ---------- */
  "cat-cow": animFrame("cat-cow", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="ln2" d="M98 100 L94 140"/>
    <path class="ln2" d="M158 106 L152 140"/>
    <path class="ln" d="M96 100 L120 112 L158 106"/>
    <path class="tgt spine-cat" d="M96 98 Q127 74 158 104"/>
    <path class="tgt spine-cow" d="M96 98 Q127 120 158 104"/>
    <g class="head">
      <circle class="hd" cx="74" cy="88" r="9"/>
      <path class="ln" d="M82 94 L96 100"/>
    </g>`),

  "foam-roller": animFrame("foam-roller", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <ellipse class="eq" cx="128" cy="130" rx="25" ry="10"/>
    <path class="ln" d="M192 126 L206 102 L199 141"/>
    <g class="upper">
      <path class="ln" d="M192 126 L128 116 L92 108"/>
      <path class="ln2" d="M104 106 L88 92 L74 92"/>
      <circle class="hd" cx="76" cy="100" r="9"/>
      <path class="tgt" d="M128 116 L104 110"/>
    </g>`),

  "doorway": animFrame("doorway", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M70 32 L70 144"/>
    <path class="eq" d="M70 32 L96 32"/>
    <g class="fig">
      <circle class="hd" cx="140" cy="34" r="9"/>
      <path class="ln" d="M140 44 L140 86"/>
      <path class="ln" d="M140 86 L140 112 L140 140"/>
      <path class="ln2" d="M139 56 L114 56 L74 56"/>
      <path class="ln2" d="M74 56 L74 32"/>
      <g class="pec"><path class="tgt" d="M136 52 L120 66"/></g>
    </g>`),

  "band-er": animFrame("band-er", `
    <circle class="hd" cx="120" cy="33" r="10"/>
    <path class="ln" d="M120 43 L120 96"/>
    <path class="ln" d="M120 96 L112 120 L110 142"/>
    <path class="ln" d="M120 96 L128 120 L130 142"/>
    <path class="ln2" d="M120 56 L102 74"/>
    <path class="ln2" d="M120 56 L138 74"/>
    <g class="fore-l"><path class="tgt" d="M102 74 L116 66"/></g>
    <g class="fore-r"><path class="tgt" d="M138 74 L124 66"/></g>
    <path class="eq" d="M102 74 L86 78"/>
    <path class="eq" d="M138 74 L154 78"/>`),

  "band-pull-apart": animFrame("band-pull-apart", `
    <circle class="hd" cx="120" cy="33" r="10"/>
    <path class="ln" d="M120 43 L120 96"/>
    <path class="ln" d="M120 96 L114 120 L112 142"/>
    <path class="ln" d="M120 96 L126 120 L128 142"/>
    <g class="band"><path class="eq" d="M76 66 L164 66"/></g>
    <g class="arm-l"><path class="tgt" d="M120 52 L86 62 L74 66"/></g>
    <g class="arm-r"><path class="tgt" d="M120 52 L154 62 L166 66"/></g>
    <path class="tgt" d="M104 50 Q120 43 136 50"/>`),

  "wall-slide": animFrame("wall-slide", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M62 34 L62 144"/>
    <g class="fig">
      <circle class="hd" cx="130" cy="34" r="9"/>
      <path class="ln" d="M130 44 L128 86"/>
      <path class="ln" d="M128 86 L124 112 L122 140"/>
      <path class="ln" d="M128 86 L134 112 L136 140"/>
      <g class="arm"><path class="ln2" d="M129 54 L100 62 L64 46"/>
        <path class="tgt" d="M112 56 L102 62"/></g>
    </g>
    <path class="ghost" d="M64 28 L64 88"/>`),

  "shoulder-circle": animFrame("shoulder-circle", `
    <circle class="hd" cx="120" cy="33" r="10"/>
    <path class="ln" d="M120 43 L120 96"/>
    <path class="ln" d="M120 96 L114 120 L112 142"/>
    <path class="ln" d="M120 96 L126 120 L128 142"/>
    <g class="arm-l"><path class="tgt" d="M120 52 L74 52"/></g>
    <g class="arm-r"><path class="ln" d="M120 52 L166 52"/></g>
    <circle class="ghost ring" cx="120" cy="52" r="44"/>`),

  "thread-needle": animFrame("thread-needle", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="ln2" d="M100 100 L92 140"/>
    <path class="ln2" d="M158 106 L152 140"/>
    <g class="trunk">
      <path class="ln" d="M100 100 L158 106"/>
      <path class="tgt" d="M118 100 Q132 92 146 102"/>
      <g class="arm"><path class="ln2" d="M104 104 L98 120 L122 130"/></g>
      <circle class="hd" cx="88" cy="98" r="9"/>
    </g>`),

  "thoracic-rotation": animFrame("thoracic-rotation", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M92 108 L150 108"/>
    <path class="eq" d="M96 108 L96 144"/>
    <path class="eq" d="M146 108 L146 144"/>
    <path class="ln" d="M112 108 L108 140"/>
    <path class="ln" d="M130 108 L134 140"/>
    <g class="upper">
      <path class="ln" d="M120 50 L120 108"/>
      <path class="ln2" d="M104 68 L136 68"/>
      <g class="arms"><path class="tgt" d="M100 62 L140 62"/></g>
      <circle class="hd" cx="120" cy="40" r="9"/>
    </g>`),

  /* ---------- 하체 ---------- */
  "hip-hinge": animFrame("hip-hinge", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="ln" d="M116 86 L116 112 L116 140"/>
    <path class="tgt" d="M110 82 Q124 96 126 116"/>
    <g class="trunk">
      <path class="ln" d="M116 44 L116 86"/>
      <circle class="hd" cx="116" cy="34" r="9"/>
      <g class="arm"><path class="ln2" d="M117 54 L122 76 L126 94"/></g>
    </g>
    <path class="ghost" d="M116 44 L152 66"/>`),

  "squat": animFrame("squat", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <g class="fig">
      <g class="leg-b">
        <path class="ln2" d="M122 84 L130 112"/>
        <path class="ln2" d="M130 112 L124 140"/>
      </g>
      <g class="trunk">
        <path class="ln" d="M116 44 L116 84"/>
        <circle class="hd" cx="116" cy="34" r="9"/>
        <g class="arm"><path class="ln2" d="M117 54 L131 64 L142 60"/></g>
      </g>
      <g class="thigh">
        <path class="tgt" d="M116 84 L124 112"/>
        <g class="shin"><path class="ln" d="M124 112 L118 140"/></g>
      </g>
    </g>
    <path class="ghost" d="M96 34 L96 62"/>`),

  "leg-swing": animFrame("leg-swing", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M44 40 L44 144"/>
    <circle class="hd" cx="100" cy="33" r="9"/>
    <path class="ln" d="M100 43 L100 86"/>
    <path class="ln2" d="M99 54 L78 66 L56 72"/>
    <path class="ln" d="M100 86 L100 112 L100 140"/>
    <g class="swing"><path class="tgt" d="M100 86 L118 108 L128 132"/></g>
    <path class="ghost" d="M100 86 L82 112 L72 136"/>`),

  "lunge": animFrame("lunge", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <g class="fig">
      <circle class="hd" cx="118" cy="33" r="9"/>
      <path class="ln" d="M118 43 L116 84"/>
      <path class="ln2" d="M117 54 L128 70 L133 84"/>
      <g class="leg-b"><path class="ln" d="M116 84 L98 108 L90 130"/></g>
      <g class="leg-f">
        <path class="tgt" d="M116 84 L134 108"/>
        <path class="ln" d="M134 108 L130 140"/>
      </g>
    </g>`),

  "side-lunge": animFrame("side-lunge", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <g class="fig">
      <circle class="hd" cx="120" cy="33" r="9"/>
      <path class="ln" d="M120 43 L120 88"/>
      <path class="ln2" d="M119 54 L94 68 L84 82"/>
      <path class="ln2" d="M121 54 L146 68 L156 82"/>
      <g class="leg-l">
        <path class="ln" d="M120 88 L96 112"/>
        <path class="ln" d="M96 112 L92 140"/>
      </g>
      <g class="leg-r">
        <path class="ln" d="M120 88 L144 112"/>
        <path class="tgt" d="M144 112 L150 140"/>
      </g>
      <path class="tgt" d="M110 92 L118 104"/>
    </g>`),

  "calf-raise": animFrame("calf-raise", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <g class="fig">
      <circle class="hd" cx="112" cy="32" r="9"/>
      <path class="ln" d="M112 42 L112 84"/>
      <path class="ln2" d="M111 52 L104 72 L100 90"/>
      <path class="ln2" d="M113 52 L120 72 L124 90"/>
      <path class="ln" d="M112 84 L112 110 L112 134"/>
      <path class="ln" d="M118 84 L118 110 L118 134"/>
    </g>
    <g class="foot">
      <path class="ln2" d="M112 134 L130 140"/>
      <path class="ln2" d="M118 134 L134 140"/>
    </g>
    <path class="tgt" d="M106 106 Q112 116 110 132"/>
    <path class="ghost" d="M150 128 L150 108"/>`),

  "calf-stretch": animFrame("calf-stretch", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M52 44 L52 144"/>
    <g class="fig">
      <circle class="hd" cx="98" cy="34" r="9"/>
      <path class="ln" d="M98 44 L96 88"/>
      <path class="ln2" d="M97 54 L78 52 L56 54"/>
      <path class="ln" d="M96 88 L108 112 L104 140"/>
      <path class="tgt" d="M94 88 L74 112 L58 138"/>
    </g>
    <path class="ghost" d="M96 88 L92 112"/>`),

  "glute-bridge": animFrame("glute-bridge", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <circle class="hd" cx="58" cy="126" r="9"/>
    <g class="hips">
      <path class="ln" d="M70 128 L130 132"/>
      <path class="ln" d="M130 132 L154 108"/>
      <path class="ln" d="M154 108 L146 140"/>
      <path class="tgt" d="M128 130 L152 110"/>
    </g>
    <path class="ln2" d="M74 130 L94 138"/>
    <path class="ghost" d="M130 132 L130 110"/>`),

  "quad-stretch": animFrame("quad-stretch", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <circle class="hd" cx="104" cy="33" r="9"/>
    <path class="ln" d="M104 43 L104 86"/>
    <path class="ln" d="M104 86 L104 112 L104 140"/>
    <g class="pull"><path class="tgt" d="M104 86 L118 106 L114 130"/></g>
    <g class="hand"><path class="ln2" d="M103 52 L90 84 L112 124"/></g>
    <path class="ghost" d="M120 128 L108 104"/>`),

  "hamstring-stretch": animFrame("hamstring-stretch", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M148 112 L208 112"/>
    <path class="eq" d="M152 112 L152 144"/>
    <path class="eq" d="M204 112 L204 144"/>
    <path class="ln" d="M88 90 L88 114 L88 140"/>
    <path class="ln2" d="M88 90 L144 112"/>
    <path class="tgt" d="M96 94 L140 112"/>
    <g class="trunk">
      <path class="ln" d="M88 46 L88 90"/>
      <circle class="hd" cx="88" cy="36" r="9"/>
      <path class="ln2" d="M89 56 L112 76 L134 86"/>
    </g>`),

  "figure4": animFrame("figure4", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="eq" d="M96 108 L158 108"/>
    <path class="eq" d="M100 108 L100 144"/>
    <path class="eq" d="M154 108 L154 144"/>
    <g class="trunk">
      <path class="ln" d="M112 52 L112 108"/>
      <circle class="hd" cx="112" cy="42" r="9"/>
      <path class="ln2" d="M113 62 L128 80 L140 92"/>
    </g>
    <path class="ln" d="M112 108 L146 108 L144 140"/>
    <g class="crossed">
      <path class="tgt" d="M146 108 L164 96 L180 106"/>
    </g>`),

  /* ---------- 상체·정리 ---------- */
  "lat-stretch": animFrame("lat-stretch", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <path class="ln" d="M166 118 L176 142"/>
    <path class="ln" d="M154 122 L140 144"/>
    <g class="trunk">
      <path class="ln" d="M166 118 L96 106"/>
      <path class="ln2" d="M96 106 L62 120 L46 132"/>
      <circle class="hd" cx="84" cy="102" r="9"/>
      <path class="tgt" d="M104 104 L144 112"/>
    </g>`),

  "neck-trap": animFrame("neck-trap", `
    <g class="neck"><circle class="hd" cx="120" cy="40" r="11"/></g>
    <path class="ln" d="M120 51 L120 74"/>
    <path class="ln" d="M120 74 L120 116"/>
    <path class="ln" d="M120 116 L112 124 L110 146"/>
    <path class="ln" d="M120 116 L128 124 L130 146"/>
    <path class="ln2" d="M120 78 L98 96"/>
    <path class="ln2" d="M120 78 L142 96"/>
    <path class="ln2" d="M118 79 L92 66 L104 46"/>
    <path class="tgt" d="M120 54 L140 66"/>`),

  "crossbody": animFrame("crossbody", `
    <circle class="hd" cx="120" cy="33" r="10"/>
    <path class="ln" d="M120 43 L120 94"/>
    <path class="ln" d="M120 94 L114 118 L112 142"/>
    <path class="ln" d="M120 94 L126 118 L128 142"/>
    <g class="armr"><path class="tgt" d="M122 54 L158 64 L120 76"/></g>
    <g class="arml"><path class="ln2" d="M118 54 L98 72 L128 66"/></g>`),

  "breathing": animFrame("breathing", `
    <circle class="hd" cx="120" cy="44" r="10"/>
    <path class="ln" d="M120 54 L120 104"/>
    <path class="ln" d="M120 104 L96 116 L92 138"/>
    <path class="ln" d="M120 104 L144 116 L148 138"/>
    <path class="ln2" d="M120 62 L100 84 L94 100"/>
    <path class="ln2" d="M120 62 L140 84 L146 100"/>
    <g class="ribs">
      <ellipse class="tgt" cx="120" cy="76" rx="19" ry="22" stroke-width="4"/>
    </g>
    <g class="barwrap"><path class="eq bar" d="M72 150 L168 150"/></g>
    <text class="lab in" x="120" y="146">들숨 4초</text>
    <text class="lab out" x="120" y="146">날숨 6초</text>`),

  "pushup": animFrame("pushup", `
    <line class="floor" x1="26" y1="144" x2="214" y2="144"/>
    <g class="fig">
      <circle class="hd" cx="76" cy="94" r="9"/>
      <g class="upper">
        <path class="ln" d="M87 98 L152 118"/>
        <path class="tgt" d="M92 100 L118 108"/>
      </g>
      <g class="arm">
        <path class="ln2" d="M90 104 L94 124"/>
        <g class="fore"><path class="ln2" d="M94 124 L86 141"/></g>
      </g>
      <path class="ln" d="M152 118 L186 132 L202 140"/>
    </g>`)
};

function animSVG(key) {
  return ANIM_SVG[key] || ANIM_SVG.walk;
}
function animMeta(key) {
  return ANIM_META[key] || { label: "", parts: "" };
}
