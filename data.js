/* =========================================================
   FITPICK — 인바디 기반 맞춤 운동 PWA
   공개 데이터: 운동 40종(자세 포인트 + 유튜브 시범영상, oembed 검증)
   개인 데이터(인바디·가민·기록)는 앱에 포함하지 않고 '내 데이터 불러오기'(JSON)로만 들어옵니다.
   ========================================================= */

/* ---------- 운동 라이브러리 ----------
   places: gym(아파트 헬스장) / home(홈트)
   w: 장소별 추천 시작 무게(kg). 0 = 맨몸·밴드
   type: weight(중량) / body(맨몸) / time(시간) / cardio
   rest: 세트 간 휴식(초)
   shoulder: safe(안전) / care(주의) / avoid(보호모드에서 제외)
   yt: 유튜브 영상 ID — youtube oembed로 존재·임베드 확인 완료(2026-12-16)
------------------------------------- */
const EX = [
  /* ===== 하체 ===== */
  {
    id: "leg-press", name: "레그프레스", en: "Leg Press", part: "legs",
    places: ["gym"], equip: "머신", type: "weight", sets: 4, reps: 12,
    w: { gym: 60, home: 0 }, rest: 90, shoulder: "safe", target: "대퇴사두·둔근",
    tips: ["발은 어깨너비, 발끝은 15도 밖으로. 발뒤꿈치로 바닥을 민다고 생각하세요.", "내릴 때 무릎이 90도에서 멈추고, 허리가 등받이에서 뜨면 더 깊게 가지 마세요.", "밀어낼 때 숨을 내쉬고, 무릎을 끝까지 잠그지 말고 살짝 남기세요."],
    yt: "EV0F_3S7Sks", ytCh: "강경원", ytTitle: "생각보다 어려운 레그 프레스, 어떻게 해야 효과적일까?"
  },
  {
    id: "hack-squat", name: "핵스쿼트", en: "Hack Squat", part: "legs",
    places: ["gym"], equip: "머신", type: "weight", sets: 3, reps: 10,
    w: { gym: 30, home: 0 }, rest: 120, shoulder: "safe", target: "대퇴사두",
    tips: ["어깨 패드는 승모에 얹고, 허리를 패드에 붙인 채로 앉으세요.", "발 위치를 조금 높이면 둔근·햄스트링, 낮추면 대퇴사두에 더 옵니다.", "무릎이 안쪽으로 모이지 않게 발끝과 같은 방향으로 밀어주세요."],
    yt: "dDmkByNGyxs", ytCh: "강경원", ytTitle: "기본자세부터 허벅지, 엉덩이 타겟까지 | 필수 하체운동 핵스쿼트"
  },
  {
    id: "squat", name: "바벨 스쿼트", en: "Back Squat", part: "legs",
    places: ["gym"], equip: "바벨", type: "weight", sets: 4, reps: 8,
    w: { gym: 40, home: 0 }, rest: 120, shoulder: "care", target: "대퇴사두·둔근",
    tips: ["바를 승모에 얹을 때 어깨가 아프면 폼롤러나 패드를 사용하세요(어깨 보호 모드에선 무게를 줄입니다).", "숨을 크게 마시고 배에 힘을 준 뒤 엉덩이부터 내리세요.", "무릎은 발끝 방향, 시선은 정면. 허리가 말리면 그 지점이 마지노선입니다."],
    yt: "50f62PSGY7k", ytCh: "핏블리 FITVELY", ytTitle: "스쿼트 자세, 발 위치·힙드라이브·척추정렬"
  },
  {
    id: "bodyweight-squat", name: "맨몸 스쿼트", en: "Bodyweight Squat", part: "legs",
    places: ["home"], equip: "맨몸", type: "body", sets: 3, reps: 20,
    w: { gym: 0, home: 0 }, rest: 60, shoulder: "safe", target: "대퇴사두·둔근",
    tips: ["팔은 앞으로 뻗어 균형을 잡고, 엉덩이를 뒤로 빼며 앉으세요.", "무릎이 안쪽으로 무너지지 않게, 발바닥 삼점(엄지·새끼·뒤꿈치)으로 딛습니다.", "올라올 때 엉덩이를 조이며 일어나면 둔근 자극이 살아납니다."],
    yt: "7CzGy5nDINQ", ytCh: "채코치의 운동생활", ytTitle: "맨몸 스쿼트 (무릎 부상 예방하는 법)"
  },
  {
    id: "rdl", name: "루마니안 데드리프트", en: "Romanian Deadlift", part: "legs",
    places: ["gym", "home"], equip: "바벨·덤벨", type: "weight", sets: 4, reps: 10,
    w: { gym: 40, home: 24 }, rest: 90, shoulder: "safe", target: "햄스트링·둔근",
    tips: ["무릎은 살짝만 굽히고, 엉덩이를 벽 뒤로 미는 느낌으로 힙힌지 하세요.", "바는 다리에 붙여 내리고, 등은 중립. 허리가 굽는 순간이 한계입니다.", "올라올 때 등을 젖히지 말고 엉덩이를 앞으로 조여 서세요."],
    yt: "hRVNKm9K4zU", ytCh: "채코치의 운동생활", ytTitle: "루마니안 데드리프트 정석 (허리 통증 없이)"
  },
  {
    id: "leg-curl", name: "레그컬", en: "Leg Curl", part: "legs",
    places: ["gym"], equip: "머신", type: "weight", sets: 3, reps: 12,
    w: { gym: 35, home: 0 }, rest: 60, shoulder: "safe", target: "햄스트링",
    tips: ["패드를 아킬레스뼈 위에 걸고, 엉덩이는 패드에 붙이세요.", "당길 때 2초, 돌아올 때 3초로 천천히 — 햄스트링은 반동을 싫어합니다.", "허리가 뜨면 무게를 줄이세요. 허리로 당기면 햄스트링은 쉬게 됩니다."],
    yt: "6I0NiRc6yww", ytCh: "힙으뜸", ytTitle: "헬스장 기구 레그컬 머신 이렇게 하세요!"
  },
  {
    id: "leg-extension", name: "레그익스텐션", en: "Leg Extension", part: "legs",
    places: ["gym"], equip: "머신", type: "weight", sets: 3, reps: 12,
    w: { gym: 30, home: 0 }, rest: 60, shoulder: "safe", target: "대퇴사두",
    tips: ["무릎 관절이 기구 회전축과 일치하도록 등받이를 맞추세요.", "끝까지 펴고 1초 멈췄다가, 3초에 걸쳐 내리세요.", "무릎이 아프면 가동범위를 90도~45도로 줄이고 무게를 낮추세요."],
    yt: "mS9iwXhycJI", ytCh: "강경원", ytTitle: "가장 기본이 되는 필수 하체운동 | 레그 익스텐션"
  },
  {
    id: "lunge", name: "덤벨 런지", en: "Walking / Split Lunge", part: "legs",
    places: ["gym", "home"], equip: "덤벨", type: "weight", sets: 3, reps: 10,
    w: { gym: 8, home: 8 }, rest: 75, shoulder: "safe", target: "대퇴사두·둔근",
    tips: ["앞무릎이 발끝을 넘지 않게, 뒷무릎은 바닥 쪽으로 수직으로 내리세요.", "상체는 세우고 시선은 정면. 무게를 든 팔이 흔들리지 않게 코어를 조입니다.", "무릎이 흔들리면 제자리 런지로 바꾸고 무게를 낮추세요."],
    yt: "JWSJLSN7iwE", ytCh: "헬파티HellParty", ytTitle: "런지, 효과장점 3가지와 기초자세 만들기"
  },
  {
    id: "bulgarian", name: "불가리안 스플릿 스쿼트", en: "Bulgarian Split Squat", part: "legs",
    places: ["home", "gym"], equip: "맨몸·덤벨", type: "body", sets: 3, reps: 10,
    w: { gym: 0, home: 0 }, rest: 75, shoulder: "safe", target: "둔근·대퇴사두",
    tips: ["의자나 벤치에 발등을 올리고, 앞발은 발 전체로 딛습니다(뒤꿈치만 걸치지 않게).", "내려갈 때 앞무릎 방향 그대로 수직으로, 상체는 살짝만 숙이세요.", "균형이 어려우면 벽을 짚고 하세요. 통증보다 균형이 먼저입니다."],
    yt: "bqKv1toW73Y", ytCh: "근거 기반 운동 지식", ytTitle: "불가리안 스플릿 스쿼트 자세 이대로만 하세요"
  },
  {
    id: "hip-thrust", name: "힙쓰러스트", en: "Hip Thrust", part: "legs",
    places: ["gym"], equip: "머신·바벨", type: "weight", sets: 3, reps: 12,
    w: { gym: 40, home: 0 }, rest: 90, shoulder: "safe", target: "둔근",
    tips: ["벤치 모서리를 견갑 아래에 대고, 턱을 살짝 당겨 갈비뼈를 내리세요.", "올라갈 때 허리를 젖히는 게 아니라 골반을 뒤로 말아 둔근을 조입니다.", "무릎은 90도, 발뒤꿈치로 바닥을 밀어 올라가세요."],
    yt: "yjw5e_rcjgA", ytCh: "핏블리 FITVELY", ytTitle: "힙쓰러스트 자세 완벽정리 (스미스머신) "
  },
  {
    id: "glute-bridge", name: "글루트 브리지", en: "Glute Bridge", part: "legs",
    places: ["home"], equip: "맨몸", type: "body", sets: 3, reps: 15,
    w: { gym: 0, home: 0 }, rest: 60, shoulder: "safe", target: "둔근·코어",
    tips: ["무릎과 발끝을 같은 방향으로 두고, 발뒤꿈치를 바닥에 붙입니다.", "허리가 아니라 엉덩이로 올린다고 생각하고, 정점에서 2초 조이세요.", "허리가 아프면 골반을 더 말아 올려 허리 부담을 덜어주세요."],
    yt: "9Ej9hh-D0is", ytCh: "문쌤재활", ytTitle: "90%가 모르는 브릿지의 정석 / 통증없는 브릿지"
  },
  {
    id: "calf-raise", name: "카프레이즈", en: "Calf Raise", part: "legs",
    places: ["gym", "home"], equip: "머신·맨몸", type: "weight", sets: 4, reps: 15,
    w: { gym: 40, home: 0 }, rest: 45, shoulder: "safe", target: "종아리",
    tips: ["발 앞부분만 딛고, 뒤꿈치를 끝까지 내려 스트레칭한 뒤 올라오세요.", "정점에서 1초 멈춤 — 종아리는 반동이 아니라 가동범위로 자랍니다.", "러닝 전후로 하면 발목·아킬레스 보호에 특히 좋습니다."],
    yt: "zI0_oDgVB9s", ytCh: "운동에 진심(염선생)", ytTitle: "[발목강화] 카프레이즈 제대로 하는 방법"
  },
  {
    id: "hip-hinge", name: "힙힌지 연습", en: "Hip Hinge", part: "legs",
    places: ["home", "gym"], equip: "맨몸", type: "body", sets: 2, reps: 12,
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "safe", target: "둔근·햄스트링",
    tips: ["막대기를 등 뒤에 대고 머리·등·골반 세 점이 계속 닿게 유지하세요.", "무릎은 살짝 굽힌 채, 엉덩이를 뒤로 보내 상체를 숙입니다.", "허리가 굽으면 멈추고, 골반만 움직인다는 느낌으로 반복하세요."],
    yt: "dZPz6DlDaiY", ytCh: "이이서", ytTitle: "5분만 투자하면 평생 쓰는 힙힌지 잡는법"
  },

  /* ===== 등·견갑 안정화 ===== */
  {
    id: "seated-row", name: "시티드로우", en: "Seated Cable Row", part: "back",
    places: ["gym"], equip: "케이블", type: "weight", sets: 4, reps: 12,
    w: { gym: 35, home: 0 }, rest: 90, shoulder: "safe", target: "광배·중부 승모",
    tips: ["가슴을 들고 어깨를 내린 뒤, 팔꿈치를 옆구리 뒤로 보냅니다.", "당길 때 견갑을 먼저 모으고, 반동으로 허리를 젖히지 마세요.", "돌아갈 때 견갑이 앞으로 나가며 광배가 늘어나는 것을 느끼세요."],
    yt: "Tp9VFoSuK_0", ytCh: "핏블리 FITVELY", ytTitle: "시티드로우 케이블 등운동 자극점 확실하게"
  },
  {
    id: "lat-pulldown", name: "랫풀다운", en: "Lat Pulldown", part: "back",
    places: ["gym"], equip: "케이블", type: "weight", sets: 4, reps: 12,
    w: { gym: 40, home: 0 }, rest: 90, shoulder: "care", target: "광배·대원근",
    tips: ["그립은 어깨너비보다 조금 넓게, 손등이 위를 향하게 잡으세요.", "가슴을 들고 팔꿈치를 아래로 끌어내린다는 느낌으로 당깁니다.", "목 뒤로 당기는 비하인드넥은 하지 않습니다 — 어깨 충돌 위험."],
    yt: "MpVD4WMoewM", ytCh: "핏블리 FITVELY", ytTitle: "랫풀다운 자세 2가지 (기구 사용법)"
  },
  {
    id: "db-row", name: "원암 덤벨로우", en: "One-arm Dumbbell Row", part: "back",
    places: ["gym", "home"], equip: "덤벨", type: "weight", sets: 3, reps: 12,
    w: { gym: 14, home: 14 }, rest: 75, shoulder: "safe", target: "광배·능형근",
    tips: ["한 손은 벤치나 의자에 대고, 허리는 중립으로 길게 유지하세요.", "팔꿈치를 엉덩이 주머니 쪽으로 당기면 광배, 옆으로 벌리면 승모입니다.", "무게를 내릴 때 어깨가 앞으로 말리지 않게 견갑을 잡아주세요."],
    yt: "2i1v1UvsP_w", ytCh: "강경원", ytTitle: "원암 덤벨 로우 기초"
  },
  {
    id: "inverted-row", name: "인버티드 로우", en: "Inverted Row", part: "back",
    places: ["home", "gym"], equip: "철봉·바", type: "body", sets: 3, reps: 10,
    w: { gym: 0, home: 0 }, rest: 75, shoulder: "safe", target: "광배·후면 삼각",
    tips: ["바를 잡고 몸을 일직선으로 유지한 뒤 가슴을 바 쪽으로 당기세요.", "몸이 처지면 코어가 풀린 것 — 엉덩이와 배에 힘을 주세요.", "어려우면 발을 앞으로 옮겨 각도를 세우고, 쉬우면 발을 들어 올리세요."],
    yt: "iessYpmfRPo", ytCh: "이준명", ytTitle: "가장 기초적인 방법 | 인버티드 로우"
  },
  {
    id: "pull-up", name: "풀업(턱걸이)", en: "Pull-up", part: "back",
    places: ["home", "gym"], equip: "철봉", type: "body", sets: 4, reps: 6,
    w: { gym: 0, home: 0 }, rest: 120, shoulder: "care", target: "광배·이두",
    tips: ["어깨를 먼저 아래로 내려(견갑 하강) 시작하는 것이 핵심입니다.", "어깨가 아프면 무게를 줄이거나 밴드 보조로 가볍게 하세요.", "반동·킥은 금지. 6회가 어려우면 네거티브(내리기만) 3회 × 3세트."],
    yt: "nWhS28U6bCY", ytCh: "바벨라토르", ytTitle: "턱걸이의 정석. 가장 \"완벽한 풀업\" 자세 교본"
  },
  {
    id: "face-pull", name: "페이스풀", en: "Face Pull", part: "back",
    places: ["gym"], equip: "케이블", type: "weight", sets: 3, reps: 15,
    w: { gym: 15, home: 0 }, rest: 60, shoulder: "safe", target: "후면 삼각·회전근개",
    tips: ["로프를 이마 높이에 맞추고, 손목이 아닌 팔꿈치로 당기세요.", "끝에서 어깨를 밖으로 돌려(외회전) 견갑을 모아주세요.", "라운드숄더·어깨 통증 관리에 가장 효율적인 운동 중 하나입니다."],
    yt: "7IngtcwTde4", ytCh: "핏블리 FITVELY", ytTitle: "페이스풀 자세, 라운드숄더라면 이마 쪽으로 당기세요"
  },
  {
    id: "shrug", name: "덤벨 슈러그", en: "Dumbbell Shrug", part: "back",
    places: ["gym"], equip: "덤벨", type: "weight", sets: 3, reps: 15,
    w: { gym: 20, home: 0 }, rest: 60, shoulder: "care", target: "상부 승모",
    tips: ["어깨를 귀 쪽으로 '수직으로' 올리고 1초 멈추세요.", "어깨를 돌리지 마세요. 회전은 어깨 관절에 부담만 줍니다.", "어깨가 조이면 무게를 낮추고 가동범위만 지키세요."],
    yt: "Tppumt4gUOs", ytCh: "MCT GYM 전정환", ytTitle: "쉽고 빠른 슈러그 배워보기 (초보자용)"
  },
  {
    id: "band-pull-apart", name: "밴드 풀어파트", en: "Band Pull-Apart", part: "back",
    places: ["home", "gym"], equip: "밴드", type: "body", sets: 3, reps: 20,
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "safe", target: "후면 삼각·견갑",
    tips: ["양손을 어깨너비로 잡고 가슴 앞에서 시작하세요.", "팔을 살짝 굽힌 채 밴드를 가슴 쪽으로 벌려 견갑을 모읍니다.", "날개뼈 사이가 타는 느낌이 오면 정확히 하고 있는 것입니다."],
    yt: "CNh2RxeJ9xY", ytCh: "트레이닝센터바른", ytTitle: "밴드 풀 어파트, 굽은 어깨 교정 운동 방법"
  },
  {
    id: "band-er", name: "밴드 외회전", en: "Band External Rotation", part: "back",
    places: ["home", "gym"], equip: "밴드", type: "body", sets: 3, reps: 15,
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "safe", target: "회전근개",
    tips: ["팔꿈치를 몸 옆에 붙이고 90도로 굽힌 뒤, 손목만 바깥으로 돌리세요.", "무게보다 가동범위 — 통증이 없는 구간까지만 움직입니다.", "어깨 통증이 있는 날엔 이 운동부터 하면 다른 운동이 편해집니다."],
    yt: "throVW8uJhs", ytCh: "마이제 케어", ytTitle: "회전근개 재활운동 6분 루틴 | 어깨통증 잡는 세라밴드"
  },

  /* ===== 코어 ===== */
  {
    id: "plank", name: "플랭크", en: "Plank", part: "core",
    places: ["home", "gym"], equip: "맨몸", type: "time", sets: 3, reps: "40초",
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "care", target: "코어 전체",
    tips: ["팔꿈치는 어깨 바로 아래, 몸은 머리부터 발뒤꿈치까지 일직선.", "엉덩이를 살짝 조이고 갈비뼈를 내려 허리가 처지지 않게 하세요.", "어깨가 아프면 팔꿈치를 몸쪽으로 당겨 지지면을 줄이세요."],
    yt: "Zq8nRY9P_cM", ytCh: "바벨라토르", ytTitle: "플랭크의 정석. 가장 \"완벽한 플랭크\" 자세 교본"
  },
  {
    id: "side-plank", name: "사이드플랭크", en: "Side Plank", part: "core",
    places: ["home", "gym"], equip: "맨몸", type: "time", sets: 2, reps: "30초",
    w: { gym: 0, home: 0 }, rest: 40, shoulder: "care", target: "옆구리·중둔근",
    tips: ["팔꿈치를 어깨 아래에 두고, 골반을 들어 몸을 일직선으로 만드세요.", "위쪽 팔은 하늘로 뻗거나 골반에 올려 균형을 잡습니다.", "어깨 부담이 크면 무릎을 굽혀 지지하는 변형으로 하세요."],
    yt: "fHJA-x1bh58", ytCh: "채코치의 운동생활", ytTitle: "사이드 플랭크 (옆구리·중둔근 운동)"
  },
  {
    id: "deadbug", name: "데드버그", en: "Dead Bug", part: "core",
    places: ["home", "gym"], equip: "맨몸", type: "body", sets: 3, reps: 10,
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "safe", target: "심부 코어",
    tips: ["허리를 바닥에 붙인 채 팔·다리를 반대 방향으로 천천히 뻗으세요.", "허리가 뜨면 동작을 줄이세요. 범위보다 허리 고정이 우선입니다.", "숨을 내쉬며 뻗고, 들어올 때 들이마십니다."],
    yt: "bOCqXx0_tTs", ytCh: "하이닥", ytTitle: "허리통증 이제 안녕! 데드버그 운동 3분 따라하기"
  },
  {
    id: "bird-dog", name: "버드독", en: "Bird Dog", part: "core",
    places: ["home", "gym"], equip: "맨몸", type: "body", sets: 3, reps: 10,
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "safe", target: "척추 기립근·코어",
    tips: ["네발 자세에서 반대 팔·다리를 길게 뻗고, 골반은 수평을 유지하세요.", "허리가 흔들리면 뻗는 길이를 줄이세요. 균형이 목적입니다.", "어깨로 버티지 말고 몸통으로 버틴다는 느낌으로 하세요."],
    yt: "k9uHaNi4lSM", ytCh: "알쓸물치", ytTitle: "버드독 '이렇게' 제대로 하세요"
  },
  {
    id: "hanging-knee", name: "행잉 니레이즈", en: "Hanging Knee Raise", part: "core",
    places: ["gym", "home"], equip: "철봉", type: "body", sets: 3, reps: 10,
    w: { gym: 0, home: 0 }, rest: 60, shoulder: "care", target: "하복부",
    tips: ["매달린 뒤 어깨를 귀에서 멀리 내리고 몸이 흔들리지 않게 고정하세요.", "골반을 말아 올려 무릎을 가슴 쪽으로 — 다리만 드는 게 아닙니다.", "어깨·악력이 부담되면 매달리지 않고 누워서 하는 니레이즈로 대체하세요."],
    yt: "0-11-eeuIPE", ytCh: "민핏MinFit", ytTitle: "이보다 자세한 행잉 레이즈 영상은 없다"
  },
  {
    id: "cable-crunch", name: "케이블 크런치", en: "Cable Crunch", part: "core",
    places: ["gym"], equip: "케이블", type: "weight", sets: 3, reps: 15,
    w: { gym: 20, home: 0 }, rest: 60, shoulder: "safe", target: "복직근",
    tips: ["로프를 머리 옆에 잡고, 엉덩이는 고정한 채 갈비뼈를 골반 쪽으로 말아 내리세요.", "팔로 당기지 말고 복근이 몸통을 말게 하세요.", "허리를 둥글게 말며 내려오고, 올라갈 때 천천히 버팁니다."],
    yt: "k_EvsmgTkfo", ytCh: "이웃짐 근육이", ytTitle: "여름 전에 복근 대비합시다, 케이블 크런치 테크닉"
  },
  {
    id: "superman", name: "슈퍼맨", en: "Superman", part: "core",
    places: ["home", "gym"], equip: "맨몸", type: "body", sets: 3, reps: 12,
    w: { gym: 0, home: 0 }, rest: 45, shoulder: "care", target: "척추 기립근",
    tips: ["엎드려 팔·다리를 동시에 들어 2초 유지하세요.", "허리를 꺾어 과하게 들지 말고, 등 전체로 길게 뻗는 느낌으로.", "어깨가 조이면 팔만 들거나 다리만 드는 변형으로 하세요."],
    yt: "E-m7pSqflp4", ytCh: "하이닥", ytTitle: "홈 트레이닝 3분! 슈퍼맨 운동! 척추 기립근 강화"
  },

  /* ===== 가슴(어깨 보호형) ===== */
  {
    id: "pushup", name: "푸시업", en: "Push-up", part: "chest",
    places: ["home", "gym"], equip: "맨몸", type: "body", sets: 3, reps: 15,
    w: { gym: 0, home: 0 }, rest: 60, shoulder: "care", target: "대흉근·삼두",
    tips: ["손은 어깨보다 살짝 넓게, 팔꿈치 각도는 몸통 45도 방향입니다.", "몸이 일직선으로 내려가고, 가슴이 손 사이로 내려온다고 생각하세요.", "어깨가 아프면 무릎 대고 하거나 벽 푸시업으로 낮추세요."],
    yt: "-_DUjHxgmWk", ytCh: "바벨라토르", ytTitle: "'팔굽혀펴기'의 정석. 가장 \"완벽한 푸쉬업\" 자세 교본"
  },
  {
    id: "chest-press", name: "체스트프레스 머신", en: "Machine Chest Press", part: "chest",
    places: ["gym"], equip: "머신", type: "weight", sets: 3, reps: 12,
    w: { gym: 30, home: 0 }, rest: 90, shoulder: "safe", target: "대흉근",
    tips: ["그립 손잡이 높이가 가슴 중앙에 오도록 의자 높이를 맞추세요.", "팔꿈치는 몸통에서 45도 각도로 — 옆으로 완전히 벌리면 어깨가 다칩니다.", "어깨를 내리고 견갑을 등받이에 붙인 채 밀어주세요."],
    yt: "6CPnYJonfUo", ytCh: "핏블리 FITVELY", ytTitle: "체스트프레스 어깨 안아프고 가슴운동 하는 법"
  },
  {
    id: "floor-press", name: "덤벨 플로어 프레스", en: "Dumbbell Floor Press", part: "chest",
    places: ["home"], equip: "덤벨", type: "weight", sets: 3, reps: 12,
    w: { gym: 0, home: 10 }, rest: 75, shoulder: "safe", target: "대흉근",
    tips: ["바닥에 누워 팔꿈치가 90도 될 때 멈추고 올리세요 — 어깨에 가장 안전한 범위입니다.", "견갑을 살짝 모으고 손목은 수직으로 밀어 올립니다.", "무게는 가볍게(10kg 내외) 시작해 자세를 먼저 익히세요."],
    yt: "Tpwx_i7FRpA", ytCh: "joyfit조이피트", ytTitle: "덤벨 : 덤벨 플로어 프레스"
  },

  /* ===== 유산소 ===== */
  {
    id: "incline-walk", name: "인클라인 워크", en: "Treadmill Incline Walk", part: "cardio",
    places: ["gym"], equip: "트레드밀", type: "cardio", sets: 1, reps: "20분",
    w: { gym: 0, home: 0 }, rest: 0, shoulder: "safe", target: "지방 연소·둔근",
    tips: ["경사 8~10%, 속도 5.0~5.7km/h로 대화는 가능하지만 땀이 나는 강도.", "손잡이를 잡지 말고 팔을 흔들며 걸어야 둔근이 실제로 일합니다.", "심박 130~145bpm을 유지하면 20~30분만으로도 지방 연소에 직접 기여합니다."],
    yt: "4mO58MDXmvo", ytCh: "김효정", ytTitle: "체지방 200% 태울 수 있는 러닝머신 루틴"
  },
  {
    id: "running", name: "러닝", en: "Running", part: "cardio",
    places: ["gym", "home"], equip: "트레드밀·야외", type: "cardio", sets: 1, reps: "30분",
    w: { gym: 0, home: 0 }, rest: 0, shoulder: "safe", target: "심폐·체지방",
    tips: ["초반 5분은 6:30~7:00/km로 워밍업, 이후 6:00~6:15/km 유지.", "보폭을 늘리기보다 케이던스 170~180을 목표로 발을 아래에 착지시키세요.", "어깨에 힘을 빼고 팔은 앞뒤로 — 어깨 통증 예방에도 중요합니다."],
    yt: "iD2IYBvyfi0", ytCh: "러닝요정", ytTitle: "러닝 하체자세 4가지만 알면 끝 | 마라톤 자세교정"
  },
  {
    id: "cycle", name: "실내 사이클", en: "Stationary Bike", part: "cardio",
    places: ["gym", "home"], equip: "사이클", type: "cardio", sets: 1, reps: "20분",
    w: { gym: 0, home: 0 }, rest: 0, shoulder: "safe", target: "심폐·하지",
    tips: ["안장 높이는 페달 아래에서 무릎이 살짝 굽는 정도(15도)로 맞추세요.", "페달은 발 앞부분으로 밀고 당기듯 원을 그립니다.", "무릎이 아프면 저항을 낮추고 회전수를 80~90rpm으로 올리세요."],
    yt: "M4uvf280gXU", ytCh: "헬스로드", ytTitle: "무릎 건강을 위한 올바른 실내자전거 운동법"
  },
  {
    id: "rower", name: "로잉머신", en: "Rowing Machine", part: "cardio",
    places: ["gym"], equip: "로잉머신", type: "cardio", sets: 1, reps: "10분",
    w: { gym: 0, home: 0 }, rest: 0, shoulder: "care", target: "전신·후면 사슬",
    tips: ["순서는 다리 → 몸통 → 팔, 복귀는 팔 → 몸통 → 다리.", "핸들은 명치(갈비뼈 아래) 쪽으로 수평으로 당기고, 몸통은 11시 방향에서 넘어가지 않게 유지하세요.", "어깨가 아픈 날엔 저항을 낮추고 10분 이내로 짧게."],
    yt: "q5QHmLeBpbY", ytCh: "남빅토리", ytTitle: "로잉머신 타는 법 이 영상 하나면 끝"
  },

  /* ===== 어깨 재활·모빌리티 ===== */
  {
    id: "wall-slide", name: "월 슬라이드", en: "Wall Slide", part: "mobility",
    places: ["home", "gym"], equip: "맨몸·폼롤러", type: "body", sets: 3, reps: 10,
    w: { gym: 0, home: 0 }, rest: 40, shoulder: "safe", target: "전거근·견갑 상방회전",
    tips: ["벽에 등을 대고 팔을 올려 손등이 벽에 닿게 합니다.", "갈비뼈가 들리지 않게 배에 힘을 주고, 팔만 위로 미끄러뜨리세요.", "어깨 충돌증후군 재활의 기본 — 통증 없는 범위까지만 올리세요."],
    yt: "J_vOh8cc2CE", ytCh: "피카토 Phycato", ytTitle: "어깨충돌증후군 월 슬라이드 제대로 운동하는 방법"
  },
  {
    id: "thread-needle", name: "쓰레드 니들", en: "Thread the Needle", part: "mobility",
    places: ["home", "gym"], equip: "맨몸", type: "time", sets: 2, reps: "40초",
    w: { gym: 0, home: 0 }, rest: 30, shoulder: "safe", target: "흉추 회전·후면 어깨",
    tips: ["네발 자세에서 한 팔을 반대쪽 겨드랑이 아래로 넣어 어깨를 바닥에 둡니다.", "골반은 고정하고 흉추만 회전 — 허리가 돌아가지 않게 하세요.", "호흡을 내쉬며 긴장을 풀고, 좌우를 같은 시간만큼 하세요."],
    yt: "cU87KDJBUyM", ytCh: "Highlands Wellness", ytTitle: "Catcow / Thread The Needle"
  },
  {
    id: "pec-stretch", name: "가슴 펙 스트레칭", en: "Doorway Pec Stretch", part: "mobility",
    places: ["home", "gym"], equip: "맨몸", type: "time", sets: 2, reps: "30초",
    w: { gym: 0, home: 0 }, rest: 30, shoulder: "safe", target: "대흉근·소흉근",
    tips: ["문틀이나 기둥에 팔꿈치를 90도로 걸고 몸을 살짝 앞으로 내밉니다.", "어깨가 아프면 팔을 조금 낮춰(가슴 높이) 스트레칭하세요.", "통증이 아니라 '당김'이 느껴질 때까지만 — 30초간 호흡하며 유지."],
    yt: "MY0d52eZM7o", ytCh: "물리치료사 식쌤", ytTitle: "라운드숄더 개선을 위한 가슴근육 스트레칭 2가지"
  }
];

