import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSittingVolley,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetFromWrist } from "../arm-placement/prepareHumanArmTargetFromWrist";
import { prepareHumanTrunkPoseIncline } from "../trunk-pose/prepareHumanTrunkPoseIncline";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import {
  prepareHumanHandTargetFrame,
} from "../hand-kinematics/prepareHumanHandTargetFrame";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { HUMAN_SITTING_VOLLEY_SHIFT } from "./HUMAN_SITTING_VOLLEY_SHIFT";
import { HUMAN_SITTING_VOLLEY_ORIGIN } from "./HUMAN_SITTING_VOLLEY_ORIGIN";
import { HUMAN_SITTING_VOLLEY_LEAN } from "./HUMAN_SITTING_VOLLEY_LEAN";
import { HUMAN_SITTING_VOLLEY_PRESS_AHEAD } from "./HUMAN_SITTING_VOLLEY_PRESS_AHEAD";
import { HUMAN_SITTING_VOLLEY_PRESS_OUT } from "./HUMAN_SITTING_VOLLEY_PRESS_OUT";
import { HUMAN_SITTING_VOLLEY_SIDES } from "./HUMAN_SITTING_VOLLEY_SIDES";
import { HUMAN_SITTING_VOLLEY_RELEASE } from "./HUMAN_SITTING_VOLLEY_RELEASE";
import { HUMAN_SITTING_VOLLEY_PLANT } from "./HUMAN_SITTING_VOLLEY_PLANT";
import { HUMAN_SITTING_VOLLEY_RECEIVE } from "./HUMAN_SITTING_VOLLEY_RECEIVE";
import { HUMAN_SITTING_VOLLEY_FIT } from "./HUMAN_SITTING_VOLLEY_FIT";
import type { IHumanSittingVolleyPhasesPhases } from "./IHumanSittingVolleyPhasesPhases";
import { prepareHumanSittingVolleyPhases } from "./prepareHumanSittingVolleyPhases";
import { prepareSocket as seatedPrepareSocket } from "../seated-placement/seated/prepareSocket";
import { prepareRoot as seatedPrepareRoot } from "../seated-placement/seated/prepareRoot";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";

/**
 * Shift a court-supported seat by pressing on one stationary palm, then release
 * the palm and bring both forearms to a receive platform. The torso support
 * remains on the court during play, as in World ParaVolley Rule 9.4.1, without
 * using the optional defensive lift. See
 * https://worldparavolley.org/wp-content/uploads/2025/03/2025-2028-WPV-Official-Sitting-Volleyball-Rules-English-v1-2025-03-18.pdf
 * and the measured seated displacement and balance protocol at
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC5747199/ . Phase shares, incline and
 * single-shift bounds are provisional staging choices. The receiving location
 * is independent of any ball outcome.
 */
