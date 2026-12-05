import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRest,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { restGoal } from "./restGoal";

/*
 * Standing with the hands at rest places: in the front pockets, on the hips,
 * arms crossed, clasped in front or behind, behind the head, the chin on a
 * fist, or a palm under the other elbow; each hand moved there and held.
 *
 * Every place is an effector goal on the performer's own body (`restGoal`), so
 * the place rides the body: breathing and sway carry the hands with it, and
 * the reaching command keeps each laid hand on the skin rather than in it. The
 * hands travel together, timed by the farther hand's free-space travel, since
 * two hands sent at once to targets of unequal distance arrive together
 * (Kelso, Southard and Goodman 1979, Science 203:1029), then hold for
 * `hold` seconds. Two moving hands are fitted together (`Reach.both`), which
 * orders goals that lie on the other arm or hand; one moving hand reaches alone
 * (`Reach.arm`). Crossed arms, each palm on the other arm, are set together
 * before either moves (`Bend.crossed`), so neither place waits on the
 * other arm. Each hand lifts beside its own elbow before it folds inward,
 * with the right wrist taking a forward route past the left hand's fingers.
 * The left palm approaches along its finger line while the right palm
 * approaches diagonally from in front and on its own side. The two lines
 * keep the right forearm forward as the left elbow folds under it.
 * The digits open on the reach, close around the arm under them and hold.
 * Each closure fits at `wrapped` over the prepared base and reaches
 * (`AutoMovieMotionHumanHand.close`). A hand at `side` stays there. Over a
 * carrier the rest is an overlay on the carried body.
 *
 * Events: `reach` at the start, `placed` once both hands arrive; crossed arms
 * add `lifted` at the turn inward, then `wrapped` and `gripClosed` once
 * the digits have closed round the arms.
 */
// Holding a rest place has no stroke, so it can be cut anywhere.
const INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] = {
  stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  walk: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  gesture: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
  rest: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
};

/**
 * Places that hold both hands together, so both hands must name them.
 */
const PAIRED: readonly IAutoMovieMotionHumanRest.Place[] = [
  "crossed",
  "claspedFront",
  "claspedBehind",
  "behindHead",
];

/**
 * A rest's act: the hands' reach to their places and the hold, over a stand or
 * over the carried body.
 * Parameter context: The authored places and hold.
 * Returns: The prepared act.
 * When a paired place names one hand only, `elbowSupport` lacks the other
 * hand at `chinRest`, or the hold is not positive.
 */
