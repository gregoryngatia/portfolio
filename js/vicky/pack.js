// Reads a pack of pictures (DeskPet's concept/film pack.py) as it arrives: 4 bytes, the index as JSON, then WebP pictures in order.
export async function openPack(url, onIndex, onPicture) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ': HTTP ' + r.status);
  const reader = r.body.getReader();
  let buf = new Uint8Array(0), index = null, n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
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
  }
}
