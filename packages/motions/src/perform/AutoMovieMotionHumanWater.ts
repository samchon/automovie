import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanWater } from "./internal/HumanWater";

/**
 * Read what water does to a posed human body: its buoyancy and drag, the root
 * height at which it floats, and the travel one stroke gives it.
 *
 * Each segment takes the engine's hydrodynamic force on its colliders
 * (`AutoMovieEngineMotionHydrodynamics`): buoyancy by the submerged volume
 * (Archimedes) and quadratic drag, `½ ρ C_d A |v| v`, on its velocity relative
 * to still water. Fins (`IAutoMovieMotionHumanWater.fins`) add a flat plate's
 * drag across each submerged sole. Use it in a law that stages swimming,
 * floating or wading; a performance applies the same model to its performers
 * in water on its own. Skill and seed change nothing here.
 */
export namespace AutoMovieMotionHumanWater {
  /**
   * The water's forces on a posed body moving at one velocity, summed over its
   * segments.
   *
   * @param body The body.
   * @param water The water's surface height and density.
   * @returns The reader on the posed bones, world metres, and the body's
   *   velocity relative to the water, world m/s: the buoyancy and drag,
   *   newtons, and the submerged and whole volumes, cubic metres.
   */
  export function prepareForces(
    body: IAutoMovieMotionHumanBody,
    water: IAutoMovieMotionHumanWater,
  ): (
    bones: IAutoMovieResolvedBones,
    velocity: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanWater.ISum {
    return HumanWater.prepareSum(body, water);
  }

  /**
   * How far to raise the root of a still posed body so that its buoyancy
   * equals its weight, the height at which it floats in that shape.
   *
   * @param body The body; its mass is `profile.mass`.
   * @param water The water.
   * @returns The reader on the posed bones, world metres: metres to add to the
   *   root's height (negative lowers it), or `null` for a body that sinks even
   *   wholly submerged.
   */
  export function prepareFloat(
    body: IAutoMovieMotionHumanBody,
    water: IAutoMovieMotionHumanWater,
  ): (bones: IAutoMovieResolvedBones) => number | null {
    return HumanWater.prepareFloat(body, water);
  }

  /**
   * The travel along a heading that one keyed stroke gives a body starting at
   * rest, integrated over the stroke's phase.
   *
   * The posed limbs' own motion against still water is the propulsion; the body
   * mass carries the hip, travel is kept on the heading, and heave and rotation
   * are left out. Quadratic drag in still water makes the result independent of
   * the stroke's duration once distances are read per unit phase: divide the
   * phase velocity by the duration for metres per second.
   *
   * @param body The swimming body.
   * @param bonesAt The posed bones at a stroke phase from 0 to 1, at rest at
   *   both ends, with the hip held in place.
   * @param direction The world horizontal heading, unit.
   * @param water The water.
   * @returns The trajectory over the phase from 0 to 1, state `[distance,
   *   phase velocity]`, metres and metres per unit phase.
   */
  export function stroke(
    body: IAutoMovieMotionHumanBody,
    bonesAt: (
      phase: number,
    ) => IAutoMovieResolvedBones,
    direction: IAutoMovieVector3,
    water: IAutoMovieMotionHumanWater,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    return HumanWater.stroke(body, bonesAt, direction, water);
  }
}
