'use strict';
// MP3 ID3v2.3/2.4 metadata: title, artist, album, cover
async function readTags(file) {
  const out = {};
  try {
    const h = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (String.fromCharCode(h[0], h[1], h[2]) !== 'ID3' || h[3] < 3) return out;
    const sync = (a, i) => (a[i] << 21) | (a[i + 1] << 14) | (a[i + 2] << 7) | a[i + 3];
    const d = new Uint8Array(await file.slice(10, 10 + sync(h, 6)).arrayBuffer());
    const text = (b) => new TextDecoder(['latin1', 'utf-16', 'utf-16be', 'utf-8'][b[0]] || 'utf-8')
      .decode(b.subarray(1)).replace(/\0+$/, '');
    for (let i = 0; i + 10 <= d.length && d[i];) {
      const id = String.fromCharCode(...d.subarray(i, i + 4));
      const size = h[3] === 4 ? sync(d, i + 4) : new DataView(d.buffer).getUint32(i + 4);
      const b = d.subarray(i + 10, i + 10 + size);
      if (id === 'TIT2') out.title = text(b);
      if (id === 'TPE1') out.artist = text(b);
      if (id === 'TALB') out.album = text(b);
      if (id === 'APIC') {
        const m = b.indexOf(0, 1);
        const type = String.fromCharCode(...b.subarray(1, m));
        let p = m + 2;
        if (b[0] === 1 || b[0] === 2) { while (p + 1 < b.length && (b[p] || b[p + 1])) p += 2; p += 2; }
        else { while (p < b.length && b[p]) p += 1; p += 1; }
        out.cover = new Blob([b.slice(p)], { type });
      }
      i += 10 + size;
    }
  } catch {}
  return out;
}