const PART_LABEL = { legs: "하체", back: "등·견갑", core: "코어", chest: "가슴", cardio: "유산소", mobility: "모빌리티" };

/* ---------- 목표 & 장소 ---------- */
const GOALS = [
  { id: "lower", label: "하체·코어", icon: "🦵", desc: "근손실 방어 + 체지방 감량", why: "하체 큰 근육에 자극을 몰아 골격근을 지키면서 체지방을 줄이는 구성입니다." },
  { id: "back", label: "등·견갑 안정화", icon: "🎯", desc: "어깨 안정·라운드숄더 개선", why: "견갑을 잡아주는 후면 사슬을 키워 어깨 부담을 나눠 갖게 합니다." },
  { id: "full", label: "전신 대사", icon: "🔥", desc: "체지방 감량 가속", why: "큰 근육을 번갈아 쓰는 서킷형 구성으로 심박을 올려 감량에 직접 기여합니다." },
  { id: "rehab", label: "어깨 재활·스트레칭", icon: "🛡️", desc: "충돌 완화·가동성 회복", why: "오버헤드 동작 없이 회전근개·전거근을 깨우는 저부하 루틴입니다." },
  { id: "run", label: "러닝+코어", icon: "🏃", desc: "유산소 + 코어 안정화", why: "러닝 볼륨이 큰 주에도 코어로 골반을 잡아 자세를 지킵니다." }
];