export function rest(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>,
): IAutoMovieMotionHumanPrepared {
  const left: IAutoMovieMotionHumanRest.Place =
    context.params.left ?? "side";
  const right: IAutoMovieMotionHumanRest.Place =
    context.params.right ?? "side";
  admit(left, right);
  const hold: number = context.params.hold ?? 2;
  AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s");
  // Crossed arms are set together, before either moves, and once for both.
  const crossed:
    | Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanBend.ICrossedArm>>
    | undefined =
    left === "crossed" ? AutoMovieMotionHumanBend.crossed(context) : undefined;
  const leftGoal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
    context,
    "left",
    left,
    right,
    crossed,
  );
  const rightGoal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
    context,
    "right",
    right,
    left,
    crossed,
  );
  const moving: readonly IMove[] = [
    ...(leftGoal === undefined
      ? []
      : [{ side: "left" as const, place: left as Moved, goal: leftGoal }]),
    ...(rightGoal === undefined
      ? []
      : [{ side: "right" as const, place: right as Moved, goal: rightGoal }]),
  ];
  const ports:
    | Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanEffectorGoal>>
    | undefined =
    crossed === undefined
      ? undefined
      : {
          left: crossingPort(context, "left", crossed.left.elbow),
          right: crossingPort(context, "right", crossed.right.elbow),
        };
  // The farther hand's travel times each shared movement. The fold begins
  // from the prepared lift, with its distance measured between the two marks.
  let reach: number = 0;
  let fold: number = 0;
  for (const { side, goal } of moving) {
    const port: IAutoMovieMotionHumanEffectorGoal | undefined = ports?.[side];
    const first: IAutoMovieMotionHumanEffectorGoal = port ?? goal;
    const measured: IAutoMovieMotionHumanReach.IMeasuredFrame =
      AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
        limb: `${side}Arm`,
        side,
        target: first.target,
        effector: first.effector,
      })(0);
    reach = Math.max(reach, measured.measured.travel);
    if (port !== undefined) {
      const placed: IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: goal.target })(
          0,
        );
      fold = Math.max(
        fold,
        AutoMovieEngineVector3.distance(measured.frame.position, placed.position),
      );
    }
  }
  // Crossed hands land on the arms at `placed` and wrap them as the hold
  // begins: their digits close only once the palm lies on the arm, as a grasp
  // closes after the hand's approach (Miller and Allen 2004), never on the way
  // past the thigh. The closure takes the defaults key `grip.closure`, or half
  // a shorter hold, so the hands still hold `hold` seconds from `placed`.
  const wrap: number =
    crossed === undefined
      ? 0
      : Math.min(
          AutoMovieMotionHumanDefaults.number(context, { key: "grip.closure" })
            .value,
          hold / 2,
        );
  const phases: IAutoMovieMotionHumanPhases<RestInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: { type: "transport", reach } },
        ...(ports === undefined
          ? []
          : [
              {
                name: "lifted" as const,
                length: { type: "transport" as const, reach: fold },
              },
            ]),
        ...(crossed === undefined
          ? [{ name: "placed" as const, length: hold, still: true }]
          : [
              { name: "placed" as const, length: wrap, still: true },
              { name: "wrapped" as const, length: hold - wrap, still: true },
            ]),
      ],
    });
  function armOf({
    side,
    place,
    goal,
  }: IMove): IAutoMovieMotionHumanReach.IArm<RestInstant> {
    const port: IAutoMovieMotionHumanEffectorGoal | undefined = ports?.[side];
    const landing: IAutoMovieMotionHumanEffectorGoal =
      place !== "crossed"
        ? goal
        : {
            ...goal,
            // Both marks set the wrists back toward their own sides.
            // The right wrist also clears the left forearm in depth.
            approach:
              side === "right"
                ? { x: 0, y: -Math.SQRT1_2, z: Math.SQRT1_2 }
                : { x: 0, y: 0, z: 1 },
            setback:
              context.body.measure.forearmRadius +
              context.body.measure.handBreadth / (side === "right" ? 1 : 2),
          };
    const arm: IAutoMovieMotionHumanReach.IArm<RestInstant> = {
      phases,
      side,
      stages: [
        ...(port === undefined
          ? []
          : [{ type: "goal" as const, goal: port, start: "lifted" as const }]),
        {
          type: "goal",
          goal: landing,
          start: "placed",
          end: "end",
        },
      ],
    };
    if (place !== "crossed") {
      arm.shape = shapeOf(place);
      arm.elbow = { type: "preset", preset: elbowOf(place) };
    }
    // Crossed arms lay the right forearm over the left: that touch, from
    // either forearm, is the pose. The upper forearm's elbow bends a little
    // farther forward to leave room for the displayed profiles at the hold.
    else {
      const elbow: IAutoMovieMotionHumanBend.ICrossedArm["elbow"] =
        crossed![side].elbow;
      arm.elbow = {
        type: "pole",
        target:
          side === "left"
            ? elbow
            : {
                type: "offset",
                of: elbow,
                transform: {
                  position: {
                    x: 0,
                    y: 0,
                    z: context.body.measure.forearmRadius / 3,
                  },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
      };
      arm.rests = [
        {
          part: "lowerArm",
          on: side === "right" ? "leftLowerArm" : "rightLowerArm",
        },
      ];
    }
    return arm;
  }
  const arms: readonly IAutoMovieMotionHumanReach.IArm<RestInstant>[] =
    moving.map(armOf);
  const reaching: IAutoMovieMotionHumanPreparedPart[] =
    arms.length === 2
      ? [
          AutoMovieMotionHumanReach.both(context, {
            left: arms[0]!,
            right: arms[1]!,
          }),
        ]
      : arms.map(
          (
            arm: IAutoMovieMotionHumanReach.IArm<RestInstant>,
          ): IAutoMovieMotionHumanPreparedPart =>
            AutoMovieMotionHumanReach.arm(context, arm),
        );
  const base: IAutoMovieMotionHumanPreparedPart =
    context.carrier === undefined
      ? AutoMovieMotionHumanBase.stand(context, { phases })
      : AutoMovieMotionHumanBase.entered(context, { phases });
  // Fit both closures against the same base and reaching parts the take plays.
  // The upper arms have folded by `wrapped`, where the hand and the contacted
  // arm must be read together to preserve their relative placement.
  const closing: IAutoMovieMotionHumanActionContext =
    crossed === undefined
      ? context
      : AutoMovieMotionHumanAuthoring.over(context, [base, ...reaching]);
  // A crossed hand lies round the other upper arm: it opens on the way
  // (`open`, a reaching hand's aperture, Jeannerod 1984) and its digits then
  // close on the body until each touches (`AutoMovieMotionHumanHand.close`,
  // the auto-grasp stopping rule of Miller and Allen 2004), as a hand resting
  // on a round limb wraps it. A hand that arrived unopened kept its thumb
  // 12 mm inside the arm. Both close over the same window, so the act
  // publishes one `gripClosed`, as `AutoMovieMotionHumanGrip.together` does
  // for two hands on one handle.
  const wrapping: IAutoMovieMotionHumanPreparedPart[] =
    crossed === undefined
      ? []
      : moving.map(
          ({ side }: IMove): IAutoMovieMotionHumanPreparedPart => {
            const peak: IAutoMovieMotionHumanDefault.INumbered | undefined =
              side === "left"
                ? AutoMovieMotionHumanDefaults.number(closing, {
                    key: "grip.preshapePeak",
                  })
                : undefined;
            const part: IAutoMovieMotionHumanPreparedPart =
              AutoMovieMotionHumanHand.close(
                closing,
                {
                  phases,
                  side,
                  target: {
                    type: "site",
                    site: side === "left" ? "upperArmRight" : "upperArmLeft",
                  },
                  open: peak === undefined ? { start: "start" } : undefined,
                  start: "wrapped",
                },
                peak === undefined
                  ? undefined
                  : {
                      start: phases.time("start"),
                      peakRatio: peak.value,
                      joints: {
                        ...HumanHandShape("left", "flat"),
                        // Clinical adduction turns the little finger toward
                        // the ring finger as the right forearm passes. On
                        // f-small, 12 degrees carries the next joint about
                        // 7 mm away from the straight finger's line.
                        leftLittleProximal: [0, -12, 0],
                      },
                    },
              );
            return peak === undefined
              ? { ...part, events: [] }
              : { ...part, defaults: [...part.defaults, peak.use] };
          },
        );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    decisive: "placed",
    parts: [...reaching, ...wrapping],
    interrupts: INTERRUPTS,
    overlay: true,
  });
}

