import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionEvent,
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
import { prepareHumanRangeLimit } from "../../compose/internal/humanRangeLimit";
import { prepareHumanTrunkRegion } from "../../compose/internal/solveHumanTrunkRegion";
import { seated } from "../../everyday/internal/seated";
import { sitPlace } from "../../everyday/internal/sitPlace";
import { standQuietKey } from "../../compose/locomotion/standQuietKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanMountRider } from "./HumanMountRider";
import { prepareSupportContactOnFloors } from "../../compose/locomotion/supportContact";
import { planSupport } from "../../compose/locomotion/support";
import { prepareReadHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import { SUPPORT_SECONDS } from "../../compose/locomotion/support";
import type { ISupportTrajectoryTrajectory } from "../../compose/locomotion/supportTrajectory";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * Getting into a car through its door, leg first: standing beside the door,
 * the person puts the leg nearer the car in over the sill while the other leg
 * stands, lowers the pelvis onto the seat, then brings the trailing leg in as
 * the pelvis swivels to face the way the seat faces, the head ducked under the
 * door's top throughout. Register `HumanTravelCar.getIn` to use it.
 *
 * Most drivers enter leg first: 26 of the 30 drivers Chateauroux and Wang
 * (2010) recorded led with one leg, the other 4 sat down with both legs out
 * (as Shippen and May 2016, Applied Ergonomics, summarise). Komaris et al.
 * (2020, International Biomechanics 7:9) describe the leading knee raised and
 * flexed and its foot landing under the steering wheel while the other foot
 * pivots on the ground, until the buttocks reach the seat 1.2 to 1.9 s after
 * the descent begins (their table 6). The leading leg is the one nearer the
 * car, read from the door's side of the seat, so the entry mirrors between
 * left- and right-hand drive. The movement is a support sequence (`support`):
 * both feet settled (`STAND`), the trailing foot stepped to its pivot beside
 * the sill (`STAND`, event `pivot`), a single-leg stance on it with the leading
 * foot lifted (`STEP`, event `leadIn`), the pelvis lowered onto the seat's
 * socket as the leading foot lands on the cabin floor (`LOWER`, event
 * `seated`), and both feet onto their rests as the seated body swivels to the
 * seat's heading (`SWING`, event `swung`). The trailing foot pivots about its
 * ball on the door's plane under the seat's socket, and leaving it rises
 * `SILL` clear of the pivot, passes `SILL` above the sill and comes down onto
 * its rest from `SILL` above. Seated, the body stays
 * nearest a chair's sitting posture (`SEATED`). A foot steps to the rest the
 * seat declares on its side (`IAutoMovieMotionHumanSeated.ISeat.footrests`);
 * with none it comes in free, for the action after to place. The hand on the
 * side away from the door takes what the seat declares for it
 * (`IAutoMovieMotionHumanSeated.ISeat.handholds`, a driver's steering wheel
 * rim) as the pelvis comes down, placed and turned as a ride holding it is
 * (`HumanMountRider.wrist`), and keeps it; the other arm hangs. The duck bows
 * the trunk, the neck and the head (`BOW`), each by one share of the flexion
 * its range leaves, wherever the crown, inside the door's plane or within
 * `HEAD` of it, would come nearer than `CLEAR` to the opening's top; it is
 * solved at `SAMPLES` instants at plan time and grows and fades over `LEAD`
 * seconds around each, so the head goes down before it reaches the edge, and
 * it leaves the inner hand where the entry puts it as it reaches for its hold
 * and holds it.
 *
 * Refused: an opening narrower than the body's chest (`reach` on `aperture`,
 * with the width needed), and one so low that the crown stays above its top
 * even with the bowing joints flexed to the end of their range (`reach` on
 * `aperture`, with the height needed). First pass: the door's leaf is taken
 * as open, and the body is not checked against the door frame beyond the
 * crown's duck.
 *
 * The crown is read by one reader prepared for the entry
 * (`prepareHumanTrunkReading`). Each sampled instant's search resolves the
 * entry's posture there once and bisects the duck's share, each trial changing
 * the bowing joints' flexion alone; a refusal reports the excess the full duck
 * leaves.
 */
