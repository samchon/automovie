import type { IGarmentLevel } from "./IGarmentLevel";
import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Springs that draw particles to horizontal planes.
 *
 * GarmentCode d449629979 (MIT), `pygarment/meshgen/garment.py`,
 * `_add_attachment_labels`, and `assets/Sim_props/default_sim_props.yaml`.
 *
 * @param square The squared interval of a step.
 */
export function holdGarmentLevels(
  positions: Float64Array,
  levels: readonly IGarmentLevel[],
  square: number,
): IGarmentTerm {
  const k: number = square * ATTACHMENT;
  const halfK: number = k / 2;
  const block: Float64Array = Float64Array.of(0, 0, 0, 0, k, 0, 0, 0, 0);
  const len: number = levels.length;
  return {
    energy: (): number => {
      let sum: number = 0;
      for (let i: number = 0; i < len; ++i) {
        const level: IGarmentLevel = levels[i]!;
        const dy: number = positions[3 * level.particle + 1]! - level.height;
        sum += halfK * (dy * dy);
      }
      return sum;
    },
    force: (gradient): void => {
      for (let i: number = 0; i < len; ++i) {
        const level: IGarmentLevel = levels[i]!;
        const yIdx: number = 3 * level.particle + 1;
        gradient[yIdx]! += k * (positions[yIdx]! - level.height);
      }
    },
    stiffen: (add): void => {
      for (let i: number = 0; i < len; ++i) {
        const p: number = levels[i]!.particle;
        add(p, p, block);
      }
    },
  };
}

/** GarmentCode's `attachment_stiffness` in N/m. */
const ATTACHMENT: number = 1000;