/**
 * A place a hand moves to.
 */
type Moved = Exclude<IAutoMovieMotionHumanRest.Place, "side">;

/**
 * One hand that moves: its side, its place and its goal.
 */
interface IMove {
  side: AutoMovieHumanSide;
  place: Moved;
  goal: IAutoMovieMotionHumanEffectorGoal;
}

/**
 * The wrist lifts outside its own elbow and halfway along a forward forearm.
 * The hand that folds over takes another handbreadth forward so its palm
 * passes in front of the other hand's knuckles as the wrists cross. The
 * fingers point forward and the palm faces inward. Both ports ride the chest.
 */
function crossingPort(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  elbow: IAutoMovieMotionHumanBend.ICrossedArm["elbow"],
): IAutoMovieMotionHumanEffectorGoal {
  const outward: number = side === "left" ? 1 : -1;
  const ahead: number = side === "right" ? context.body.measure.handBreadth : 0;
  const wrist: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "wrist" },
    target: {
      type: "offset",
      of: elbow,
      transform: {
        position: {
          x: outward * context.body.measure.forearmRadius,
          y: 0,
          z: context.body.measure.forearm / 2 + ahead,
        },
        rotation: { x: 0, y: 0, z: outward * Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
  };
  if (side === "right") return wrist;
  // The left wrist lifts past the same-side thigh as its fingers open. Move
  // the lower mark half a forearm radius farther out around the lift point,
  // keeping its depth and the length of the approach.
  const halfForearm: number = context.body.measure.forearm / 2;
  const radius: number = context.body.measure.forearmRadius;
  const lateral: number = (3 * radius) / 4;
  const setback: number = AutoMovieEngineVector3.length({
    x: halfForearm,
    y: lateral,
    z: radius,
  });
  const clearance: number = lateral + radius / 2;
  const approach: IAutoMovieVector3 = {
    x: Math.sqrt(halfForearm ** 2 + lateral ** 2 - clearance ** 2),
    y: clearance,
    z: radius,
  };
  return {
    ...wrist,
    approach: AutoMovieEngineVector3.scale(approach, 1 / setback),
    setback,
  };
}

/**
 * The elbow's bend preset by place (`AutoMovieMotionHumanBend`); crossed arms
 * bend toward the elbows `restCrossedArms` sets with their palms instead.
 */
function elbowOf(
  place: Exclude<Moved, "crossed">,
): IAutoMovieMotionHumanBend.Arm {
  switch (place) {
    case "pocket":
      return "tucked";
    case "hip":
      return "akimbo";
    case "claspedFront":
      return "front";
    case "claspedBehind":
      return "behind";
    case "behindHead":
      return "raised";
    case "chinRest":
      return "forward";
    case "elbowSupport":
      return "folded";
  }
}

/**
 * The hand's shape by place, carried with the arm (`Reach.arm`'s `shape`):
 * open on a flat place and when stacking the hands behind the back, closed
 * under the chin and relaxed under an elbow. A crossed hand takes no shape of
 * its own: it keeps the shape it enters with and its digits close round the
 * other arm (`act`).
 */
function shapeOf(
  place: Exclude<Moved, "crossed">,
): IAutoMovieMotionHumanHand.Shape {
  switch (place) {
    case "pocket":
    case "hip":
    case "claspedFront":
    case "claspedBehind":
    case "behindHead":
      return "flat";
    case "chinRest":
      return "fist";
    case "elbowSupport":
      return "relaxed";
  }
}

/**
 * Refuse places that cannot be held together.
 * Parameter places: Both hands' places.
 * When a paired place names one hand only, or `elbowSupport` lacks the other
 * hand at `chinRest`.
 */
function admit(
  left: IAutoMovieMotionHumanRest.Place,
  right: IAutoMovieMotionHumanRest.Place,
): void {
  for (const place of PAIRED)
    if ((left === place) !== (right === place))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "rest",
        value: place,
        reason: `${place} holds both hands; name it for both`,
        fix: `name ${place} for both hands`,
      });
  if (
    (left === "elbowSupport" && right !== "chinRest") ||
    (right === "elbowSupport" && left !== "chinRest")
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rest",
      value: "elbowSupport",
      reason:
        "elbowSupport holds the other arm's elbow; the other hand must be at chinRest",
      fix: "put the other hand at chinRest",
    });
}

/**
 * The rest's instants.
 */
type RestInstant = "start" | "reach" | "lifted" | "placed" | "wrapped" | "end";
