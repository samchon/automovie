import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanTravelCar,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanClearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { standQuietKey } from "../locomotion/standQuietKey";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { FORWARD } from "../reference-frames/FORWARD";
import { LEFT } from "../reference-frames/LEFT";
import { UP } from "../reference-frames/UP";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { prepareHumanMountRiderGrip } from "../rider-placement/mount-transfers/prepareHumanMountRiderGrip";
import { point as seatedPoint } from "../seated-placement/seated/point";
import { prepareRoot as seatedPrepareRoot } from "../seated-placement/seated/prepareRoot";
import type { ISupportTrajectoryTrajectory } from "../support-contacts/ISupportTrajectoryTrajectory";
import { planSupport } from "../support-contacts/planSupport";
import { prepareSupportContactOnFloors } from "../support-contacts/prepareSupportContactOnFloors";
import { HUMAN_TRAVEL_CAR_BOW } from "./HUMAN_TRAVEL_CAR_BOW";
import { HUMAN_TRAVEL_CAR_CLEAR } from "./HUMAN_TRAVEL_CAR_CLEAR";
import { HUMAN_TRAVEL_CAR_HEAD } from "./HUMAN_TRAVEL_CAR_HEAD";
import { HUMAN_TRAVEL_CAR_LAND } from "./HUMAN_TRAVEL_CAR_LAND";
import { HUMAN_TRAVEL_CAR_LANDING } from "./HUMAN_TRAVEL_CAR_LANDING";
import { HUMAN_TRAVEL_CAR_LEAD } from "./HUMAN_TRAVEL_CAR_LEAD";
import { HUMAN_TRAVEL_CAR_LOWER } from "./HUMAN_TRAVEL_CAR_LOWER";
import { HUMAN_TRAVEL_CAR_SAMPLES } from "./HUMAN_TRAVEL_CAR_SAMPLES";
import { HUMAN_TRAVEL_CAR_SEATED } from "./HUMAN_TRAVEL_CAR_SEATED";
import { HUMAN_TRAVEL_CAR_SILL } from "./HUMAN_TRAVEL_CAR_SILL";
import { HUMAN_TRAVEL_CAR_STAND } from "./HUMAN_TRAVEL_CAR_STAND";
import { HUMAN_TRAVEL_CAR_STEP } from "./HUMAN_TRAVEL_CAR_STEP";
import { HUMAN_TRAVEL_CAR_SWING } from "./HUMAN_TRAVEL_CAR_SWING";
import { prepareSteeringArm } from "./prepareSteeringArm";
import { BACKS as SIT_PLACE_BACKS } from "./sit-place/BACKS";

/**
 * Get into a car seat through its door leg first: the nearer leg in, the
 * pelvis lowered onto the seat, the trailing leg in, the head ducked under
 * the opening's top.
 */
