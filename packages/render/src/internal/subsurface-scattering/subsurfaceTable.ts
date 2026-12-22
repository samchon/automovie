import { SUBSURFACE_TEXTURE_SIZE } from "./SUBSURFACE_TEXTURE_SIZE";

/**
 * Compute a 32-by-64 diffuse lookup: the zero-blur row is a clamped cosine, and
 * other rows use 720 midpoint samples with five Gaussian wrap images. This
 * conventional approximation is not a measured tissue diffusion profile or an
 * exact infinite-wrap integral.
 */
export function subsurfaceTable(): number[][] {
  const blurs: number = SUBSURFACE_TEXTURE_SIZE.blurs;
  const cosines: number = SUBSURFACE_TEXTURE_SIZE.cosines;
  const table: number[][] = new Array<number[]>(blurs);
  const steps: number = 720;
  const twoPi: number = 2 * Math.PI;
  const xs: Float64Array = new Float64Array(steps);
  for (let k: number = 0; k < steps; ++k)
    xs[k] = -Math.PI + ((k + 0.5) / steps) * twoPi;
  const thetas: Float64Array = new Float64Array(cosines);
  for (let i: number = 0; i < cosines; ++i)
    thetas[i] = Math.acos((i / (cosines - 1)) * 2 - 1);
  const ws: Float64Array = new Float64Array(steps);

  for (let j: number = 0; j < blurs; ++j) {
    const s: number = (j / (blurs - 1)) * Math.PI;
    const row: number[] = new Array<number>(cosines);
    if (s === 0) {
      for (let i: number = 0; i < cosines; ++i)
        row[i] = Math.max(0, Math.cos(thetas[i]!));
      table[j] = row;
      continue;
    }
    // Wrapped-Gaussian weights and their normalization depend only on blur `s`,
    // not on incidence angle `theta`.
    let weight: number = 0;
    for (let k: number = 0; k < steps; ++k) {
      const x: number = xs[k]!;
      let w: number = 0;
      for (let wrap: number = -2; wrap <= 2; ++wrap) {
        const u: number = (x + wrap * twoPi) / s;
        w += Math.exp(-0.5 * u * u);
      }
      ws[k] = w;
      weight += w;
    }
    for (let i: number = 0; i < cosines; ++i) {
      const theta: number = thetas[i]!;
      let sum: number = 0;
      for (let k: number = 0; k < steps; ++k)
        sum += ws[k]! * Math.max(0, Math.cos(theta + xs[k]!));
      row[i] = sum / weight;
    }
    table[j] = row;
  }
  return table;
}
