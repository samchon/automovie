import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWorkoutLoad,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanArmTargetFromWrist } from "../../arm-placement/prepareHumanArmTargetFromWrist";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { motionHumanHeld } from "../../compose/motionHumanHeld";
import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { preparePlace as humanHandPreparePlace } from "../../hand-placement/human-hand/preparePlace";
import { humanHeldGrip } from "../../held-prop/humanHeldGrip";
import { humanHeldHold } from "../../held-prop/humanHeldHold";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import { prepareStrikingHeldGoal } from "../../striking-held/prepareStrikingHeldGoal";
import { prepareStrikingHeldHand } from "../../striking-held/prepareStrikingHeldHand";
import { prepareStrikingHeldPoint } from "../../striking-held/prepareStrikingHeldPoint";
import { readStrikingHeldGrips } from "../../striking-held/readStrikingHeldGrips";
import { readStrikingHeldProps } from "../../striking-held/readStrikingHeldProps";
import { readStrikingHeldTool } from "../../striking-held/readStrikingHeldTool";
import type { IWorkoutBarLevel } from "./IWorkoutBarLevel";
import { prepareWorkoutBarLevel } from "./prepareWorkoutBarLevel";

/**
 * Prepare the workout's held load, contacts, and arm goals.
 *
 * The second hand reaches the load at the ready share. Midfoot alignment and
 * turnover preserve their authored bar paths. A missing held prop or grip, or
 * coincident grips, refuses the load.
 */