export const humanTravelCarGetIn =
  {
    name: "getIn",
    interrupts: {},
    yields: ["leftHand", "rightHand", "leftArm", "rightArm"] as const,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelCar.IParams>,
    ): ReturnType<typeof planSupport> => {
      const { seat, through }: IAutoMovieMotionHumanTravelCar.IParams =
        context.params;
      const body: IAutoMovieMotionHumanBody = context.body;
      if (through.width < body.measure.chestBreadth)
        return humanValidationFailure(context, [{
          kind: "reach",
          axis: "aperture",
          value: through.width,
          feasible: {
            kind: "range",
            minimum: body.measure.chestBreadth,
            maximum: null,
            unit: "m",
          },
          reason: `the door's opening is ${through.width.toFixed(3)} m wide, narrower than the chest's ${body.measure.chestBreadth.toFixed(3)} m`,
          fix: "get in by a wider door, or as a smaller body",
        }]);

      // Out of the door: level, across the opening's width, away from the seat.
      const depth: number = seat.depth ?? 0.45;
      const seatFrame: ReturnType<typeof prepareHumanFramePoint> =
        prepareHumanFramePoint({
          origin: { x: 0, y: 0, z: 0 },
          yaw: seat.yaw,
        });
      const facing: IAutoMovieVector3 = seatFrame(FORWARD);
      const centre: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        seat.at,
        AutoMovieCoreVector3.scale(facing, depth / 2),
      );
      let out: IAutoMovieVector3 = {
        x: through.across.z,
        y: 0,
        z: -through.across.x,
      };
      if (
        (centre.x - through.at.x) * out.x +
          (centre.z - through.at.z) * out.z >
        0
      )
        out = AutoMovieCoreVector3.scale(out, -1);

      // The leg nearer the car leads: standing beside the door facing the
      // seat's way, it is the leg on the side away from the door (the seat
      // frame's +X is the sitter's left).
      const left: IAutoMovieVector3 = seatFrame(LEFT);
      const lead: AutoMovieHumanSide =
        left.x * out.x + left.z * out.z > 0 ? "right" : "left";
      const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
      const [leadFloor, trailFloor]: IAutoMovieVector3[] =
        prepareSupportContactOnFloors(body, [
          `${lead}Foot`,
          `${trail}Foot`,
        ])(context.entry.posture);
      const inside: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> =
        seat.footrests ?? {};
      const socket: IAutoMovieVector3 = seatedPoint(body, seat);
      const turnTo: number = AutoMovieCoreMath.wrapDegrees(
        seat.yaw - context.entry.posture.yaw,
      );
      function bear(
        part: IAutoMovieMotionHumanSupport.Part,
        at: IAutoMovieVector3,
      ): IAutoMovieMotionHumanSupport.IContact {
        return {
          part,
          kind: "bear",
          target: { kind: "point", frame: "world", at, normal: UP },
        };
      }
      // A foot steps to its rest when the seat declares one; otherwise it
      // comes in free, for the ride after to place.
      function feet(
        sides: readonly AutoMovieHumanSide[],
      ): IAutoMovieMotionHumanSupport.IContact[] {
        return sides.flatMap(
          (
            side: AutoMovieHumanSide,
          ): IAutoMovieMotionHumanSupport.IContact[] =>
            side === "left"
              ? inside.left === undefined
                ? []
                : [bear("leftFoot", inside.left)]
              : inside.right === undefined
                ? []
                : [bear("rightFoot", inside.right)],
        );
      }
      // The leading foot first lands on the cabin floor short of its rest,
      // under the wheel (Komaris et al. 2020), at the lowest declared rest's
      // height, and moves onto the rest with the trailing leg.
      const rests: readonly IAutoMovieVector3[] = [
        ...(inside.left === undefined ? [] : [inside.left]),
        ...(inside.right === undefined ? [] : [inside.right]),
      ];
      const landing: IAutoMovieMotionHumanSupport.IContact[] =
        inside[lead] === undefined
          ? []
          : [
              bear(`${lead}Foot`, {
                ...AutoMovieCoreVector3.prepareLerp(
                  seat.at,
                  inside[lead]!,
                )(HUMAN_TRAVEL_CAR_LAND),
                y: Math.min(
                  ...rests.map((rest: IAutoMovieVector3): number => rest.y),
                ),
              }),
            ];
      function free(
        sides: readonly AutoMovieHumanSide[],
      ): IAutoMovieMotionHumanSupport.Part[] {
        return sides
          .filter(
            (side: AutoMovieHumanSide): boolean => inside[side] === undefined,
          )
          .map(
            (side: AutoMovieHumanSide): IAutoMovieMotionHumanSupport.Part =>
              `${side}Foot`,
          );
      }
      const standing: IAutoMovieMotionHumanSupport.IStance["prefer"] =
        standQuietKey(body);
      // Seated on the car's seat as on a chair (`sit`): the trunk upright,
      // free arms hanging relaxed, the thighs level and the knees at a right
      // angle, the seated reference posture of ISO 7250-1 (the subject
      // erect, thighs horizontal, lower legs vertical); the feet's rests
      // and the seat's socket then fit the legs.
      const sitting: NonNullable<IAutoMovieMotionHumanSupport.IStance["prefer"]> = {
        pitch: SIT_PLACE_BACKS.upright.pitch,
        roll: 0,
        joints: {
          ...body.relaxed,
          ...body.upright.joints,
          leftUpperLeg: [HUMAN_TRAVEL_CAR_SEATED, 0, 0],
          rightUpperLeg: [HUMAN_TRAVEL_CAR_SEATED, 0, 0],
          leftLowerLeg: [HUMAN_TRAVEL_CAR_SEATED, 0, 0],
          rightLowerLeg: [HUMAN_TRAVEL_CAR_SEATED, 0, 0],
        },
      };
      const trailing: IAutoMovieMotionHumanSupport.IContact = bear(
        `${trail}Foot`,
        trailFloor,
      );
      // The trailing foot pivots on the ground beside the sill about its
      // ball, the toe joint its bearing contact holds, where it bears the
      // body as the leading leg goes in and the pelvis comes down: that
      // joint under the seat's socket on the door's plane, the heel out on
      // the ground and the toes under the sill.
      const under: IAutoMovieVector3 = { ...socket, y: trailFloor.y };
      const pivot: IAutoMovieMotionHumanSupport.IContact = bear(
        `${trail}Foot`,
        AutoMovieCoreVector3.subtract(
          under,
          AutoMovieCoreVector3.scale(
            out,
            (under.x - through.at.x) * out.x +
              (under.z - through.at.z) * out.z,
          ),
        ),
      );
      // The inner hand steadies the pelvis as it comes down on what the
      // seat declares for it (a driver's steering wheel rim,
      // `IAutoMovieMotionHumanSeated.ISeat.handholds`) and keeps it; the
      // outer arm hangs. The hand takes the hold placed and turned as a
      // ride holding the same affordance is (`HumanMountRider.wrist`): the
      // palm against the point's outward normal, the fingers across the
      // handle's axis on the side the seated body faces, so the ride after
      // continues the elbow the entry leaves.
      const hold: IAutoMovieMotionHumanSeated.IHandhold | undefined =
        seat.handholds?.[lead];
      const held: IAutoMovieMotionHumanSupport.IContact[] = [];
      let steeringGrip: Parameters<typeof prepareSteeringArm>[4] | undefined;
      const resolve: ReturnType<typeof prepareResolveHumanPosture> =
        prepareResolveHumanPosture(body);
      if (hold !== undefined) {
        const normal: IAutoMovieVector3 =
          AutoMovieCoreQuaternion.rotateVector(hold.rotation, UP);
        const seated: IAutoMovieMotionHumanPosture = {
          ...sitting,
          yaw: seat.yaw,
          root: seatedPrepareRoot(body)(socket, { ...sitting, yaw: seat.yaw }),
          limbs: {},
        };
        const wrist: IAutoMovieHumanLimbGoal = prepareHumanMountRiderGrip(
          body,
          lead,
        )(seated, {
          point: hold.position,
          normal,
          axis: AutoMovieCoreQuaternion.rotateVector(hold.rotation, LEFT),
          ...(hold.aperture === undefined ? {} : { radius: hold.aperture / 2 }),
        });
        const rotation: IAutoMovieQuaternion = wrist.rotation!;
        const contact: IAutoMovieVector3 = humanHandPrepareOffset(body, lead, "grip")().point;
        steeringGrip = { ...wrist, contact, rotation, reach: "exact" };
        // The two stances have different headings. Keep the neutral arm
        // preference when locating their roots and fit the steering elbow
        // on the displayed trunk after the opening has set its flexion.
        // The contact holds the hand's grip datum, so the target is that
        // datum where the ride's wrist and turn carry it.
        held.push({
          part: `${lead}Hand`,
          kind: "grip",
          target: {
            kind: "point",
            frame: "world",
            at: AutoMovieCoreVector3.add(
              wrist.point,
              AutoMovieCoreQuaternion.rotateVector(
                rotation,
                contact,
              ),
            ),
          },
          rotation,
        });
      }
      const stances: IAutoMovieMotionHumanSupport.IStance[] = [
        {
          contacts: [bear(`${lead}Foot`, leadFloor), trailing],
          duration: HUMAN_TRAVEL_CAR_STAND,
          prefer: standing,
        },
        // The trailing foot steps beside the sill while the leading foot
        // still stands, so one foot always bears.
        {
          contacts: [bear(`${lead}Foot`, leadFloor), pivot],
          duration: HUMAN_TRAVEL_CAR_STAND,
          event: "pivot",
          prefer: standing,
        },
        {
          contacts: [pivot],
          free: [`${lead}Foot`],
          duration: HUMAN_TRAVEL_CAR_STEP,
          turn: HUMAN_TRAVEL_CAR_LANDING * turnTo,
          event: "leadIn",
          prefer: standing,
        },
        {
          contacts: [...landing, pivot, bear("seat", socket), ...held],
          free: free([lead]),
          duration: HUMAN_TRAVEL_CAR_LOWER,
          turn: HUMAN_TRAVEL_CAR_LANDING * turnTo,
          event: "seated",
          prefer: sitting,
        },
        {
          contacts: [...feet([lead, trail]), bear("seat", socket), ...held],
          free: free([lead, trail]),
          duration: HUMAN_TRAVEL_CAR_SWING,
          turn: turnTo,
          event: "swung",
          prefer: sitting,
        },
      ];
      // A foot stepping across the door's plane passes over its sill.
      function point(
        contact: IAutoMovieMotionHumanSupport.IContact,
      ): IAutoMovieVector3 | undefined {
        const target: IAutoMovieMotionHumanSupport.IContact["target"] =
          contact.target;
        return target !== undefined &&
          target !== "on" &&
          target.kind === "point" &&
          target.frame === "world"
          ? target.at
          : undefined;
      }
      function across(at: IAutoMovieVector3): number {
        return (at.x - through.at.x) * out.x + (at.z - through.at.z) * out.z;
      }
      const trajectory: ISupportTrajectoryTrajectory = {
        via: (
          previous: IAutoMovieMotionHumanSupport.IContact,
          next: IAutoMovieMotionHumanSupport.IContact,
        ): readonly IAutoMovieVector3[] | undefined => {
          // The one step that crosses the threshold is the trailing foot's
          // from its pivot, whose ball stands on the door's plane, onto the
          // cabin's side; every other step stays on one side of it.
          if (previous !== pivot) return undefined;
          const from: IAutoMovieVector3 | undefined = point(previous);
          const to: IAutoMovieVector3 | undefined = point(next);
          if (from === undefined || to === undefined || across(to) >= 0)
            return undefined;
          // The foot rises off its pivot over the sill, then comes down onto
          // where it lands from above, as an ordinary step does, so its sole
          // never travels within either floor's band.
          return [
            { ...from, y: from.y + HUMAN_TRAVEL_CAR_SILL },
            { ...from, y: Math.max(from.y, to.y, through.at.y) + HUMAN_TRAVEL_CAR_SILL },
            { ...to, y: to.y + HUMAN_TRAVEL_CAR_SILL },
          ];
        },
      };
      const support = planSupport(
        { ...context, params: { stances } },
        trajectory,
      );
      if (!support.success) return support;
      const entered = support.value;
      const end: number = entered.end;
      const undocked: IAutoMovieMotionHumanActionPlan["posture"] =
        entered.posture;
      const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
        AutoMovieCoreMotionSampling.prepareMinimumJerk();
      // The duck each sampled instant needs, by bisection on the share of
      // the bowing joints' remaining flexion it takes (`bowed`).
      const top: number = through.at.y + through.height - HUMAN_TRAVEL_CAR_CLEAR;
      // The duck bends the trunk over what the hand reaches for and holds,
      // not the hand: from the key the reach leaves to the hold's end, a
      // hand the posture states in joints (reaching, or on its hold at a
      // key's own instant) is fitted under the ducked trunk, as the limb
      // goals between the keys of the hold already keep it. It leaves the
      // key where the ducked trunk carries it and comes, by a minimum-jerk
      // share, to where the entry puts it as the hold begins, keeping it
      // there: pinned at once, it would jump at the key wherever the duck
      // has begun; moved with the trunk throughout, it would come to its
      // hold and jump onto it.
      const holding: IAutoMovieMotionHumanContactWindow | undefined =
        entered.contacts.find(
          (window: IAutoMovieMotionHumanContactWindow): boolean =>
            window.part === `${lead}Hand`,
        );
      // Recover the support key before comparing event seconds. Dividing
      // by the duration and multiplying back can move a boundary by one ulp.
      const firstGrip: number = holding === undefined ? 0 :
        (entered.events.find((event: IAutoMovieMotionEvent): boolean =>
          event.time / end === holding.start,
        )?.time ?? holding.start * end);
      const reaches: number =
        holding === undefined
          ? 0
          : Math.max(
              0,
              ...entered.events
                .map((event: IAutoMovieMotionEvent): number => event.time)
                .filter((time: number): boolean => time < firstGrip),
            );
      const handWindow = holding === undefined
        ? undefined
        : {
            reachStart: reaches,
            start: firstGrip,
            end: holding.end * end,
            reachLength: firstGrip - reaches,
          };
      const arm: AutoMovieHumanLimb = lead === "left" ? "leftArm" : "rightArm";
      const hand: AutoMovieHumanoidBone =
        lead === "left" ? "leftHand" : "rightHand";
      const elbow: AutoMovieHumanoidBone =
        lead === "left" ? "leftLowerArm" : "rightLowerArm";
      const upper: AutoMovieHumanoidBone =
        lead === "left" ? "leftUpperArm" : "rightUpperArm";
      const handIndex: number =
        lead === "left"
          ? AutoMovieCoreBoneIndex.leftHand
          : AutoMovieCoreBoneIndex.rightHand;
      const elbowIndex: number =
        lead === "left"
          ? AutoMovieCoreBoneIndex.leftLowerArm
          : AutoMovieCoreBoneIndex.rightLowerArm;
      const readArm = preparePoseBones(body, [hand, elbow]);
      const readSeed: ReturnType<typeof prepareReadHumanLimbSeed> =
        prepareReadHumanLimbSeed(body, arm);
      const bowed = AutoMovieMotionHumanTrunk.prepareRemainingFlexion(HUMAN_TRAVEL_CAR_BOW);
      const ducked = (
        posture: IAutoMovieMotionHumanPosture,
        ratio: number,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        if (ratio === 0) return posture;
        const bent: IAutoMovieMotionHumanPosture = bowed(posture)(ratio);
        if (
          handWindow === undefined ||
          t < handWindow.reachStart ||
          t > handWindow.end ||
          (lead === "left" ? posture.limbs.leftArm : posture.limbs.rightArm) !==
            undefined
        )
          return bent;
        const pose: IAutoMoviePose = resolve(posture).pose;
        const bones: IAutoMovieResolvedBones = readArm(pose);
        const seed: IAutoMovieSwivelSeed | null = readSeed(pose);
        // The ratio of the way from where the ducked trunk carries the
        // hand to where the entry puts it, 1 once the hold has begun.
        const along: number =
          t >= handWindow.start
            ? 1
            : share((t - handWindow.reachStart) / handWindow.reachLength);
        const carried: IAutoMovieResolvedBones | undefined =
          along === 1 ? undefined : readArm(resolve(bent).pose);
        const toward = (index: number): IAutoMovieVector3 => {
          const entry: IAutoMovieVector3 = bones[index]!.worldPosition;
          return carried === undefined
            ? entry
            : AutoMovieCoreVector3.prepareLerp(
                carried[index]!.worldPosition,
                entry,
              )(along);
        };
        // The posture's own arm angles and swivel keep the upper arm's
        // near-free twist, as a held limb's goal keeps its keys'
        // (`prepareSupportHeldFrames`).
        const goal: IAutoMovieHumanLimbGoal = {
          point: toward(handIndex),
          rotation:
            carried === undefined
              ? bones[handIndex]!.worldRotation
              : AutoMovieCoreQuaternion.prepareSlerp(
                  carried[handIndex]!.worldRotation,
                  bones[handIndex]!.worldRotation,
                )(along),
          bend: toward(elbowIndex),
          reference: {
            upper: posture.joints[upper] ?? [0, 0, 0],
            lower: posture.joints[elbow] ?? [0, 0, 0],
          },
          ...(seed === null ? {} : { seed }),
        };
        return {
          ...bent,
          limbs:
            lead === "left"
              ? { ...bent.limbs, leftArm: goal }
              : { ...bent.limbs, rightArm: goal },
        };
      };
      // A foot left on its rest bears on the car's own rest when the seat
      // names its carrier and that rest, and on the rest's place in the
      // world when the car stays put and names no carrier.
      // A window that runs to the entry's end ends at share 1 exactly: the
      // last key's seconds over the plan's duration, which are the same.
      const contacts: IAutoMovieMotionHumanContactWindow[] =
        entered.contacts.flatMap(
          (
            window: IAutoMovieMotionHumanContactWindow,
          ): IAutoMovieMotionHumanContactWindow[] => {
            // The seat and the leading foot's landing on the cabin floor
            // bear on the car when the seat names it.
            if (seat.carrier !== undefined && window.part === "seat")
              return [
                {
                  ...window,
                  support: {
                    kind: "prop",
                    subject: seat.carrier,
                    ...(seat.point === undefined
                      ? {}
                      : { point: seat.point }),
                  },
                },
              ];
            // The inner hand holds the car's affordance the seat names, a
            // grip on a fixture that does not take the car up.
            if (seat.carrier !== undefined && window.part === `${lead}Hand`) {
              const point: string | undefined = seat.handholdPoints?.[lead];
              return [
                {
                  ...window,
                  support: {
                    kind: "prop",
                    subject: seat.carrier,
                    carries: false,
                    ...(point === undefined ? {} : { point }),
                  },
                },
              ];
            }
            if (
              seat.carrier !== undefined &&
              window.part === `${lead}Foot` &&
              window.start > 0 &&
              window.end < 1 &&
              landing.length !== 0
            )
              return [
                {
                  ...window,
                  support: { kind: "prop", subject: seat.carrier },
                },
              ];
            const side: AutoMovieHumanSide | undefined =
              window.part === "leftFoot"
                ? "left"
                : window.part === "rightFoot"
                  ? "right"
                  : undefined;
            if (
              side === undefined ||
              window.end < 1 ||
              inside[side] === undefined
            )
              return [window];
            // A seat on a car that stays put keeps the foot's window where
            // the entry laid it, on its rest in the world.
            if (seat.carrier === undefined) return [window];
            const rest: string | undefined = seat.footrestPoints?.[side];
            return rest === undefined
              ? []
              : [
                  {
                    ...window,
                    support: {
                      kind: "prop",
                      subject: seat.carrier,
                      point: rest,
                    },
                  },
                ];
          },
        );
      type Read = IAutoMovieMotionHumanActionPlan.Read;
      type Shift = readonly [flexion: number, bend: number, twist: number, early: boolean];
      const seatedAt: number = entered.events.find(
        (event: IAutoMovieMotionEvent): boolean => event.name === "seated",
      )?.time ?? end;
      const steeringContext: ReturnType<typeof prepareHumanArmTrajectoryContext> | undefined =
        steeringGrip === undefined || handWindow?.end !== end
          ? undefined
          : prepareHumanArmTrajectoryContext(body, [lead]);
      // The crown solver requests the same support keys for each trial.
      // This table is local to preparation and never read by playback.
      const samples: Map<number, IAutoMovieMotionHumanPosture> = new Map();
      function supportAt(t: number): IAutoMovieMotionHumanPosture {
        const prior: IAutoMovieMotionHumanPosture | undefined = samples.get(t);
        if (prior !== undefined) return prior;
        const posture: IAutoMovieMotionHumanPosture = undocked(t);
        samples.set(t, posture);
        return posture;
      }
      // If the grip is already obstructed before landing, the free lumbar
      // joint must reach its offset with the hand, then retain it.
      function fit(shift?: Shift): ReturnType<typeof planSupport> {
        function adjusted(read: Read): Read {
          if (shift === undefined || handWindow === undefined) return read;
          const [flexion, bend, twist, early]: Shift = shift;
          const start: number = early ? handWindow.reachStart : Math.max(seatedAt, handWindow.start);
          const length: number = early ? handWindow.reachLength : end - start;
          return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
            const base: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
            if (t <= start) return base;
            const [x, y, z] = base.joints.spine ?? [0, 0, 0];
            const weight: number = share(Math.min(1, (t - start) / length));
            const joint: IAutoMovieJointPose = body.projection.values(
              "spine", x + flexion * weight, y + bend * weight, z + twist * weight,
            );
            return {
              ...base,
              joints: {
                ...base.joints,
                spine: [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
              },
            };
          };
        }
        const duck: ReturnType<typeof AutoMovieMotionHumanClearance.prepareCrownOpening> =
          AutoMovieMotionHumanClearance.prepareCrownOpening({
          body,
          position: through.at,
          out,
          top,
          outside: HUMAN_TRAVEL_CAR_HEAD,
          end,
          samples: HUMAN_TRAVEL_CAR_SAMPLES,
          lead: HUMAN_TRAVEL_CAR_LEAD,
          read: adjusted(supportAt),
          bow: bowed,
          refuse: (
            t: number,
            excess: number,
          ): ReturnType<typeof humanValidationFailure> =>
            humanValidationFailure(context, [{
              kind: "reach",
              axis: "aperture",
              value: through.height,
              feasible: {
                kind: "range",
                minimum: through.height + excess,
                maximum: null,
                unit: "m",
              },
              reason: `the door's opening is ${through.height.toFixed(3)} m high, and the crown stays ${(excess * 1000).toFixed(0)} mm above its top even with the trunk, the neck and the head flexed to the end of their range at ${t.toFixed(2)} s`,
              fix: "get in by a higher door, or into a lower seat",
            }], t),
        });
        if (!duck.success)
          return { ...duck, warnings: [...(support.warnings ?? []), ...(duck.warnings ?? [])] };

        const prepareDuck = (source: Read): Read => {
          const read: Read = adjusted(source);
          return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
            const clamped: number = Math.min(end, Math.max(0, t));
            return ducked(
              read(clamped, projection, evaluation),
              duck.value(clamped),
              clamped,
            );
          };
        };
        const plan: IAutoMovieMotionHumanActionPlan = {
          end,
          events: entered.events,
          contacts,
          base: { kind: "seated", seat },
          posture: prepareDuck(undocked),
          preparePosture: (channels) => prepareDuck(entered.preparePosture?.(channels) ?? undocked),
        };
        const warnings: IAutoMovieMotionError[] = [
          ...(support.warnings ?? []),
          ...(duck.warnings ?? []),
        ];
        if (
          handWindow === undefined || steeringContext === undefined || steeringGrip === undefined
        )
          return { ...support, value: plan, warnings };
        const steering: ReturnType<typeof prepareSteeringArm> =
          prepareSteeringArm(
            body, lead, plan, handWindow.start,
            steeringGrip, resolve, readArm, handWindow.reachStart, steeringContext,
          );
        return { ...steering, warnings: [...warnings, ...(steering.warnings ?? [])] };
      }
      const original: ReturnType<typeof planSupport> = fit();
      if (original.success || steeringGrip === undefined || handWindow === undefined ||
          seatedAt >= end || handWindow.start >= end || handWindow.end !== end ||
          original.errors.some((error: IAutoMovieMotionError): boolean => error.axis === "aperture"))
        return original;
      // A fixed grip constrains the hand frame as well as its centre.
      // A lateral bend can move the shoulder across the swivel boundary
      // while pitch and twist alone bring only the wrist into reach.
      const limit: ReturnType<typeof prepareHumanRangeLimit> = prepareHumanRangeLimit("spine");
      const [x, , z] = supportAt(end).joints.spine ?? [0, 0, 0];
      const errors: IAutoMovieMotionError[] = [...original.errors];
      const tried: Set<string> = new Set();
      // A blocked final key can mask an earlier obstruction. Once a trial
      // exposes one, later-only shifts cannot change that part of the path.
      const canStartEarly: boolean = handWindow.reachLength > 0 && handWindow.start < seatedAt;
      function beforeSeat(error: IAutoMovieMotionError): boolean {
        return canStartEarly && error.axis !== "aperture" && (error.location?.filmTime ?? end) <= seatedAt;
      }
      let early: boolean = original.errors.some(beforeSeat);
      const extension: number = (limit("extension") ?? x) - x;
      const flexion: number = (limit("flexion") ?? x) - x;
      const internal: number = (limit("internal") ?? z) - z;
      const external: number = (limit("external") ?? z) - z;
      // A seated bend already at its limit says nothing about the room
      // at the earlier grip. Scale the signed turn from neutral and let
      // the projector at each support pose enforce its remaining range.
      const abduction: number = limit("abduction") ?? 0;
      const adduction: number = limit("adduction") ?? 0;
      type Direction = readonly [pitch: number, bend: number, turn: number];
      const axes: Direction[] = [
        [extension, 0, 0], [0, 0, internal], [flexion, 0, 0], [0, 0, external],
        [0, abduction, 0], [0, adduction, 0],
      ];
      const coupled: Direction[] = [
        [extension, 0, internal], [extension, 0, external],
        [flexion, 0, internal], [flexion, 0, external],
      ];
      for (const bend of [abduction, adduction])
        if (bend !== 0)
          coupled.push([extension, bend, 0], [flexion, bend, 0], [0, bend, internal], [0, bend, external]);
      for (const directions of [axes, coupled])
        for (const ratio of [0.25, 0.5, 1]) {
          for (const [pitch, bend, turn] of directions) {
            const dx: number = ratio * pitch;
            const dy: number = ratio * bend;
            const dz: number = ratio * turn;
            if (dx === 0 && dy === 0 && dz === 0) continue;
            for (;;) {
              const key: string = dx + "/" + dy + "/" + dz + "/" + early;
              if (tried.has(key)) break;
              tried.add(key);
              const candidate: ReturnType<typeof planSupport> = fit([dx, dy, dz, early]);
              if (candidate.success) return candidate;
              for (const error of candidate.errors)
                errors.push({
                  ...error,
                  reason: `Steering with spine flexion ${dx}, lateral bend ${dy} and twist ${dz} degrees from ${early ? "reach" : "seat landing"}. ${error.reason}`,
                });
              if (early || !candidate.errors.some(beforeSeat)) break;
              early = true;
            }
          }
        }
      return { ...original, errors };
    },
  };
