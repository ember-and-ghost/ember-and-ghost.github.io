/* ─────────────────────────────────────────────
   기록 (LOG · IMAGE · TIMELINE · ABOUT · LINK · 위젯 · 관리)
   - 내용은 키트와 같은 곳에 있어요: config.js, data/*.json, posts/<카테고리>/<제목>.html
   - 관리 도구(/admin → tools/*.html)로 글·사진을 올리면 여기에 저절로 떠요
   - TIMELINE 은 수신기 안에, 나머지는 라이터를 켜면 나오는 아카이브 화면(#pg)에 그려요
   ───────────────────────────────────────────── */
(function () {
  const C = window.SITE_CONFIG || {}, L = C.labels || {};
  const RX = window.RX; if (!RX) return;
  const CATS = ['diary', 'cat1', 'cat2', 'gallery', 'banners', 'timeline', 'characters'];
  const POST = { diary: 1, cat1: 1, cat2: 1, gallery: 1 };
  const VIEWS = { diary: 1, cat1: 1, cat2: 1, gallery: 1, timeline: 1, profile: 1, banner: 1, widget: 1, search: 1 };
  const D = {};
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const label = it => it.label || it.name || it.thumbLabel || it.id;
  const title = k => L[k] || k.toUpperCase();
  const cap = s => /^[A-Z0-9 &]+$/.test(s) ? s[0] + s.slice(1).toLowerCase() : s;   // ABOUT → About (아카이브 글씨)
  const tagsOf = it => Array.isArray(it.tags) ? it.tags : [];
  const n2 = n => String(n).padStart(2, '0');
  const hit = (it, q, tag) => {
    if (tag && !tagsOf(it).includes(tag)) return false;
    if (!q) return true;
    const t = [label(it), it.name, it.blurb, tagsOf(it).join(' ')].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(w => !w || t.includes(w));
  };
  const LOCK = '<svg viewBox="0 0 26 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 14V9a7 7 0 0 1 14 0v5"/><rect x="2" y="14" width="22" height="16" rx="2"/></svg>';

  /* ── 데이터 ── */
  const READY = Promise.all(CATS.map(k => fetch('data/' + k + '.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : []).catch(() => []).then(v => { D[k] = Array.isArray(v) ? v : []; })));
  function fetchPost(cat, id) {                   // 한글 파일 이름이 Mac 에서 NFD 로 저장된 경우도 한 번 더 찾아요
    const p = 'posts/' + cat + '/' + encodeURIComponent(id) + '.html';
    return fetch(p, { cache: 'no-cache' }).then(r => {
      if (r.ok) return r.text();
      const n = p.normalize('NFD');
      return n !== p ? fetch(n, { cache: 'no-cache' }).then(r2 => { if (r2.ok) return r2.text(); throw 0; }) : Promise.reject();
    });
  }
  /* 잠긴 글: 키트 관리 도구의 잠금과 같은 방식 (PBKDF2 + AES-GCM) */
  const lockedOf = html => { const m = html && html.match(/<div class="locked-post" data-salt="([^"]+)" data-iv="([^"]+)" data-cipher="([^"]+)">/); return m ? { salt: m[1], iv: m[2], cipher: m[3] } : null; };
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function decrypt(l, pw) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(l.salt), iterations: 100000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(l.iv) }, key, b64(l.cipher)));
  }
  function runScripts(root) {                     // 글이나 위젯 안의 <script> 도 돌아가게 (내가 올린 글·설정만 들어와요)
    root.querySelectorAll('script').forEach(old => {
      const s = document.createElement('script');
      [...old.attributes].forEach(a => s.setAttribute(a.name, a.value));
      s.textContent = old.textContent; old.replaceWith(s);
    });
  }

  /* ── 메뉴: config.js 의 menu 순서. 비어 있는 카테고리·위젯은 숨겨요 ── */
  const count = k => k === 'banner' ? (D.banners || []).length : k === 'widget' ? (C.widgets || []).length : k === 'profile' ? '' : (D[k] || []).length;
  function shown(k) {
    if (!VIEWS[k] || k === 'search') return false;
    if (k === 'cat2') return (D[k] || []).length > 0;
    if (k === 'widget') return (C.widgets || []).length > 0;
    return true;
  }
  let KEYS = [];

  /* ── 창 하나 그리기 ── */
  let root = null;
  function pane(k, inner, sub) {
    root.innerHTML = '<div class="s-pane s-' + k + '"><header class="s-hd"><h2>' + esc(k === 'timeline' ? title(k) : cap(title(k))) + '</h2><span>' + (sub || '') + '</span></header>' + inner + '</div>';
    return root.firstChild;
  }
  const empty = (a, b) => '<p class="s-empty"><span>— ' + a + ' —' + (b ? '<b>' + b + '</b>' : '') + '</span></p>';
  const pager = (p, pages) => pages < 2 ? '' : '<nav class="s-pager"><button data-pg="' + (p - 1) + '"' + (p ? '' : ' disabled') + '>← PREV</button><span>' + n2(p + 1) + ' / ' + n2(pages) + '</span><button data-pg="' + (p + 1) + '"' + (p < pages - 1 ? '' : ' disabled') + '>NEXT →</button></nav>';

  function render(k, el, arg) {
    root = el; arg = arg || {}; aboutT.forEach(clearTimeout); aboutT = [];
    if (arg.post != null) return postView(k, arg.post);
    if (k === 'gallery') return galleryView(arg.pg || 0, arg.g);
    if (k === 'cat1' && !arg.q && !arg.tag) return memoView(arg.pg || 0);
    if (POST[k]) return listView(k, arg.pg || 0, arg.q || '', arg.tag || '');
    if (k === 'timeline') return timelineView();
    if (k === 'profile') return aboutView();
    if (k === 'banner') return bannerView();
    if (k === 'widget') return widgetView(arg.w || 0);
    if (k === 'search') return searchView(arg.q || '');
  }

  /* LOG (diary · cat1 · cat2): 찾기칸, 태그, 고정 글 */
  function listView(k, pg, q, tag) {
    const src = D[k] || [], num = {}, per = C.perPage || 12;
    src.forEach((it, i) => { num[it.id] = src.length - i; });
    const tc = {}; src.forEach(it => tagsOf(it).forEach(t => { tc[t] = (tc[t] || 0) + 1; }));
    const tags = Object.keys(tc).sort((a, b) => tc[b] - tc[a] || a.localeCompare(b));
    const el = pane(k, src.length ? '<div class="s-bar"><input type="search" class="s-q" placeholder="제목이나 태그로 찾기" aria-label="' + esc(title(k)) + '에서 찾기" value="' + esc(q) + '">' +
      (tags.length ? '<nav class="s-tags">' + tags.map(t => '<button data-tag="' + esc(t) + '"' + (t === tag ? ' class="on"' : '') + '>#' + esc(t) + '</button>').join('') + '</nav>' : '') +
      '</div><div class="s-res"></div>' : empty('NO TRANSMISSION', '아직 남긴 기록이 없어요.'), n2(src.length) + ' ENTRIES');
    if (!src.length) return;
    const box = el.querySelector('.s-res'), qi = el.querySelector('.s-q');
    const draw = p => {
      const f = src.filter(it => hit(it, q, tag)), all = f.filter(it => it.pinned).concat(f.filter(it => !it.pinned));
      const pages = Math.max(1, Math.ceil(all.length / per)); p = Math.max(0, Math.min(p, pages - 1));
      const items = all.slice(p * per, p * per + per);
      box.innerHTML = items.length ? '<ol class="s-rows">' + items.map(it => '<li' + (it.pinned ? ' class="pin"' : '') + '><button data-id="' + esc(it.id) + '"><i>' + (it.pinned ? 'PIN' : n2(num[it.id])) + '</i><span>' + esc(label(it)) + '</span>' + (it.locked ? '<em>LOCKED</em>' : '<em></em>') + (tagsOf(it).length ? '<small>' + tagsOf(it).map(t => '#' + esc(t)).join(' ') + '</small>' : '') + '</button></li>').join('') + '</ol>' + pager(p, pages) : empty('NO MATCH', '찾는 글이 없어요.');
      box.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => open(k, { post: b.dataset.id }); });
      box.querySelectorAll('[data-pg]').forEach(b => { b.onclick = () => { draw(+b.dataset.pg); root.scrollTop = 0; }; });
    };
    qi.oninput = () => { q = qi.value.trim(); draw(0); };
    el.querySelectorAll('[data-tag]').forEach(b => { b.onclick = () => { tag = tag === b.dataset.tag ? '' : b.dataset.tag; el.querySelectorAll('[data-tag]').forEach(x => x.classList.toggle('on', x.dataset.tag === tag)); draw(0); }; });
    draw(pg);
  }

  /* MEMO (cat1): 짧은 글이라 목록 없이 내용을 바로 이어서 보여줘요. 관리 → WRITE 에서 카테고리를 MEMO 로 고르고 쓰면 여기에 쌓여요 */
  function memoView(pg) {
    const src = D.cat1 || [], all = src.filter(it => it.pinned).concat(src.filter(it => !it.pinned)), per = C.perPage || 12, pages = Math.max(1, Math.ceil(all.length / per)); pg = Math.max(0, Math.min(pg, pages - 1));
    const items = all.slice(pg * per, pg * per + per);
    const el = pane('cat1', items.length ? '<div class="s-memo">' + items.map(it => '<article><button class="s-mt" data-id="' + esc(it.id) + '">' + esc(label(it)) + (it.locked ? '<em>LOCKED</em>' : '') + '</button><div class="s-post"></div></article>').join('') + '</div>' + pager(pg, pages) : empty('BLANK', '아직 남긴 메모가 없어요.'), n2(src.length) + ' MEMOS');
    const boxes = el.querySelectorAll('.s-memo .s-post');
    items.forEach((it, i) => { if (it.locked) return; fetchPost('cat1', it.id).then(html => { if (lockedOf(html)) return; boxes[i].innerHTML = html; runScripts(boxes[i]); zoomable(boxes[i]); }, () => { boxes[i].innerHTML = empty('LOST SIGNAL', '메모를 찾지 못했어요.'); }); });
    el.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => open('cat1', { post: b.dataset.id }); });
    el.querySelectorAll('[data-pg]').forEach(b => { b.onclick = () => { memoView(+b.dataset.pg); root.scrollTop = 0; }; });
  }

  /* 전체 찾기: 글·사진의 제목과 태그 */
  function searchView(q) {
    const el = pane('search', '<div class="s-bar"><input type="search" class="s-q" placeholder="제목이나 태그로 찾기" aria-label="전체에서 찾기" value="' + esc(q) + '"></div><div class="s-res"></div>', 'ALL CHANNELS');
    const box = el.querySelector('.s-res'), qi = el.querySelector('.s-q');
    const draw = () => {
      q = qi.value.trim();
      if (!q) { box.innerHTML = empty('STANDBY', '찾을 말을 넣어 주세요.'); return; }
      const out = ['diary', 'cat1', 'cat2', 'gallery'].map(c => {
        const f = (D[c] || []).filter(it => hit(it, q, ''));
        return f.length ? '<section class="s-sres"><h3>' + esc(title(c)) + ' <small>' + f.length + '</small></h3><ol class="s-rows">' + f.slice(0, 50).map((it, i) => '<li><button data-c="' + c + '" data-id="' + esc(it.id) + '"><i>' + n2(i + 1) + '</i><span>' + esc(label(it)) + '</span><em>' + (it.locked ? 'LOCKED' : '') + '</em></button></li>').join('') + '</ol></section>' : '';
      }).join('');
      box.innerHTML = out || empty('NO MATCH', '찾는 글이 없어요.');
      box.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => open(b.dataset.c, { post: b.dataset.id }); });
    };
    qi.oninput = draw; draw();
    if (matchMedia('(pointer:fine)').matches) setTimeout(() => qi.focus({ preventScroll: true }), 60);
  }

  /* 가로세로 비율(ratio)대로 자리를 잡아요. 데이터에 ratio 가 없으면 그림이 뜰 때 맞춰요 */
  const rat = it => ' style="--r:' + (+it.ratio || 1) + (it.phoneFirst ? ';--o:-1' : '') + '"' + (+it.ratio ? '' : ' data-fit');
  const fit = el => el.querySelectorAll('[data-fit] img').forEach(im => { const f = () => { if (im.naturalWidth) im.closest('[data-fit]').style.setProperty('--r', (im.naturalWidth / im.naturalHeight).toFixed(3)); }; im.complete ? f() : im.addEventListener('load', f); });

  /* IMAGE: 사진 (config.js 의 gallery·galleryGroups). 자르지 않고 줄마다 높이를 맞춰요 */
  function galleryView(pg, g) {
    const G = C.galleryGroups && C.galleryGroups.length ? C.galleryGroups : [['A', 'ALL']]; g = g || G[0][0];
    const all = (D.gallery || []).filter(x => G.length < 2 || (x.group || G[0][0]) === g);
    const per = (C.perPage || 12) * 2, pages = Math.max(1, Math.ceil(all.length / per)); pg = Math.max(0, Math.min(pg, pages - 1));
    const GS = C.gallery || {}, items = all.slice(pg * per, pg * per + per);
    const tabs = G.length > 1 ? '<nav class="s-tabs">' + G.map(t => '<button data-g="' + esc(t[0]) + '"' + (t[0] === g ? ' class="on"' : '') + '>' + esc(t[1]) + '</button>').join('') + '</nav>' : '';
    const th = it => it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy"' + (it.blur ? ' class="blur"' : '') + '>' : '<span class="no">NO IMAGE</span>';
    const el = pane('gallery', tabs + (items.length ? '<div class="s-grid" style="--ratio:' + esc(GS.ratio || '1/1') + ';--cols:' + (+GS.columns || 3) + '">' + items.map(it => '<button data-id="' + esc(it.id) + '"' + rat(it) + ' aria-label="' + esc(label(it)) + '">' + (it.locked ? '<span class="lk">LOCKED</span>' : '') + th(it) + '<small>' + esc(label(it)) + '</small></button>').join('') + '</div>' + pager(pg, pages) : empty('NO SIGNAL', '아직 올린 사진이 없어요.')), n2((D.gallery || []).length) + ' FRAMES');
    fit(el);
    el.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => galleryView(0, b.dataset.g); });
    el.querySelectorAll('[data-pg]').forEach(b => { b.onclick = () => { galleryView(+b.dataset.pg, g); root.scrollTop = 0; }; });
    el.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => open('gallery', { post: b.dataset.id }); });
  }

  /* 글 하나 */
  function postView(cat, id) {
    const list = D[cat] || [], i = list.findIndex(x => x.id === id), it = list[i] || { id };
    const el = pane(cat, '<button class="s-back" data-back>← ' + esc(title(cat)) + '</button><div class="s-body"><p class="s-empty"><span>— TUNING —</span></p></div>', (i >= 0 ? 'NO. ' + n2(list.length - i) : ''));
    el.querySelector('[data-back]').onclick = () => open(cat);
    const body = el.querySelector('.s-body');
    const show = html => {
      const head = cat !== 'gallery' ? '<h3 class="s-title">' + esc(label(it)) + '</h3>' : '';
      const ptags = tagsOf(it).length ? '<nav class="s-tags s-ptags">' + tagsOf(it).map(t => '<button data-tag="' + esc(t) + '">#' + esc(t) + '</button>').join('') + '</nav>' : '';
      const pn = '<nav class="s-pn">' + (list[i + 1] ? '<button data-go="' + esc(list[i + 1].id) + '"><small>PREV</small>' + esc(label(list[i + 1])) + '</button>' : '<span></span>') + (list[i - 1] ? '<button data-go="' + esc(list[i - 1].id) + '"><small>NEXT</small>' + esc(label(list[i - 1])) + '</button>' : '<span></span>') + '</nav>';
      body.innerHTML = head + '<article class="s-post">' + html + '</article>' + ptags + (i >= 0 ? pn : '') + (C.footer ? '<p class="s-foot">' + esc(C.footer) + '</p>' : '');
      runScripts(body);
      body.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => open(cat, { post: b.dataset.go }); });
      body.querySelectorAll('.s-ptags [data-tag]').forEach(b => { b.onclick = () => POST[cat] && cat !== 'gallery' ? open(cat, { tag: b.dataset.tag }) : open('search', { q: b.dataset.tag }); });
      zoomable(body.querySelector('.s-post'));
    };
    fetchPost(cat, id).then(html => {
      const lk = lockedOf(html); if (!lk) return show(html);
      body.innerHTML = '<form class="s-gate" autocomplete="off">' + LOCK + '<span>LOCKED</span><input type="password" placeholder="PASSWORD" aria-label="비밀번호"><button>OPEN</button><p role="status"></p></form>';
      const f = body.querySelector('form'), inp = f.querySelector('input'), msg = f.querySelector('p');
      if (matchMedia('(pointer:fine)').matches) setTimeout(() => inp.focus({ preventScroll: true }), 80);
      inp.oninput = () => { inp.removeAttribute('aria-invalid'); msg.textContent = ''; };
      f.onsubmit = e => { e.preventDefault(); decrypt(lk, inp.value).then(h => { RX.tune(); show(h); }, () => { msg.textContent = '비밀번호가 달라요.'; inp.value = ''; inp.setAttribute('aria-invalid', 'true'); inp.focus(); }); };
    }, () => { body.innerHTML = empty('LOST SIGNAL', '글을 찾지 못했어요.'); });
  }

  /* TIMELINE (data/timeline.json: { date, title, text }) */
  function timelineView() {
    const all = (D.timeline || []).filter(x => x && (x.title || x.text || x.date));
    pane('timeline', all.length ? '<ol class="s-tl">' + all.map(x => '<li><time>' + esc(x.date) + '</time>' + (x.title ? '<b>' + esc(x.title) + '</b>' : '') + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '</li>').join('') + '</ol>' : empty('NO RECORD', '아직 기록이 없어요.'), 'EMBER × GHOST · ' + n2(all.length));
  }

  /* ABOUT (config.js 의 profile · links) */
  let aboutT = [];
  function aboutView() {
    const P = C.profile || {}, links = C.links || [], who = P.name || '';
    const msgs = []; (P.notice || []).forEach(t => { t = String(t).trim(); if (t) msgs.push(t); });   // 문단 하나가 메시지 하나
    const el = pane('profile', '<div class="s-about">' + (P.image ? '<img src="' + esc(P.image) + '" alt="">' : '') +
      '<h3>' + esc(who) + ((P.lines || []).length ? '<span> · ' + P.lines.map(esc).join(' · ') + '</span>' : '') + '</h3>' +
      (msgs.length ? '<div class="s-chat">' + msgs.map(m => '<div class="s-cr"><span class="t"><i class="ty"></i><i class="rs">' + esc(m) + '</i></span></div>').join('') + '</div>' : '') +
      (links.length ? '<section><h4>LINKS</h4><nav class="s-links">' + links.map(l => '<a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + ' ↗</a>').join('') + '</nav></section>' : '') + '</div>', 'OPERATOR');
    /* 한 줄씩 타이핑돼요 (움직임 줄이기 설정이면 바로 다 보여요) */
    const rows = [...el.querySelectorAll('.s-cr')]; let r = 0;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { rows.forEach(x => { x.classList.add('on', 'done'); x.querySelector('.ty').textContent = x.querySelector('.rs').textContent; x.querySelector('.rs').textContent = ''; }); return; }
    const next = () => {
      const row = rows[r++]; if (!row || !row.isConnected) return;
      const ty = row.querySelector('.ty'), rs = row.querySelector('.rs'), full = rs.textContent; let c = 0;
      row.classList.add('on');
      const type = () => { c = Math.min(full.length, c + 2); ty.textContent = full.slice(0, c); rs.textContent = full.slice(c); if (c < full.length) aboutT.push(setTimeout(type, 22)); else { row.classList.add('done'); aboutT.push(setTimeout(next, 420)); } };
      type();
    };
    aboutT.push(setTimeout(next, 300));
  }


  /* LINK: 배너 (data/banners.json: { img, name, link, mine }) */
  function bannerView() {
    const all = D.banners || [], mine = all.find(b => b.mine), fr = all.filter(b => !b.mine);
    const card = b => { const im = b.img ? '<img src="' + esc(b.img) + '" alt="' + esc(b.name || '') + '" loading="lazy">' : ''; return b.link ? '<a href="' + esc(b.link) + '" target="_blank" rel="noopener" aria-label="' + esc(b.name || b.link) + '">' + im + '</a>' : im; };
    /* 내 배너 밑: 연결 링크 · 배너 이미지 링크 · HTML 태그. 누르면 복사돼요 */
    const cp = mine ? [['연결 링크', 'LINK', mine.link], ['배너 이미지 링크', 'IMAGE', mine.img], ['HTML 태그', 'HTML', mine.img ? '<img src="' + mine.img + '" alt="' + (mine.name || '') + '">' : '']].filter(c => c[2]) : [];
    const el = pane('banner', all.length ? '<div class="s-ban">' + (mine ? '<section class="mine">' + card(mine) +
      (cp.length ? '<div class="s-copy">' + cp.map(c => '<button type="button" data-copy="' + esc(c[2]) + '" title="' + esc(c[2]) + '" aria-label="' + esc(c[0]) + ' 복사하기"><span>' + esc(c[0]) + '</span></button>').join('') + '</div>' : '') + '</section>' : '') +
      (fr.length ? '<section><h4>FRIENDS</h4><div class="s-blist">' + fr.map(b => '<div' + rat(b) + (+b.ratio ? ' data-fit' : '') + '>' + card(b) + '</div>').join('') + '</div></section>' : '') + '</div>' : empty('STANDBY', '배너는 곧 걸릴 거예요.'), n2(all.length) + ' LINKS');
    fit(el);
    el.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copy(b.dataset.copy).then(ok => { const t = b.querySelector('span'); t._o = t._o || t.textContent; t.textContent = ok ? '복사했어요' : '복사 안 됨'; b.classList.toggle('done', ok); clearTimeout(b._t); b._t = setTimeout(() => { t.textContent = t._o; b.classList.remove('done'); }, 1500); }); });
  }

  function copy(t) {
    if (navigator.clipboard && isSecureContext) return navigator.clipboard.writeText(t).then(() => true, () => old());
    return Promise.resolve(old());
    function old() { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0;left:-99px'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); return ok; }
  }

  /* 위젯 칸 (config.js 의 widgets: 하나가 탭 하나) */
  function widgetView(i) {
    const W = C.widgets || []; i = Math.max(0, Math.min(i, W.length - 1));
    const el = pane('widget', W.length ? (W.length > 1 ? '<nav class="s-tabs">' + W.map((w, j) => '<button data-w="' + j + '"' + (j === i ? ' class="on"' : '') + '>' + esc(w.tab || 'WIDGET ' + (j + 1)) + '</button>').join('') + '</nav>' : '') + '<div class="s-widget">' + (W[i].html || '') + '</div>' : empty('EMPTY'), n2(W.length) + ' WIDGETS');
    runScripts(el);
    el.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => widgetView(+b.dataset.w); });
  }

  /* ── 사진 크게 보기 (← → 키, 옆으로 밀기, ESC) ── */
  const lb = document.createElement('div');
  lb.className = 's-lb'; lb.hidden = true; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', '사진 크게 보기');
  lb.innerHTML = '<button class="x" aria-label="닫기">CLOSE</button><button class="p" aria-label="이전 사진">‹</button><img alt=""><button class="n" aria-label="다음 사진">›</button><span class="c"></span>';
  document.body.appendChild(lb);
  let lbImgs = [], lbI = 0; const lbImg = lb.querySelector('img');
  const lbShow = i => { lbI = (i + lbImgs.length) % lbImgs.length; lbImg.src = lbImgs[lbI].currentSrc || lbImgs[lbI].src; lb.querySelector('.c').textContent = lbImgs.length > 1 ? n2(lbI + 1) + ' / ' + n2(lbImgs.length) : ''; lb.classList.toggle('one', lbImgs.length < 2); };
  const lbClose = () => { lb.hidden = true; lbImg.removeAttribute('src'); };
  function zoomable(r) {
    if (!r) return;
    const imgs = [...r.querySelectorAll('img')].filter(im => !im.closest('a, button') && !im.classList.contains('nozoom'));
    imgs.forEach((im, i) => { im.classList.add('zoom'); im.onclick = () => { lbImgs = imgs; lb.hidden = false; lbShow(i); lb.querySelector('.x').focus({ preventScroll: true }); }; });
  }
  lb.querySelector('.x').onclick = lbClose;
  lb.querySelector('.p').onclick = () => lbShow(lbI - 1);
  lb.querySelector('.n').onclick = () => lbShow(lbI + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose(); else if (e.key === 'ArrowLeft') lbShow(lbI - 1); else if (e.key === 'ArrowRight') lbShow(lbI + 1); else return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);
  let tx = null;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1)); });

  /* ── 주소 (예: /diary/글제목, /eve) ── */
  const pathOf = (k, a) => '/' + k + (a && a.post != null ? '/' + encodeURIComponent(a.post) : '');
  function nav(p) { if (location.pathname !== p) history.pushState(null, '', p); }
  function open(k, a) { RX.open(k, a || {}); }
  function onOpen(k, a) { nav(k === 'radio' ? '/' : pathOf(k, a)); }
  function onClose() { if (location.pathname !== '/' && !/^\/admin/.test(location.pathname)) nav('/'); }
  function route(first) {
    const parts = location.pathname.replace(/^\/+|\/+$/g, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (!parts[0] || parts[0] === 'index.html') { $('adm').hidden = true; if (!first) RX.close(true); return; }
    if (parts[0] === 'admin') return openAdmin(parts[1], true);
    $('adm').hidden = true;
    if (!RX.has(parts[0])) return;
    if (first) RX.skip();
    RX.open(parts[0], POST[parts[0]] && parts[1] ? { post: parts[1], fromRoute: true } : { fromRoute: true });
  }
  addEventListener('popstate', () => route(false));

  /* ── 첫 화면: 왼쪽 위 목록(PC) · 라이터 버튼 ARCHIVE · 오른쪽 위 위젯 ── */
  function buildHome() {
    const info = $('info');
    /* ARCHIVE: 라이터 버튼과 목차 글자. 켜지고 타는 움직임은 index.html 의 '아카이브' 자리에 있어요 */
    /* 폰 기록 화면에선 라이터 양옆에 같은 수로 나뉘어요. 홀수면 맨 앞 것(About)이 Search 옆 위로 가요 */
    const odd = KEYS.length % 2, half = (KEYS.length - odd) / 2;
    $('ltw').innerHTML = [...KEYS, 'search'].map((k, i) => { const c = k === 'search' ? 0 : +count(k); return '<li' + (k === 'search' ? ' class="q"' : odd && !i ? ' class="q t"' : i === half + odd - 1 ? ' class="mid"' : '') + ' style="--i:' + i + '"><button type="button" data-open="' + k + '">' + esc(cap(title(k))) + (c ? '<sup>' + c + '</sup>' : '') + '</button></li>'; }).join('');
    const wrap = document.createElement('div'); wrap.id = 'archw';
    const a = document.createElement('button'); a.id = 'arch'; a.type = 'button'; a.setAttribute('aria-label', '아카이브 라이터 켜기'); a.setAttribute('aria-expanded', 'false'); a.setAttribute('aria-controls', 'ltw');
    a.innerHTML = '<i class="slot"></i><span><b>ARCHIVE</b><small>' + n2(KEYS.length) + ' FILES</small></span>';
    wrap.append(a); $('dock').appendChild(wrap);
    a.onclick = () => RX.zip(); a.onpointerenter = () => RX.peek(true); a.onpointerleave = () => RX.peek(false); a.onfocus = () => RX.peek(a.matches(':focus-visible')); a.onblur = () => RX.peek(false);
    requestAnimationFrame(RX.slot);
    /* 오른쪽 위: 디데이 · 시계 · 마지막 기록 · config.js 에서 home: true 인 위젯 */
    const hud = document.createElement('div'); hud.id = 'hud';
    const dd = C.dday || [11, 1, '11.01'], since = C.ddayMode !== 'until';
    hud.innerHTML = '<div class="row"><div class="ddl"><span class="dd"><b></b> · ' + esc(dd[2] || n2(dd[0]) + '.' + n2(dd[1])) + '</span></div><span class="clk"></span></div>';
    (C.widgets || []).filter(w => w.home).forEach(w => { const d = document.createElement('div'); d.className = 'w'; d.innerHTML = w.html || ''; hud.appendChild(d); runScripts(d); });
    info.appendChild(hud);
    /* 소리 파형(#player): PC 는 오른쪽 위 REKINDLE 왼쪽, 폰은 디데이 옆 */
    const tr = document.createElement('div'); tr.id = 'tr'; info.appendChild(tr);
    const phone = matchMedia('(max-width:700px)'), seat = () => { if (phone.matches) { hud.querySelector('.ddl').append($('player')); info.appendChild($('relight')); } else tr.append($('player'), $('relight')); if (RX.slot) RX.slot(); };
    seat(); phone.addEventListener('change', seat);
    const tick = () => {
      const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), t = new Date(now.getFullYear(), dd[0] - 1, dd[1]);
      if (since && t > today) t.setFullYear(t.getFullYear() - 1);
      if (!since && t < today) t.setFullYear(t.getFullYear() + 1);
      const n = Math.round(Math.abs(today - t) / 864e5);
      hud.querySelector('.dd b').textContent = since ? 'D+' + n : n ? 'D-' + n : 'D-DAY';
      /* 시계는 이야기 속 해(2080년)로, 초까지 흘러요 */
      hud.querySelector('.clk').innerHTML = '2080.' + n2(now.getMonth() + 1) + '.' + n2(now.getDate()) + '<i> · </i><b>' + n2(now.getHours()) + ':' + n2(now.getMinutes()) + ':' + n2(now.getSeconds()) + '</b>';
    };
    tick(); setInterval(tick, 1000);
  }

  /* ── 관리 (/admin): 내 GitHub 토큰을 넣은 브라우저에서만 위쪽에 ADMIN 이 보여요 ── */
  const G = C.github || {};
  const tok = () => { try { return localStorage.getItem('gh_token') || ''; } catch (e) { return ''; } };
  const ADM = [['post', 'WRITE'], ['edit', 'EDIT'], ['upload', 'PHOTO'], ['banner', 'BANNER'], ['settings', 'SETTINGS']];
  function buildAdmin() {
    const w = document.createElement('div'); w.id = 'adm'; w.hidden = true; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', '관리');
    w.innerHTML = '<header><b>W.W · ADMIN</b>' + ADM.map(t => '<button type="button" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '<button type="button" data-out hidden>LOG OUT</button><button type="button" data-x>CLOSE ✕</button></header><iframe title="관리 도구"></iframe>';
    document.body.appendChild(w);
    w.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => openAdmin(b.dataset.t); });
    w.querySelector('[data-x]').onclick = () => { w.hidden = true; nav('/'); admSync(); };
    w.querySelector('[data-out]').onclick = () => { if (!confirm('이 브라우저에서 관리 메뉴를 끌까요? (토큰이 지워져요)')) return; try { localStorage.removeItem('gh_token'); sessionStorage.removeItem('adm_ok'); } catch (e) {} w.hidden = true; nav('/'); admSync(); };
    const l = document.createElement('button'); l.id = 'admLink'; l.type = 'button'; l.hidden = true; l.textContent = 'ADMIN'; l.onclick = () => openAdmin('post');
    $('info').appendChild(l);
  }
  function openAdmin(tab, fromRoute) {
    tab = ADM.some(t => t[0] === tab) ? tab : 'post';
    if (!fromRoute) nav('/admin' + (tab !== 'post' ? '/' + tab : ''));
    const w = $('adm'); w.hidden = false;
    w.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    w.querySelector('[data-out]').hidden = !tok();
    w.querySelector('iframe').src = '/tools/' + tab + '.html?embed=1&v=' + Date.now();
  }
  function admSync() {
    const t = tok(), l = $('admLink'); l.hidden = true;
    if (!t || !G.owner || !G.repo) return;
    let ck = ''; try { ck = sessionStorage.getItem('adm_ok') || ''; } catch (e) {}
    if (ck && ck === t.slice(-8)) { l.hidden = false; return; }
    fetch('https://api.github.com/repos/' + G.owner + '/' + G.repo, { headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json' } })
      .then(r => r.ok ? r.json() : null).then(d => { if (!d || !d.permissions || !d.permissions.push) return; l.hidden = false; try { sessionStorage.setItem('adm_ok', t.slice(-8)); } catch (e) {} }).catch(() => {});
  }
  addEventListener('storage', e => { if (e.key === 'gh_token') admSync(); });

  /* ── 시작 ── */
  READY.then(() => {
    const flat = []; (C.menu || []).forEach(m => (m.sub || [m.key]).forEach(k => { if (!flat.includes(k)) flat.push(k); }));
    KEYS = flat.filter(shown);
    RX.attach({ has: k => !!VIEWS[k], render, onOpen, onClose });
    buildHome(); buildAdmin(); admSync();
    if (location.hash === '#admin') history.replaceState(null, '', '/admin');
    route(true);
  });
})();
