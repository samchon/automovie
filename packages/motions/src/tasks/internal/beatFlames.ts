import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesTransport,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export const beatFlames: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFirefight.IBeatFlames> =
  AutoMovieMotionHumanAuthoring.law({
    name: "beatFlames",
    interrupts: {
      any: [
        {
          window: { start: "strokeEnd", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    plan,
  });

// Staging values pending measured times and cloth excursions for this drill.
const HALF_BEAT: number = 0.3;
const RAISE: number = 0.3;
const CLEAR: number = 0.02;
const COUNT: number = 4;

function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFirefight.IBeatFlames>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const { prop, partner, region } = context.params;
  const count: number = Math.round(context.params.count ?? COUNT);
  if (count < 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: count,
      reason: "beats are a positive whole count",
      fix: "give a whole number of beats, at least one",
    });
  const side: AutoMovieHumanSide =
    context.entry.holds.left === prop ? "left" : "right";
  const face: IAutoMovieMotionHumanEffector = {
    type: "held",
    prop,
    site: "face",
  };
  const surface: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.at(context, {
      target: { type: "site", entity: partner, site: region },
      seconds: 0,
    }),
  };
  const lower: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: surface,
    transform: {
      position: { x: 0, y: CLEAR, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const upper: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: lower,
    axes: "world",
    transform: {
      position: { x: 0, y: RAISE, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const inHand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.relative(
    context,
    {
      target: { type: "site", entity: prop, site: "face" },
      in: { type: "link", link: `${side}Hand` },
      seconds: 0,
    },
  );
  const low: IAutoMovieMotionHumanEffectorGoal = {
    effector: face,
    target: lower,
    align: "contact",
    freedom: {
      type: "slab",
      normal: AutoMovieEngineQuaternion.rotateVector(inHand.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
    },
  };
  const high: IAutoMovieMotionHumanEffectorGoal = { ...low, target: upper };
  const movement: IAutoMovieMotionHumanPhasesTransport = {
    type: "transport",
    reach: AutoMovieMotionHumanReach.measure(context, {
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      target: upper,
      seconds: 0,
      effector: face,
    }).travel,
  };
  const repeated: IAutoMovieMotionHumanPhases.IPhase<string>[] =
    count === 1
      ? []
      : [
          {
            name: "firstBeat",
            length: 2 * HALF_BEAT * (count - 1),
            event: false,
          },
        ];
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: movement, event: false },
        { name: "strokeStart", length: HALF_BEAT },
        ...repeated,
        { name: "lastBeat", length: HALF_BEAT, event: false },
        { name: "strokeEnd", length: movement },
      ],
    });
  const strokes: IAutoMovieMotionHumanReach.IStage<string>[] =
    count === 1
      ? [{ type: "goal", goal: low, start: "lastBeat" }]
      : [
          {
            type: "stroke",
            // Anchor each cycle at the fixed lower goal; scatter can only shorten
            // the free raise. It cannot move the face through the body.
            stroke: { type: "between", from: low, to: high },
            count: count - 1,
            start: "firstBeat",
            end: "lastBeat",
          },
        ];
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        recourse: ["lean"],
        stages: [
          { type: "goal", goal: high, start: "strokeStart" },
          ...strokes,
          { type: "goal", goal: high, start: "strokeEnd" },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop,
        sides: [side],
        start: "start",
        end: "end",
      }),
    ],
    decisive: "strokeStart",
  };
}