const TEMPLATES = {
  lower: {
    gym: ["leg-press", "rdl", "leg-curl", "leg-extension", "hack-squat", "lunge", "hip-thrust", "calf-raise", "plank", "deadbug", "cable-crunch", "side-plank"],
    home: ["bodyweight-squat", "bulgarian", "glute-bridge", "hip-hinge", "lunge", "calf-raise", "plank", "deadbug", "side-plank", "bird-dog"]
  },
  back: {
    gym: ["seated-row", "lat-pulldown", "band-er", "db-row", "face-pull", "shrug", "plank", "bird-dog", "band-pull-apart", "cable-crunch"],
    home: ["inverted-row", "pull-up", "band-er", "db-row", "band-pull-apart", "superman", "bird-dog", "plank", "hip-hinge", "side-plank"]
  },
  full: {
    gym: ["leg-press", "seated-row", "lat-pulldown", "chest-press", "leg-curl", "rower", "face-pull", "plank", "calf-raise", "db-row"],
    home: ["bodyweight-squat", "pushup", "inverted-row", "glute-bridge", "band-pull-apart", "plank", "superman", "bulgarian", "bird-dog"]
  },
  rehab: {
    gym: ["wall-slide", "band-pull-apart", "band-er", "face-pull", "pec-stretch", "thread-needle", "bird-dog", "plank", "side-plank", "incline-walk"],
    home: ["wall-slide", "band-pull-apart", "band-er", "pec-stretch", "thread-needle", "bird-dog", "deadbug", "plank", "superman", "side-plank"]
  },
  run: {
    gym: ["running", "incline-walk", "plank", "deadbug", "glute-bridge", "calf-raise", "side-plank", "hip-hinge", "bird-dog"],
    home: ["running", "plank", "deadbug", "glute-bridge", "calf-raise", "hip-hinge", "side-plank", "bird-dog", "superman"]
  }
};

