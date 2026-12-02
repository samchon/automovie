import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanHookSet,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Set the hook: the angler lifts the rod's tip sharply by the authored angle in
 * the authored time with a snap of the forearm, the wrist firm, so the rod
 * turns with the forearm about the elbow, about the horizontal axis square to
 * the rod (a positive turn about `along × up` carries the rod toward up); the
 * set is held a beat to feel the fish. The rod stays in the hand
 * (`AutoMovieMotionHumanCustody.move`, the hand rigid on it), its set pose
 * given in the performer's own frame from where it is held as the action
 * enters, minimum-jerk from there.
 *
 * Events: `set` as the lift ends, `relax` at the action's end.
 *
 * Refusals: `parameter` on `angle` outside 0 to `LIFT` degrees and on
 * `duration` below 1 ms; `affordance` on `prop` for a rod the hand does not
 * hold (`AutoMovieMotionHumanCustody.move`).
 */
export const hookSet: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHookSet> =
  AutoMovieMotionHumanAuthoring.law({
    name: "hookSet",
    interrupts: {
      any: [
        { window: { start: "set", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: planHookSet,
  });

/*
 * How long the set tip is held, seconds.
 */
const HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "hookSet.hold",
  novice: 0.3,
  elite: 0.3,
  unit: "s",
  axis: "timing",
  source: {
    type: "provisional",
    missing: "how long an angler holds a hook set before playing the fish",
  },
};

/*
 * The most a hook set lifts the tip, degrees: from a rod held level to
 * upright.
 */
const LIFT: number = 90;

function planHookSet(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHookSet>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanHookSet = context.params;
  AutoMovieMotionHumanRefusal.Bound.within(
    "angle",
    params.angle,
    0,
    LIFT,
    "deg",
  );
  AutoMovieMotionHumanRefusal.Bound.least(
    "duration",
    params.duration,
    1e-3,
    "s",
  );
  const hand: AutoMovieHumanSide =
    params.hand ??
    (context.entry.holds.right === params.rod ? "right" : "left");
  // The performer's own frame: +X its left, +Y up, +Z ahead.
  const frame: IAutoMovieMotionFrameTarget = { type: "root" };
  const rest: IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareRelative(context, {
      target: { type: "root", entity: params.rod },
      in: frame,
    })(0);
  // The set is a sharp lift of the forearm about the elbow, the wrist firm:
  // the rod turns with the forearm about the elbow joint, where the elbow
  // stands as the action enters (the lower arm's origin).
  const pivot: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareRelative(
    context,
    {
      target: { type: "link", link: `${hand}LowerArm` },
      in: frame,
    },
  )(0).position;
  // The rod's +Y runs along it.
  const along: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rest.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(along, { x: 0, y: 1, z: 0 }),
    ),
  )(params.angle);
  const set: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(
        turn,
        AutoMovieEngineVector3.subtract(rest.position, pivot),
      ),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(turn, rest.rotation),
    ),
  };
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: params.duration, event: false, fixed: true },
        { name: "set", length: { type: "range", range: HOLD }, still: true },
      ],
      names: { end: "relax" },
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.move(context, {
        phases,
        prop: params.rod,
        path: [{ time: "set", pose: set }],
        frame,
        lead: hand,
      }),
    ],
    decisive: "set",
  };
}