export function prepareWorkoutLoad(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  load: IAutoMovieMotionHumanWorkoutLoad.IParams,
  midfoot: boolean = false,
  turnover: boolean = false,
  ready: number = 0,
): IAutoMovieMotionHumanWorkoutLoad.ILoad {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const side: AutoMovieHumanSide = load.hand ?? "right";
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";

  // The holding hand keeps the fingers it closed on the prop: a key
  // writes every joint, the fingers among them.
  const closed: IAutoMovieMotionHumanPosture["joints"] = Object.fromEntries(
    Object.entries(context.entry.posture.joints).filter(
      ([bone]: [string, unknown]): boolean => GRIP_BONES[side].includes(bone),
    ),
  );
  if (load.other === undefined) {
    const held: ReturnType<typeof motionHumanHeld> = motionHumanHeld(
      context,
      side,
      load.prop,
    );
    return {
      apply: (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        joints: { ...posture.joints, ...closed },
      }),
      contacts: [humanHeldGrip(held)],
      holds: [humanHeldHold(context, held)],
      hands: [side],
    };
  }
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    side,
    load.prop,
    {
      tip: load.other,
    },
  );
  const own: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    side,
  );

  // The bar's line in the hand: from the handle the hand took to the
  // other one, both read in the hand's frame.
  const axis: IAutoMovieVector3 =
    load.handle === undefined
      ? tool.tip
      : AutoMovieEngineVector3.subtract(
          tool.tip,
          readStrikingHeldTool(context, side, load.prop, { tip: load.handle }).tip,
        );
  const width: number = AutoMovieEngineVector3.length(axis);
  if (width <= 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "load",
      value: load.other,
      reason: "the two load grips coincide",
      fix: "name distinct handles on the held prop",
    });
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(axis, 1 / width);
  const bare: IAutoMovieMotionHumanStrikingHeld.ITool = readStrikingHeldTool(
    context,
    other,
  );
  const fist: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    other,
    "fist",
  );
  const mine: IArm = ARMS[side];
  const theirs: IArm = ARMS[other];
  const requested: readonly AutoMovieHumanoidBone[] = [
    mine.upperBone,
    mine.lowerBone,
    mine.handBone,
  ];
  const trunk: ReturnType<typeof prepareStrikingTrunkBones> =
    prepareStrikingTrunkBones(body, requested);
  const partnerTrunk: ReturnType<typeof prepareStrikingTrunkBones> =
    prepareStrikingTrunkBones(body, [theirs.upperBone]);
  // The two arms' reach from shoulder to grip at rest, the holding one first.
  const lengths: Record<AutoMovieHumanSide, number> = {
    left: armLength(body, "left", side),
    right: armLength(body, "right", side),
  };
  // The other hand's fist place on the bar's other handle, at rest.
  const fistOffset: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    other,
    "grip",
    "fist",
  )().point;
  const fromWrist: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(fistOffset);
  // Every reading the load makes of a posture is prepared once for the body.
  const readBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const fistFrame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, other, "grip", "fist");
  const gripFrame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, "grip");
  const toolPoint: ReturnType<typeof prepareStrikingHeldPoint> =
    prepareStrikingHeldPoint(tool);
  const toolGoal: ReturnType<typeof prepareStrikingHeldGoal> =
    prepareStrikingHeldGoal(context, tool, 0);
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(
      // The tool's own axis is the other handle's approach, square to
      // the bar, so the bar's line is read from its two handles.
      { normal: line, forward: own.axis },
    );
  const placeFist: ReturnType<typeof humanHandPreparePlace> =
    humanHandPreparePlace(body, other, "grip", "fist");
  const bendOf: Record<
    AutoMovieHumanSide,
    ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve>
  > = {
    left: AutoMovieMotionHumanBend.prepareSolve({
      body,
      side: "left",
      fallback: "hang",
    }),
    right: AutoMovieMotionHumanBend.prepareSolve({
      body,
      side: "right",
      fallback: "hang",
    }),
  };
  const level: (
    yaw: number,
    forearm: IAutoMovieVector3,
  ) => IWorkoutBarLevel = prepareWorkoutBarLevel(side);

  // The middle of the feet the entry stands on, over which a lift's bar
  // travels.
  const balance: IAutoMovieVector3 | undefined = !midfoot
    ? undefined
    : AutoMovieEngineVector3.scale(
        (["left", "right"] as const).reduce(
          (
            sum: IAutoMovieVector3,
            foot: AutoMovieHumanSide,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              sum,
              AutoMovieEngineVector3.add(
                prepareHumanFootPoint(
                  body,
                  foot,
                  "heel",
                )()({
                  ankle: context.entry.feet[foot].ankle,
                  rotation: context.entry.feet[foot].rotation,
                }),
                prepareHumanFootPoint(
                  body,
                  foot,
                  "toe",
                )()({
                  ankle: context.entry.feet[foot].ankle,
                  rotation: context.entry.feet[foot].rotation,
                }),
              ),
            ),
          { x: 0, y: 0, z: 0 },
        ),
        0.25,
      );
  return {
    contacts: [
      ...readStrikingHeldGrips(tool),
      {
        part: theirs.part,
        kind: "grip",
        start: ready,
        end: 1,
        support: { kind: "prop", subject: load.prop, carries: false },
      },
    ],
    holds: readStrikingHeldProps(context, tool),
    admit: (posture: IAutoMovieMotionHumanPosture): void => {
      const fitted: IAutoMovieResolvedBones = readBones(
        resolve(posture).pose,
      );
      const actual = fitted[mine.hand]!;
      const support: IAutoMovieVector3 = fistFrame(fitted).point;
      const goal: IAutoMovieVector3 = toolPoint({
        point: gripFrame(fitted).point,
        rotation: actual.worldRotation,
      });
      const miss: number = AutoMovieEngineVector3.distance(support, goal);
      if (miss > STRIKING_ROLL_LIMITS.MISS)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "load",
          value: miss,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: STRIKING_ROLL_LIMITS.MISS,
            unit: "m",
          },
          reason: `the ${other} grip misses the ${load.other} handle by ${(miss * 1000).toFixed(1)} mm at an authored lift phase`,
          fix: "use a reachable grip spacing and support posture",
        });
    },
    hands: [side, other],
    apply: (
      posture: IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const bones: IAutoMovieResolvedBones = trunk(posture, projection);
      // The bar runs level to the performer's other side from the hand,
      // and the hand is turned about it so the knuckles continue the
      // forearm: a straight wrist, the turn an arm holds. A turn taken
      // from the key's own hand left the bar 0.3 m out of level, the
      // wrist giving way.
      const leveled: IWorkoutBarLevel = level(
        posture.yaw,
        AutoMovieEngineVector3.subtract(
          bones[mine.hand]!.worldPosition,
          bones[mine.lower]!.worldPosition,
        ),
      );
      const across: IAutoMovieVector3 = leveled.across;
      const turn: IAutoMovieQuaternion = align({
        normal: across,
        forward: leveled.forward,
      });
      const keyed: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        point: gripFrame(bones).point,
        rotation: turn,
      };
      // Centre the bar across the body. A mid-foot lift also centres it
      // along the heading. The hand swings about its shoulder by what the key
      // leaves the bar's middle off the mid-foot, so a bar in both hands
      // hangs centred between them, each handle as far out of its own
      // shoulder. Held where the key put the holding hand across, the other
      // handle lay out of the other arm's reach at a deadlift's bottom (on
      // the small woman 504 mm from the shoulder against a 462 mm arm), so
      // the other hand fell short of it by the grasp's chance. The hand
      // keeps its distance from the shoulder: moved level instead, a
      // straight arm fell short of the handle and the other hand slid
      // 20.6 mm along the bar on the small woman.
      const ahead: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })({ x: 0, y: 0, z: 1 });
      const shoulder: IAutoMovieVector3 = bones[mine.upper]!.worldPosition;
      const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        keyed.point,
        shoulder,
      );
      const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        balance ?? posture.root,
        AutoMovieEngineVector3.prepareLerp(
          keyed.point,
          toolPoint(keyed),
        )(0.5),
      );
      const aside: number =
        AutoMovieEngineVector3.dot(reach, across) +
        AutoMovieEngineVector3.dot(off, across);
      const squaredReach: number = AutoMovieEngineVector3.dot(reach, reach);
      const remaining: number = squaredReach - aside * aside;
      if (remaining < 0) {
        // A flexed key does not measure the performer's full reach. The
        // triangle inequality does bound the distance between two grips.
        const partner: IAutoMovieVector3 =
          partnerTrunk(posture)[theirs.upper]!.worldPosition;
        let maximum: number = AutoMovieEngineVector3.distance(
          shoulder,
          partner,
        );
        maximum += lengths[side];
        maximum += lengths[other];
        const span: number = AutoMovieEngineVector3.length(tool.tip);
        if (span > maximum)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "load",
            value: span,
            feasible: { kind: "range", minimum: 0, maximum, unit: "m" },
            reason: `the support handle is ${span.toFixed(3)} m from the holding grip, beyond the two arms' full span of ${maximum.toFixed(3)} m`,
            fix: "use handles closer to shoulder width",
          });
      }
      // Beyond the keyed circle the shortest extension to the centred
      // handle is purely lateral. The native arm fit owns its articulation.
      const radius: number = remaining > 0 ? Math.sqrt(remaining) : 0;
      const keyedForth: number = AutoMovieEngineVector3.dot(reach, ahead);
      // Keep turnover on its continuous vertical/forward route when the
      // bar moves from below the shoulders into the rack and overhead.
      const radial: number = Math.hypot(keyedForth, reach.y);
      const fit: number = radial === 0 ? 0 : Math.min(1, radius / radial);
      const forth: number = turnover
        ? keyedForth * fit
        : Math.max(
            -radius,
            Math.min(
              radius,
              keyedForth +
                (balance === undefined
                  ? 0
                  : AutoMovieEngineVector3.dot(off, ahead)),
            ),
          );
      const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
        ...keyed,
        point: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            shoulder,
            AutoMovieEngineVector3.scale(across, aside),
          ),
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(ahead, forth),
            {
              x: 0,
              y: turnover
                ? reach.y * fit
                : (reach.y > 0 ? 1 : -1) *
                  Math.sqrt(radius * radius - forth * forth),
              z: 0,
            },
          ),
        ),
      };
      const first: IAutoMovieHumanLimbGoal = toolGoal(frame, {
        x: 0,
        y: 0,
        z: 0,
      });
      const second: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "bend"> = {
        surface: "grip",
        shape: "fist",
        ...prepareStrikingHeldHand(
          bare,
          0,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, own.axis),
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, own.edge),
        )(toolPoint(frame)),
      };
      const wrist: IAutoMovieMotionHumanHand.IWrist = placeFist(
        second.point,
        second.rotation,
      );
      function bend(
        arm: AutoMovieHumanSide,
        goal: Pick<IAutoMovieHumanLimbGoal, OfBendGoal>,
      ): IAutoMovieVector3 {
        return bendOf[arm]({
          posture,
          point: goal.point,
          ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
        });
      }
      return {
        ...posture,
        joints: {
          ...posture.joints,
          ...closed,
          ...fist,
        },
        limbs: {
          ...posture.limbs,
          [mine.limb]: { ...first, bend: bend(side, first) },
          [theirs.limb]: fromWrist(wrist, bend(other, wrist)),
        },
      };
    },
  };
}