/* ---------- 웜업 (10분: 관절 가동 + 동적 스트레칭) ----------
   목표·장소별로 구성이 다르고, base(7분) + opt(3분) = 10분입니다.
   어깨 보호 모드 ON이면 opt 대신 SHOULDER_WARM(3분)이 맨 앞에 들어가
   '어깨 스트레칭·견갑 안정화 → 기본 웜업' 순서로 10분이 됩니다.
   n = 동작 이름, h = 방법·세트·시간, m = 소요 분
------------------------------------------------------------- */
const SHOULDER_WARM = [
  { n: "고양이–소 자세", h: "4족 자세에서 숨 내쉬며 등 말고 펴기 8회 (흉추 가동)", m: 1 },
  { n: "폼롤러 흉추 펴기", h: "폼롤러를 등 중간에 두고 8회 (없으면 쓰레드 니들 좌우 20초씩)", m: 1 },
  { n: "도어웨이 가슴 스트레칭", h: "문틀에 팔꿈치 90도로 걸고 30초 × 2세트 (전면삼각근·소흉근)", m: 0.5 },
  { n: "밴드 외회전 + 견갑 서클", h: "외회전 15회 1세트 · 팔 앞·뒤 원 10회씩 (회전근개 깨우기)", m: 0.5 }
];

