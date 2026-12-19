// ===== 설정: 저장소 주소 (포크하면 여기만 바꾸세요) =====
const CONFIG = {
  owner: 'LittleHoppang0308',
  repo: 'Spin-Sing',
  issueTemplate: 'song.yml',
};

const $ = (s) => document.querySelector(s);
const els = {
  reel: $('#reel'), vinyl: $('#vinyl'), label: $('#label'), labelText: $('#labelText'),
  arm: $('#arm'), player: $('#player'), status: $('#status'), count: $('#count'),
  drawBtn: $('#drawBtn'), playBtn: $('#playBtn'), stopBtn: $('#stopBtn'),
  soundBtn: $('#soundBtn'), addBtn: $('#addBtn'), listBtn: $('#listBtn'),
  addDialog: $('#addDialog'), addForm: $('#addForm'), dupWarn: $('#dupWarn'),
  listDialog: $('#listDialog'), songList: $('#songList'), search: $('#search'),
};

let songs = [];
let current = null;      // 현재 뽑힌 노래
let strip = [];          // 릴에 그려진 노래 배열
let spinning = false;
let soundOn = localStorage.getItem('spin-sound') !== 'off';

// ===== 유틸 =====
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function hue(str) {
  let h = 0;
  for (const c of String(str)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h % 360;
}
const coverColor = (s) => `hsl(${hue(s.title + s.artist)} 65% 62%)`;

function youtubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (host === 'youtube.com' || host === 'music.youtube.com') {
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch {}
  return null;
}
const searchUrl = (s) =>
  'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.title} ${s.artist}`);
const linkOf = (s) => s.url || searchUrl(s);

// ===== 효과음 (WebAudio, 파일 없음) =====
let ctx;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}
function tick() {
  if (!soundOn) return;
  const a = audio(), t = a.currentTime;
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'square';
  o.frequency.setValueAtTime(1600 + Math.random() * 300, t);
  g.gain.setValueAtTime(0.06, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + 0.04);
}
function ding() {
  if (!soundOn) return;
  const a = audio(), t = a.currentTime;
  [880, 1320].forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.12);
    g.gain.exponentialRampToValueAtTime(0.15, t + i * 0.12 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.5);
    o.connect(g).connect(a.destination);
    o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.55);
  });
}

// ===== 릴 =====
const itemH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--item-h'));

function itemEl(s) {
  const li = document.createElement('div');
  li.className = 'item';
  const cover = document.createElement('div');
  cover.className = 'cover';
  if (s) {
    cover.style.background = coverColor(s);
    cover.textContent = [...s.title][0] || '♪';
  } else {
    cover.style.background = '#2a5a53';
    cover.textContent = '♪';
  }
  const meta = document.createElement('div');
  meta.className = 'meta';
  const b = document.createElement('b');
  const small = document.createElement('small');
  b.textContent = s ? s.title : '???';
  small.textContent = s ? `${s.artist}${s.by ? ' · ' + s.by : ''}` : '뽑기를 눌러보세요';
  meta.append(b, small);
  li.append(cover, meta);
  return li;
}

function renderStrip(centerIndex) {
  els.reel.replaceChildren(...strip.map(itemEl));
  setOffset((centerIndex - 1) * itemH());
}
function setOffset(px) {
  els.reel.style.transform = `translateY(${-px}px)`;
}

function idleStrip() {
  const a = songs.length ? pick(songs) : null;
  const b = songs.length ? pick(songs) : null;
  strip = [a, null, b];
  renderStrip(1);
}

function draw() {
  if (spinning || !songs.length) return;
  spinning = true;
  stop();
  els.drawBtn.disabled = els.playBtn.disabled = els.stopBtn.disabled = true;
  els.reel.classList.remove('pop');
  els.status.textContent = '또르르르륵…';

  // 직전 곡은 가능하면 피하기
  const pool = songs.length > 1 && current ? songs.filter((s) => s !== current) : songs;
  const target = pick(pool);

  // 현재 보이는 3칸을 그대로 앞에 두고, 그 뒤로 랜덤 곡들 → 마지막에 당첨곡
  const visible = strip.length >= 3 ? strip.slice(-3) : [null, null, null];
  const filler = Array.from({ length: 28 + Math.floor(Math.random() * 6) }, () => pick(songs));
  strip = [...visible, ...filler, target, pick(songs)];
  const endIndex = strip.length - 2;
  renderStrip(1);

  const h = itemH();
  const from = 0;
  const to = (endIndex - 1) * h;
  const duration = 3400;
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  let lastRow = 0;
  const start = performance.now();

  els.vinyl.classList.add('fast');
  els.labelText.textContent = '?';

  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    const pos = from + (to - from) * ease(t);
    setOffset(pos);
    const row = Math.floor(pos / h + 0.5);
    if (row !== lastRow) { lastRow = row; tick(); }
    if (t < 1) return requestAnimationFrame(frame);
    finish(target, endIndex);
  }
  requestAnimationFrame(frame);
}