/**
 * An arm's bones, bone indices, limb and contact part.
 */
interface IArm {
  upperBone: AutoMovieHumanoidBone;
  lowerBone: AutoMovieHumanoidBone;
  handBone: AutoMovieHumanoidBone;
  upper: number;
  lower: number;
  hand: number;
  limb: "leftArm" | "rightArm";
  part: "leftHand" | "rightHand";
}

/**
 * Each side's arm.
 */
const ARMS: Record<AutoMovieHumanSide, IArm> = {
  left: {
    upperBone: "leftUpperArm",
    lowerBone: "leftLowerArm",
    handBone: "leftHand",
    upper: AutoMovieEngineBoneIndex.leftUpperArm,
    lower: AutoMovieEngineBoneIndex.leftLowerArm,
    hand: AutoMovieEngineBoneIndex.leftHand,
    limb: "leftArm",
    part: "leftHand",
  },
  right: {
    upperBone: "rightUpperArm",
    lowerBone: "rightLowerArm",
    handBone: "rightHand",
    upper: AutoMovieEngineBoneIndex.rightUpperArm,
    lower: AutoMovieEngineBoneIndex.rightLowerArm,
    hand: AutoMovieEngineBoneIndex.rightHand,
    limb: "rightArm",
    part: "rightHand",
  },
};

