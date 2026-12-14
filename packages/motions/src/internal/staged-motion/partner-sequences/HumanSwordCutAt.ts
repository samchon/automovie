import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanSword,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareFrame } from "../../hand-placement/human-hand/prepareFrame";
import { prepareHumanLimbReference } from "../../mobility-aids/crutches/prepareHumanLimbReference";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareTurnedHandFrame } from "../../rider-placement/riding/prepareTurnedHandFrame";
import { planTracedStrikingBlade } from "../../striking-blade/planTracedStrikingBlade";
import { prepareStrikingBladeShoulder } from "../../striking-blade/prepareStrikingBladeShoulder";
import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import { prepareReachableStrikingRoll } from "../../striking-held/prepareReachableStrikingRoll";
import { prepareStrikingHeldDeviation } from "../../striking-held/prepareStrikingHeldDeviation";
import { prepareStrikingHeldGoal } from "../../striking-held/prepareStrikingHeldGoal";
import { prepareStrikingReachMiss } from "../../striking-held/prepareStrikingReachMiss";
import { readStrikingHeldInterrupts } from "../../striking-held/readStrikingHeldInterrupts";
import { prepareStrikingAdvanceStance } from "../../striking-travel/prepareStrikingAdvanceStance";
import { readStrikingAdvanceTravel } from "../../striking-travel/readStrikingAdvanceTravel";
import { prepareResolveHumanTrunk } from "../../trunk-pose/prepareResolveHumanTrunk";
import type { IStagedBladeLaw } from "../../weapon/IStagedBladeLaw";
import { HUMAN_SWORD_CONE } from "./HUMAN_SWORD_CONE";
import { HUMAN_SWORD_FIX } from "./HUMAN_SWORD_FIX";
import { HUMAN_SWORD_LANDS } from "./HUMAN_SWORD_LANDS";
import { HUMAN_SWORD_LINES } from "./HUMAN_SWORD_LINES";
import { HUMAN_SWORD_SWING } from "./HUMAN_SWORD_SWING";
import { HumanSwordFollow } from "./HumanSwordFollow";
import type { IHumanSwordFollowFollower } from "./IHumanSwordFollowFollower";
import { humanSwordAim } from "./humanSwordAim";
import { humanSwordHeld } from "./humanSwordHeld";
import { humanSwordLandingFrame } from "./humanSwordLandingFrame";
import { humanSwordSetup } from "./humanSwordSetup";
import { humanSwordStopped } from "./humanSwordStopped";
import { humanSwordTimingSetting } from "./humanSwordTimingSetting";
import { humanSwordTimingTimed } from "./humanSwordTimingTimed";
import { humanSwordTimingTravel } from "./humanSwordTimingTravel";
import { humanSwordWeak } from "./humanSwordWeak";
import { isTakenSwordAttack } from "./isTakenSwordAttack";

/**
 * Cut along one of the eight lines at a given speed of the striking part: the
 * landing part passes through the target at the decisive instant (`stroke`),
 * edge leading, at that speed. A target beyond the arm with the chosen advance
 * is refused on `target`. The arm is laid from its entry hold through the cut
 * as one admitted trajectory, and the cut admits its blade leaned about the travel
 * through the target as far as `HumanSword.CONE` keeps it: the arm planner
 * chooses the lean (`IAutoMovieMotionHumanStrikingBlade.IFamily`), and where
 * none is admitted, the chosen landing's refusal stands.
 * Parameter speed: The striking part's peak speed at contact, metres a second, at
 * novice and at elite skill, read on the performer's `speed` skill:
 * `SPEED.cut` for a blade, or a row's own measured band for an implement.
 * Returns: The cut's law, named `swordCut` at every speed, so a row of it is of
 * the cut's family.
 */