function finish(song, index) {
  spinning = false;
  current = song;
  els.vinyl.classList.remove('fast');
  const nodes = els.reel.children;
  nodes[index].classList.add('win');
  els.reel.classList.add('pop');
  els.label.style.background = coverColor(song);
  els.labelText.textContent = song.title;
  els.drawBtn.disabled = false;
  els.playBtn.disabled = false;
  ding();
  setStatus(song);
}

function setStatus(song) {
  els.status.replaceChildren();
  const a = document.createElement('a');
  a.href = linkOf(song);
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = song.url ? '링크 열기 ↗' : 'YouTube에서 찾기 ↗';
  els.status.append(`🎉 ${song.title} — ${song.artist}  `, a);
}

// ===== 재생 =====
function play() {
  if (!current) return;
  const id = current.url && youtubeId(current.url);
  els.vinyl.classList.add('playing');
  els.arm.classList.add('on');
  els.stopBtn.disabled = false;
  if (id) {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    els.player.replaceChildren(f);
    els.player.classList.remove('hidden');
  } else {
    window.open(linkOf(current), '_blank', 'noopener');
  }
}
function stop() {
  els.vinyl.classList.remove('playing');
  els.arm.classList.remove('on');
  els.player.replaceChildren();
  els.player.classList.add('hidden');
  els.stopBtn.disabled = true;
}

// ===== 등록 =====
function findDup(title, artist) {
  return songs.find((s) => norm(s.title) === norm(title) && norm(s.artist) === norm(artist));
}

function openIssue(data) {
  const p = new URLSearchParams({
    template: CONFIG.issueTemplate,
    title: `[노래] ${data.title} - ${data.artist}`,
    song_title: data.title,
    artist: data.artist,
    url: data.url,
    by: data.by,
  });
  const href = `https://github.com/${CONFIG.owner}/${CONFIG.repo}/issues/new?${p}`;
  window.open(href, '_blank', 'noopener');
}

els.addForm.addEventListener('input', () => {
  const f = new FormData(els.addForm);
  const d = findDup(f.get('title'), f.get('artist'));
  els.dupWarn.textContent = d ? `이미 등록된 노래예요: ${d.title} — ${d.artist}` : '';
  els.dupWarn.classList.toggle('hidden', !d);
});

els.addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(els.addForm);
  const data = {
    title: f.get('title').trim(),
    artist: f.get('artist').trim(),
    url: f.get('url').trim(),
    by: f.get('by').trim(),
  };
  if (!data.title || !data.artist) return;
  if (findDup(data.title, data.artist)) return;
  openIssue(data);
  els.addDialog.close();
  els.addForm.reset();
  els.status.textContent = 'GitHub 창에서 Submit new issue를 누르면 잠시 후 목록에 추가돼요!';
});

// ===== 목록 =====
function renderList() {
  const q = norm(els.search.value);
  const list = songs
    .filter((s) => !q || norm(s.title + s.artist + (s.by || '')).includes(q))
    .slice()
    .reverse();
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = songs.length ? '검색 결과가 없어요' : '아직 등록된 노래가 없어요';
    return els.songList.replaceChildren(li);
  }
  els.songList.replaceChildren(
    ...list.map((s) => {
      const li = itemEl(s);
      li.className = '';
      const a = document.createElement('a');
      a.href = linkOf(s);
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = '↗';
      li.append(a);
      return li;
    })
  );
}
els.search.addEventListener('input', renderList);

// ===== 기타 UI =====
function updateSoundBtn() { els.soundBtn.textContent = soundOn ? '🔊' : '🔇'; }
els.soundBtn.addEventListener('click', () => {
  soundOn = !soundOn;
  localStorage.setItem('spin-sound', soundOn ? 'on' : 'off');
  updateSoundBtn();
});
els.addBtn.addEventListener('click', () => els.addDialog.showModal());
els.listBtn.addEventListener('click', () => { renderList(); els.listDialog.showModal(); });
document.querySelectorAll('[data-close]').forEach((b) =>
  b.addEventListener('click', () => b.closest('dialog').close())
);
els.drawBtn.addEventListener('click', draw);
els.playBtn.addEventListener('click', play);
els.stopBtn.addEventListener('click', stop);
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !document.querySelector('dialog[open]') && e.target === document.body) {
    e.preventDefault();
    draw();
  }
});

// ===== 시작 =====
async function load() {
  try {
    const res = await fetch(`data/songs.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    songs = Array.isArray(data) ? data.filter((s) => s && s.title && s.artist) : [];
  } catch (err) {
    console.error(err);
    songs = [];
    els.status.textContent = '노래 목록을 불러오지 못했어요.';
  }
  els.count.textContent = songs.length;
  els.drawBtn.disabled = !songs.length;
  if (songs.length) els.status.textContent = `${songs.length}곡 대기 중! 🎲 뽑기 (스페이스바)`;
  else if (!els.status.textContent.includes('못했')) els.status.textContent = '아직 노래가 없어요. ＋ 노래 등록으로 첫 곡을 넣어주세요!';
  idleStrip();
}

updateSoundBtn();
load();
