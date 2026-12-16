// The page's 3D scene draws on every frame, also where nobody can see it, and on a mid-range phone that is most of the work: enough for the page
// to call itself too slow and drop to its plain version. While she has the stage (or a sheet lies over it) its drawing and its videos rest;
// where it is seen on a phone, every second frame is plenty.
import { S, phone } from './stage.js';
let seen = true, odd = false, held = null, idle = 0;
const STAYS = 45; // asleep it still draws one frame in this many: after a long sleep the first one froze a phone for a third of a second
export const show3d = (on) => { seen = on; };
export function hold3d() {
  const s = window.__scene; if (!s || s === held) return; held = s;
  const draw = s.renderer.render.bind(s.renderer);
  s.renderer.render = (...a) => { odd = !odd; if (!seen && ++idle % STAYS === 0 || seen && !(phone && S.y > 0.02 * S.H && odd)) draw(...a); };
  for (const st of Object.values(s.stations)) for (const v of st.videos) { const want = v.want; v.want = () => want.call(v, false); } // the screens they played on are gone
}
