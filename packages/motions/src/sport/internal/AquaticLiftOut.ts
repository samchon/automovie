import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkRegion } from "../../internal/trunk-pose/prepareHumanTrunkRegion";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import { trajectoryArmGoal } from "../../internal/arm-placement/trajectoryArmGoal";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IHumanMaterialContactFace } from "../../internal/material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../internal/material-contact/geometry/IHumanMaterialContactSite";
import { humanFrameForward } from "../../internal/floor-support/crawl/humanFrameForward";
import { prepareHumanFootSole } from "../../internal/foot-support/prepareHumanFootSole";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import {
  prepareHumanHandAlignment,
} from "../../internal/hand-kinematics/prepareHumanHandAlignment";
import { AquaticEdge } from "./AquaticEdge";
import { AquaticPosture } from "./AquaticPosture";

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
export namespace AquaticLiftOut {
  /*
   * The victim: faces the wall, is raised by its wrists and lies over the edge.
   */
  export function lifted(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry } = context;
    const edge: AquaticEdge.IEdge = deckOf(context, water);
    // The victim faces the wall, back along `out`.
    const turn: number = wrap(
      (Math.atan2(-edge.out.x, -edge.out.z) * 180) / Math.PI -
        entry.posture.yaw,
    );
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(entry.posture);
    const exercise = prepareExerciseKeyFrom(body);
    function shape(
      trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
      limb: IAutoMovieMotionHumanExerciseKey.ILimb,
    ): IAutoMovieMotionHumanPosture {
      return keyed(exercise({ ...trunk, yaw: turn }, limb));
    }
    const hang: IAutoMovieMotionHumanPosture = shape(
      {},
      { shoulder: 165, raise: 12, elbow: 10, hip: 5, knee: 10, ankle: -20 },
    );
    const over: IAutoMovieMotionHumanPosture = shape(
      { pitch: 80, neck: -25 },
      { shoulder: 165, raise: 12, elbow: 15, hip: 80, knee: 10, ankle: -20 },
    );
    const lying: IAutoMovieMotionHumanPosture = shape(
      { pitch: 88, neck: -20 },
      { shoulder: 170, raise: 15, elbow: 20, hip: 25, knee: 10, ankle: -30 },
    );
    const face: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      entry.posture,
      hang,
    );
    const fold: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      hang,
      over,
    );
    const lie: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      over,
      lying,
    );
    const hipsAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, ["hips"]);
    function hipsOf(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
      return hipsAt(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    }
    // The hips' path: hanging at the wall, raised to just above the deck,
    // over the lip as the trunk folds, resting on it.
    const deckPoint = AquaticEdge.prepareAt(edge);
    const path: readonly IAutoMovieVector3[] = [
      hipsOf(entry.posture),
      deckPoint(WALL, 0, water - HANG - edge.lip.y),
      deckPoint(WALL, 0, 0.1),
      deckPoint(0.15, 0, 0.12),
      deckPoint(0.12, 0, 0.11),
    ];
    const marks: readonly number[] = [0, FACE, LIFT, OVER, 1];
    const segmentAt = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      marks.length,
      (i) => marks[i]!,
    );
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const segments = path.slice(0, -1).map((from, i) => {
      const at = AutoMovieEngineVector3.prepareLerp(from, path[i + 1]!);
      const start: number = marks[i]!;
      const span: number = marks[i + 1]! - start;
      return (u: number): IAutoMovieVector3 =>
        at(share(Math.min(1, (u - start) / span)));
    });
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: DURATION,
      contacts: [],
      events: [
        { name: "facing", time: FACE * DURATION },
        { name: "lifted", time: LIFT * DURATION },
        { name: "over", time: OVER * DURATION },
        { name: "lying", time: DURATION },
      ],
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const u: number = Math.max(0, Math.min(1, t / DURATION));
        const shaped: IAutoMovieMotionHumanPosture =
          u < FACE
            ? face(u / FACE)
            : u < LIFT
              ? hang
              : u < OVER
                ? fold((u - LIFT) / (OVER - LIFT))
                : lie((u - OVER) / (1 - OVER));
        // The path's leg under way: the last one once the lift-out is done.
        const next: number = segmentAt(u);
        const leg: number =
          next < 1 || next >= marks.length ? marks.length - 2 : next - 1;
        const target: IAutoMovieVector3 = segments[leg]!(u);
        return AquaticPosture.translate(
          shaped,
          AutoMovieEngineVector3.add(
            shaped.root,
            AutoMovieEngineVector3.subtract(target, hipsOf(shaped)),
          ),
        );
      },
    };
    const deck: IHumanMaterialContactSite | undefined = AquaticEdge.deck(
      context,
      edge,
    );
    if (deck !== undefined)
      AquaticEdge.admit(
        edge,
        deck.at(context.offset + DURATION),
        [
          prepareHumanTrunkRegion({
            body,
            region: "sternum",
          })(plan.posture(DURATION)).point,
        ],
        "victim's chest",
      );
    return plan;
  }

  /*
   * The rescuer: squats on the deck, grips the wrists, straightens to lift and
   * lets go.
   */
  export function rescuer(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry, offset: start } = context;
    const edge: AquaticEdge.IEdge = deckOf(context, water);
    const deck: IHumanMaterialContactSite | undefined = AquaticEdge.deck(
      context,
      edge,
    );
    if (deck !== undefined) {
      const at: IHumanMaterialContactFace = deck.at(start);
      for (const side of HumanHand.SIDES)
        AquaticEdge.admit(
          edge,
          at,
          prepareHumanFootSole(body, side)(entry.feet[side]),
          `${side} sole`,
        );
    }
    const partner: string = partnerOf(context);
    const victim: IAutoMovieMotionHumanPerformerReader =
      context.performer(partner);
    const size: number = body.measure.stature;
    const forward: IAutoMovieVector3 = humanFrameForward(entry.posture.yaw);
    const left: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.posture.yaw,
    })({ x: 1, y: 0, z: 0 });
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(entry.posture);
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
    const down: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      entry.posture,
      squat,
    );
    const rise: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      squat,
      pull,
    );
    const settle: ReturnType<typeof AquaticPosture.blend> =
      AquaticPosture.blend(body, pull, stand);
    const hipsAt: ReturnType<typeof AquaticPosture.markers> =
      AquaticPosture.markers(body, ["hips"]);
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
      const frame = HumanHand.prepareOffset(body, side, "grip")();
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
        const placed: IAutoMovieMotionHumanPosture = AquaticPosture.translate(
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
    const restOf: ReturnType<typeof AquaticPosture.prepareRest> =
      AquaticPosture.prepareRest(body, entry.posture);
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

  /*
   * The named edge, or a refusal when its deck is too high to lift onto.
   */
  function deckOf(
    context: AquaticPosture.Context,
    water: number,
  ): AquaticEdge.IEdge {
    const edge: AquaticEdge.IEdge = AquaticEdge(context);
    const freeboard: number = edge.lip.y - water;
    if (freeboard > FREEBOARD)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "support",
        value: freeboard,
        feasible: { kind: "range", minimum: 0, maximum: FREEBOARD, unit: "m" },
        reason: `the deck is ${freeboard.toFixed(2)} m above the water, too high to lift a victim onto`,
        fix: "lift out at a lower edge, or use a ladder or a backboard",
      });
    return edge;
  }

  /*
   * The named partner's subject id, or a refusal.
   */
  function partnerOf(context: AquaticPosture.Context): string {
    const partner: string | undefined = context.params.partner;
    if (partner === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: null,
        reason:
          "a lift-out joins a rescuer on the deck and a victim in the water",
        fix: "name the victim in partner",
      });
    return partner;
  }

  /*
   * An angle wrapped to (-180, 180] degrees.
   */
  function wrap(degrees: number): number {
    return degrees - 360 * Math.ceil((degrees - 180) / 360);
  }
}