export namespace HumanTravelCar {
  /*
   * Seconds the body stands settled on both feet before the leading leg lifts,
   * and seconds the trailing foot's step to its pivot takes (provisional, not
   * read from a study: Komaris et al. time the entry from the descent, not
   * these steps before it; a quarter second, short of a walking step).
   */
  export const STAND: number = 0.25;

  /*
   * Seconds the body takes onto a single-leg stance with the leading foot
   * lifted, and seconds the pelvis then takes down onto the seat while that
   * foot comes over the sill onto the cabin floor: together 1.8 s, inside the
   * 1.2 to 1.9 s that Komaris et al. (2020, International Biomechanics 7:9,
   * table 6) measured from the start of the descent to the buttocks' first
   * contact with the seat (the split between the two is provisional; the
   * lowering takes the longer share, as it carries the foot's trajectory over the
   * sill).
   */
  export const STEP: number = 0.4;

  /*
   * See `STEP`.
   */
  export const LOWER: number = 1.4;

  /*
   * Seconds the trailing leg takes in over the sill once the pelvis is seated,
   * the seated body swivelling to the seat's heading as it comes: the support
   * sequence's own time for a move into a stance (`support.SECONDS`).
   */
  export const SWING: number = SUPPORT_SECONDS;

  /*
   * The hip's and the knee's flexion the seated stances stay nearest, degrees:
   * the thighs level and the lower legs upright, as in the seated reference
   * posture of ISO 7250-1.
   */
  export const SEATED: number = 90;

  /*
   * How far above the sill, and above both ends of the step, a foot's toes
   * pass as it steps across the door's plane, metres (provisional: about four
   * times the 12.9 mm mean minimum toe clearance of a walking swing, Winter
   * 1992, since a sill is stepped over deliberately).
   */
  export const SILL: number = 0.05;

  /*
   * The share of the turn from the entry's heading to the seat's the body has
   * made as the pelvis lands; the rest comes as the seated body swivels while
   * the trailing leg swings in (provisional, not read from a study: the
   * studies time the phases but publish no pelvis heading; half, so the seat
   * is reached facing between the door and the seat's way).
   */
  export const LANDING: number = 0.5;

  /*
   * How far from the seat's front edge toward its rest the leading foot first
   * lands on the cabin floor, a share of the way (provisional, not read from a
   * study: Komaris et al. place it under the steering wheel, short of the
   * pedal, without a distance).
   */
  export const LAND: number = 0.6;

  /*
   * The least gap kept between the crown and the opening's top, metres
   * (provisional: a hair's thickness and a little more).
   */
  export const CLEAR: number = 0.03;

  /*
   * How far outside the door's plane the crown is still ducked, metres
   * (provisional: half a head's depth, the back of a head facing out of the
   * door).
   */
  export const HEAD: number = 0.1;

  /*
   * The joints a duck bows, lumbar to the head: people getting into a car
   * flex the trunk and the neck and drop the head under the roof's edge. A duck
   * flexes each by one share of the flexion its range leaves
   * (`humanRangeLimit`), so the deepest duck takes them all
   * to the end of their range.
   */
  export const BOW: readonly AutoMovieHumanoidBone[] = [
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
  ];

  /*
   * Seconds before and after an instant that needs a duck over which the duck
   * grows and fades (provisional).
   */
  export const LEAD: number = 0.4;

  /*
   * Instants of the entry at which the duck is solved; each holds its duck
   * until the next, so the crown keeps `CLEAR` between them up to how far it
   * moves in one interval.
   */
  export const SAMPLES: number = 48;

