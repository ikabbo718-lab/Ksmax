'use strict';
// ---------- Memory: last gaan, somoy, volume, shuffle, repeat ----------
let resume = null;
try { resume = JSON.parse(localStorage.getItem('memory')); } catch {}

function remember() {
  if (resume) return;
  try {
    localStorage.setItem('memory', JSON.stringify({ id: currentId, time: audio.currentTime, volume: audio.volume, shuffle, repeat: audio.loop }));
  } catch {}
}
audio.addEventListener('timeupdate', remember);
window.addEventListener('pagehide', remember);

function restoreMemory() {
  const m = resume;
  resume = null;
  if (!m) return;
  audio.volume = $('volume').value = m.volume ?? 1;
  if (m.shuffle) $('shuffle').click();
  if (m.repeat) $('repeat').click();
  const song = songs.find((s) => s.id === m.id);
  if (!song) return;
  currentId = song.id;
  url = URL.createObjectURL(song.blob);
  audio.src = url;
  audio.addEventListener('loadedmetadata', () => { audio.currentTime = m.time || 0; }, { once: true });
  $('now').textContent = song.name;
  render();
}

// ---------- Backup: [4 byte length][JSON][audio + cover bytes] ----------
$('backup').onclick = () => {
  const parts = [];
  const list = songs.map(({ name, fav, blob, cover }) => {
    parts.push(blob);
    if (cover) parts.push(cover);
    return { name, fav, size: blob.size, type: blob.type, coverSize: cover?.size || 0, coverType: cover?.type || '' };
  });
  const head = new TextEncoder().encode(JSON.stringify({ app: 'sur-player', list }));
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, head.length);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([len, head, ...parts]));
  a.download = 'sur-backup.surbak';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

$('restore').onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const n = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0);
    const data = JSON.parse(await file.slice(4, 4 + n).text());
    if (data.app !== 'sur-player') throw new Error('format');
    let at = 4 + n;
    const take = (size, type) => file.slice(at, (at += size), type);
    for (const s of data.list) {
      const item = { name: s.name, fav: s.fav, blob: take(s.size, s.type) };
      if (s.coverSize) item.cover = take(s.coverSize, s.coverType);
      if (item.blob.size !== s.size) throw new Error('cut');
      if (songs.some((x) => x.name === item.name && x.blob.size === s.size)) continue;
      item.id = await store('readwrite', (os) => os.add(item));
      songs.push(item);
    }
    render();
    $('status').textContent = 'Restore shesh.';
  } catch {
    $('status').textContent = 'Restore hoyni. Sothik .surbak file din.';
  }
};

// ---------- Server library ----------
async function loadServer() {
  $('status').textContent = 'Load hocche...';
  try {
    const list = await (await fetch('api.php', { cache: 'no-store' })).json();
    library = list.map((s) => ({ id: `s${s.file}`, name: s.name, audio: s.url, downloadUrl: s.url }));
    render();
  } catch {
    $('status').textContent = 'Server library paoa jayni. PHP ba server.py chalan.';
  }
}