export function HumanSwordCutAt(
  speed: readonly [number, number],
): IStagedBladeLaw<IAutoMovieMotionHumanSword.ICut> {
  return {
    name: "swordCut",
    interrupts: readStrikingHeldInterrupts("strokeEnd"),
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.ICut>,
    ): ReturnType<typeof humanSwordSetup> => humanSwordSetup(context, (
      s: IAutoMovieMotionHumanSword.ISetup,
    ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> => {
      // What lands is the held thing's own striking part: `LANDS.cut` along
      // its edge from the hand's end, or its working point when it declares
      // no edge.
      const back: number =
        s.tool.span === null
          ? 0
          : s.tool.span[1] -
            HUMAN_SWORD_LANDS.cut * (s.tool.span[1] - s.tool.span[0]);
      const measured: ReturnType<typeof humanSwordAim> = humanSwordAim(
        context,
        s,
        back,
      );
      if (!measured.success) return measured;
      let a: IAutoMovieMotionHumanSword.IAim = measured.value;
      const [out, up]: readonly [number, number] =
        HUMAN_SWORD_LINES[context.params.from ?? "above"];
      const origin: IAutoMovieVector3 = s.world({ out, up, forward: 0 }, a.yaw);
      const travel: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
        origin,
        -1,
      );

      // The contact pose: the landing part on the target, the edge leading
      // along the travel, the blade's lean and turn as the arm holds them.
      const checkReach: ReturnType<typeof prepareReachableStrikingRoll> =
        prepareReachableStrikingRoll(context, s.tool, back, HUMAN_SWORD_FIX);
      const fitLanding = (
        aim: IAutoMovieMotionHumanSword.IAim,
      ): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
        humanSwordLandingFrame(context, {
          tool: s.tool,
          back,
          target: aim.target,
          reach: aim.reach,
          travel,
          cone: HUMAN_SWORD_CONE,
          posture: aim.posture,
        });
      let chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame = fitLanding(a);
      let checked: ReturnType<ReturnType<typeof prepareReachableStrikingRoll>> | undefined =
        context.params.target === undefined
          ? undefined
          : checkReach(chosen, a.posture, context.offset);
      // When `humanSwordAim` bisected a step/lunge to straight-blade reach but
      // the chosen blade lean pushed the wrist slightly past straight-arm
      // reach, use the remaining authored advance travel up to its full length.
      if (checked?.success === false && a.advance !== "none") {
        const full: number = readStrikingAdvanceTravel(context, a.advance);
        if (a.travel < full - 1e-4) {
          const fullReach: IAutoMovieVector3 = prepareStrikingBladeShoulder(
            context,
            s.tool.side,
            a.advance,
            a.line,
            full,
          );
          const fullPosture: IAutoMovieMotionHumanPosture =
            prepareStrikingAdvanceStance(context, s.tool.side, a.line)(
              full,
              null,
            );
          const fuller: IAutoMovieMotionHumanSword.IAim = {
            ...a,
            travel: full,
            reach: fullReach,
            posture: fullPosture,
          };
          const fullerChosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
            fitLanding(fuller);
          const fullerChecked: ReturnType<
            ReturnType<typeof prepareReachableStrikingRoll>
          > = checkReach(fullerChosen, fuller.posture, context.offset);
          if (fullerChecked.success) {
            a = fuller;
            chosen = fullerChosen;
            checked = fullerChecked;
          }
        }
      }
      if (checked?.success === false) return withContactWarnings(checked, measured);
      // The cut states its edge, so only the blade's lean about its travel
      // through the target is free, inside the cone (`leanReach`). The arm
      // is laid from its entry hold through the cut as one admitted trajectory
      // (`planTracedStrikingBlade`), and the arm planner chooses the lean, the
      // chosen landing's own preferred (the stroke's `family`); where no lean
      // is admitted, the chosen landing's refusal stands, the cut's own.
      const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(travel);
      const asked: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(a.target, a.reach),
      );
      const turned: ReturnType<typeof prepareTurnedHandFrame> =
        prepareTurnedHandFrame(a.target, along);
      const leans: number = prepareLeanReach(
        along,
        asked,
        HUMAN_SWORD_CONE,
      )(AutoMovieCoreQuaternion.rotateVector(chosen.rotation, s.tool.axis));
      // The chamber: the upper arm along the line of attack and the forearm
      // square to it, raised toward where the cut comes from. Untargeted
      // vertical lines (`out === 0`, no partner target) clear the hip/thigh on
      // the sword-hand side at both ends without pulling parried partner cuts
      // sideways out of the defender's parry reach.
      const verticalOutward: IAutoMovieVector3 =
        out === 0 && context.params.target === undefined
          ? s.world(
              { out: 0.7 * context.body.measure.forearm, up: 0, forward: 0 },
              a.yaw,
            )
          : { x: 0, y: 0, z: 0 };
      // Untargeted cross-body endpoints (`origin` with `out < 0` or `travel`
      // with `out > 0`) pass in front of the chest instead of cutting through
      // the trunk collider, and untargeted downward endpoints (`up > 0`) clear
      // the hip/thigh/scabbard cleanly.
      const untargeted: boolean = context.params.target === undefined;
      const chamberCrossClear: IAutoMovieVector3 =
        untargeted && out < 0
          ? s.world(
              {
                out: 0,
                up: 0,
                forward: 0.35 * context.body.measure.forearm,
              },
              a.yaw,
            )
          : { x: 0, y: 0, z: 0 };
      const chamber: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        s.shoulder,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.add(
            AutoMovieCoreVector3.scale(a.line, context.body.measure.upperArm),
            AutoMovieCoreVector3.scale(origin, context.body.measure.forearm),
          ),
          AutoMovieCoreVector3.add(verticalOutward, chamberCrossClear),
        ),
      );
      const followCrossClear: IAutoMovieVector3 =
        untargeted && out > 0
          ? s.world(
              {
                out: 0,
                up: 0,
                forward: 0.35 * context.body.measure.forearm,
              },
              a.yaw,
            )
          : { x: 0, y: 0, z: 0 };
      const lowFollowClear: IAutoMovieVector3 =
        untargeted && up > 0
          ? s.world(
              { out: 0, up: 0, forward: 0.25 * context.body.measure.forearm },
              a.yaw,
            )
          : { x: 0, y: 0, z: 0 };
      const followReach: number =
        untargeted && up > 0
          ? 0.75 * context.body.measure.forearm
          : context.body.measure.forearm;
      const followThrough: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        a.reach,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.add(
            AutoMovieCoreVector3.scale(a.line, context.body.measure.upperArm),
            AutoMovieCoreVector3.scale(travel, followReach),
          ),
          AutoMovieCoreVector3.add(
            verticalOutward,
            AutoMovieCoreVector3.add(followCrossClear, lowFollowClear),
          ),
        ),
      );
      const advanceShift: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        a.reach,
        s.shoulder,
      );
      const left: boolean = s.tool.side === "left";
      const upperArmIndex: number = left
        ? AutoMovieCoreBoneIndex.leftUpperArm
        : AutoMovieCoreBoneIndex.rightUpperArm;
      const lowerArmIndex: number = left
        ? AutoMovieCoreBoneIndex.leftLowerArm
        : AutoMovieCoreBoneIndex.rightLowerArm;
      const handBoneIndex: number = left
        ? AutoMovieCoreBoneIndex.leftHand
        : AutoMovieCoreBoneIndex.rightHand;
      const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
        prepareResolveHumanPosture(context.body);
      const handAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
        context.body,
        [left ? "leftHand" : "rightHand"],
      );
      const elbowAt: ReturnType<typeof preparePoseBones> = preparePoseBones(
        context.body,
        [left ? "leftLowerArm" : "rightLowerArm"],
      );
      const trunkAt: ReturnType<typeof prepareResolveHumanTrunk> =
        prepareResolveHumanTrunk(context.body, [
          "chest",
          left ? "leftUpperArm" : "rightUpperArm",
        ]);
      const gripAt: ReturnType<typeof prepareFrame> = prepareFrame(
        context.body,
        s.tool.side,
        "grip",
      );
      const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
        AutoMovieMotionHumanBend.prepareHang(context.body, s.tool.side);
      const referenceAt: ReturnType<typeof prepareHumanLimbReference> =
        prepareHumanLimbReference(left ? "leftArm" : "rightArm");
      const goalOf: ReturnType<typeof prepareStrikingHeldGoal> =
        prepareStrikingHeldGoal(context, s.tool, back);
      const strayed: ReturnType<typeof prepareStrikingHeldDeviation> =
        prepareStrikingHeldDeviation(s.tool, back);
      const plainMiss: ReturnType<typeof prepareStrikingReachMiss> =
        prepareStrikingReachMiss(context, s.tool, back);
      const noBend: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      return withContactWarnings(lay(chosen), measured, checked);

      // The cut's path from the chamber through a landing: the blade turned
      // back `SWING` about the cut's own axis at the chamber, and past the
      // target onto the travel side, keeping each endpoint inside what the
      // wrist physically holds on the stroke's anchored elbow branch.
      function aboutOf(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): IAutoMovieVector3 {
        return AutoMovieCoreVector3.normalize(
          AutoMovieCoreVector3.cross(
            AutoMovieCoreQuaternion.rotateVector(
              landed.rotation,
              s.tool.axis,
            ),
            travel,
          ),
        );
      }
      function prepareAnchorMiss(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): (
        frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        posture: IAutoMovieMotionHumanPosture,
      ) => number {
        const g0: IAutoMovieHumanLimbGoal = goalOf(landed, noBend);
        const p0: IAutoMoviePose = resolveAt({
          ...a.posture,
          limbs: {
            ...(a.posture.limbs.leftLeg === undefined
              ? {}
              : { leftLeg: a.posture.limbs.leftLeg }),
            ...(a.posture.limbs.rightLeg === undefined
              ? {}
              : { rightLeg: a.posture.limbs.rightLeg }),
            ...(left
              ? { leftArm: { ...g0, bend: hang(a.posture) } }
              : { rightArm: { ...g0, bend: hang(a.posture) } }),
          },
        }).pose;
        const elbow: IAutoMovieVector3 =
          elbowAt(p0)[lowerArmIndex]!.worldPosition;
        const trunk: IAutoMovieResolvedBones = trunkAt(a.posture);
        const hint: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(
            trunk[AutoMovieCoreBoneIndex.chest]!.worldRotation,
          ),
          AutoMovieCoreVector3.subtract(
            elbow,
            trunk[upperArmIndex]!.worldPosition,
          ),
        );
        const reference: IAutoMovieHumanLimbGoal["reference"] = {
          ...referenceAt(p0),
          weight: 1,
        };
        return (
          frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
          posture: IAutoMovieMotionHumanPosture,
        ): number => {
          const bones: IAutoMovieResolvedBones = trunkAt(posture);
          const bend: IAutoMovieVector3 = AutoMovieCoreVector3.add(
            bones[upperArmIndex]!.worldPosition,
            AutoMovieCoreQuaternion.rotateVector(
              bones[AutoMovieCoreBoneIndex.chest]!.worldRotation,
              hint,
            ),
          );
          const goal: IAutoMovieHumanLimbGoal = {
            ...goalOf(frame, noBend),
            bend,
            reference,
          };
          const posed: IAutoMoviePose = resolveAt({
            ...posture,
            limbs: {
              ...(posture.limbs.leftLeg === undefined
                ? {}
                : { leftLeg: posture.limbs.leftLeg }),
              ...(posture.limbs.rightLeg === undefined
                ? {}
                : { rightLeg: posture.limbs.rightLeg }),
              ...(left ? { leftArm: goal } : { rightArm: goal }),
            },
          }).pose;
          const handBones: IAutoMovieResolvedBones = handAt(posed);
          const fitted: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
            point: gripAt(handBones).point,
            rotation: handBones[handBoneIndex]!.worldRotation,
          };
          return strayed(fitted, frame);
        };
      }
      function admitEndpoint(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        swing: (degrees: number) => IAutoMovieQuaternion,
        targetPoint: IAutoMovieVector3,
        fallbackPoint: IAutoMovieVector3,
        posture: typeof a.posture,
        sign: -1 | 1,
        measureMiss: (
          frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
          p: IAutoMovieMotionHumanPosture,
        ) => number,
        vertical: boolean,
      ): IAutoMovieQuaternion {
        const chord: (u: number) => IAutoMovieVector3 =
          AutoMovieCoreVector3.prepareLerp(fallbackPoint, targetPoint);
        const holdsPath = (
          rotation: IAutoMovieQuaternion,
          bound: number,
        ): boolean => {
          if (measureMiss({ point: targetPoint, rotation }, posture) > bound)
            return false;
          const turn: (u: number) => IAutoMovieQuaternion =
            AutoMovieCoreQuaternion.prepareSlerp(landed.rotation, rotation);
          for (const u of [0.5, 0.75, 0.25])
            if (
              measureMiss({ point: chord(u), rotation: turn(u) }, posture) > bound
            )
              return false;
          return true;
        };
        const atAngle = (angle: number): IAutoMovieQuaternion =>
          angle === 0
            ? landed.rotation
            : AutoMovieCoreQuaternion.multiply(
                swing(sign * angle),
                landed.rotation,
              );
        const primaryBound: number = vertical
          ? STRIKING_ROLL_LIMITS.MISS / 2
          : STRIKING_ROLL_LIMITS.MISS;
        const direct: IAutoMovieQuaternion = atAngle(HUMAN_SWORD_SWING);
        if (holdsPath(direct, primaryBound)) return direct;
        if (!vertical && holdsPath(landed.rotation, primaryBound)) {
          let lo: number = 0;
          let hi: number = HUMAN_SWORD_SWING;
          for (let i: number = 0; i < 6; i++) {
            const mid: number = (lo + hi) / 2;
            if (holdsPath(atAngle(mid), primaryBound)) lo = mid;
            else hi = mid;
          }
          return atAngle(lo);
        }
        if (vertical) {
          for (const deg of [90, 70, 50, 35, 20, 10, 0]) {
            const candidate: IAutoMovieQuaternion = atAngle(deg);
            if (holdsPath(candidate, primaryBound)) return candidate;
          }
        }
        // When pure in-plane swing exceeds wrist radial/ulnar deviation, roll
        // the hand about the swung blade axis so wrist flexion/extension carries
        // the blade cleanly (dart-thrower plane).
        for (const deg of [HUMAN_SWORD_SWING, 75, 45, 20, 0]) {
          const swung: IAutoMovieQuaternion = atAngle(deg);
          const axis: IAutoMovieVector3 =
            AutoMovieCoreQuaternion.rotateVector(swung, s.tool.axis);
          const rollAbout: (degrees: number) => IAutoMovieQuaternion =
            AutoMovieCoreQuaternion.prepareAxisAngle(axis);
          for (const roll of [30, -30, 60, -60, 90, -90, 120, -120]) {
            const candidate: IAutoMovieQuaternion =
              AutoMovieCoreQuaternion.multiply(rollAbout(roll), swung);
            if (holdsPath(candidate, primaryBound)) return candidate;
          }
        }
        return landed.rotation;
      }
      function buildPath(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
        about: IAutoMovieVector3 = aboutOf(landed),
        admitted?: {
          backRotation: IAutoMovieQuaternion;
          followRotation: IAutoMovieQuaternion;
        },
      ): {
        path: (ratio: number) => IAutoMovieMotionHumanStrikingHeld.IHandFrame;
        backRotation: IAutoMovieQuaternion;
        followRotation: IAutoMovieQuaternion;
      } {
        const swing: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.prepareAxisAngle(about);
        const untargeted: boolean = context.params.target === undefined;
        const vertical: boolean = out === 0 && untargeted;
        const measureMiss: (
          frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
          posture: IAutoMovieMotionHumanPosture,
        ) => number =
          admitted !== undefined
            ? plainMiss
            : untargeted
              ? prepareAnchorMiss(landed)
              : plainMiss;
        const backRotation: IAutoMovieQuaternion =
          admitted !== undefined
            ? admitted.backRotation
            : admitEndpoint(
                landed,
                swing,
                chamber,
                AutoMovieCoreVector3.subtract(landed.point, advanceShift),
                context.entry.posture,
                -1,
                measureMiss,
                vertical,
              );
        const followRotation: IAutoMovieQuaternion =
          admitted !== undefined
            ? admitted.followRotation
            : admitEndpoint(
                landed,
                swing,
                followThrough,
                landed.point,
                a.posture,
                1,
                measureMiss,
                vertical,
              );
        const approach: (ratio: number) => IAutoMovieVector3 =
          AutoMovieCoreVector3.prepareLerp(chamber, landed.point);
        const follow: (ratio: number) => IAutoMovieVector3 =
          AutoMovieCoreVector3.prepareLerp(landed.point, followThrough);
        const approachTurn: (ratio: number) => IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.prepareSlerp(backRotation, landed.rotation);
        const followTurn: (ratio: number) => IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.prepareSlerp(
            landed.rotation,
            followRotation,
          );
        return {
          backRotation,
          followRotation,
          path: (
            ratio: number,
          ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => ({
            rotation:
              ratio <= 1 ? approachTurn(ratio) : followTurn(ratio - 1),
            point: ratio <= 1 ? approach(ratio) : follow(ratio - 1),
          }),
        };
      }

      // The cut laid from a landing: its path, timing and traced plan; the
      // leaned paths keep its timing.
      function lay(
        landed: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
      ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
        const about: IAutoMovieVector3 = aboutOf(landed);
        const built: ReturnType<typeof buildPath> = buildPath(landed, about);
        const { path }: ReturnType<typeof buildPath> = built;
        const entered: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
          humanSwordHeld(context, s.tool.side);
        // The arm sets from its entry hold to the chamber over its own
        // travel there, the hand's or the elbow's
        // (`HumanSwordTiming.setting`).
        const armTravel: number = humanSwordTimingSetting(
          context,
          s.tool,
          entered,
          path(0),
          landed,
          a.posture,
        );
        const stop: number = humanSwordStopped(
          context,
          humanSwordWeak(s.tool, path(0)),
          humanSwordWeak(s.tool, landed),
          a.target,
          a.line,
        );
        const feinting: boolean = context.params.feint !== undefined;
        // The landing part passes the target at the speed: its velocity per
        // unit of progress at contact, the hand's chord plus the turn's
        // `SWING` (radians) about `about` of the arm from the grip to the
        // landing part, is the length the unit is timed on. A feint shows
        // only its `stop` share of the cut and withdraws without follow-through.
        const arm: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          landed.rotation,
          AutoMovieCoreVector3.subtract(
            s.tool.tip,
            AutoMovieCoreVector3.scale(s.tool.axis, back),
          ),
        );
        const strokeLength: number = AutoMovieCoreVector3.length(
          AutoMovieCoreVector3.add(
            AutoMovieCoreVector3.subtract(landed.point, chamber),
            AutoMovieCoreVector3.scale(
              AutoMovieCoreVector3.cross(about, arm),
              (HUMAN_SWORD_SWING * Math.PI) / 180,
            ),
          ),
        );
        const stay: boolean = isTakenSwordAttack(context.params);
        const soloArc: boolean = untargeted && !feinting && stop === 1 &&
          s.support === null && !stay;
        const timed: ReturnType<typeof humanSwordTimingTimed> = humanSwordTimingTimed(
          context,
          feinting ? strokeLength * stop : strokeLength,
          s.skill(speed),
          feinting ? 0 : 1,
          0,
          armTravel,
          stay
            ? 0
            : soloArc
              ? humanSwordTimingTravel(s.tool, path(2), landed) +
                humanSwordTimingTravel(s.tool, landed, path(0))
              : humanSwordTimingTravel(s.tool, path(feinting ? stop : 2), entered),
        );
        if (!timed.success) return timed;
        const clock: IAutoMovieMotionClock = timed.value;

        // The landing follows a target that moves after the start.
        const followed: ReturnType<typeof HumanSwordFollow> = HumanSwordFollow(
          context,
          a.target,
          clock.time("stroke"),
        );
        if (!followed.success) return withContactWarnings(followed, timed);
        const follow: IHumanSwordFollowFollower = followed.value;
        const leanSpin: (degrees: number) => IAutoMovieQuaternion =
          AutoMovieCoreQuaternion.prepareAxisAngle(along);
        const planned: ReturnType<typeof planTracedStrikingBlade> = planTracedStrikingBlade(
          context,
          {
            tool: s.tool,
            clock,
            path,
            // The blade leaned about the travel through the target, either
            // way as far as the cone admits, resolved to the lean that moves
            // the hand, as far from the target as the tool holds it, the
            // model's millimetre (`HUMAN_ARM_TRAJECTORY_TOLERANCE`).
            ...(leans > 0
              ? {
                  family: {
                    key: `swordCut:${s.tool.side}`,
                    axes: [
                      {
                        from: 0,
                        to: leans,
                        resolution: Math.max(
                          5,
                          (HUMAN_ARM_TRAJECTORY_TOLERANCE /
                            1000 /
                            (s.tool.length - back)) *
                            (180 / Math.PI),
                        ),
                        unit: "deg",
                        symmetric: true as const,
                      },
                    ],
                    path: (values: readonly number[]) => {
                      const angle: number = values[0]!;
                      if (angle === 0) return path;
                      const spin: IAutoMovieQuaternion = leanSpin(angle);
                      return buildPath(turned(landed, angle), undefined, {
                        backRotation: AutoMovieCoreQuaternion.multiply(
                          spin,
                          built.backRotation,
                        ),
                        followRotation: AutoMovieCoreQuaternion.multiply(
                          spin,
                          built.followRotation,
                        ),
                      }).path;
                    },
                  },
                }
              : {}),
            back,
            follow: follow.at,
            support: s.support,
            advance: a.advance,
            travel: a.travel,
            line: a.line,
            stay,
            stop,
          },
          armTravel,
          soloArc,
        );
        return withContactWarnings(planned, timed, followed);
      }
    }),
  };
}

