import type { signedPhrase } from "./signedPhrase";

/** How a signed phrase looks where its beats leave it open. No source gives these numbers; they are authored choices. */
export const SIGNING_STYLE: signedPhrase.IStyle = {
  base: {
    out: 0.25,
    up: -0.35,
    ahead: 1,
    fingers: { x: -0.5, y: 0, z: 1 },
    palm: { x: 0, y: 1, z: 0 },
  },
  tapMetres: 0.04,
  arcMetres: 0.05,
  nod: { head: 9, neck: 5, count: 2 },
  shake: { head: 10, neck: 6, count: 2 },
  tilt: 12,
  chinUp: { head: 8, neck: 4 },
  shrug: 12,
};
