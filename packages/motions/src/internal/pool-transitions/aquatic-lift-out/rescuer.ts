import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3, AutoMovieEngineQuaternion, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPerformerReader, IAutoMovieVector3, IAutoMovieMotionHumanPosture, AutoMovieHumanoidBone, IAutoMovieResolvedBones, AutoMovieHumanSide, IAutoMovieHumanLimbGoal, IAutoMovieQuaternion, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../prepareLiveHumanLegGoal";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { prepareHumanFootSole } from "../../foot-support/prepareHumanFootSole";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareHumanHandAlignment } from "../../hand-kinematics/prepareHumanHandAlignment";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IEdge as IAquaticEdgeEdge } from "../aquatic-edge/IEdge";
import { deckOf as aquaticLiftOutDeckOf } from "./deckOf";
import { deck as aquaticEdgeDeck } from "../aquatic-edge/deck";
import { SIDES as HUMAN_HAND_SIDES } from "../../hand-placement/human-hand/SIDES";
import { admit as aquaticEdgeAdmit } from "../aquatic-edge/admit";
import { partnerOf as aquaticLiftOutPartnerOf } from "./partnerOf";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { markers as aquaticPostureMarkers } from "../../aquatic-support/aquatic-posture/markers";
import { FACE } from "./FACE";
import { DURATION } from "./DURATION";
import type { Wrists } from "./Wrists";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { RELEASE } from "./RELEASE";
import { BACK } from "./BACK";
import { SQUAT } from "./SQUAT";
import { LIFT } from "./LIFT";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { prepareRest as aquaticPosturePrepareRest } from "../../aquatic-support/aquatic-posture/prepareRest";

/*
 * An assisted removal from the water as the American Red Cross Lifeguarding
 * manual describes it: the victim faces the wall with its arms raised, the
 * rescuer on the deck beside its line squats and grips both wrists (`grip`),
 * straightens to raise the victim's hips to the deck (`lifted`), lets go as the
 * victim's trunk folds forward over the edge (`released`), and the victim lies
 * prone on the deck with its legs trailing into the water (`lying`). Both
 * performers read the same clock and the edge; the victim's path is its own,
 * and the rescuer's hands read only the victim's displayed wrists. A deck
 * higher above the water than `FREEBOARD` is refused.
 */

/**
 * The rescuer: squats on the deck, grips the wrists, straightens to lift and
 * lets go.
 */