const WARMUP = {
  lower: {
    gym: {
      base: [
        { n: "트레드밀 걷기", h: "경사 5% · 5.0km/h · 2분 (심박 100~110)", m: 2 },
        { n: "힙힌지 연습", h: "막대 없이 엉덩이를 뒤로 10회 · 허리 중립 유지", m: 1 },
        { n: "맨몸 스쿼트", h: "천천히 12회 · 발바닥 삼점으로 딛기", m: 1 },
        { n: "레그 스윙", h: "앞뒤 10회씩 · 벽 짚고 골반 고정", m: 1 },
        { n: "워킹 런지", h: "제자리 8회씩 · 앞무릎이 발끝을 넘지 않게", m: 1 },
        { n: "카프 레이즈 + 발목 돌리기", h: "올라가 2초 유지 15회 · 발목 원 10회씩", m: 1 }
      ],
      opt: [
        { n: "밴드 풀어파트", h: "어깨너비로 잡고 15회 × 2세트", m: 1 },
        { n: "월 슬라이드", h: "손등을 벽에 붙이고 10회 × 1세트", m: 1 },
        { n: "액티브 햄스트링 스윙", h: "다리 앞으로 차며 10회씩 (반동 없이)", m: 1 }
      ]
    },
    home: {
      base: [
        { n: "제자리 걷기·마치", h: "팔 흔들며 2분 (심박 올리기)", m: 2 },
        { n: "힙힌지 연습", h: "벽에 엉덩이 대고 힙힌지 10회", m: 1 },
        { n: "맨몸 스쿼트", h: "12회 · 무릎은 발끝 방향", m: 1 },
        { n: "글루트 브리지", h: "15회 · 정점에서 2초 조이기", m: 1 },
        { n: "레그 스윙", h: "앞뒤 10회씩 · 좌우 같은 횟수로", m: 1 },
        { n: "카프 레이즈", h: "20회 · 뒤꿈치 끝까지 내렸다 올리기", m: 1 }
      ],
      opt: [
        { n: "밴드 풀어파트", h: "15회 × 2세트", m: 1 },
        { n: "월 슬라이드", h: "손등을 벽에 붙이고 10회", m: 1 },
        { n: "불가리안 균형 연습", h: "의자에 발등 걸고 8회씩 (천천히)", m: 1 }
      ]
    }
  },
  back: {
    gym: {
      base: [
        { n: "유산소 2분", h: "트레드밀 경사 4% · 4.5km/h 또는 로잉머신 2분", m: 2 },
        { n: "밴드 풀어파트", h: "가슴 앞에서 벌려 15회 × 2세트", m: 1.5 },
        { n: "밴드 외회전", h: "팔꿈치 90도 고정 · 15회 1세트 (양쪽)", m: 1 },
        { n: "캣카우", h: "4족 자세에서 8회 · 숨에 맞춰 천천히", m: 1 },
        { n: "쓰레드 니들", h: "좌우 30초씩 · 흉추만 회전", m: 1.5 }
      ],
      opt: [
        { n: "월 슬라이드", h: "손등을 벽에 붙이고 10회 × 2세트", m: 1.5 },
        { n: "흉추 회전 스트레칭", h: "의자에 앉아 좌우 10회씩", m: 1 },
        { n: "어깨 원 그리기", h: "앞·뒤로 크게 10회씩", m: 0.5 }
      ]
    },
    home: {
      base: [
        { n: "제자리 걷기·팔 흔들기", h: "2분 (몸 데우기)", m: 2 },
        { n: "밴드 풀어파트", h: "15회 × 2세트", m: 1.5 },
        { n: "밴드 외회전", h: "팔꿈치 고정 · 15회 1세트 (양쪽)", m: 1 },
        { n: "캣카우", h: "4족 자세에서 8회", m: 1 },
        { n: "쓰레드 니들", h: "좌우 30초씩", m: 1.5 }
      ],
      opt: [
        { n: "월 슬라이드", h: "10회 × 2세트", m: 1.5 },
        { n: "흉추 회전 스트레칭", h: "의자에 앉아 좌우 10회씩", m: 1 },
        { n: "어깨 원 그리기", h: "앞·뒤 10회씩", m: 0.5 }
      ]
    }
  },
  full: {
    gym: {
      base: [
        { n: "인클라인 워크", h: "경사 4% · 4.5km/h 2분", m: 2 },
        { n: "맨몸 스쿼트", h: "12회 · 천천히", m: 1 },
        { n: "밴드 풀어파트", h: "15회", m: 1 },
        { n: "힙힌지 연습", h: "10회 · 허리 중립", m: 1 },
        { n: "레그 스윙 + 어깨 원", h: "앞뒤 10회씩 · 어깨 원 앞뒤 10회씩", m: 1 },
        { n: "가벼운 푸시업", h: "벽·무릎 대고 5회 (가슴 예열)", m: 1 }
      ],
      opt: [
        { n: "월 슬라이드", h: "10회 1세트", m: 1 },
        { n: "카프 레이즈", h: "20회", m: 1 },
        { n: "워킹 런지", h: "8회씩 (제자리)", m: 1 }
      ]
    },
    home: {
      base: [
        { n: "제자리 걷기", h: "팔 흔들며 2분", m: 2 },
        { n: "맨몸 스쿼트", h: "12회", m: 1 },
        { n: "밴드 풀어파트", h: "15회", m: 1 },
        { n: "글루트 브리지", h: "15회", m: 1 },
        { n: "레그 스윙 + 어깨 원", h: "각 10회씩", m: 1 },
        { n: "인버티드 로우 or 푸시업", h: "5회 (가볍게)", m: 1 }
      ],
      opt: [
        { n: "월 슬라이드", h: "10회", m: 1 },
        { n: "카프 레이즈", h: "20회", m: 1 },
        { n: "제자리 런지", h: "8회씩", m: 1 }
      ]
    }
  },
  rehab: {
    gym: {
      base: [
        { n: "인클라인 워크", h: "경사 3% · 3.5km/h 2분 (아주 가볍게)", m: 2 },
        { n: "캣카우", h: "4족 자세에서 8회", m: 1 },
        { n: "쓰레드 니들", h: "좌우 30초씩 · 흉추 회전", m: 1.5 },
        { n: "월 슬라이드", h: "손등을 벽에 붙이고 10회 × 2세트", m: 1.5 },
        { n: "밴드 외회전", h: "팔꿈치 90도 · 15회 1세트 (양쪽)", m: 1 }
      ],
      opt: [
        { n: "밴드 풀어파트", h: "15회 × 2세트", m: 1 },
        { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트", m: 1 },
        { n: "흉추 회전 스트레칭", h: "의자에 앉아 좌우 10회씩", m: 1 }
      ]
    },
    home: {
      base: [
        { n: "제자리 걷기", h: "2분 (아주 가볍게)", m: 2 },
        { n: "캣카우", h: "4족 자세에서 8회", m: 1 },
        { n: "쓰레드 니들", h: "좌우 30초씩", m: 1.5 },
        { n: "월 슬라이드", h: "10회 × 2세트", m: 1.5 },
        { n: "밴드 외회전", h: "15회 1세트 (양쪽)", m: 1 }
      ],
      opt: [
        { n: "밴드 풀어파트", h: "15회 × 2세트", m: 1 },
        { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트", m: 1 },
        { n: "흉추 회전 스트레칭", h: "좌우 10회씩", m: 1 }
      ]
    }
  },
  run: {
    gym: {
      base: [
        { n: "빠르게 걷기", h: "경사 3% · 5.5km/h 3분 (심박 올리기)", m: 3 },
        { n: "레그 스윙", h: "앞뒤 10회씩 · 좌우 균등", m: 1 },
        { n: "카프 레이즈 + 발목 돌리기", h: "15회 · 발목 원 10회씩", m: 1 },
        { n: "힙힌지 + 글루트 브리지", h: "각 10회 · 둔근 예열", m: 1 },
        { n: "A스킵 (제자리 뛰기)", h: "20초 × 3세트", m: 1 }
      ],
      opt: [
        { n: "밴드 풀어파트", h: "15회 × 2세트 (팔 흔들기 자세)", m: 1 },
        { n: "월 슬라이드", h: "10회 1세트", m: 1 },
        { n: "사이드 런지", h: "8회씩 (내전근·둔근)", m: 1 }
      ]
    },
    home: {
      base: [
        { n: "제자리 걷기 → 가볍게 뛰기", h: "3분 (대화 가능한 강도)", m: 3 },
        { n: "레그 스윙", h: "앞뒤 10회씩", m: 1 },
        { n: "카프 레이즈 + 발목 돌리기", h: "15회 · 원 10회씩", m: 1 },
        { n: "힙힌지 + 글루트 브리지", h: "각 10회", m: 1 },
        { n: "A스킵 (제자리 뛰기)", h: "20초 × 3세트", m: 1 }
      ],
      opt: [
        { n: "밴드 풀어파트", h: "15회 × 2세트", m: 1 },
        { n: "월 슬라이드", h: "10회", m: 1 },
        { n: "사이드 런지", h: "8회씩", m: 1 }
      ]
    }
  }
};

/* ---------- 쿨다운 (10분: 타깃 부위 정적 스트레칭 + 정리) ----------
   정적 스트레칭은 30~45초 유지 × 2세트, 좌우를 같은 시간만큼.
-------------------------------------------------------------------- */
const COOLDOWN = {
  lower: {
    gym: [
      { n: "트레드밀 걷기", h: "경사 0% · 4.0km/h 3분 (심박 안정)", m: 3 },
      { n: "대퇴사두 스트레칭", h: "서서 발목 잡고 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "햄스트링 스트레칭", h: "벤치에 발 걸고 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "둔근(4자) 스트레칭", h: "의자에 앉아 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "종아리·아킬레스 스트레칭", h: "벽 짚고 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "호흡 정리", h: "코로 4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ],
    home: [
      { n: "제자리 걷기·호흡", h: "3분 (심박 천천히 내리기)", m: 3 },
      { n: "대퇴사두 스트레칭", h: "서서 발목 잡고 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "햄스트링 스트레칭", h: "의자에 발 걸고 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "둔근(4자) 스트레칭", h: "바닥에 누워 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "종아리·아킬레스 스트레칭", h: "벽 짚고 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "호흡 정리", h: "코로 4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ]
  },
  back: {
    gym: [
      { n: "트레드밀 걷기", h: "경사 0% · 4.0km/h 2분", m: 2 },
      { n: "가슴 펙 스트레칭", h: "문틀에 팔꿈치 90도 · 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "광배 스트레칭", h: "무릎 대고 팔 뻗어 40초 × 2세트 (좌우)", m: 2 },
      { n: "흉추 회전 스트레칭", h: "의자에 앉아 좌우 30초 × 2세트", m: 1.5 },
      { n: "후면 삼각·목 스트레칭", h: "팔을 가슴 앞으로 당겨 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1.5 }
    ],
    home: [
      { n: "제자리 걷기", h: "2분 (심박 안정)", m: 2 },
      { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "광배 스트레칭", h: "무릎 대고 팔 뻗어 40초 × 2세트 (좌우)", m: 2 },
      { n: "흉추 회전 스트레칭", h: "바닥에 앉아 좌우 30초 × 2세트", m: 1.5 },
      { n: "후면 삼각·목 스트레칭", h: "30초 × 2세트 (좌우)", m: 1.5 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1.5 }
    ]
  },
  full: {
    gym: [
      { n: "트레드밀 걷기", h: "경사 0% · 4.0km/h 3분", m: 3 },
      { n: "햄스트링 스트레칭", h: "벤치에 발 걸고 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트", m: 1.5 },
      { n: "둔근(4자) 스트레칭", h: "의자에 앉아 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "종아리 스트레칭", h: "벽 짚고 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ],
    home: [
      { n: "제자리 걷기·호흡", h: "3분", m: 3 },
      { n: "햄스트링 스트레칭", h: "의자에 발 걸고 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트", m: 1.5 },
      { n: "둔근(4자) 스트레칭", h: "누워서 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "종아리 스트레칭", h: "벽 짚고 30초 × 2세트", m: 1.5 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ]
  },
  rehab: {
    gym: [
      { n: "트레드밀 걷기", h: "경사 0% · 3.8km/h 3분", m: 3 },
      { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "크로스바디 어깨 스트레칭", h: "팔을 가슴 앞으로 당겨 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "목·승모 이완", h: "귀를 어깨로 20초 × 2세트 (좌우) + 어깨 내리기 10회", m: 1.5 },
      { n: "쓰레드 니들", h: "좌우 30초씩 (흉추 이완)", m: 1.5 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ],
    home: [
      { n: "제자리 걷기", h: "3분 (가볍게)", m: 3 },
      { n: "가슴 펙 스트레칭", h: "문틀에서 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "크로스바디 어깨 스트레칭", h: "30초 × 2세트 (좌우)", m: 1.5 },
      { n: "목·승모 이완", h: "귀를 어깨로 20초 × 2세트 (좌우)", m: 1.5 },
      { n: "쓰레드 니들", h: "좌우 30초씩", m: 1.5 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ]
  },
  run: {
    gym: [
      { n: "트레드밀 걷기", h: "경사 0% · 4.0km/h 3분", m: 3 },
      { n: "종아리·아킬레스 스트레칭", h: "벽 짚고 30초 × 2세트 (좌우)", m: 2 },
      { n: "햄스트링 스트레칭", h: "벤치에 발 걸고 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "대퇴사두·힙플렉서 스트레칭", h: "서서 발목 잡고 30초 × 2세트 (좌우)", m: 1.5 },
      { n: "둔근(4자) 스트레칭", h: "의자에 앉아 40초 × 2세트 (좌우)", m: 1 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ],
    home: [
      { n: "제자리 걷기", h: "3분 (심박 내리기)", m: 3 },
      { n: "종아리·아킬레스 스트레칭", h: "벽 짚고 30초 × 2세트 (좌우)", m: 2 },
      { n: "햄스트링 스트레칭", h: "의자에 발 걸고 40초 × 2세트 (좌우)", m: 1.5 },
      { n: "대퇴사두·힙플렉서 스트레칭", h: "30초 × 2세트 (좌우)", m: 1.5 },
      { n: "둔근(4자) 스트레칭", h: "누워서 40초 × 2세트 (좌우)", m: 1 },
      { n: "호흡 정리", h: "4초 들이쉬고 6초 내쉬기 5회", m: 1 }
    ]
  }
};

/* ---------- 웜업·쿨다운 동작 애니메이션 매핑 ----------
   모든 웜업·쿨다운 항목 n(동작 이름) → anims.js 의 루프 애니메이션 키.
   이름이 같은데 목표·장소별로 다른 동작은 없으므로 이름 단위로 관리한다.
   새 동작을 추가하면 여기에도 키를 넣어야 하며, work/check_data.js 가 누락을 잡는다.
------------------------------------------------------------- */
const ANIM_MAP = {
  /* 어깨 준비 (SHOULDER_WARM) */
  "고양이–소 자세": "cat-cow",
  "폼롤러 흉추 펴기": "foam-roller",
  "도어웨이 가슴 스트레칭": "doorway",
  "밴드 외회전 + 견갑 서클": "band-er",
  /* 웜업 — 심폐 예열 */
  "트레드밀 걷기": "walk",
  "빠르게 걷기": "walk",
  "인클라인 워크": "walk",
  "유산소 2분": "walk",
  "제자리 걷기": "walk",
  "제자리 걷기·마치": "walk",
  "제자리 걷기·팔 흔들기": "walk",
  "제자리 걷기·호흡": "walk",
  "제자리 걷기 → 가볍게 뛰기": "walk",
  "A스킵 (제자리 뛰기)": "a-skip",
  /* 웜업 — 하체 */
  "힙힌지 연습": "hip-hinge",
  "힙힌지 + 글루트 브리지": "hip-hinge",
  "맨몸 스쿼트": "squat",
  "레그 스윙": "leg-swing",
  "액티브 햄스트링 스윙": "leg-swing",
  "레그 스윙 + 어깨 원": "leg-swing",
  "워킹 런지": "lunge",
  "제자리 런지": "lunge",
  "불가리안 균형 연습": "lunge",
  "사이드 런지": "side-lunge",
  "카프 레이즈": "calf-raise",
  "카프 레이즈 + 발목 돌리기": "calf-raise",
  "글루트 브리지": "glute-bridge",
  /* 웜업 — 상체·어깨 */
  "밴드 풀어파트": "band-pull-apart",
  "월 슬라이드": "wall-slide",
  "밴드 외회전": "band-er",
  "어깨 원 그리기": "shoulder-circle",
  "캣카우": "cat-cow",
  "쓰레드 니들": "thread-needle",
  "흉추 회전 스트레칭": "thoracic-rotation",
  "가슴 펙 스트레칭": "doorway",
  "가벼운 푸시업": "pushup",
  "인버티드 로우 or 푸시업": "pushup",
  /* 쿨다운 — 정적 스트레칭 */
  "대퇴사두 스트레칭": "quad-stretch",
  "대퇴사두·힙플렉서 스트레칭": "quad-stretch",
  "햄스트링 스트레칭": "hamstring-stretch",
  "둔근(4자) 스트레칭": "figure4",
  "종아리 스트레칭": "calf-stretch",
  "종아리·아킬레스 스트레칭": "calf-stretch",
  "광배 스트레칭": "lat-stretch",
  "후면 삼각·목 스트레칭": "neck-trap",
  "목·승모 이완": "neck-trap",
  "크로스바디 어깨 스트레칭": "crossbody",
  "호흡 정리": "breathing"
};

/* 항목 객체에 anim 키를 붙인다 — 화면(플레이어·루틴 카드)이 그대로 읽는다 */
(function attachAnims() {
  const put = s => { const k = ANIM_MAP[s.n]; if (k) s.anim = k; };
  SHOULDER_WARM.forEach(put);
  Object.values(WARMUP).forEach(byPlace => Object.values(byPlace).forEach(b => {
    b.base.forEach(put); b.opt.forEach(put);
  }));
  Object.values(COOLDOWN).forEach(byPlace => Object.values(byPlace).forEach(list => list.forEach(put)));
})();

function animKeyFor(name) { return ANIM_MAP[name] || null; }
