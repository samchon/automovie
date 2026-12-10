import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStretch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { IDENTITY } from "../reference-frames/IDENTITY";
import type { StretchStanceInstant } from "./StretchStanceInstant";

/**
 * A stretch or pose held in a split stance: the `moving` foot steps straight
 * back `stride` metres from `enter` and lands at `planted`, turned out about the
 * vertical through its footprint by `turn` degrees; from there the body moves
 * from the `planted` key into the `stretched` one by `reachEnd`, holds it, and
 * from `release` returns to `planted`; from `lifted` the foot steps forward to
 * its entry place, and from `settled` the act stands on both feet in the
 * `standing` key.
 *
 * The step is a third of the entry seconds and the move into the pose the
 * rest, and the act stands 0.3 s after the foot returns (provisional; ACSM's
 * Guidelines, 11th ed., the split stance).
 *
 * @param context The standing entry and the stretch.
 * @param props The moving foot, its stride and turn, the keys, the entry
 *   seconds, the hold and the defaults read for them.
 * @returns The prepared stretch.
 */
export function stretchStance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  props: {
    moving: AutoMovieHumanSide;
    stride: number;
    turn: number;
    planted: IAutoMovieMotionHumanExerciseKey.IKey;
    stretched: IAutoMovieMotionHumanExerciseKey.IKey;
    standing: IAutoMovieMotionHumanExerciseKey.IKey;
    enter: number;
    hold: number;
    uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  },
): IAutoMovieMotionHumanPrepared {
  const other: AutoMovieHumanSide = props.moving === "right" ? "left" : "right";
  const step: number = props.enter / 3;
  const phases: IAutoMovieMotionHumanPhases<StretchStanceInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(context.params.manner === undefined ? {} : { manner: context.params.manner }),
      phases: [
        { name: "enter", length: step },
        { name: "planted", length: props.enter - step },
        { name: "reachEnd", length: props.hold, still: true },
        { name: "release", length: props.enter - step },
        { name: "lifted", length: step },
        { name: "settled", length: SETTLE, still: true },
      ],
    });
  // The footprint, a stride straight behind its entry place, in the pattern's
  // shoulder widths.
  const footprint: IAutoMovieMotionHumanBase.IFootfall<StretchStanceInstant> =
    AutoMovieMotionHumanFoot.pattern<StretchStanceInstant>(context, {
      lead: props.moving,
      pattern: [[true, 0, -props.stride / (2 * context.body.measure.shoulderHalfWidth)]],
      windows: [{ leave: "enter", time: "planted" }],
      clearance: 0,
    }).steps[0]!;
  // A foot turned out turns its toes away from the other foot: the right one
  // clockwise seen from above, a negative turn about the upward vertical.
  const place: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: footprint.target,
  })(0);
  const target: IAutoMovieMotionHumanBase.IFootfall<StretchStanceInstant>["target"] =
    props.turn === 0
      ? footprint.target
      : {
          type: "turn",
          of: footprint.target,
          from: footprint.target,
          to: {
            type: "world",
            transform: {
              position: { ...place.position, y: place.position.y + 1 },
              rotation: IDENTITY,
            },
          },
          degrees: props.moving === "right" ? -props.turn : props.turn,
        };
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.support<StretchStanceInstant>(context, {
      phases,
      contacts: [
        AutoMovieMotionHumanFoot.entryContact<StretchStanceInstant>(context, other),
        {
          effector: { type: "foot", side: props.moving, point: footprint.point ?? "ball" },
          target,
          start: "planted",
          end: "lifted",
        },
        {
          ...AutoMovieMotionHumanFoot.entryContact<StretchStanceInstant>(context, props.moving),
          start: "settled",
        },
      ],
      keys: [
        { time: "planted", posture: props.planted, stop: true },
        { time: "reachEnd", posture: props.stretched, stop: true },
        { time: "release", posture: props.stretched, stop: true },
        { time: "lifted", posture: props.planted, stop: true },
        { time: "settled", posture: props.standing, stop: true },
      ],
      balance: "free",
      ends: "standing",
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: { start: "settled", end: 1 }, blend: "smooth" }],
    }),
    phases,
    base: { ...base, defaults: [...base.defaults, ...props.uses] },
    parts: [],
  });
}

/** Seconds the act stands on both feet after the foot returns. */
const SETTLE: number = 0.3;
