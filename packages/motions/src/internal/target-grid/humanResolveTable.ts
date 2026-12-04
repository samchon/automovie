import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanRangeLevel,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolve,
  IAutoMovieMotionHumanResolveBendPreset,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_RANGE_LEVELS } from "../../internal/seeded-variation/HUMAN_RANGE_LEVELS";
import { HUMAN_RANGE_MOTIONS } from "../../internal/reach-range/HUMAN_RANGE_MOTIONS";
import { HUMAN_TARGET_DEFAULTS } from "../reference-frames/HUMAN_TARGET_DEFAULTS";
import { HUMAN_TARGET_GRID_DISTANCES } from "../../internal/target-grid/HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_HEIGHTS } from "../../internal/target-grid/HUMAN_TARGET_GRID_HEIGHTS";
import { HUMAN_TARGET_GRID_LATERALS } from "../../internal/target-grid/HUMAN_TARGET_GRID_LATERALS";
import { prepareHumanRangeDegrees } from "../../internal/reach-range/prepareHumanRangeDegrees";
import { prepareHumanRangeLimit } from "../../internal/reach-range/prepareHumanRangeLimit";
import { prepareHumanTargetGridHeight } from "../../internal/target-grid/prepareHumanTargetGridHeight";
import { preparePlaceHumanTargetGrid } from "./preparePlaceHumanTargetGrid";

/*
 * What an authoring spec is on a body: a place in shares and in metres, an
 * elbow preset in shares and in metres, an amount as a share and in degrees,
 * the inverse from metres to shares, and a table of every name across a set of
 * bodies.
 *
 * A law is written in names and shares, and a correction is asked for in
 * centimetres ("3 cm further forward"). This owner shows both sides, so an
 * author reads what a spec is on a body before a capture and turns a requested
 * distance into the nudge that states it. Metres are in the performer's floor
 * frame: the origin on the floor under the root, `x` to the performer's left,
 * `y` up, `z` forward.
 */

/*
 * Every name on a set of bodies, as text: one row per whole place, height,
 * lateral, distance and elbow preset with one column per body, then one row
 * per joint motion with one column per level.
 * Parameter bodies: The bodies, in column order.
 * Returns: The table, lines joined by a line feed; lengths in metres to three
 * decimals, angles in degrees to two.
 */
export function humanResolveTable(
  bodies: readonly IAutoMovieMotionHumanResolve.IBody[],
): string {
  function row(
    label: string,
    cell: (body: Pick<IAutoMovieMotionHumanBody, "measure">) => string,
  ): string {
    return [
      label,
      ...bodies.map((b: IAutoMovieMotionHumanResolve.IBody): string =>
        cell(b.body),
      ),
    ].join("\t");
  }
  function f(value: number): string {
    return value.toFixed(3);
  }
  function point(v: IAutoMovieVector3): string {
    return `${f(v.x)},${f(v.y)},${f(v.z)}`;
  }
  const levels: AutoMovieMotionHumanRangeLevel[] = Object.keys(
    HUMAN_RANGE_LEVELS,
  ) as AutoMovieMotionHumanRangeLevel[];
  return [
    [
      "name",
      ...bodies.map(
        (b: IAutoMovieMotionHumanResolve.IBody): string => b.name,
      ),
    ].join("\t"),
    ...(
      Object.keys(HUMAN_TARGET_DEFAULTS) as IAutoMovieMotionHumanTarget.Name[]
    ).map((name): string =>
      row(`place ${name} (x,y,z m)`, (body): string =>
        point(placeHumanResolve(body, "left", name).metres),
      ),
    ),
    ...HUMAN_TARGET_GRID_HEIGHTS.map((name): string =>
      row(`height ${name} (share / m)`, (body): string => {
        const share: number = prepareHumanTargetGridHeight(body)(name);
        return `${f(share)} / ${f(share * body.measure.stature)}`;
      }),
    ),
    ...Object.entries(HUMAN_TARGET_GRID_LATERALS).map(
      ([name, lateral]): string =>
        row(
          `lateral ${name} (share / m)`,
          (body): string =>
            `${f(lateral)} / ${f(lateral * body.measure.shoulderHalfWidth)}`,
        ),
    ),
    ...Object.entries(HUMAN_TARGET_GRID_DISTANCES).map(
      ([name, distance]): string =>
        row(
          `distance ${name} (share / m)`,
          (body): string =>
            `${f(distance)} / ${f(
              distance * (body.measure.upperArm + body.measure.forearm),
            )}`,
        ),
    ),
    ...(
      Object.keys(
        AutoMovieMotionHumanBend.ARM,
      ) as IAutoMovieMotionHumanBend.Arm[]
    ).map((name): string =>
      row(`bend ${name} (out,up,forward m)`, (body): string =>
        point(humanResolveBend(body, { type: "preset", name }).metres),
      ),
    ),
    "",
    ["level (degrees)", ...levels].join("\t"),
    ...BONES.flatMap((bone): string[] => {
      const limit: ReturnType<typeof prepareHumanRangeLimit> =
        prepareHumanRangeLimit(bone);
      return HUMAN_RANGE_MOTIONS.filter(
        (motion): boolean => limit(motion) !== null,
      ).map((motion): string => {
        const degrees: ReturnType<typeof prepareHumanRangeDegrees> =
          prepareHumanRangeDegrees(bone, motion);
        return [
          `${bone} ${motion}`,
          ...levels.map((level: AutoMovieMotionHumanRangeLevel): string =>
            degrees(level).toFixed(2),
          ),
        ].join("\t");
      });
    }),
  ].join("\n");
}

