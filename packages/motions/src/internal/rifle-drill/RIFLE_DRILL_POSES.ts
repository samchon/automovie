import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Unit-axis rotation helpers bound once during module initialization. */
const PITCH_X: (angle: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const YAW_Z: (angle: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });

/**
 * Rifle `butt` poses for each shooting hand in the shooting shoulder's aimed
 * frame (`+Y` downrange, `+Z` world up, `+X` right of the shooter). The left
 * hand's poses state the right hand's across the sagittal plane: the lateral
 * offset on the other side and the turn about `+Z` the other way, the pitch
 * about `+X` unchanged.
 *
 * Each rotation carries `+Z` onto the desired `butt -> muzzle` bore line
 * (matching `FIREARM_POSES.ts`): `-90` degrees about `+X` maps `+Z` onto `+Y`
 * (level downrange); smaller negative angles pitch the muzzle upward above the
 * line of aim; positive turns about `+Z` swing the muzzle across toward the
 * support side (`-X`).
 *
 * - `ready`: diagonal across the chest, butt near the lower ribs and muzzle
 *   elevated 35 degrees and turned 22 degrees toward the support side so both
 *   hands hold grip and fore-end comfortably (Hardee 1855, School of the
 *   Soldier, "Ready"; provisional offsets sized to Met 1974.10 1.102 m rifle).
 * - `aim`: butt seated inboard in the deltopectoral shoulder pocket, barrel
 *   level on the line of aim (US Army FM 3-22.9, shoulder-pocket weld).
 * - `recoil`: butt driven 2.5 cm back into the shoulder and muzzle risen 6
 *   degrees about the butt (two-handed braced service-rifle recoil; provisional
 *   within 4-8 degree shouldered muzzle climb).
 * - `misfire`: steady on the line of aim with a slight 1 degree trigger-press
 *   dip and no recoil kick.
 */
export const RIFLE_DRILL_POSES: Readonly<
  Record<
    AutoMovieHumanSide,
    Readonly<
      Record<"ready" | "aim" | "recoil" | "misfire", IAutoMovieRigidTransform>
    >
  >
> = {
  right: {
    ready: {
      position: { x: -0.05, y: 0.02, z: -0.14 },
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(YAW_Z(15), PITCH_X(-62)),
      ),
    },
    aim: {
      position: { x: -0.07, y: -0.04, z: 0.0 },
      rotation: PITCH_X(-90),
    },
    recoil: {
      position: { x: -0.07, y: -0.065, z: 0.01 },
      rotation: PITCH_X(-84),
    },
    misfire: {
      position: { x: -0.07, y: -0.04, z: 0.0 },
      rotation: PITCH_X(-89.5),
    },
  },
  left: {
    ready: {
      position: { x: 0.05, y: 0.02, z: -0.14 },
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(YAW_Z(-15), PITCH_X(-62)),
      ),
    },
    aim: {
      position: { x: 0.07, y: -0.04, z: 0.0 },
      rotation: PITCH_X(-90),
    },
    recoil: {
      position: { x: 0.07, y: -0.065, z: 0.01 },
      rotation: PITCH_X(-84),
    },
    misfire: {
      position: { x: 0.07, y: -0.04, z: 0.0 },
      rotation: PITCH_X(-89.5),
    },
  },
};
