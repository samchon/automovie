import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AquaticPosture } from "./AquaticPosture";
import { AquaticTeamBase } from "./AquaticTeamBase";
import { aquaticArtisticSchedule } from "./aquaticArtisticSchedule";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * An artistic figure with optional team support. Flat and vertical sculls
 * follow the form distinctions measured by Homma et al. (PMID 31718520). The
 * supported figure uses the separate support and featured roles of the World
 * Aquatics Artistic Swimming Manual, Group B. The timing and contact depths
 * here are authored for this film figure.
 * ://resources.fina.org/fina/document/2026/02/26/e04faca7-a6bd-4b2b-ba86-0354ee34dd82/AQUA-AS_MANUAL_February-2026.pdf
 * @see https://resources.fina.org/fina/document/2026/02/26/e04faca7-a6bd-4b2b-ba86-0354ee34dd82/AQUA-AS_MANUAL_February-2026.pdf
 */
export namespace AquaticTeam {
  /*
   * Prepare a flat layout, sculling rise, figure and recovery.
   * Parameter context: The performer, role, beat and the named swimmers.
   * Parameter water: The shared world water height in metres.
   * Returns: The plan with named support and release events for assisted roles.
   * For absent or repeated bases, or when a named
   * support is not an upward submerged palm during the bearing interval.
   */
  export function artistic(
    context: AquaticPosture.Context,
    water: number,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry, params } = context;
    const schedule: aquaticArtisticSchedule.ISchedule = aquaticArtisticSchedule(
      context.subject,
      params,
    );
    const duration: number = aquaticArtisticSchedule.DURATION;
    const lifted: boolean = params.role === "flyer";
    const bases: readonly [string, string] | undefined = schedule.bases;
    const base: boolean = params.role === "base";
    const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
      AquaticPosture.prepareKey(entry.posture);
    const measured: IAutoMovieMotionHumanPosture = keyed(
      ExerciseKey.from(
        body,
        { pitch: -90 },
        { shoulder: 6, raise: 19, elbow: 32, hip: 6, knee: 10, ankle: -24 },
      ),
    );
    const laid: IAutoMovieMotionHumanPosture = {
      ...measured,
      root: {
        ...measured.root,
        y:
          measured.root.y +
          water -
          0.13 -
          AquaticPosture.markers(body, ["hips"])(measured)[
            AutoMovieEngineBoneIndex.hips
          ]!.worldPosition.y,
      },
    };
    const upright: IAutoMovieMotionHumanPosture = keyed(
      ExerciseKey.from(
        body,
        {
          pitch: 2,
          spine: [-4, 0, 0],
        },
        {
          shoulder: 12,
          raise: 55,
          elbow: 82,
          hip: 16,
          spread: 17,
          knee: 43,
          ankle: -16,
        },
      ),
      {
        ...entry.posture.root,
        y: water - body.measure.stature * 0.81,
      },
    );
    const high: IAutoMovieMotionHumanPosture = keyed(
      ExerciseKey.from(
        body,
        {
          pitch: lifted ? -9 : 3,
          spine: [-9, 0, 0],
          neck: base ? -20 : 3,
        },
        {
          shoulder: base ? 138 : 164,
          raise: base ? 25 : 17,
          elbow: base ? 26 : 7,
          hip: lifted ? 10 : 35,
          spread: lifted ? 30 : 19,
          knee: lifted ? 8 : 57,
          ankle: -25,
        },
      ),
      { ...upright.root, y: upright.root.y + (lifted ? 0.76 : 0.18) },
    );
    const vertical: ReturnType<typeof AquaticPosture.blend> =
      AquaticPosture.blend(body, laid, upright);
    const rise: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      upright,
      high,
    );
    const fall: ReturnType<typeof AquaticPosture.blend> = AquaticPosture.blend(
      body,
      high,
      upright,
    );
    const settle: ReturnType<typeof AquaticPosture.blend> =
      AquaticPosture.blend(body, upright, laid);
    const lag: number = 0.35 * (params.ratio ?? 0);
    const tVertical: number = schedule.vertical;
    const tHigh: number = schedule.high;
    const tReturn: number = schedule.back;
    const partners:
      | readonly [
          IAutoMovieMotionHumanPerformerReader,
          IAutoMovieMotionHumanPerformerReader,
        ]
      | undefined =
      bases !== undefined
        ? [context.performer(bases[0]), context.performer(bases[1])]
        : undefined;
    const legsAt: ReturnType<typeof AquaticPosture.markers> | undefined =
      partners === undefined
        ? undefined
        : AquaticPosture.markers(body, [
            "leftFoot",
            "leftLowerLeg",
            "rightFoot",
            "rightLowerLeg",
          ]);
    const gripStart: number = schedule.gripStart;
    const gripEnd: number = schedule.gripEnd;
    const reachStart: number = gripStart - BASE_REACH;
    const reachEnd: number = gripEnd + BASE_REACH;
    const support: ReturnType<typeof AquaticTeamBase.prepare> | undefined = base
      ? AquaticTeamBase.prepare(context, water, tHigh, high)
      : undefined;
    const flat: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      AquaticTeamBase.UP,
      high.yaw,
    );
    const transfers: Readonly<
      Record<AutoMovieHumanSide, ReturnType<typeof AquaticTeamBase.prepareTransfer>>
    > = {
      left: AquaticTeamBase.prepareTransfer(
        humanFootOffset(body, "left", "ball"),
        flat,
      ),
      right: AquaticTeamBase.prepareTransfer(
        humanFootOffset(body, "right", "ball"),
        flat,
      ),
    };
    // The palm each base offers: the first its right, the second its left.
    const regions:
      | readonly [
          IAutoMovieHumanoidSurfaces.IFrame,
          IAutoMovieHumanoidSurfaces.IFrame,
        ]
      | undefined =
      partners === undefined
        ? undefined
        : [
            partners[0].body.surfaces.regions.palmRight,
            partners[1].body.surfaces.regions.palmLeft,
          ];
    const hands:
      | readonly [
          readonly AutoMovieHumanoidBone[],
          readonly AutoMovieHumanoidBone[],
        ]
      | undefined =
      regions === undefined
        ? undefined
        : [[regions[0].bone], [regions[1].bone]];
    const contacts: IAutoMovieMotionHumanContactWindow[] = schedule.contacts;

    const plan: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events: schedule.events,
      contacts,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        t = Math.min(duration, Math.max(0, t));
        const result: IAutoMovieMotionHumanPosture =
          t <= tVertical
            ? vertical((t - 0.65 - lag) / 0.7)
            : t <= tHigh
              ? rise((t - tVertical) / (tHigh - tVertical))
              : t <= tReturn
                ? fall((t - tHigh) / (tReturn - tHigh))
                : settle((t - tReturn) / (duration - tReturn));
        const phase: number = (2 * Math.PI * (t - lag)) / 0.66;
        const active: number =
          1 - 0.97 * Math.max(0, 1 - Math.abs(t - tHigh) / 0.47);
        function joint(part: AutoMovieHumanoidBone, change: number) {
          const [x, y, z]: readonly [number, number, number] = result.joints[
            part
          ] ?? [0, 0, 0];
          return [
            x,
            y + change * active * Math.sin(phase),
            z + (change * active * Math.cos(phase)) / 2,
          ] as const;
        }
        const shaped: IAutoMovieMotionHumanPosture = {
          ...result,
          joints: {
            ...result.joints,
            leftUpperArm: joint("leftUpperArm", 12),
            rightUpperArm: joint("rightUpperArm", 12),
            leftHand: joint("leftHand", 18),
            rightHand: joint("rightHand", 18),
          },
        };
        const blendContact: number =
          AutoMovieEngineMotionSampling.minimumJerkShare(
            Math.max(
              0,
              Math.min(
                1,
                (t - gripStart + CONTACT_BLEND) / CONTACT_BLEND,
                (gripEnd + CONTACT_BLEND - t) / CONTACT_BLEND,
              ),
            ),
          );
        // The arm trajectory reads a goal at both endpoints. At those instants
        // the goal carries the scull pose the arm leaves from or returns to.
        if (support !== undefined)
          return t >= reachStart && t <= reachEnd
            ? support(
                shaped,
                t,
                t === reachStart || t === reachEnd ? 0 : 1,
                AutoMovieEngineMotionSampling.minimumJerkShare(
                  Math.min(
                    1,
                    (t - reachStart) / BASE_REACH,
                    (reachEnd - t) / BASE_REACH,
                  ),
                ),
              )
            : shaped;
        if (blendContact === 0) return shaped;
        if (
          partners === undefined ||
          regions === undefined ||
          hands === undefined ||
          legsAt === undefined
        )
          return shaped;
        const legs: IAutoMovieResolvedBones = legsAt(shaped);
        // Bound after narrowing: the hoisted `limb` below reads all three.
        const readers: NonNullable<typeof partners> = partners;
        const offered: NonNullable<typeof regions> = regions;
        const palms: NonNullable<typeof hands> = hands;
        function limb(
          side: AutoMovieHumanSide,
          index: PlanLimbIndex,
        ): IAutoMovieHumanLimbGoal {
          const base: IAutoMovieMotionHumanPerformerReader = readers[index];
          const region: IAutoMovieHumanoidSurfaces.IFrame = offered[index];
          const bone: IAutoMovieResolvedBone = base.bones(
            context.offset + t,
            palms[index],
          )[AutoMovieEngineBoneIndex[region.bone]]!;
          const palm: IAutoMovieHumanoidSurfaces.IPlaceResult =
            AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePlace(
              region,
              bone,
            );
          if (
            t >= gripStart &&
            t <= gripEnd &&
            (palm.normal.y < UPWARD || palm.point.y >= water)
          )
            throw new AutoMovieMotionHumanRefusal({
              kind: "participant",
              axis: "bases",
              value: bases?.[index],
              reason: `the named base does not offer an upward submerged palm at ${t.toFixed(3)} s: its normal rises ${palm.normal.y.toFixed(3)} of the ${UPWARD} it needs, ${(palm.point.y - water).toFixed(3)} m from the surface`,
              fix: "compose the base's facing and support beat before the flyer",
            });

          const foot: IAutoMovieResolvedBone =
            legs[
              side === "left"
                ? AutoMovieEngineBoneIndex.leftFoot
                : AutoMovieEngineBoneIndex.rightFoot
            ]!;
          const knee: IAutoMovieVector3 =
            legs[
              side === "left"
                ? AutoMovieEngineBoneIndex.leftLowerLeg
                : AutoMovieEngineBoneIndex.rightLowerLeg
            ]!.worldPosition;
          return transfers[side](foot, knee, palm.point, blendContact);
        }
        return {
          ...shaped,
          limbs: { leftLeg: limb("left", 0), rightLeg: limb("right", 1) },
        };
      },
    };
    // A base's support arm is laid as one admitted trajectory: from its sculling
    // arm into the offered palm and back out (`trajectoryArmGoal`).
    if (!base) return plan;
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: reachStart,
      ready: gripStart,
      relax: gripEnd,
      end: reachEnd,
    };
    // The arm the figure's own key holds as the reach begins.
    const opening: IAutoMovieMotionHumanPosture = plan.posture(span.start);
    const restOf: ReturnType<typeof AquaticPosture.prepareRest> =
      AquaticPosture.prepareRest(body, opening);
    const sides: readonly AutoMovieHumanSide[] =
      params.side === undefined ? ["left", "right"] : [params.side];
    return sides.reduce(
      (
        laid: IAutoMovieMotionHumanActionPlan,
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanActionPlan =>
        trajectoryArmGoal({
          context,
          plan: laid,
          side,
          rest: restOf(side),
          span,
        }),
      plan,
    );
  }
}

/*
 * Seconds a support contact blends in before its grip and out after its
 * release.
 */
const CONTACT_BLEND: number = 0.22;
/*
 * Seconds a base's support arm takes to reach into its palm offer and back out:
 * provisional, an unhurried sculling arm.
 */
const BASE_REACH: number = 0.5;

/*
 * A provisional cos(36.9°) minimum for a submerged palm bearing upward.
 */
const UPWARD: number = 0.8;

/*
 * The alternatives of `PlanLimbIndex`'s site.
 */
type PlanLimbIndex = 0 | 1;
