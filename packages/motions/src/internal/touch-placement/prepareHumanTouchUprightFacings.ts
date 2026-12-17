import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TOUCH_UPRIGHT_SPAN } from "./HUMAN_TOUCH_UPRIGHT_SPAN";
import { HUMAN_TOUCH_UPRIGHT_STEP } from "./HUMAN_TOUCH_UPRIGHT_STEP";
import type { ITurn } from "./prepare-human-touch-upright-facings/ITurn";

/**
 * The candidate facings of an upright vessel at a region: its level normal
 * turned by multiples of `STEP` degrees within `SPAN` either way, head on
 * first and then alternately either way, so a search that keeps the first of
 * equals keeps the one nearest head on. Of the two turns of one size the
 * hand's side decides which comes first, a left hand's the mirror image of a
 * right hand's, so a scene and its mirror image search mirrored facings in
 * one order.
 * Parameter span: The turn either way of head on, degrees, a multiple of `STEP`;
 * `SPAN` when absent. A search whose vessel's side about its own axis is
 * free as well (`handToFaceVessel`) needs only the turn between two sides.
 * Parameter side: The hand the vessel is in; the right when absent.
 * Returns: The reader of the level unit directions, world, from the region's
 * outward normal, world, and the length of the normal's level part.
 */
export function prepareHumanTouchUprightFacings(
  span: number = HUMAN_TOUCH_UPRIGHT_SPAN,
  side: AutoMovieHumanSide = "right",
): (normal: IAutoMovieVector3, level: number) => IAutoMovieVector3[] {
  const first: 1 | -1 = side === "left" ? -1 : 1;
  const turns: ITurn[] = [];
  for (
    let k: number = 0;
    k <= 2 * Math.floor(span / HUMAN_TOUCH_UPRIGHT_STEP + 1e-9);
    k++
  ) {
    const turn: number =
      ((k % 2 === 0 ? 1 : -1) *
        first *
        Math.ceil(k / 2) *
        HUMAN_TOUCH_UPRIGHT_STEP *
        Math.PI) /
      180;
    turns.push({ cos: Math.cos(turn), sin: Math.sin(turn) });
  }
  return (normal: IAutoMovieVector3, level: number): IAutoMovieVector3[] =>
    turns.map(
      ({ cos, sin }: ITurn): IAutoMovieVector3 => ({
        x: (normal.x * cos + normal.z * sin) / level,
        y: 0,
        z: (normal.z * cos - normal.x * sin) / level,
      }),
    );
}
