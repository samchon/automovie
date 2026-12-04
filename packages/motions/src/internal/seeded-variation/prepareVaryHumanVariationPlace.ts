import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_TARGET_GRID_DISTANCES } from "../../compose/internal/HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_HEIGHTS } from "../../compose/internal/HUMAN_TARGET_GRID_HEIGHTS";
import { HUMAN_TARGET_GRID_LATERALS } from "../../compose/internal/HUMAN_TARGET_GRID_LATERALS";
import { HUMAN_TARGET_GRID_NUDGE } from "../../compose/internal/HUMAN_TARGET_GRID_NUDGE";
import { HUMAN_VARIATION_ACROSS } from "./HUMAN_VARIATION_ACROSS";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "./HUMAN_VARIATION_DRAW_TRUNCATE";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { humanVariationDrawBasis } from "../../compose/internal/humanVariationDrawBasis";
import { humanVariationDrawQuantity } from "../../compose/internal/humanVariationDrawQuantity";
import { prepareHumanTargetGridHeight } from "../../compose/internal/prepareHumanTargetGridHeight";
import { prepareHumanVariationDrawCell } from "./prepareHumanVariationDrawCell";
import { prepareHumanVariationDrawNormals } from "./prepareHumanVariationDrawNormals";

/*
 * The seeded offset of a place of the air: where a hand arrives within what its
 * named place allows.
 *
 * `motionHumanVariation` states what a slot, a spread and a source are
 * and owns `SPREADS` and `ACROSS`; `AutoMovieMotionHumanVariationDraw` owns
 * `TRUNCATE` and the cell rule. A place is the one slot whose offset has three
 * components and whose bound differs by axis, so it reads how the hand arrives
 * and bounds each axis by that axis's names.
 */

/**
 * A place of the air with its offset.
 *
 * The offset is in arm lengths, along and across the arrival and read in the
 * nudge frame. Its spread on each axis is `sqrt(intent^2 + (a k D / (T
 * arm))^2)`: `intent` is `SPREADS.place`, the second term is
 * `HumanSkill.scatter` of the travel, and `a` is 1 along the arrival and
 * `ACROSS` across it. On each axis the bound is the smaller of
 * `HUMAN_TARGET_GRID_NUDGE` and the cell rule over that axis's
 * names, and each axis has its own factor, so an axis whose names stand close
 * together flattens the ellipse across it and takes nothing from the other
 * two. An axis with no room, such as the height of a place on the floor,
 * drops out of the offset.
 * Parameter source: The action's variation; absent, the record itself is
 * returned.
 * Parameter key: The slot key.
 * Parameter body: The body whose measure the shares are of.
 * Parameter side: The acting hand, which the lateral names mirror by.
 * Returns: The place's varied share record, facing as the input faces, by its
 * share record and how the hand arrives; with no arrival, only the intent
 * varies.
 */
