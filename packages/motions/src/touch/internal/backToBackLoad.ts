import type { IAutoMovieResolveCenterOfMass } from "@automovie/interface";

/*
 * Prepare the share of the body's weight a trunk leaning back lays on its
 * partner: the trunk's mass share (the spine, chest, upper chest, neck and
 * head) times the tangent of the lean, at most the whole weight.
 * Parameter body: The body's mass model, made with the body.
 * Returns: The reader of the share, 0 to 1, by the trunk's lean from upright,
 * degrees, either way.
 */
export function prepareBackToBackLoad(
  body: backToBackLoad.IBody,
): (pitch: number) => number {
  const trunk: number = body.massModel.segments
    .filter((s: backToBackLoad.ISegment): boolean =>
      backToBackLoad.TRUNK[s.bone] === true,
    )
    .reduce(
      (sum: number, s: backToBackLoad.ISegment): number => sum + s.mass,
      0,
    );
  const share: number = trunk / body.massModel.mass;
  return (pitch: number): number =>
    Math.min(1, share * Math.tan((Math.abs(pitch) * Math.PI) / 180));
}

/*
 * What the lean's load reads of a body.
 */
export namespace backToBackLoad {
  /*
   * The trunk's segments above the pelvis.
   */
  export const TRUNK: Readonly<Partial<Record<ISegment["bone"], true>>> = {
    spine: true,
    chest: true,
    upperChest: true,
    neck: true,
    head: true,
  };

  /*
   * A segment's bone and mass.
   */
  export type ISegment = Pick<
    IAutoMovieResolveCenterOfMass.ISegment,
    "bone" | "mass"
  >;

  /*
   * The body's whole mass and its segments' masses.
   */
  export interface IBody {
    /*
     * The mass model, made with the body.
     */
    massModel: IBodyMassModel;
  }

  /** The `massModel` of `IBody`. */
  export interface IBodyMassModel {
    mass: number;
    segments: readonly ISegment[];
  }
}