/**
 * An arm's reach from its shoulder to its grip at rest: the upper arm, the
 * forearm and the hand's grip place, the holding hand's relaxed and the other's
 * closed.
 */
function armLength(
  body: IAutoMovieMotionHumanActionContext["body"],
  arm: AutoMovieHumanSide,
  holding: AutoMovieHumanSide,
): number {
  const bones: IArm = ARMS[arm];
  const elbow: IAutoMovieVector3 = body.rest[bones.lower]!;
  return (
    AutoMovieEngineVector3.distance(body.rest[bones.upper]!, elbow) +
    AutoMovieEngineVector3.distance(elbow, body.rest[bones.hand]!) +
    AutoMovieEngineVector3.length(
      humanHandPrepareOffset(
        body,
        arm,
        "grip",
        arm === holding ? "relaxed" : "fist",
      )().point,
    )
  );
}

/**
 * The alternatives of `OfBendGoal`'s site.
 */
type OfBendGoal = "point" | "rotation";

/**
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry" | "prop" | "subject";

/**
 * The digit names a side prefixes. Declared before GRIP_BONES, which reads it
 * while the module loads.
 */
const DIGITS: readonly ["Thumb", "Index", "Middle", "Ring", "Little"] = [
  "Thumb",
  "Index",
  "Middle",
  "Ring",
  "Little",
];

/**
 * Each side's digit joints from the Engine's handed digit mapping. Closing a
 * grip keeps only these authored angles, each under its own bone.
 */
const GRIP_BONES: Record<AutoMovieHumanSide, readonly string[]> = {
  left: gripBones("left"),
  right: gripBones("right"),
};

/**
 * The thumb and finger bones of one side.
 */
function gripBones(side: AutoMovieHumanSide): readonly string[] {
  return DIGITS.flatMap(
    (
      digit: "Thumb" | "Index" | "Middle" | "Ring" | "Little",
    ): AutoMovieHumanoidBone[] =>
      AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`),
  ).filter(
    (
      value: AutoMovieHumanoidBone,
      at: number,
      list: readonly AutoMovieHumanoidBone[],
    ): boolean => list.indexOf(value) === at,
  );
}