export function prepareVaryHumanVariationPlace(
  source: IAutoMovieMotionHumanVariation.ISource | undefined,
  key: string,
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
): (
  record: IAutoMovieMotionHumanTarget.IDefault,
  travel?: IAutoMovieMotionHumanVariationPlace.ITravel,
) => IAutoMovieMotionHumanTarget.IDefault {
  if (source === undefined)
    return (
      record: IAutoMovieMotionHumanTarget.IDefault,
    ): IAutoMovieMotionHumanTarget.IDefault => record;
  const { skill, variation }: IAutoMovieMotionHumanVariation.ISource = source;
  const m = body.measure;
  const arm: number = m.upperArm + m.forearm;
  const sign: number = side === "left" ? 1 : -1;
  const intent: number = humanVariationDrawQuantity(
    source,
    "path",
    HUMAN_VARIATION_SPREADS.place,
  );
  const gridHeight: ReturnType<typeof prepareHumanTargetGridHeight> =
    prepareHumanTargetGridHeight(body);
  const heights: readonly number[] = HUMAN_TARGET_GRID_HEIGHTS.map(
    (name: IAutoMovieMotionHumanTargetGrid.Height): number => gridHeight(name),
  );
  const lateralCell: ReturnType<typeof prepareHumanVariationDrawCell> =
    prepareHumanVariationDrawCell(LATERALS);
  const heightCell: ReturnType<typeof prepareHumanVariationDrawCell> =
    prepareHumanVariationDrawCell(heights);
  const distanceCell: ReturnType<typeof prepareHumanVariationDrawCell> =
    prepareHumanVariationDrawCell(DISTANCES);
  const scatter: ReturnType<typeof HumanSkill.prepareScatter> =
    HumanSkill.prepareScatter(skill);
  const z: readonly number[] = prepareHumanVariationDrawNormals(3)(
    source.series(key),
  );
  return (record, travel) => {
    const miss: number =
    travel === undefined ? 0 : scatter(travel.distance, travel.duration) / arm;
    const spreads: number[] = [
    1,
    HUMAN_VARIATION_ACROSS,
    HUMAN_VARIATION_ACROSS,
  ].map(
    (a: number): number => variation * Math.hypot(intent, a * miss),
  );
    const axes: IAutoMovieVector3[] = humanVariationDrawBasis({
    x: travel?.direction?.out ?? 0,
    y: travel?.direction?.up ?? 0,
    z:
      travel?.direction?.forward ?? (travel?.direction === undefined ? 1 : 0),
  });
  // Each axis's bound in arm lengths: out, up, forward. A place on the
  // floor has no room upward or downward.
    const bounds: IAutoMovieVector3 = {
    x:
      (lateralCell(sign * (record.lateral ?? 0)) * m.shoulderHalfWidth) / arm,
    y:
      (Math.min(record.height, heightCell(record.height)) * m.stature) / arm,
    z: distanceCell(record.range),
  };
  // Each axis's own factor: 1 while the offset at `TRUNCATE` fits its
  // bound, the share that fits otherwise, and 0 with no room.
    function fit(reach: number, bound: number): number {
      const room: number = Math.min(HUMAN_TARGET_GRID_NUDGE, bound);
      return room <= 0 ? 0 : reach > room ? room / reach : 1;
    }
    const reach: IAutoMovieVector3 = axes.reduce(
    (
      sum: IAutoMovieVector3,
      e: IAutoMovieVector3,
      i: number,
    ): IAutoMovieVector3 => ({
      x: sum.x + Math.abs(e.x) * spreads[i]!,
      y: sum.y + Math.abs(e.y) * spreads[i]!,
      z: sum.z + Math.abs(e.z) * spreads[i]!,
    }),
    { x: 0, y: 0, z: 0 },
  );
    const drawn: IAutoMovieVector3 = axes.reduce(
      (sum: IAutoMovieVector3, e: IAutoMovieVector3, i: number) =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.scale(e, spreads[i]! * z[i]!),
        ),
      { x: 0, y: 0, z: 0 },
    );
    const offset: IAutoMovieVector3 = {
      x: drawn.x * fit(HUMAN_VARIATION_DRAW_TRUNCATE * reach.x, bounds.x),
      y: drawn.y * fit(HUMAN_VARIATION_DRAW_TRUNCATE * reach.y, bounds.y),
      z: drawn.z * fit(HUMAN_VARIATION_DRAW_TRUNCATE * reach.z, bounds.z),
    };
    return {
    ...record,
    height: record.height + (offset.y * arm) / m.stature,
    range: record.range + offset.z,
    lateral:
      (record.lateral ?? 0) + (sign * offset.x * arm) / m.shoulderHalfWidth,
  };
  };
}

/**
 * The shares of the named laterals.
 */
const LATERALS: readonly number[] = [
  HUMAN_TARGET_GRID_LATERALS.centre,
  HUMAN_TARGET_GRID_LATERALS.inside,
  HUMAN_TARGET_GRID_LATERALS.shoulder,
  HUMAN_TARGET_GRID_LATERALS.outside,
];

/**
 * The shares of the named distances.
 */
const DISTANCES: readonly number[] = [
  HUMAN_TARGET_GRID_DISTANCES.close,
  HUMAN_TARGET_GRID_DISTANCES.near,
  HUMAN_TARGET_GRID_DISTANCES.mid,
  HUMAN_TARGET_GRID_DISTANCES.far,
];