/**
 * How far a blade may lean either way about a cut's travel and keep its axis
 * within a cone of the asked direction, degrees: the nearer end of the leans
 * that keep it, 180 where every lean keeps it, 0 where the blade's own lean is
 * outside. Turned by 貫 about the unit travel `k` (Rodrigues), the blade's axis
 * `d` meets the asked direction `a` at a cosine `P cos 貫 + Q sin 貫 + C`, with
 * `P = a쨌d ??(k쨌d)(a쨌k)`, `Q = a쨌(k 횞 d)` and `C = (k쨌d)(a쨌k)`. So the leans
 * within the cone are one interval about the phase `? = atan2(Q, P)`, half
 * `acos((cos cone ??C) / ??P짼 + Q짼))` wide.
 * Parameter axis: The blade's unit axis at the landing, world.
 * Parameter travel: The cut's unit travel, world.
 * Parameter asked: The unit direction the cone is about, world.
 * Parameter cone: The cone's half angle, degrees.
 * Returns: Degrees, in [0, 180].
 */
function prepareLeanReach(
  travel: IAutoMovieVector3,
  asked: IAutoMovieVector3,
  cone: number,
): (axis: IAutoMovieVector3) => number {
  const ak: number = AutoMovieCoreVector3.dot(asked, travel);
  const bound: number = Math.cos((cone * Math.PI) / 180);
  return (axis: IAutoMovieVector3): number => {
    const kd: number = AutoMovieCoreVector3.dot(travel, axis);
    const p: number = AutoMovieCoreVector3.dot(asked, axis) - kd * ak;
    const q: number = AutoMovieCoreVector3.dot(
      asked,
      AutoMovieCoreVector3.cross(travel, axis),
    );
    const c: number = kd * ak;
    const amplitude: number = Math.hypot(p, q);
    // A blade along its travel turns into itself: every lean or none.
    if (amplitude === 0) return c >= bound ? 180 : 0;
    const ratio: number = (bound - c) / amplitude;
    if (ratio <= -1) return 180;
    if (ratio >= 1) return 0;
    const half: number = Math.acos(ratio);
    const phase: number = Math.atan2(q, p);
    const reach: number =
      (Math.min(phase + half, half - phase) * 180) / Math.PI;
    return Math.min(180, Math.max(0, reach));
  };
}