export function rescuer(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, offset: start } = context;
  const edge: IAquaticEdgeEdge = aquaticLiftOutDeckOf(context, water);
  const deck: IHumanMaterialContactSite | undefined = aquaticEdgeDeck(
    context,
    edge,
  );
  if (deck !== undefined) {
    const at: IHumanMaterialContactFace = deck.at(start);
    for (const side of HUMAN_HAND_SIDES)
      aquaticEdgeAdmit(
        edge,
        at,
        prepareHumanFootSole(body, side)(entry.feet[side]),
        `${side} sole`,
      );
  }
  const partner: string = aquaticLiftOutPartnerOf(context);
  const victim: IAutoMovieMotionHumanPerformerReader =
    context.performer(partner);
  const size: number = body.measure.stature;
  const forward: IAutoMovieVector3 = humanFrameForward(entry.posture.yaw);
  const left: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.posture.yaw,
  })({ x: 1, y: 0, z: 0 });
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const exercise = prepareExerciseKeyFrom(body);
  const squat: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      { pitch: 40, neck: -15 },
      { hip: 95, knee: 105, shoulder: 60, raise: 15, elbow: 30 },
    ),
  );
  const pull: IAutoMovieMotionHumanPosture = keyed(
    exercise(
      { pitch: 12, neck: -5 },
      { hip: 25, knee: 20, shoulder: 70, raise: 15, elbow: 20 },
    ),
  );
  const stand: IAutoMovieMotionHumanPosture = keyed(
    exercise({ pitch: 3 }, { hip: 4, knee: 4, elbow: 15 }),
  );
  const down: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    entry.posture,
    squat,
  );
  const rise: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    squat,
    pull,
  );
  const settle: ReturnType<typeof aquaticPostureBlend> =
    aquaticPostureBlend(body, pull, stand);
  const hipsAt: ReturnType<typeof aquaticPostureMarkers> =
    aquaticPostureMarkers(body, ["hips"]);
  const hips0: IAutoMovieVector3 = hipsAt(entry.posture)[
    AutoMovieEngineBoneIndex.hips
  ]!.worldPosition;

  // Each hand grips the victim's wrist on its own side of the rescuer's
  // facing, read where the victim faces the wall.
  const hands: readonly AutoMovieHumanoidBone[] = [
    "leftHand",
    "rightHand",
    "leftLowerArm",
    "rightLowerArm",
  ];
  const victimAt = victim.prepareBones(hands);
  const faced: IAutoMovieResolvedBones = victimAt(start + FACE * DURATION);
  function leftward(bone: AutoMovieHumanoidBone): number {
    return AutoMovieEngineVector3.dot(
      faced[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
      left,
    );
  }
  const wrists: Wrists =
    leftward("leftHand") >= leftward("rightHand")
      ? { left: "leftHand", right: "rightHand" }
      : { left: "rightHand", right: "leftHand" };
  const reach: number =
    body.measure.upperArm + body.measure.forearm + 0.4 * size;
  const far: number = Math.max(
    ...(["left", "right"] as const).map((side: AutoMovieHumanSide): number =>
      Math.hypot(
        faced[AutoMovieEngineBoneIndex[wrists[side]]]!.worldPosition.x -
          hips0.x,
        faced[AutoMovieEngineBoneIndex[wrists[side]]]!.worldPosition.z -
          hips0.z,
      ),
    ),
  );
  if (far > reach)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "partner",
      value: partner,
      feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
      reason: `the victim's wrists are ${far.toFixed(2)} m from the rescuer, beyond the ${reach.toFixed(2)} m it reaches squatting`,
      fix: "stand the rescuer at the edge beside the victim's line",
    });

  // Each hand's grip on the victim's wrist it takes.
  function prepareGrip(
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieHumanLimbGoal {
    const wristIndex: number = AutoMovieEngineBoneIndex[wrists[side]];
    const elbowIndex: number =
      wrists[side] === "leftHand"
        ? AutoMovieEngineBoneIndex.leftLowerArm
        : AutoMovieEngineBoneIndex.rightLowerArm;
    const frame = humanHandPrepareOffset(body, side, "grip")();
    const align: ReturnType<typeof prepareHumanHandAlignment> =
      prepareHumanHandAlignment(frame);
    const bend: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.scale(left, side === "left" ? 0.25 : -0.25),
      y: -0.2,
    };
    return (
      posture: IAutoMovieMotionHumanPosture,
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieHumanLimbGoal => {
      const wrist: IAutoMovieVector3 = bones[wristIndex]!.worldPosition;
      const elbow: IAutoMovieVector3 = bones[elbowIndex]!.worldPosition;
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(wrist, elbow),
      );
      // The palm closes on the wrist from the rescuer's side of it.
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        wrist,
        posture.root,
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          toward,
          AutoMovieEngineVector3.scale(
            axis,
            AutoMovieEngineVector3.dot(toward, axis),
          ),
        ),
      );
      const rotation: IAutoMovieQuaternion = align({
        normal,
        forward: axis,
      });
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        wrist,
        AutoMovieEngineQuaternion.rotateVector(rotation, frame.point),
      );
      return {
        point,
        rotation,
        contact: frame.point,
        bend: AutoMovieEngineVector3.add(point, bend),
      };
    };
  }
  const grips: Readonly<
    Record<AutoMovieHumanSide, ReturnType<typeof prepareGrip>>
  > = {
    left: prepareGrip("left"),
    right: prepareGrip("right"),
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Foot`,
        kind: "plant",
        start: 0,
        end: 1,
        support: deck?.support ?? { kind: "prop", subject: edge.id },
      }),
    ),
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Hand`,
        kind: "grip",
        start: FACE,
        end: RELEASE,
        support: { kind: "person", subject: partner, bone: wrists[side] },
      }),
    ),
  ];
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const leftGoal = prepareHumanLegGoal(body, "left");
  const rightGoal = prepareHumanLegGoal(body, "right");
  const back: number = BACK * size;
  const squatDepth: number = SQUAT * size;
  const plan: IAutoMovieMotionHumanActionPlan = {
    end: DURATION,
    contacts,
    events: [
      { name: "grip", time: FACE * DURATION },
      { name: "lifted", time: LIFT * DURATION },
      { name: "released", time: RELEASE * DURATION },
      { name: "standing", time: DURATION },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const u: number = Math.max(0, Math.min(1, t / DURATION));
      const shaped: IAutoMovieMotionHumanPosture =
        u < FACE
          ? down(u / FACE)
          : u < LIFT
            ? rise((u - FACE) / (LIFT - FACE))
            : settle((u - LIFT) / (1 - LIFT));
      // The hips sink and draw back into the squat and come up and over
      // the planted feet as the legs straighten.
      const depth: number =
        u < FACE
          ? share(u / FACE)
          : u < LIFT
            ? 1 - 0.7 * share((u - FACE) / (LIFT - FACE))
            : 0.3 * (1 - share((u - LIFT) / (1 - LIFT)));
      const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(
          hips0,
          AutoMovieEngineVector3.scale(forward, back * depth),
        ),
        { x: 0, y: -squatDepth * depth, z: 0 },
      );
      const placed: IAutoMovieMotionHumanPosture = aquaticPostureTranslate(
        shaped,
        AutoMovieEngineVector3.add(
          shaped.root,
          AutoMovieEngineVector3.subtract(
            target,
            hipsAt(shaped)[AutoMovieEngineBoneIndex.hips]!.worldPosition,
          ),
        ),
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...placed.limbs,
      };
      limbs.leftLeg = leftGoal(placed, entry.feet.left, true);
      limbs.rightLeg = rightGoal(placed, entry.feet.right, true);
      if (u <= (RELEASE + 1) / 2) {
        const bones: IAutoMovieResolvedBones = victimAt(start + t);
        limbs.leftArm = grips.left(placed, bones);
        limbs.rightArm = grips.right(placed, bones);
      }
      return { ...placed, limbs };
    },
  };

  // Both hands reach from the entered arms onto the wrists as one trajectory,
  // hold them through the lift and return to the standing key's arms.
  const restOf: ReturnType<typeof aquaticPosturePrepareRest> =
    aquaticPosturePrepareRest(body, entry.posture);
  return trajectoryArmGoal({
    context,
    plan,
    side: "left",
    rest: restOf("left"),
    with: [
      {
        side: "right",
        rest: restOf("right"),
      },
    ],
    span: {
      start: 0,
      ready: FACE * DURATION,
      relax: RELEASE * DURATION,
      end: ((RELEASE + 1) / 2) * DURATION,
    },
  });
}