/*
 * Seconds of the whole lift-out, shared by the rescuer and the victim:
 * provisional.
 */
const DURATION: number = 5;
/*
 * Shares of the phases: the victim faces the wall with its arms up and the
 * rescuer takes its wrists, the hips rise to the deck, the trunk folds over
 * onto it, the victim lies.
 */
const FACE: number = 0.2;
const LIFT: number = 0.55;

const OVER: number = 0.75;

/*
 * The share by which the rescuer has let go and stands.
 */
const RELEASE: number = 0.65;

/*
 * The highest deck above the water a rescuer lifts a victim onto, metres:
 * provisional, about a standing rescuer's knee.
 */
const FREEBOARD: number = 0.6;

/*
 * The victim's hips out from the wall as it hangs and rises, metres:
 * provisional, the chest clear of the wall.
 */
const WALL: number = 0.25;

/*
 * The hanging victim's hips below the surface, metres: provisional, the chest
 * at the surface.
 */
const HANG: number = 0.3;
/*
 * How far the rescuer's hips sink at the deepest squat and draw back, over
 * stature: provisional.
 */
const SQUAT: number = 0.22;

const BACK: number = 0.06;

/*
 * The victim's hand bone each rescuer hand grips at the wrist.
 */
type Wrists = Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidBone>>;
