import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMetaball } from "../contracts";

/**
 * Independently tessellate an octahedral sphere or the star-shaped
 * isosurface of a symmetric pair. Bisect radial crossings in radius units.
 */
export function createMetaballSource(
  radius: number = 50,
  x: number = 0,
  pair: boolean = false,
): IAutoMovieRecoveryMetaball.ISource {
  const directions: AutoMovieVector3Tuple[] = [
    [1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ];
  let triangles: AutoMovieVector3Tuple[] = [];
  for (let i: number = 0; i < 4; ++i)
    triangles.push([4, i, (i + 1) % 4], [5, (i + 1) % 4, i]);
  const cache: Map<string, number> = new Map();
  function midpoint(a: number, b: number): number {
    const key: string = Math.min(a, b) + "," + Math.max(a, b);
    if (cache.has(key)) return cache.get(key)!;
    const p: AutoMovieVector3Tuple = directions[a]!;
    const q: AutoMovieVector3Tuple = directions[b]!;
    const v: AutoMovieVector3Tuple = [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
    const m: number = Math.hypot(...v);
    const id: number = directions.push([v[0] / m, v[1] / m, v[2] / m]) - 1;
    cache.set(key, id);
    return id;
  }
  for (let k: number = 0; k < 2; ++k) {
    const divided: AutoMovieVector3Tuple[] = [];
    for (const [a, b, c] of triangles) {
      const u: number = midpoint(a, b);
      const v: number = midpoint(b, c);
      const w: number = midpoint(c, a);
      divided.push([a, u, w], [u, b, v], [w, v, c], [u, v, w]);
    }
    triangles = divided;
  }
  const vertices: AutoMovieVector3Tuple[] = directions.map(([a, b, c]): AutoMovieVector3Tuple => {
    let r: number = radius;
    if (pair) {
      let lo: number = 0;
      let hi: number = 2;
      for (let i: number = 0; i < 48; ++i) {
        const t: number = (lo + hi) / 2;
        let density: number = 0;
        for (const cx of [-0.8, 0.8]) {
          const d: number = Math.hypot(t * a - cx, t * b, t * c);
          const u: number = Math.max(0, 1 - d * d / 2);
          density += 8 * u * u * u;
        }
        if (density > 1) lo = t;
        else hi = t;
      }
      r *= (lo + hi) / 2;
    }
    return [x + a * r, b * r, c * r];
  });
  return {
    source: "rounded-prop",
    registration: {
      metresPerUnit: 0.001, frame: "table", handedness: "right-handed",
      componentPolicy: "all-evaluated", evaluatedPose: "rest", uncertainty: [],
      sourceToRegistered: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1],
    },
    components: [{ id: "body", vertices, triangles }],
  };
}
