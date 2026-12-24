import type { IGarmentPin } from "./IGarmentPin";
import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Springs that draw particles to the places where something holds them.
 *
 * libuipc 60ff5bae (Apache-2.0), `src/constitution/soft_position_constraint.cpp` and
 * `src/backends/cuda/finite_element/constraints/soft_position_constraint.cu`: half
 * the strength times the particle's mass times the squared distance, inside the
 * energy of the step. A contact can therefore press a held particle aside, and a pin
 * may come or go without a new pattern of the tangent.
 *
 * @param pins The pins of the current step, read at every call.
 */
export function pinGarmentParticles(
  positions: Float64Array,
  masses: readonly number[],
  pins: () => readonly IGarmentPin[],
): IGarmentTerm & {
  /** Force in newtons that holds a pin's particle, for a step of these squared seconds. */
  readonly reaction: (
    pin: IGarmentPin,
    square: number,
  ) => { x: number; y: number; z: number };
} {
  const block: Float64Array = new Float64Array(9);
  return {
    energy: (): number => {
      let sum: number = 0;
      for (const { particle, position } of pins())
        sum += STRENGTH * masses[particle]! / 2 * ((positions[3 * particle]! - position.x) ** 2 +
          (positions[3 * particle + 1]! - position.y) ** 2 + (positions[3 * particle + 2]! - position.z) ** 2);
      return sum;
    },
    force: (gradient): void => {
      for (const { particle, position } of pins()) {
        const k: number = STRENGTH * masses[particle]!;
        const at: number = 3 * particle;
        gradient[at]! += k * (positions[at]! - position.x);
        gradient[at + 1]! += k * (positions[at + 1]! - position.y);
        gradient[at + 2]! += k * (positions[at + 2]! - position.z);
      }
    },
    stiffen: (add): void => {
      for (const { particle } of pins()) {
        const k: number = STRENGTH * masses[particle]!;
        block[0] = k;
        block[4] = k;
        block[8] = k;
        add(particle, particle, block);
      }
    },
    reaction: ({ particle, position }, square) => {
      const k: number = STRENGTH * masses[particle]! / square;
      return {
        x: k * (position.x - positions[3 * particle]!),
        y: k * (position.y - positions[3 * particle + 1]!),
        z: k * (position.z - positions[3 * particle + 2]!),
      };
    },
  };
}

/** Stiffness of a pin in particle masses, the source's default `strength_rate`. */
const STRENGTH: number = 100;