export const HumanSittingVolley: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSittingVolley.ISittingVolley> =
  {
    name: "sittingVolley",
    interrupts: {
      any: [
        { window: { start: "receive", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    yields: ["head"],
    plan: planHumanSittingVolley,
  };
/**
 * Shift a court-supported seat by pressing on one stationary palm, then release
 * the palm and bring both forearms to a receive platform. The torso support
 * remains on the court during play, as in World ParaVolley Rule 9.4.1, without
 * using the optional defensive lift. See
 * https://worldparavolley.org/wp-content/uploads/2025/03/2025-2028-WPV-Official-Sitting-Volleyball-Rules-English-v1-2025-03-18.pdf
 * and the measured seated displacement and balance protocol at
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC5747199/ . Phase shares, incline and
 * single-shift bounds are provisional staging choices. The receiving location
 * is independent of any ball outcome.
 */
function planHumanSittingVolley(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSittingVolley.ISittingVolley>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const { hand, lateral, duration, target }: typeof params = params;
  AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.within(
    "lateral",
    lateral,
    -HUMAN_SITTING_VOLLEY_SHIFT * body.measure.thigh,
    HUMAN_SITTING_VOLLEY_SHIFT * body.measure.thigh,
    "m",
  );
  for (const coordinate of [target.x, target.y, target.z])
    AutoMovieMotionHumanRefusal.Bound.above(
      "target",
      coordinate,
      -Number.MAX_VALUE,
      "m",
    );

  const low: IAutoMovieMotionHumanPosture = entry.posture;
  // The entry's seat on the ground, read once where the entry's supports enter.
  let grounded: boolean = false;
  for (const support of entry.supports)
    if (
      support.part === "seat" &&
      support.kind === "seat" &&
      support.support.kind === "ground"
    )
      grounded = true;
  if (
    entry.base.kind !== "seated" ||
    entry.base.seat !== undefined ||
    !grounded
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: entry.base.kind,
      feasible: { kind: "alternatives", values: ["seated"] },
      reason:
        "the sitting-volleyball shift starts with the pelvis supported by the court",
      fix: "establish a floor sitting posture first",
    });

  // The floor pose owns the ground contact. The seat socket is an
  // anatomical anchor rather than the lowest point of the seated mesh.
  const seatPoint: IAutoMovieVector3 = seatedPrepareSocket(body)(low);
  const rooted: ReturnType<typeof seatedPrepareRoot> =
    seatedPrepareRoot(body);
  const carryLow: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> =
    prepareCarryHumanPosture(HUMAN_SITTING_VOLLEY_ORIGIN)(low);
  const inclined: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const phasesAt: ReturnType<typeof prepareHumanSittingVolleyPhases> =
    prepareHumanSittingVolleyPhases();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const readBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const heading: IAutoMovieQuaternion = humanFrameTurn(low.yaw);
  const left: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    {
      x: 1,
      y: 0,
      z: 0,
    },
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(left, lateral);
  const bones: IAutoMovieResolvedBones = readBones(entry.pose);
  const palmFrame: ReturnType<typeof prepareHumanHandTargetFrame> =
    prepareHumanHandTargetFrame(
      body,
      hand,
      { x: 0, y: 1, z: 0 },
      { surface: "palm", shape: "flat", forward },
    );
  const handOffset: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    hand,
    "palm",
    "flat",
  )().point;
  const targetFromWrist: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(handOffset);
  const flat: ReturnType<typeof HumanHandShape> = HumanHandShape(hand, "flat");
  const forearm: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      body.rest[AutoMovieEngineBoneIndex.leftHand]!,
      body.rest[AutoMovieEngineBoneIndex.leftLowerArm]!,
    ),
  );

  /**
   * Place the inclined torso and carry the floor-seated leg pose.
   */
  const torso = (
    moved: IAutoMovieVector3,
    reaching: number,
    platform: number,
  ): IAutoMovieMotionHumanPosture => {
    const bodyPose: IAutoMovieMotionHumanPosture = carryLow({
      ...HUMAN_SITTING_VOLLEY_ORIGIN,
      position: moved,
    });
    const incline: ReturnType<typeof inclined> = inclined(
      bodyPose.joints,
      HUMAN_SITTING_VOLLEY_LEAN * (reaching + 0.4 * platform),
    );
    const tilted: IAutoMovieMotionHumanPosture = {
      ...bodyPose,
      pitch: low.pitch + incline.pitch,
      joints: incline.joints,
    };
    return {
      ...tilted,
      root: rooted(AutoMovieEngineVector3.add(seatPoint, moved), tilted),
    };
  };

  // Read the pressing shoulder after the body inclines, at the middle
  // of its lateral travel. Set the wrist a little outboard to keep the
  // pressing arm clear of the torso as the weight moves past the palm.
  // The floor point also accounts for the actual palm-to-wrist offset.
  const pressing: IAutoMovieMotionHumanPosture = torso(
    AutoMovieEngineVector3.scale(travel, 0.5),
    1,
    0,
  );
  const shoulder: IAutoMovieVector3 = readBones(resolve(pressing).pose)[
    hand === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
  const wristAtOrigin: IAutoMovieVector3 = palmFrame(pressing).place(
    HUMAN_SITTING_VOLLEY_ORIGIN.position,
  ).point;
  const floorPoint: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(
        shoulder,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(
            forward,
            HUMAN_SITTING_VOLLEY_PRESS_AHEAD * body.measure.hand,
          ),
          AutoMovieEngineVector3.scale(
            left,
            (hand === "left" ? 1 : -1) *
              HUMAN_SITTING_VOLLEY_PRESS_OUT *
              body.measure.hand,
          ),
        ),
      ),
      wristAtOrigin,
    ),
    y: 0,
  };

  /*
   * Keep the seat socket on its original floor height while the trunk inclines.
   */
  // The flat hand's finger joints, and each side's fixed rest bone, platform wrist and turn.
  const flats: IFlat[] = (Object.keys(flat) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IFlat => ({ bone, finish: flat[bone]! }),
  );
  const stations: IStation[] = HUMAN_SITTING_VOLLEY_SIDES.map(
    (side: AutoMovieHumanSide): IStation => {
      const isLeft: boolean = side === "left";
      const split: number = isLeft ? 1 : -1;
      return {
        write: isLeft
          ? (limbs, goal): void => {
              limbs.leftArm = goal;
            }
          : (limbs, goal): void => {
              limbs.rightArm = goal;
            },
        rest: isLeft
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand,
        // Keep the wrists close and slightly beyond the platform, so the forearms meet before the hands.
        beyond: AutoMovieEngineVector3.add(
          target,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(forward, 0.38 * forearm),
            AutoMovieEngineVector3.scale(left, split * 0.26 * body.measure.hand),
          ),
        ),
        platformRotation: prepareRotation(side)({
          fingers: forward,
          palm: AutoMovieEngineVector3.scale(left, -split),
        }),
        active: side === hand,
        hang: AutoMovieMotionHumanBend.prepareHang(body, side, 0.2),
        solve: AutoMovieMotionHumanBend.prepareSolve({
          body,
          side,
          fallback: "hang",
        }),
      };
    },
  );
  const posture = (t: number): IAutoMovieMotionHumanPosture => {
    const ratio: number = Math.min(1, Math.max(0, t / duration));
    if (ratio === 0) return low;
    const { moving, reaching, platform }: IHumanSittingVolleyPhasesPhases =
      phasesAt(ratio);
    const moved: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      travel,
      moving,
    );
    const tilted: IAutoMovieMotionHumanPosture = torso(
      moved,
      reaching,
      platform,
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...tilted.joints,
    };
    for (const { bone, finish } of flats) {
      const start: readonly [number, number, number] = joints[bone] ?? [
        0, 0, 0,
      ];
      joints[bone] = [
        start[0] + (finish[0] - start[0]) * reaching,
        start[1] + (finish[1] - start[1]) * reaching,
        start[2] + (finish[2] - start[2]) * reaching,
      ];
    }
    const supported: IAutoMovieMotionHumanPosture = {
      ...tilted,
      joints,
    };
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...supported.limbs,
    };
    for (const {
      write,
      rest,
      beyond,
      platformRotation,
      active,
      hang,
      solve,
    } of stations) {
      const resting: IAutoMovieResolvedBone = bones[rest]!;
      const restingPoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        resting.worldPosition,
        moved,
      );
      const bend = hang(supported);
      if (
        active &&
        reaching > 0 &&
        ratio <= HUMAN_SITTING_VOLLEY_RELEASE
      ) {
        const wrist: ReturnType<ReturnType<typeof palmFrame>["place"]> =
          palmFrame(supported).place(floorPoint);
        const held: IAutoMovieHumanLimbGoal = targetFromWrist(wrist, bend);
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
          restingPoint,
          held.point,
        )(reaching);
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareSlerp(
            resting.worldRotation,
            wrist.rotation,
          )(reaching);
        const placed: IAutoMovieHumanLimbGoal = {
          ...held,
          point,
          rotation,
          bend: solve({ posture: supported, point, rotation }),
          elbow: "placed",
          planted: ratio >= HUMAN_SITTING_VOLLEY_PLANT,
        };
        write(limbs, placed);
        continue;
      }

      const returningHand: boolean =
        active &&
        ratio > HUMAN_SITTING_VOLLEY_RELEASE &&
        ratio < HUMAN_SITTING_VOLLEY_RECEIVE;
      const released:
        | ReturnType<ReturnType<typeof palmFrame>["place"]>
        | undefined = returningHand
          ? palmFrame(supported).place(floorPoint)
          : undefined;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        released?.point ?? restingPoint,
        beyond,
      )(platform);
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          released?.rotation ?? resting.worldRotation,
          platformRotation,
        )(platform);
      // Start release on the planted arm's bend solution, then yield to
      // the receive bend. Crossing the event cannot change the hint
      // while the hand is still at the floor target.
      const elbow: IAutoMovieVector3 =
        released === undefined
          ? bend
          : AutoMovieEngineVector3.prepareLerp(
              solve({ posture: supported, point, rotation }),
              bend,
            )(platform);
      const goal: IAutoMovieHumanLimbGoal = {
        point,
        rotation,
        bend: elbow,
        ...(released === undefined
          ? {}
          : { contact: handOffset, elbow: "placed" as const }),
        planted: false,
      };
      write(limbs, goal);
    }
    return { ...supported, limbs };
  };

  // Measure the distinct wrist failures together so a floor placement
  // refusal cannot hide a second problem with the receive target.
  const misses: IPlanHumanSittingVolleyMissesItem[] = [];
  // Every miss was the forearm receive's, none the palm's.
  let onPlatform: boolean = true;
  for (const [phase, ratio, sides] of [
    ["palm plant", HUMAN_SITTING_VOLLEY_PLANT, [hand]],
    [
      "palm push",
      (HUMAN_SITTING_VOLLEY_PLANT + HUMAN_SITTING_VOLLEY_RELEASE) / 2,
      [hand],
    ],
    ["palm release", HUMAN_SITTING_VOLLEY_RELEASE, [hand]],
    [
      "forearm receive",
      HUMAN_SITTING_VOLLEY_RECEIVE,
      HUMAN_SITTING_VOLLEY_SIDES,
    ],
  ] as const) {
    const sample: IAutoMovieMotionHumanPosture = posture(ratio * duration);
    const displayed: IAutoMovieResolvedBones = readBones(resolve(sample).pose);
    for (const side of sides) {
      const handBone: IAutoMovieResolvedBone =
        displayed[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand
        ]!;
      const goal: IAutoMovieHumanLimbGoal = (
        side === "left" ? sample.limbs.leftArm : sample.limbs.rightArm
      )!;
      const gap: number = AutoMovieEngineVector3.distance(
        handBone.worldPosition,
        goal.point,
      );
      if (gap > HUMAN_SITTING_VOLLEY_FIT) {
        misses.push({ phase, side, gap });
        if (phase !== "forearm receive") onPlatform = false;
      }
    }
  }
  if (misses.length > 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: onPlatform ? "target" : "lateral",
      value: Math.max(...misses.map((miss): number => miss.gap)),
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_SITTING_VOLLEY_FIT,
        unit: "m",
      },
      reason: `the seated wrists miss their targets (${misses
        .map(
          (miss): string =>
            `${miss.side} ${miss.phase} ${(miss.gap * 1000).toFixed(1)} mm`,
        )
        .join(", ")})`,
      fix: "reduce the floor travel, use the nearer hand, or place the receive closer to the body",
    });

  return {
    end: duration,
    base: entry.base,
    events: [
      { name: "palmPlant", time: HUMAN_SITTING_VOLLEY_PLANT * duration },
      { name: "palmRelease", time: HUMAN_SITTING_VOLLEY_RELEASE * duration },
      { name: "receive", time: HUMAN_SITTING_VOLLEY_RECEIVE * duration },
    ],
    contact: "receive",
    contacts: [
      {
        part: "seat",
        kind: "seat",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      {
        part: `${hand}Hand`,
        kind: "plant",
        start: HUMAN_SITTING_VOLLEY_PLANT,
        end: HUMAN_SITTING_VOLLEY_RELEASE,
        support: { kind: "ground" },
      },
    ],
    posture,
  };
}

/**
 * A finger joint of the flat hand and its angles there.
 */
interface IFlat {
  bone: AutoMovieHumanoidBone;
  finish: readonly [number, number, number];
}

/**
 * One side's fixed rest bone, platform wrist and platform turn.
 */
interface IStation {
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => void;
  rest: number;
  beyond: IAutoMovieVector3;
  platformRotation: IAutoMovieQuaternion;
  active: boolean;
  hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang>;
  solve: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve>;
}

/**
 * The record of `IPlanHumanSittingVolleyMissesItem`'s site.
 */
type IPlanHumanSittingVolleyMissesItem = {
  phase: string;
  side: AutoMovieHumanSide;
  gap: number;
};
