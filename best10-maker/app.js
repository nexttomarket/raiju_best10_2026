/* マイベスト10メーカー — フレームワークなしの軽量実装 */
(() => {
  'use strict';
  const MAX = 10;
  const STORE = 'best10:v2';
  const HASHTAG = 'わたしの好きな雷獣の動画2026';
  const SHARE_TITLE = '今年投稿された動画の中から「わたしの好きな雷獣の動画2026」を10本選びました！';
  const FILE_NAME = 'raiju-best10-2026.png';
  const $ = (id) => document.getElementById(id);
  const TONES = ['#F6C9A8', '#CFE3C1', '#BFD6EA', '#E9C7DE', '#F3DFA2', '#D9D0F0'];

  let data = { channel: {}, videos: [] };
  const byId = new Map();
  const cards = new Map();
  const state = Object.assign(
    { sel: [], theme: 'yellow', layout: 'rank', heading: 'わたしの好きな雷獣の動画2026', author: '', step: 'pick' },
    load()
  );
  let month = 'all';
  let query = '';

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* 保存できなくても動く */ }
  }
  const thumbUrl = (id) => 'thumbs/' + id + '.jpg';
  const fmtDur = (s) => {
    if (!s) return '';
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(sec).padStart(2, '0');
  };
  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- 1. えらぶ ---------- */
  function buildPick() {
    const ch = data.channel || {};
    $('ch-name').textContent = ch.title || '';
    $('ch-meta').textContent = '2026年の動画 ' + data.videos.length + '本' + (data.sample ? '（サンプル表示中）' : '');
    if (ch.icon) $('ch-icon').src = ch.icon; else $('ch-icon').removeAttribute('src');
    if (data.updatedAt) $('updated').textContent = '動画リスト更新日: ' + data.updatedAt.slice(0, 10);

    const months = [...new Set(data.videos.map((v) => v.month))].sort((a, b) => b - a);
    const mf = document.createDocumentFragment();
    ['all', ...months].forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (k === 'all' ? ' on' : '');
      b.dataset.month = k;
      b.textContent = k === 'all' ? 'すべて' : k + '月';
      mf.appendChild(b);
    });
    $('months').replaceChildren(mf);

    const gf = document.createDocumentFragment();
    data.videos.forEach((v, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.id = v.id;
      b.setAttribute('aria-pressed', 'false');
      const th = document.createElement('span');
      th.className = 'thumb';
      th.style.background = TONES[i % TONES.length];
      const img = document.createElement('img');
      img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
      img.width = 320; img.height = 180;
      img.src = thumbUrl(v.id);
      img.onerror = () => img.remove();
      th.appendChild(img);
      if (v.duration) {
        const d = document.createElement('span');
        d.className = 'dur'; d.textContent = fmtDur(v.duration);
        th.appendChild(d);
      }
      const bd = document.createElement('span');
      bd.className = 'badge';
      th.appendChild(bd);
      const t = document.createElement('span');
      t.className = 'c-title'; t.textContent = v.title;
      const dt = document.createElement('span');
      dt.className = 'c-date'; dt.textContent = v.date.replace(/-/g, '.');
      b.append(th, t, dt);
      cards.set(v.id, { el: b, badge: bd, v, lower: v.title.toLowerCase() });
      gf.appendChild(b);
    });
    $('grid').replaceChildren(gf);

    const dots = $('dots');
    for (let i = 0; i < MAX; i++) dots.appendChild(document.createElement('span'));
  }

  function toggle(id) {
    const i = state.sel.indexOf(id);
    if (i >= 0) state.sel.splice(i, 1);
    else if (state.sel.length >= MAX) return toast('えらべるのは' + MAX + '本までです');
    else state.sel.push(id);
    save();
    paintSelection();
  }

  function paintSelection() {
    cards.forEach((c, id) => {
      const idx = state.sel.indexOf(id);
      const on = idx >= 0;
      if (on !== c.el.classList.contains('on')) {
        c.el.classList.toggle('on', on);
        c.el.setAttribute('aria-pressed', String(on));
      }
      if (on) c.badge.textContent = idx + 1;
    });
    const n = state.sel.length;
    $('count-n').textContent = n;
    [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i < n));
    paintNav();
  }

  function applyFilter() {
    let shown = 0;
    cards.forEach((c) => {
      const ok = (month === 'all' || c.v.month === month) && (!query || c.lower.includes(query));
      c.el.hidden = !ok;
      if (ok) shown++;
    });
    $('empty').hidden = shown > 0;
  }

  /* ---------- 2. ならべる ---------- */
  const ICON_UP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  const ICON_DOWN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function renderRank() {
    const f = document.createDocumentFragment();
    state.sel.forEach((id, i) => {
      const v = byId.get(id);
      const li = document.createElement('li');
      li.className = 'row' + (i < 3 ? ' top3' : '');
      const n = document.createElement('span');
      n.className = 'r-n'; n.textContent = i + 1;
      const img = document.createElement('img');
      img.className = 'r-thumb'; img.alt = ''; img.width = 80; img.height = 45; img.src = thumbUrl(id);
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const t = document.createElement('span');
      t.className = 'r-title'; t.textContent = v.title;
      const btns = document.createElement('span');
      btns.className = 'r-btns';
      btns.innerHTML =
        '<button type="button" class="icon-btn" data-act="up" data-i="' + i + '" aria-label="' + (i + 1) + '位をひとつ上へ"' + (i === 0 ? ' disabled' : '') + '>' + ICON_UP + '</button>' +
        '<button type="button" class="icon-btn" data-act="down" data-i="' + i + '" aria-label="' + (i + 1) + '位をひとつ下へ"' + (i === state.sel.length - 1 ? ' disabled' : '') + '>' + ICON_DOWN + '</button>' +
        '<button type="button" class="icon-btn" data-act="del" data-i="' + i + '" aria-label="' + (i + 1) + '位をはずす">' + ICON_X + '</button>';
      li.append(n, img, t, btns);
      f.appendChild(li);
    });
    $('ranklist').replaceChildren(f);
  }

  function onRankClick(e) {
    const b = e.target.closest('button[data-act]');
    if (!b || b.disabled) return;
    const i = Number(b.dataset.i), s = state.sel;
    if (b.dataset.act === 'up') [s[i - 1], s[i]] = [s[i], s[i - 1]];
    else if (b.dataset.act === 'down') [s[i + 1], s[i]] = [s[i], s[i + 1]];
    else s.splice(i, 1);
    save();
    paintSelection();
    if (!s.length) return go('pick');
    renderRank();
  }

  /* ---------- 3. 画像 ---------- */
  const THEMES = {
    yellow: { bg: '#FFD233', headFg: '#2B2414', headSub: '#4A3F26', card: '#FFFFFF', cardFg: '#2B2414', cardSub: '#6B5E45', badgeBg: '#2B2414', badgeFg: '#FFD233' },
    cream: { bg: '#FFF3D6', headFg: '#2B2414', headSub: '#5E5238', card: '#FFFFFF', cardFg: '#2B2414', cardSub: '#6B5E45', badgeBg: '#FFD233', badgeFg: '#2B2414' },
    ink: { bg: '#2B2414', headFg: '#FFF8E7', headSub: '#D9CDAE', card: '#3A3221', cardFg: '#FFF8E7', cardSub: '#D9CDAE', badgeBg: '#FFD233', badgeFg: '#2B2414' }
  };
  const ROUND = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
  const SANS = '"Hiragino Sans","Yu Gothic UI","Noto Sans JP",system-ui,sans-serif';
  const imgCache = new Map();
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (!imgCache.has(src)) {
      imgCache.set(src, new Promise((res) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = () => res(null);
        im.src = src;
      }));
    }
    return imgCache.get(src);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
  }
  function cover(ctx, im, x, y, w, h, r, tone) {
    ctx.save();
    rr(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = tone; ctx.fillRect(x, y, w, h);
    if (im) {
      const s = Math.max(w / im.width, h / im.height);
      const dw = im.width * s, dh = im.height * s;
      ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    }
    ctx.restore();
  }
  function wrap(ctx, text, maxW, maxLines) {
    const lines = [];
    let line = '';
    const chars = [...text];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (line && ctx.measureText(line + ch).width > maxW) {
        if (lines.length === maxLines - 1) {
          while (line && ctx.measureText(line + '…').width > maxW) line = [...line].slice(0, -1).join('');
          lines.push(line + '…');
          return lines;
        }
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }
  function text(ctx, lines, x, y, lh) {
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  }
  function badge(ctx, t, cx, cy, r, label, fontPx, ringColor) {
    ctx.beginPath(); ctx.arc(cx, cy, r + (ringColor ? 5 : 0), 0, Math.PI * 2);
    ctx.fillStyle = ringColor || t.badgeBg; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = t.badgeBg; ctx.fill();
    ctx.fillStyle = t.badgeFg; ctx.font = '900 ' + fontPx + 'px ' + ROUND;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(label), cx, cy + fontPx * 0.04);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  let drawToken = 0;
  let blobCache = null;
  async function draw() {
    const token = ++drawToken;
    blobCache = null;
    const cv = $('canvas'), ctx = cv.getContext('2d');
    const t = THEMES[state.theme] || THEMES.yellow;
    const items = state.sel.map((id, i) => ({ v: byId.get(id), rank: i + 1, tone: TONES[i % TONES.length] }));
    const heading = state.heading || 'わたしの2026ベスト10';
    const [imgs, icon] = await Promise.all([
      Promise.all(items.map((it) => loadImg(thumbUrl(it.v.id)))),
      loadImg((data.channel || {}).icon),
      fontReady(heading)
    ]);
    if (token !== drawToken) return; // あとから来た描画を優先
    const W = 1080, H = 1350, P = 56, CW = W - P * 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);

    // 見出し
    ctx.fillStyle = t.headSub; ctx.font = '700 24px ' + ROUND;
    ctx.fillText('MY BEST ' + items.length + ' · 2026', P, P + 24);
    ctx.fillStyle = t.headFg;
    let hs = 60;
    ctx.font = '900 ' + hs + 'px ' + ROUND;
    while (hs > 34 && ctx.measureText(heading).width > CW) { hs -= 2; ctx.font = '900 ' + hs + 'px ' + ROUND; }
    ctx.fillText(heading, P, P + 100);
    const chY = P + 126;
    let chX = P;
    if (icon) { ctx.save(); ctx.beginPath(); ctx.arc(P + 18, chY + 18, 18, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(icon, P, chY, 36, 36); ctx.restore(); chX = P + 48; }
    ctx.fillStyle = t.headSub; ctx.font = '700 26px ' + SANS;
    ctx.fillText(wrap(ctx, (data.channel || {}).title || '', CW - 60, 1)[0] || '', chX, chY + 28);

    let y = 252;
    // 1位
    if (items[0]) {
      rr(ctx, P, y, CW, 326, 40); ctx.fillStyle = t.card; ctx.fill();
      cover(ctx, imgs[0], P + 28, y + 28, 480, 270, 24, items[0].tone);
      badge(ctx, t, P + 28 + 30, y + 28 + 30, 42, 1, 44, t.card);
      const tx = P + 28 + 480 + 28, tw = CW - 28 - 480 - 28 - 28;
      ctx.fillStyle = t.cardSub; ctx.font = '900 30px ' + ROUND; ctx.fillText('第1位', tx, y + 78);
      ctx.fillStyle = t.cardFg; ctx.font = '700 32px ' + SANS;
      text(ctx, wrap(ctx, items[0].v.title, tw, 4), tx, y + 130, 46);
      y += 326 + 32;
    }

    if (state.layout === 'grid') {
      const rest = items.slice(1), gap = 20, cw = (CW - gap * 2) / 3, ch = 184;
      rest.forEach((it, k) => {
        const x = P + (k % 3) * (cw + gap), yy = y + Math.floor(k / 3) * (ch + gap);
        rr(ctx, x, yy, cw, ch, 24); ctx.fillStyle = t.card; ctx.fill();
        cover(ctx, imgs[it.rank - 1], x + 12, yy + 12, cw - 24, ch - 24, 16, it.tone);
        badge(ctx, t, x + 12 + 36, yy + 12 + 36, 26, it.rank, 26);
      });
    } else {
      // 2・3位
      const two = items.slice(1, 3), gw = (CW - 24) / 2;
      two.forEach((it, k) => {
        const x = P + k * (gw + 24);
        rr(ctx, x, y, gw, 148, 32); ctx.fillStyle = t.card; ctx.fill();
        cover(ctx, imgs[it.rank - 1], x + 20, y + 20, 192, 108, 16, it.tone);
        badge(ctx, t, x + 20 + 14, y + 20 + 14, 26, it.rank, 28, t.card);
        ctx.fillStyle = t.cardFg; ctx.font = '700 24px ' + SANS;
        const ls = wrap(ctx, it.v.title, gw - 20 - 192 - 20 - 20, 3);
        text(ctx, ls, x + 232, y + 74 - (ls.length - 1) * 17 + 8, 34);
      });
      if (two.length) y += 148 + 32;
      // 4位〜
      const rest = items.slice(3);
      if (rest.length) {
        const rows = Math.ceil(rest.length / 2), rh = 72, rg = 16;
        const h = 56 + rows * rh + (rows - 1) * rg, colW = (CW - 56 - 32) / 2;
        rr(ctx, P, y, CW, h, 32); ctx.fillStyle = t.card; ctx.fill();
        rest.forEach((it, k) => {
          const x = P + 28 + (k % 2) * (colW + 32), yy = y + 28 + Math.floor(k / 2) * (rh + rg);
          ctx.fillStyle = t.cardSub; ctx.font = '900 30px ' + ROUND;
          ctx.textAlign = 'center'; ctx.fillText(String(it.rank), x + 20, yy + 47); ctx.textAlign = 'left';
          cover(ctx, imgs[it.rank - 1], x + 52, yy, 128, 72, 12, it.tone);
          ctx.fillStyle = t.cardFg; ctx.font = '700 22px ' + SANS;
          const ls = wrap(ctx, it.v.title, colW - 52 - 128 - 16, 2);
          text(ctx, ls, x + 196, yy + (ls.length === 1 ? 44 : 29), 30);
        });
      }
    }

    // フッター
    ctx.fillStyle = t.headSub; ctx.font = '700 24px ' + SANS;
    if (state.author) ctx.fillText('by ' + state.author, P, H - P);
    ctx.font = '700 24px ' + ROUND; ctx.textAlign = 'right';
    ctx.fillText('マイベスト10メーカー', W - P, H - P);
    ctx.textAlign = 'left';
    // シェア用の画像を先に作っておく（押した瞬間に共有メニューを出すため）
    await new Promise((res) => cv.toBlob((b) => { if (token === drawToken) blobCache = b; res(); }, 'image/png'));
  }
  function fontReady(sample) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const s = sample + '第位MYBEST·0123456789マイベストメーカー';
    const p = Promise.all([document.fonts.load('900 60px "Zen Maru Gothic"', s), document.fonts.load('700 24px "Zen Maru Gothic"', s)]);
    return Promise.race([p, new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  }
  let raf = 0;
  function scheduleDraw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { draw(); });
  }
  function paintControls() {
    $('heading').value = state.heading;
    $('author').value = state.author;
    [...$('layouts').children].forEach((b) => { const on = b.dataset.layout === state.layout; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    [...$('themes').children].forEach((b) => { const on = b.dataset.theme === state.theme; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  }

  async function getBlob() {
    if (blobCache) return blobCache;
    await draw();
    return blobCache;
  }
  function download(blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = FILE_NAME;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const siteUrl = () => location.origin + location.pathname;
  const shareText = () => SHARE_TITLE + '\n#' + HASHTAG;
  const intentUrl = () => 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText()) + '&url=' + encodeURIComponent(siteUrl());
  async function onSave() {
    const blob = await getBlob();
    if (blob) { download(blob); toast('画像を保存しました'); }
  }
  // スマホ: 画像と投稿文をそのまま共有メニューへ
  function shareFiles(blob) {
    if (!blob || !navigator.share || !navigator.canShare) return false;
    const file = new File([blob], FILE_NAME, { type: 'image/png' });
    if (!navigator.canShare({ files: [file] })) return false;
    const text = shareText() + '\n' + siteUrl();
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); // 文が消えたとき用の控え
    navigator.share({ files: [file], text }).catch(() => {});
    return true;
  }
  async function shareNative() {
    if (!shareFiles(blobCache)) {
      const blob = await getBlob();
      if (!shareFiles(blob)) try { await navigator.share({ text: shareText() + '\n' + siteUrl() }); } catch { /* キャンセル */ }
    }
  }
  // PC: 画像をコピー → 投稿画面を開くボタンを出す
  async function openXDialog() {
    const blob = await getBlob();
    let copied = false;
    if (blob && navigator.clipboard && window.ClipboardItem) {
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copied = true; } catch { /* 下で保存に切りかえ */ }
    }
    if (!copied && blob) download(blob);
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    $('x-step1').textContent = copied ? '画像をコピーしました' : '画像を保存しました';
    $('x-step2').innerHTML = copied
      ? '投稿画面がひらいたら <kbd>' + (mac ? '⌘' : 'Ctrl') + '</kbd> + <kbd>V</kbd> で画像を貼りつけ'
      : '投稿画面がひらいたら、保存した画像を添付';
    $('x-text').textContent = shareText() + '\n' + siteUrl();
    $('x-open').href = intentUrl();
    const d = $('x-dialog');
    if (d.showModal) d.showModal(); else window.open(intentUrl(), '_blank', 'noopener');
  }
  function onX() {
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (coarse && shareFiles(blobCache)) return;
    if (coarse && navigator.share && !blobCache) return void shareNative();
    openXDialog();
  }
  async function onCopy() {
    try { await navigator.clipboard.writeText(siteUrl()); toast('リンクをコピーしました'); }
    catch { toast('コピーできませんでした'); }
  }

  /* ---------- 画面の切りかえ ---------- */
  function paintNav() {
    const has = state.sel.length > 0, step = state.step;
    document.querySelectorAll('.step').forEach((b) => {
      b.classList.toggle('on', b.dataset.step === step);
      b.disabled = b.dataset.step !== 'pick' && !has;
      if (b.dataset.step === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    const next = $('btn-next'), back = $('btn-back');
    document.querySelector('.count').hidden = step !== 'pick';
    back.hidden = step === 'pick';
    next.hidden = step === 'image';
    next.disabled = !has;
    next.textContent = step === 'pick' ? '順位をきめる' : '画像をつくる';
    back.textContent = step === 'image' ? '順位をなおす' : '動画をえらびなおす';
    $('bar').hidden = false;
  }
  function go(step) {
    if (step !== 'pick' && !state.sel.length) step = 'pick';
    state.step = step;
    save();
    ['pick', 'rank', 'image'].forEach((s) => { $('view-' + s).hidden = s !== step; });
    if (step === 'rank') renderRank();
    if (step === 'image') { paintControls(); scheduleDraw(); }
    paintNav();
    window.scrollTo(0, 0);
  }

  /* ---------- 起動 ---------- */
  function bind() {
    $('grid').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (c) toggle(c.dataset.id); });
    $('months').addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      month = b.dataset.month === 'all' ? 'all' : Number(b.dataset.month);
      [...$('months').children].forEach((x) => x.classList.toggle('on', x === b));
      applyFilter();
    });
    let qt;
    $('q').addEventListener('input', (e) => { clearTimeout(qt); qt = setTimeout(() => { query = e.target.value.trim().toLowerCase(); applyFilter(); }, 120); });
    $('ranklist').addEventListener('click', onRankClick);
    document.querySelector('.steps').addEventListener('click', (e) => { const b = e.target.closest('.step'); if (b && !b.disabled) go(b.dataset.step); });
    $('btn-next').addEventListener('click', () => go(state.step === 'pick' ? 'rank' : 'image'));
    $('btn-back').addEventListener('click', () => go(state.step === 'image' ? 'rank' : 'pick'));
    $('heading').addEventListener('input', (e) => { state.heading = e.target.value; save(); scheduleDraw(); });
    $('author').addEventListener('input', (e) => { state.author = e.target.value; save(); scheduleDraw(); });
    $('layouts').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; state.layout = b.dataset.layout; save(); paintControls(); scheduleDraw(); });
    $('themes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; state.theme = b.dataset.theme; save(); paintControls(); scheduleDraw(); });
    $('btn-save').addEventListener('click', onSave);
    $('btn-x').addEventListener('click', onX);
    $('btn-copy').addEventListener('click', onCopy);
    $('x-open').addEventListener('click', () => $('x-dialog').close());
    $('x-close').addEventListener('click', () => $('x-dialog').close());
    $('x-dialog').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
    if (navigator.share) { $('btn-share').hidden = false; $('btn-share').addEventListener('click', shareNative); }
  }

  async function init() {
    bind();
    try {
      const res = await fetch('data/videos.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (err) {
      $('ch-name').textContent = '動画リストをよみこめませんでした';
      $('ch-meta').textContent = '時間をおいて、もう一度ひらいてみてください。';
      return;
    }
    data.videos.forEach((v) => byId.set(v.id, v));
    state.sel = (state.sel || []).filter((id) => byId.has(id)).slice(0, MAX); // 消えた動画は外す
    buildPick();
    paintSelection();
    go(state.step);
  }
  init();
})();
