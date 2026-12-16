'use strict';
const $ = (id) => document.getElementById(id);
const audio = $('audio');

let db, songs = [], tab = 'all', currentId = null, shuffle = false, url = null, online = [], library = [], timer;
const covers = new Map();

// ---------- IndexedDB: gaan browser-e save thake ----------
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('sur-player', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('songs', { keyPath: 'id', autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function store(mode, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('songs', mode);
    const req = action(tx.objectStore('songs'));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

// ---------- List ----------
function visible() {
  if (tab === 'online') return online;
  if (tab === 'server') return library.filter((s) => s.name.toLowerCase().includes($('search').value.trim().toLowerCase()));
  const q = $('search').value.trim().toLowerCase();
  return songs.filter((s) => (tab === 'all' || s.fav) && s.name.toLowerCase().includes(q));
}

function button(text, label, onClick, className) {
  const b = document.createElement('button');
  b.textContent = text;
  b.setAttribute('aria-label', label);
  b.onclick = onClick;
  if (className) b.className = className;
  return b;
}

function render() {
  const items = visible();
  $('list').replaceChildren(...items.map((song) => {
    const li = document.createElement('li');
    if (song.id === currentId) li.className = 'playing';
    li.append(button(song.name, `Play ${song.name}`, () => play(song.id), 'name'));
    if (song.cover) {
      if (!covers.has(song.id)) covers.set(song.id, URL.createObjectURL(song.cover));
      const img = document.createElement('img');
      img.src = covers.get(song.id);
      img.alt = '';
      li.firstChild.prepend(img);
    }
    if (tab === 'online' || tab === 'server') {
      if (song.downloadUrl) li.append(button('⬇', `Download ${song.name}`, () => download(song)));
      return li;
    }
    li.append(
      button('💾', `${song.name} file save`, () => saveFile(song)),
      button(song.fav ? '♥' : '♡', 'Favorite', () => toggleFav(song)),
      button('✕', `Delete ${song.name}`, () => remove(song.id)),
    );
    return li;
  }));
  $('status').textContent = items.length ? `${items.length} ta gaan` : tab === 'online' ? 'Gaan-er naam likhe khujun (Jamendo).' : 'Kono gaan nei. "+ Gaan add" chapun.';
}

async function addFiles(files) {
  try {
    for (const file of files) {
      const tags = await readTags(file);
      const name = tags.title ? [tags.title, tags.artist].filter(Boolean).join(' - ') : file.name.replace(/\.[^.]+$/, '');
      if (songs.some((s) => s.name === name && s.blob.size === file.size)) continue;
      const song = { ...tags, name, blob: file, fav: false };
      song.id = await store('readwrite', (s) => s.add(song));
      songs.push(song);
    }
    render();
  } catch (err) {
    render();
    $('status').textContent = 'Save hoyni. Storage full hote pare.';
  }
}

async function toggleFav(song) {
  try {
    await store('readwrite', (s) => s.put({ ...song, fav: !song.fav }));
    song.fav = !song.fav;
    render();
  } catch {
    $('status').textContent = 'Favorite save hoyni.';
  }
}

async function remove(id) {
  const song = songs.find((s) => s.id === id);
  if (!song || !confirm(`"${song.name}" delete korben?`)) return;
  try {
    await store('readwrite', (s) => s.delete(id));
  } catch {
    $('status').textContent = 'Delete hoyni.';
    return;
  }
  songs = songs.filter((s) => s.id !== id);
  if (id === currentId) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    currentId = null;
    $('now').textContent = 'Kono gaan bajche na';
    $('cur').textContent = $('dur').textContent = '0:00';
    $('seek').value = 0;
  }
  render();
}

// ---------- Online (Jamendo official API) ----------
function clientId() {
  let id = '';
  try { id = localStorage.getItem('jamendo') || ''; } catch {}
  if (!id) {
    id = (prompt('Jamendo Client ID din (devportal.jamendo.com theke free):') || '').trim();
    try { if (id) localStorage.setItem('jamendo', id); } catch {}
  }
  return id;
}

async function searchOnline() {
  const q = $('search').value.trim();
  if (!q) { online = []; return render(); }
  const id = clientId();
  if (!id) return;
  $('status').textContent = 'Khujchi...';
  try {
    const params = new URLSearchParams({ client_id: id, format: 'json', limit: '30', search: q });
    const data = await (await fetch(`https://api.jamendo.com/v3.0/tracks/?${params}`)).json();
    if (data.headers.status !== 'success') {
      try { localStorage.removeItem('jamendo'); } catch {}
      throw new Error(data.headers.error_message);
    }
    if (q !== $('search').value.trim() || tab !== 'online') return;
    online = data.results.map((t) => ({
      id: `j${t.id}`,
      name: `${t.name} - ${t.artist_name}`,
      audio: t.audio,
      downloadUrl: t.audiodownload_allowed ? t.audiodownload : '',
    }));
    render();
    if (!online.length) $('status').textContent = 'Kichu paoa jayni.';
  } catch {
    $('status').textContent = 'Online search hoyni. Internet ba Client ID check korun.';
  }
}

// App-er bhitore download: offline-e shona jabe
async function download(song) {
  if (songs.some((s) => s.name === song.name)) { $('status').textContent = 'Age thekei download ache.'; return; }
  $('status').textContent = 'Download hocche...';
  try {
    const res = await fetch(song.downloadUrl);
    if (!res.ok) throw new Error(res.status);
    const blob = await res.blob();
    const item = { ...(await readTags(blob)), name: song.name, blob, fav: false };
    item.id = await store('readwrite', (s) => s.add(item));
    songs.push(item);
    $('status').textContent = 'Download shesh. "Shob" tab-e dekhun.';
  } catch {
    $('status').textContent = 'App-e save hoyni. Browser download khulchi.';
    window.open(song.downloadUrl, '_blank', 'noopener');
  }
}

// Phone/PC-r Downloads folder-e file save
function saveFile(song) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(song.blob);
  const ext = song.blob.type.includes('mp4') ? 'm4a' : song.blob.type.includes('ogg') ? 'ogg' : song.blob.type.includes('wav') ? 'wav' : 'mp3';
  a.download = `${song.name.replace(/[\\/:*?"<>|]/g, '_')}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Playback ----------
function play(id) {
  const song = songs.find((s) => s.id === id) || online.find((s) => s.id === id) || library.find((s) => s.id === id);
  if (!song) return;
  if (url) URL.revokeObjectURL(url);
  url = song.blob ? URL.createObjectURL(song.blob) : null;
  audio.src = url || song.audio;
  currentId = id;
  $('now').textContent = song.name;
  audio.play().catch(() => { $('status').textContent = 'Ei file play kora jacche na.'; });
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: song.name });
  render();
}

function step(dir) {
  const items = visible();
  if (!items.length) return;
  const i = items.findIndex((s) => s.id === currentId);
  let next;
  if (shuffle && items.length > 1) {
    const others = items.filter((s) => s.id !== currentId);
    next = others[Math.floor(Math.random() * others.length)];
  } else {
    next = items[i === -1 ? 0 : (i + dir + items.length) % items.length];
  }
  play(next.id);
}

function toggle() {
  if (currentId === null) return step(1);
  if (audio.paused) audio.play(); else audio.pause();
}

const time = (t) => Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00';

audio.onplay = () => { $('play').textContent = '⏸'; };
audio.onpause = () => { $('play').textContent = '▶'; };
audio.onloadedmetadata = () => { $('dur').textContent = time(audio.duration); };
audio.ontimeupdate = () => {
  $('cur').textContent = time(audio.currentTime);
  $('seek').value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
};
audio.onended = () => step(1);

$('play').onclick = toggle;
$('next').onclick = () => step(1);
$('prev').onclick = () => step(-1);
$('seek').oninput = (e) => { if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration; };
$('volume').oninput = (e) => { audio.volume = e.target.value; };
$('shuffle').onclick = (e) => { shuffle = !shuffle; e.currentTarget.setAttribute('aria-pressed', shuffle); };
$('repeat').onclick = (e) => { audio.loop = !audio.loop; e.currentTarget.setAttribute('aria-pressed', audio.loop); };
$('files').onchange = (e) => { addFiles([...e.target.files]); e.target.value = ''; };
$('search').oninput = () => {
  clearTimeout(timer);
  if (tab === 'online') timer = setTimeout(searchOnline, 500);
  else render();
};

document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    tab = t.dataset.tab;
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
    render();
    if (tab === 'online') searchOnline();
    if (tab === 'server') loadServer();
  };
});

$('theme').onclick = () => {
  const light = document.documentElement.classList.toggle('light');
  try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch {}
};

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !['INPUT', 'BUTTON'].includes(e.target.tagName)) { e.preventDefault(); toggle(); }
});

if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('nexttrack', () => step(1));
  navigator.mediaSession.setActionHandler('previoustrack', () => step(-1));
}

// ---------- Start ----------
try { if (localStorage.getItem('theme') === 'light') document.documentElement.classList.add('light'); } catch {}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.warn);

openDB()
  .then(async (opened) => { db = opened; songs = await store('readonly', (s) => s.getAll()); render(); restoreMemory(); })
  .catch(() => { $('status').textContent = 'Browser storage khola jacche na.'; });
