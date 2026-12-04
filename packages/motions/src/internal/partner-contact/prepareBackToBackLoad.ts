import type { IBackToBackLoadBody } from "./IBackToBackLoadBody";
import type { IBackToBackLoadSegment } from "./IBackToBackLoadSegment";
import { BACK_TO_BACK_LOAD_TRUNK } from "./BACK_TO_BACK_LOAD_TRUNK";

/**
 * Prepare the share of the body's weight a trunk leaning back lays on its
 * partner: the trunk's mass share (the spine, chest, upper chest, neck and
 * head) times the tangent of the lean, at most the whole weight.
 * Parameter body: The body's mass model, made with the body.
 * Returns: The reader of the share, 0 to 1, by the trunk's lean from upright,
 * degrees, either way.
 */
export function prepareBackToBackLoad(
  body: IBackToBackLoadBody,
): (pitch: number) => number {
  const trunk: number = body.massModel.segments
    .filter((s: IBackToBackLoadSegment): boolean =>
      BACK_TO_BACK_LOAD_TRUNK[s.bone] === true,
    )
    .reduce(
      (sum: number, s: IBackToBackLoadSegment): number => sum + s.mass,
      0,
    );
  const share: number = trunk / body.massModel.mass;
  return (pitch: number): number =>
    Math.min(1, share * Math.tan((Math.abs(pitch) * Math.PI) / 180));
}