  /*
   * Get into a car seat through its door leg first: the nearer leg in, the
   * pelvis lowered onto the seat, the trailing leg in, the head ducked under
   * the opening's top.
   */
  export const getIn: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTravelCar.IParams> =
    {
      name: "getIn",
      interrupts: {},
      yields: ["leftHand", "rightHand", "leftArm", "rightArm"],
      plan: (
        context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelCar.IParams>,
      ): IAutoMovieMotionHumanActionPlan => {
        const { seat, through }: IAutoMovieMotionHumanTravelCar.IParams =
          context.params;
        const body: IAutoMovieMotionHumanBody = context.body;
        if (through.width < body.measure.chestBreadth)
          throw new AutoMovieMotionHumanRefusal({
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
          });

        // Out of the door: level, across the opening's width, away from the seat.
        const depth: number = seat.depth ?? 0.45;
        const seatFrame: ReturnType<typeof prepareHumanFramePoint> =
          prepareHumanFramePoint({
            origin: { x: 0, y: 0, z: 0 },
            yaw: seat.yaw,
          });
        const facing: IAutoMovieVector3 = seatFrame({ x: 0, y: 0, z: 1 });
        const centre: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          seat.at,
          AutoMovieEngineVector3.scale(facing, depth / 2),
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
          out = AutoMovieEngineVector3.scale(out, -1);

        // The leg nearer the car leads: standing beside the door facing the
        // seat's way, it is the leg on the side away from the door (the seat
        // frame's +X is the sitter's left).
        const left: IAutoMovieVector3 = seatFrame({ x: 1, y: 0, z: 0 });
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
        const socket: IAutoMovieVector3 = seated.point(body, seat);
        const turnTo: number = AutoMovieEngineMath.wrapDegrees(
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
                  ...AutoMovieEngineVector3.prepareLerp(
                    seat.at,
                    inside[lead]!,
                  )(LAND),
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
        // the arms hanging relaxed, the thighs level and the knees at a right
        // angle, the seated reference posture of ISO 7250-1 (the subject
        // erect, thighs horizontal, lower legs vertical); the feet's rests
        // and the seat's socket then fit the legs.
        const sitting: IAutoMovieMotionHumanSupport.IStance["prefer"] = {
          pitch: sitPlace.BACKS.upright.pitch,
          roll: 0,
          joints: {
            ...body.relaxed,
            ...body.upright.joints,
            leftUpperLeg: [SEATED, 0, 0],
            rightUpperLeg: [SEATED, 0, 0],
            leftLowerLeg: [SEATED, 0, 0],
            rightLowerLeg: [SEATED, 0, 0],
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
          AutoMovieEngineVector3.subtract(
            under,
            AutoMovieEngineVector3.scale(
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
        if (hold !== undefined) {
          const normal: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(hold.rotation, UP);
          const wrist: ReturnType<ReturnType<typeof HumanMountRider.prepareWrist>> =
            HumanMountRider.prepareWrist(body)(
              { ...context.entry.posture, yaw: seat.yaw, pitch: 0, roll: 0 },
              {
                point: hold.position,
                normal,
                axis: AutoMovieEngineQuaternion.rotateVector(hold.rotation, {
                  x: 1,
                  y: 0,
                  z: 0,
                }),
                ...(hold.aperture === undefined
                  ? {}
                  : { radius: hold.aperture / 2 }),
              },
            );
          const rotation: IAutoMovieQuaternion = HumanHand.prepareRotation(lead)({
            fingers: wrist.fingers,
            palm: AutoMovieEngineVector3.scale(normal, -1),
          });
          // The contact holds the hand's grip datum, so the target is that
          // datum where the ride's wrist and turn carry it.
          held.push({
            part: `${lead}Hand`,
            kind: "grip",
            target: {
              kind: "point",
              frame: "world",
              at: AutoMovieEngineVector3.add(
                wrist.point,
                AutoMovieEngineQuaternion.rotateVector(
                  rotation,
                  HumanHand.prepareOffset(body, lead, "grip")().point,
                ),
              ),
            },
            rotation,
          });
        }
        const stances: IAutoMovieMotionHumanSupport.IStance[] = [
          {
            contacts: [bear(`${lead}Foot`, leadFloor), trailing],
            duration: STAND,
            prefer: standing,
          },
          // The trailing foot steps beside the sill while the leading foot
          // still stands, so one foot always bears.
          {
            contacts: [bear(`${lead}Foot`, leadFloor), pivot],
            duration: STAND,
            event: "pivot",
            prefer: standing,
          },
          {
            contacts: [pivot],
            free: [`${lead}Foot`],
            duration: STEP,
            turn: LANDING * turnTo,
            event: "leadIn",
            prefer: standing,
          },
          {
            contacts: [...landing, pivot, bear("seat", socket), ...held],
            free: free([lead]),
            duration: LOWER,
            turn: LANDING * turnTo,
            event: "seated",
            prefer: sitting,
          },
          {
            contacts: [...feet([lead, trail]), bear("seat", socket), ...held],
            free: free([lead, trail]),
            duration: SWING,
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
              { ...from, y: from.y + SILL },
              { ...from, y: Math.max(from.y, to.y, through.at.y) + SILL },
              { ...to, y: to.y + SILL },
            ];
          },
        };
        const entered: IAutoMovieMotionHumanActionPlan = planSupport(
          { ...context, params: { stances } },
          trajectory,
        );
        const end: number = entered.end;
        const undocked: IAutoMovieMotionHumanActionPlan["posture"] =
          entered.posture;
        const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
          AutoMovieEngineMotionSampling.prepareMinimumJerk();
        const resolve: ReturnType<typeof prepareResolveHumanPosture> =
          prepareResolveHumanPosture(body);

        // The duck each sampled instant needs, by bisection on the share of
        // the bowing joints' remaining flexion it takes (`bowed`).
        const top: number = through.at.y + through.height - CLEAR;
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
        const reaches: number =
          holding === undefined
            ? 0
            : Math.max(
                0,
                ...entered.events
                  .map((event: IAutoMovieMotionEvent): number => event.ratio)
                  .filter((ratio: number): boolean => ratio < holding.start),
              );
        const arm: AutoMovieHumanLimb = lead === "left" ? "leftArm" : "rightArm";
        const hand: AutoMovieHumanoidBone =
          lead === "left" ? "leftHand" : "rightHand";
        const elbow: AutoMovieHumanoidBone =
          lead === "left" ? "leftLowerArm" : "rightLowerArm";
        const upper: AutoMovieHumanoidBone =
          lead === "left" ? "leftUpperArm" : "rightUpperArm";
        const handIndex: number =
          lead === "left"
            ? AutoMovieEngineBoneIndex.leftHand
            : AutoMovieEngineBoneIndex.rightHand;
        const elbowIndex: number =
          lead === "left"
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm;
        const readArm = preparePoseBones(body, [hand, elbow]);
        const readSeed: ReturnType<typeof prepareReadHumanLimbSeed> =
          prepareReadHumanLimbSeed(body, arm);
        const bowed = prepareBowed();
        const ducked = (
          posture: IAutoMovieMotionHumanPosture,
          ratio: number,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          if (ratio === 0) return posture;
          const bent: IAutoMovieMotionHumanPosture = bowed(posture, ratio);
          if (
            holding === undefined ||
            t < reaches * end ||
            t > holding.end * end ||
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
            t >= holding.start * end
              ? 1
              : share(
                  (t - reaches * end) / ((holding.start - reaches) * end),
                );
          const carried: IAutoMovieResolvedBones | undefined =
            along === 1 ? undefined : readArm(resolve(bent).pose);
          const toward = (index: number): IAutoMovieVector3 => {
            const entry: IAutoMovieVector3 = bones[index]!.worldPosition;
            return carried === undefined
              ? entry
              : AutoMovieEngineVector3.prepareLerp(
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
                : AutoMovieEngineQuaternion.prepareSlerp(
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
        const crownAt: ReturnType<typeof prepareHumanTrunkRegion> =
          prepareHumanTrunkRegion({ body, region: "crown" });
        const over = (posture: IAutoMovieMotionHumanPosture): number => {
          const crown: IAutoMovieVector3 = crownAt(posture).point;
          const beyond: number =
            (crown.x - through.at.x) * out.x + (crown.z - through.at.z) * out.z;
          return beyond > HEAD ? -Infinity : crown.y - top;
        };
        const needs: IGetInDuckNeed[] = [];
        for (let k: number = 0; k <= SAMPLES; ++k) {
          const t: number = (k / SAMPLES) * end;
          const posture: IAutoMovieMotionHumanPosture = undocked(t, undefined);
          if (over(posture) <= 0) continue;

          // This sample's trials change only the bowing joints' flexion.
          const overAt = (ratio: number): number =>
            over(bowed(posture, ratio));
          const excess: number = overAt(1);
          if (excess > 0)
            throw new AutoMovieMotionHumanRefusal({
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
            });
          let low: number = 0;
          let high: number = 1;
          for (let i: number = 0; i < 16; ++i) {
            const middle: number = (low + high) / 2;
            if (overAt(middle) > 0) low = middle;
            else high = middle;
          }
          needs.push({ at: t, ratio: high });
        }
        // A duck is held in full over the interval on either side of its instant and grows and fades over `LEAD` beyond it.
        const spacing: number = end / SAMPLES;
        const radius: number = LEAD + spacing;
        const firstNeeded: (t: number) => number =
          AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
            needs.length,
            (index: number): number => needs[index]!.at,
          );
        const duck = (t: number): number => {
          const lo: number = firstNeeded(t - radius);
          let most: number = 0;
          for (let i: number = lo; i < needs.length; i++) {
            const need: IGetInDuckNeed = needs[i]!;
            if (need.at - t > radius) break;
            most = Math.max(
              most,
              need.ratio *
                share(
                  Math.min(
                    1,
                    Math.max(
                      0,
                      (LEAD + spacing - Math.abs(t - need.at)) / LEAD,
                    ),
                  ),
                ),
            );
          }
          return most;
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
        const plan: IAutoMovieMotionHumanActionPlan = {
          end,
          events: entered.events,
          contacts,
          base: { kind: "seated", seat },
          posture: (
            t: number,
            channels?: readonly AutoMovieMotionHumanChannel[],
            projection?: IAutoMovieMotionHumanPosture.Projection,
          ): IAutoMovieMotionHumanPosture => {
            const clamped: number = Math.min(end, Math.max(0, t));
            return ducked(
              undocked(clamped, channels, projection),
              duck(clamped),
              clamped,
            );
          },
        };
        return plan;
      },
    };
}

/*
 * The world's up, the normal of every floor, rest and seat point the entry
 * bears on.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A sampled instant's duck: the share of the bowing joints' remaining flexion
 * it takes (`HumanTravelCar.BOW`).
 */
type IGetInDuckNeed = { at: number; ratio: number };

/*
 * The trunk's and neck's joints a duck bows, as people getting into a car flex
 * the trunk and the neck and drop the head: each flexes the duck's share of
 * the flexion its range has left (`humanRangeLimit`).
 */
function prepareBowed(): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  // Each bowing bone with the flexion its range allows.
  const bows: { bone: AutoMovieHumanoidBone; limit: number }[] = [];
  for (const bone of HumanTravelCar.BOW) {
    const limit: number | null = prepareHumanRangeLimit(bone)("flexion");
    if (limit !== null) bows.push({ bone, limit });
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const { bone, limit } of bows) {
      const angles: readonly [number, number, number] = joints[bone] ?? [
        0, 0, 0,
      ];
      joints[bone] = [
        angles[0] + ratio * Math.max(0, limit - angles[0]),
        angles[1],
        angles[2],
      ];
    }
    return { ...posture, joints };
  };
}