/*
 * A place on a body, in shares and in metres.
 * Parameter body: The body.
 * Parameter side: The acting hand.
 * Parameter place: The place, on any rung.
 * Returns: Both readings.
 * When the place is refused by
 * `placeHumanTargetGrid`.
 */
function placeHumanResolve(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionHumanTargetGrid.Place,
): IAutoMovieMotionHumanResolve.IPlace {
  const m = body.measure;
  const shares: IAutoMovieMotionHumanTarget.IDefault =
    preparePlaceHumanTargetGrid(body, side)(place);
  return {
    shares,
    metres: {
      x: (shares.lateral ?? 0) * m.shoulderHalfWidth,
      y: shares.height * m.stature,
      z: shares.range * (m.upperArm + m.forearm),
    },
  };
}

/*
 * An elbow preset on a body, in shares and in metres.
 * Parameter body: The body.
 * Parameter preset: A named preset or the shares themselves.
 * Parameter out: Extra outward share of the upper arm; 0 by default.
 * Returns: Both readings.
 */
function humanResolveBend(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  preset: IAutoMovieMotionHumanResolve.BendPresetInput,
  out: number = 0,
): IAutoMovieMotionHumanResolve.IBend {
  const choice: IAutoMovieMotionHumanResolveBendPreset =
    readBendPreset(preset);
  const base: IAutoMovieMotionHumanBend.IShares =
    choice.type === "preset"
      ? AutoMovieMotionHumanBend.ARM[choice.name]
      : choice.shares;
  const shares: IAutoMovieMotionHumanBend.IShares = {
    ...base,
    out: base.out + out,
  };
  const length: number = body.measure.upperArm;
  return {
    shares,
    metres: {
      x: shares.out * length,
      y: shares.up * length,
      z: shares.forward * length,
    },
  };
}

/*
 * The tagged bend of an authored preset. A preset name is the named shorthand
 * and flat shares predate the tag; shares declare no tag, so the tag's
 * presence tells the tagged forms from them.
 */
function readBendPreset(
  input: IAutoMovieMotionHumanResolve.BendPresetInput,
): IAutoMovieMotionHumanResolveBendPreset {
  if (typeof input === "string") return { type: "preset", name: input };
  return "type" in input ? input : { type: "shares", shares: input };
}

/*
 * The joints the table lists: the trunk and the head, and the left limbs, which
 * the right mirror.
 */
const BONES: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "leftIndexProximal",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
];
