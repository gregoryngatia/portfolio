// Reads a pack of pictures (DeskPet's concept/film pack.py) as it arrives: 4 bytes, the index as JSON, then WebP pictures in order.
// While a demo is open the whole line is its own: the packs stop, and go on from the same byte once it is closed.
let held = null, release = null;
const running = new Set();
addEventListener('viewer', () => { if (held) return; held = new Promise((ok) => { release = ok; }); running.forEach((c) => c.abort()); });
document.getElementById('viewer').addEventListener('close', () => { if (held) { held = null; release(); } });

async function* bytes(url) {
  for (let got = 0; ;) {
    while (held) await held;
    const stop = new AbortController(); running.add(stop);
    try {
      const r = await fetch(url, { signal: stop.signal, headers: got ? { Range: 'bytes=' + got + '-' } : {} });
      if (!r.ok) throw new Error(url + ': HTTP ' + r.status);
      const reader = r.body.getReader();
      let skip = r.status === 206 ? 0 : got; // a server that starts over: pass what is here already
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        const fresh = value.subarray(Math.min(skip, value.length)); skip -= value.length - fresh.length;
        if (fresh.length) { got += fresh.length; yield fresh; }
      }
    } catch (e) { if (!stop.signal.aborted) throw e; } finally { running.delete(stop); }
  }
}
export async function openPack(url, onIndex, onPicture) {
  let buf = new Uint8Array(0), index = null, n = 0;
  for await (const value of bytes(url)) {
    const b = new Uint8Array(buf.length + value.length); b.set(buf); b.set(value, buf.length); buf = b;
    if (!index) {
      if (buf.length < 4) continue;
      const len = new DataView(buf.buffer, buf.byteOffset).getUint32(0, true);
      if (buf.length < 4 + len) continue;
      index = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + len))); buf = buf.slice(4 + len);
      onIndex(index);
    }
    let o = 0;
    while (n < index.size.length && o + index.size[n] <= buf.length) {
      onPicture(n, new Blob([buf.slice(o, o + index.size[n])], { type: 'image/webp' })); o += index.size[n]; n++;
    }
    if (o) buf = buf.slice(o);
    if (n === index.size.length) return; // all here: nothing left to go on from
  }
}
