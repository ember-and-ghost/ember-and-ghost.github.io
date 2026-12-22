/* ─────────────────────────────────────────────
   사이트 설정 — 관리 화면(/admin)의 "설정" 탭에서 바꾸면 이 파일이 저절로 다시 써져요.
   직접 고쳐도 돼요. (관리 도구 tools/*.html 도 이 파일을 같이 읽어요)
   1224 홈은 디자인을 index.html 이 정해서, 테마·화면 방식·배경음악 설정은 쓰지 않아요.
   ───────────────────────────────────────────── */
window.SITE_CONFIG = {
  // 브라우저 탭 제목 · 관리 도구 위쪽 이름
  title: "When the Flame Goes Out",
  // 창 주소줄에 보이는 글자
  urlLabel: "burns.love",
  // 화면 방식: 'popup' = 가운데 창 / 'page' = 티스토리처럼 메뉴 옆 본문 자리
  view: "popup",
  // 'page' 방식일 때 첫 화면에 보여줄 메뉴
  pageHome: "diary",
  // 사이트를 올린 곳: 'vercel' (방명록까지 전부) / 'github' (GitHub Pages, 방명록 메뉴는 빠져요)
  host: "github",
  // 관리 도구가 글을 올릴 GitHub 저장소
  github: {
    "owner": "ember-and-ghost",
    "repo": "ember-and-ghost.github.io",
    "branch": "main"
  },
  // 테마: preset = basic/cream/pink/mint/sky/mono, mode = light/dark/auto, toggle = 방문자 밝기 버튼, colors = 직접 고른 색
  theme: {
    "preset": "mono",
    "mode": "dark",
    "toggle": false,
    "colors": {}
  },
  // 메뉴 이름
  labels: {
    "profile": "ABOUT",
    "characters": "CHARACTERS",
    "diary": "LOG",
    "cat1": "MEMO",
    "cat2": "EXTRA",
    "gallery": "IMAGE",
    "timeline": "TIMELINE",
    "banner": "LINK",
    "guest": "GUESTBOOK",
    "widget": "WIDGET",
    "search": "SEARCH"
  },
  // 첫 화면 메뉴 순서. sub가 있으면 누를 때 하위 메뉴가 펼쳐져요.
  menu: [
    { "key": "profile" },
    { "key": "diary" },
    { "key": "cat1" },
    { "key": "gallery" },
    { "key": "cat2" },
    { "key": "widget" },
    { "key": "banner" }
  ],
  // Profile 창 내용 (HTML 써도 돼요)
  profile: {
    "name": "MIRAGE",
    "lines": [
      "20↑ F"
    ],
    "notice": [
        "비밀번호는 트위터 계정 생일 4자리 (MMDD)\n본명·비설·NSFW 언급 및 AI 생성물 업로드 有\nAI 생성물에 카피라이트를 기재해서 업로드 하는 건 NG",
        "CBC ONLY 성향이나 큰 배려는 필요 없습니다. 많이 예민한 편은 아니나, 굳이 타임라인 밖의 일로 스트레스 받고 싶지 않으니 가능한 유입하지 않아주셨으면 합니다.",
        "본계정과 배려리스트를 공유하고 있으며, 선호 및 성향에 따라 리스트 기재해 주셔도 괜찮습니다."
    ],
    "image": ""
  },
  // Profile 아래 링크 버튼 [이름, 주소]
  links: [],
  // 갤러리 탭 [값, 이름]. 탭이 하나면 탭 줄이 안 보여요.
  galleryGroups: [
    [
      "A",
      "ALL"
    ]
  ],
  // 갤러리 보기 방식: style = 'grid'(사진형) / 'list'(목록형), ratio = 썸네일 비율, columns = 한 줄 칸 수
  gallery: {
    "style": "grid",
    "ratio": "1/1",
    "columns": 3
  },
  // 한 페이지에 보여줄 글 개수
  perPage: 12,
  // 방명록 위쪽 안내 문구
  guestbook: {
    "hint": ""
  },
  // 위젯 칸: 하나가 탭 하나예요. home: true면 첫 화면에도 떠요.
  widgets: [],
  // 배경음악: lyrics는 [초, 가사] 목록
  music: [],
  // 글 맨 아래에 붙는 짧은 문구
  footer: "",
  // 첫 화면 오른쪽 위 디데이 [월, 일, 이름]. ddayMode "since" 면 그날부터 D+, "until" 이면 그날까지 D-
  dday: [
    11,
    1,
    "11.01"
  ],
  ddayMode: "since"
};
