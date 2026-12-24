import type { IGarmentLoad } from "./IGarmentLoad";
import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Coulomb friction of one implicit step with the contact forces of the last one.
 *
 * libuipc 60ff5bae (Apache-2.0),
 * `src/backends/cuda/contact_system/al_simplex_frictional_contact.cu` and
 * `al_contact_function.h`: the multipliers of the last step are the forces along the
 * normals, and closest points and tangents stay as they were at its end. The
 * smoothing is `f0` of Li et al., "Incremental Potential Contact" (2020), equation
 * 14. Its tangent leaves out the negative part, as `H` of the source is projected.
 *
 * @param count Cloth particles, which come before the surfaces' vertices.
 */
export function resistGarmentSliding(props: {
  positions: Float64Array;
  count: number;
  /** Seconds per step. */
  interval: number;
}): IGarmentTerm & {
  /**
   * Take the loads and closest points at the start of a step. `goal` holds where the
   * surfaces' vertices end it, `coefficient` the friction of a pair.
   */
  readonly begin: (
    loads: readonly IGarmentLoad[],
    goal: Float64Array,
    coefficient: (load: IGarmentLoad) => number,
  ) => void;
} {
  const { positions, count, interval } = props;
  const size: number = 3 * count;
  const slow: number = CREEP * interval;
  const block: Float64Array = new Float64Array(9);
  let slides: ISlide[] = [];
  const slip: [number, number, number] = [0, 0, 0];

  /** Write the pair's motion across its normal, and return its length. */
  function measure({ vertices, weights, normal, origin }: ISlide): number {
    let x: number = origin[0];
    let y: number = origin[1];
    let z: number = origin[2];
    for (let i: number = 0; i < 4; ++i) {
      const at: number = 3 * vertices[i]!;
      if (at >= size) continue;
      x += weights[i]! * positions[at]!;
      y += weights[i]! * positions[at + 1]!;
      z += weights[i]! * positions[at + 2]!;
    }
    const along: number = x * normal[0] + y * normal[1] + z * normal[2];
    slip[0] = x - along * normal[0];
    slip[1] = y - along * normal[1];
    slip[2] = z - along * normal[2];
    return Math.sqrt(slip[0] ** 2 + slip[1] ** 2 + slip[2] ** 2);
  }
  /** Force per metre of motion. */
  const resist = (load: number, length: number): number =>
    load * (length >= slow ? 1 / length : (2 - length / slow) / slow);

  return {
    begin: (loads, goal, coefficient): void => {
      slides = [];
      for (const one of loads) {
        const friction: number = coefficient(one);
        if (friction === 0) continue;
        const { slope, vertices, edges, multiplier } = one;
        // The slopes of the first side add up to the unit normal.
        const second: number = edges ? 1 : 0;
        const normal: [number, number, number] = [
          slope[0]! + second * slope[3]!, slope[1]! + second * slope[4]!, slope[2]! + second * slope[5]!,
        ];
        const weights: number[] = [];
        const origin: [number, number, number] = [0, 0, 0];
        for (let i: number = 0; i < 4; ++i) {
          const weight: number = slope[3 * i]! * normal[0] + slope[3 * i + 1]! * normal[1] +
            slope[3 * i + 2]! * normal[2];
          weights.push(weight);
          const at: number = 3 * vertices[i]!;
          for (let k: number = 0; k < 3; ++k)
            origin[k]! += weight * ((at < size ? 0 : goal[at - size + k]!) - positions[at + k]!);
        }
        slides.push({ vertices, weights, normal, origin, load: friction * multiplier });
      }
    },
    energy: (): number => {
      let sum: number = 0;
      for (const slide of slides) {
        const y: number = measure(slide);
        sum += slide.load * (y >= slow ? y : y * y / slow * (1 - y / (3 * slow)) + slow / 3);
      }
      return sum;
    },
    force: (gradient): void => {
      for (const slide of slides) {
        const rate: number = resist(slide.load, measure(slide));
        for (let i: number = 0; i < 4; ++i) {
          const at: number = 3 * slide.vertices[i]!;
          if (at >= size) continue;
          for (let k: number = 0; k < 3; ++k)
            gradient[at + k]! += rate * slide.weights[i]! * slip[k]!;
        }
      }
    },
    stiffen: (add): void => {
      for (const slide of slides) {
        const { vertices, weights, normal } = slide;
        const rate: number = resist(slide.load, measure(slide));
        for (let i: number = 0; i < 4; ++i)
          for (let j: number = 0; j < 4; ++j) {
            const row: number = vertices[i]!;
            const column: number = vertices[j]!;
            if (row >= count || column > row) continue;
            for (let a: number = 0; a < 3; ++a)
              for (let b: number = 0; b < 3; ++b)
                block[3 * a + b] = rate * weights[i]! * weights[j]! *
                  ((a === b ? 1 : 0) - normal[a]! * normal[b]!);
            add(row, column, block);
          }
      }
    },
  };
}

/** Speed in m/s below which friction fades, the source's `contact/eps_velocity`. */
const CREEP: number = 0.01;

/** One loaded pair whose sliding costs energy. */
interface ISlide {
  readonly vertices: readonly number[];
  /** Share of each vertex in the pair's relative motion. */
  readonly weights: readonly number[];
  /** Unit normal of the pair, constant over the step. */
  readonly normal: readonly [number, number, number];
  /** Friction coefficient times the force along the normal times the squared interval. */
  readonly load: number;
  /** Relative motion of the surfaces' vertices and of the start of the step. */
  readonly origin: readonly [number, number, number];
}
