import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidCarrierSample,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCarryHumanPosture } from "../../posture/internal/prepareCarryHumanPosture";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { HeldRideArms } from "./HeldRideArms";
import { HumanMountRider } from "./HumanMountRider";
import { HumanRideHands } from "./HumanRideHands";
import type { IHumanRideHandsHands } from "./IHumanRideHandsHands";
import { RideRestingHands } from "./RideRestingHands";
import { WorkingSeatRidePlan } from "./WorkingSeatRidePlan";
import { ankleRidePedalFoot } from "./ankleRidePedalFoot";
import { humanRidePosting } from "./humanRidePosting";
import { prepareHumanRidePosting } from "./prepareHumanRidePosting";
import { humanRideReach } from "./humanRideReach";
import { prepareHumanRideReach } from "./prepareHumanRideReach";
import { humanRideWindows } from "./humanRideWindows";
import { placeRideFeet } from "./placeRideFeet";
import { prepareHumanEquestrianRide } from "./prepareHumanEquestrianRide";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";

/*
 * Riding: a seated person carried by a support that moves by itself, such as a
 * car, a bicycle or a horse given to the performance as a moving prop
 * (`AutoMovieMotionHumanObject.prop` with a motion).
 *
 * The rider sits down on the support first (`sit` on its seat where it stands
 * at that second; `AutoMovieMotionHumanObject.seat` reads a saddle with its pedals or
 * stirrups) and then rides it: the seated posture is carried rigidly with the
 * support, turning, leaning and pitching as it does, the seat and each foot
 * that rested on it bearing on it, so nothing slides in the support's frame.
 * The arms, the hands, the head and the trunk's turn are yielded, so steering,
 * holding on, waving, looking and aiming from the saddle are actions performed
 * over the ride. Register `HumanRide.ride` to use it.
 *
 * With `rising` the rider posts to a trot, by a stride time or on the strides
 * of a cue track; with `feet` each foot stays on a part that moves within the
 * support, a pedal on its crank or a stirrup; with `hands` each hand holds a
 * grip, a rein or a wheel's rim and follows it the same way, the trunk leaning
 * to keep the grips in reach. With `equestrian` the rider can articulate
 * relative to the saddle on the horse's touchdown clock, ride an authored jump,
 * or turn over one shoulder on a film cue. The ride passes its original seat on
 * as its base for dismounting.
 */
export namespace HumanRide {
  /*
   * Seconds by which both hands hold the points they are to hold and a placed
   * foot bears on its rest (provisional). Skill and seed time each hand's
   * reach within it (`humanRideReach`).
   */
  export const TAKE: number = 0.6;

  /*
   * How far a rising trot lifts the seat off the saddle, thigh lengths
   * (provisional: no rider kinematics were read).
   */
  export const POST: number = 0.25;

  /*
   * Ride a moving support, seated on it.
   */
  export const ride = {
    name: "ride",
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    yields: [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ],
    plan: prepareSeatedRide,
  } satisfies IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanRide.IParams>;

  /* Prepare the seated support path and its working-seat admission. */
  function prepareSeatedRide(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  ): WorkingSeatRidePlan.IPlan {
      const { on, duration }: IAutoMovieMotionHumanRide.IParams =
        context.params;
      AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
      const placeFeet: boolean = context.params.placeFeet === true;
      if (placeFeet) AutoMovieMotionHumanRefusal.Bound.least("duration", duration, TAKE, "s");

      // Any seated entry rides: straight from sitting down, from another ride, or from an act taken seated, which keeps the seated base.
      const entered: IAutoMovieMotionHumanBase = context.entry.base;
      if (entered.kind !== "seated")
        throw new AutoMovieMotionHumanRefusal({
          kind: "base",
          axis: "base",
          value: entered.kind,
          feasible: { kind: "alternatives", values: ["sit", "ride"] },
          reason: `a ride is entered seated on its support, and the performer is ${entered.kind}`,
          fix: "sit on the support's seat first, then ride it",
        });
      const support: IAutoMovieMotionHumanPropReader = context.prop(on);
      // A hand that holds a prop and takes no grip of the ride keeps the carriage it brought in, its prop gripped through the ride (`HeldRideArms`).
      const kept: HeldRideArms.IKept = HeldRideArms(context);
      const seated: IAutoMovieMotionHumanPosture = kept.posture;
      const origin: IAutoMovieRigidTransform = support.frame(context.offset);
      // A rising trot stands in the stirrups, so it needs both.
      const rising: IAutoMovieMotionHumanRide.IPosting | undefined =
        context.params.rising;
      const posting: humanRidePosting.IPosting = prepareHumanRidePosting(
        rising === undefined
          ? undefined
          : rising.type === "period"
            ? { kind: "period", duration: rising.period }
            : {
                kind: "strides",
                cue: rising.cue,
                strides: context
                  .cue(rising.cue)
                  .map((c: IRideStridesC): number => c.time)
                  .sort((a: number, b: number): number => a - b),
              },
        context.offset,
        POST * context.body.measure.thigh,
      );
      if (rising !== undefined) {
        if (
          !context.entry.feet.left.planted ||
          !context.entry.feet.right.planted
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: "rising",
            value: rising,
            feasible: { kind: "alternatives", values: ["seated"] },
            reason: `a rising trot stands in the stirrups, and a foot of the rider rests on nothing`,
            fix: "sit on a saddle whose stirrups both legs reach, or ride seated",
          });
      }

      // Each foot keeps the support it entered with. A named stirrup plant
      // carries its entering fit in the tread frame. Moving pedals track
      // their crank points, and a foot that hung at entry keeps hanging.
      const { pedals, placed, retained }: placeRideFeet.ISupports =
        placeRideFeet.supports(context, support);
      const resting: humanRideWindows.IResting[] = [];
      for (const side of ["left", "right"] as const) {
        if (
          !context.entry.feet[side].planted ||
          (placeFeet && context.params.feet?.[side] !== undefined)
        )
          continue;
        const mounted: placeRideFeet.IRetained | undefined = retained.find(
          (foot: placeRideFeet.IRetained): boolean => foot.side === side,
        );
        if (mounted !== undefined) {
          resting.push({ side, pedal: mounted.id, socket: mounted.socket });
          continue;
        }
        const id: string | undefined = pedals.find(
          (pedal: placeRideFeet.IRidePedal): boolean => pedal.side === side,
        )?.id;
        resting.push(id === undefined ? { side } : { side, pedal: id });
      }

      // The hands: the points they hold, the lean that brings them in reach and the fingers closed on the support (`HumanRideHands`).
      const { posture, gripsAt, closures, alternatives }: IHumanRideHandsHands =
        HumanRideHands(context, on, support, seated, origin, TAKE);
      // When each hand sets off for its grip and how long it takes, by the rider's skill and the take's seed (`humanRideReach`).
      const reach: humanRideReach.IReach = prepareHumanRideReach(
        context,
        TAKE,
        (["left", "right"] as const).filter(
          (side: AutoMovieHumanSide): boolean =>
            context.params.hands?.[side] !== undefined,
        ),
      );
      const ratioLeft: (t: number) => number = reach.ratio("left");
      const ratioRight: (t: number) => number = reach.ratio("right");
      const saddle: string | undefined = context.params.seat;
      if (saddle !== undefined && support.prop.points[saddle] === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "seat",
          value: saddle,
          feasible: {
            kind: "alternatives",
            values: Object.keys(support.prop.points),
          },
          reason: `${on} has no point ${saddle} to sit on`,
          fix: "name the support's seat",
        });
      const sat: IAutoMovieVector3 | undefined =
        saddle === undefined
          ? undefined
          : support.prop.point?.(saddle)?.(
              context.offset,
              support.state?.(context.offset) ?? {},
            )?.point;
      const equestrian: ReturnType<typeof prepareHumanEquestrianRide> =
        prepareHumanEquestrianRide(context, origin, sat);
      // An arm that takes no grip of the ride keeps where its entry displays it, resting or holding a prop; an articulation bends and tips the trunk over the pelvis, so there it rides the pelvis (`RideRestingHands`).
      const rests: RideRestingHands.Rests =
        equestrian === undefined
          ? {}
          : RideRestingHands(
              context.body,
              seated,
              context.entry.pose,
              (["left", "right"] as const).filter(
                (side: AutoMovieHumanSide): boolean =>
                  context.params.hands?.[side] === undefined,
              ),
            );
      const placeLeftRest: ReturnType<typeof RideRestingHands.preparePlace> | undefined =
        rests.left === undefined
          ? undefined
          : RideRestingHands.preparePlace(rests.left);
      const placeRightRest: ReturnType<typeof RideRestingHands.preparePlace> | undefined =
        rests.right === undefined
          ? undefined
          : RideRestingHands.preparePlace(rests.right);
      const contacts: IAutoMovieMotionHumanContactWindow[] = humanRideWindows({
        on,
        seat: saddle,
        end: duration,
        kept: kept.contacts,
        resting,
        placed: placed.map(
          (foot: (typeof placed)[number]): AutoMovieHumanSide => foot.side,
        ),
        take: TAKE,
        ...(equestrian?.offSeat === undefined
          ? {}
          : { offSeat: equestrian.offSeat }),
        rising: rising !== undefined,
      });

      // How far a part of the support has left the place the support alone would have carried it to from where it was when the ride began.
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        origin.rotation,
      );
      const prepareStrayed = (
        id: string,
        began: IAutoMovieVector3,
      ): ((
        film: number,
        now: IAutoMovieRigidTransform,
        sample?: AutoMovieEngineRigidCarrierSample.IRead,
      ) => IAutoMovieVector3) => {
        const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          began,
          origin.position,
        );
        const at: ReturnType<NonNullable<typeof support.prop.point>> | undefined =
          support.prop.point?.(id);
        return (
          film: number,
          now: IAutoMovieRigidTransform,
          sample?: AutoMovieEngineRigidCarrierSample.IRead,
        ): IAutoMovieVector3 => {
          const moved: IAutoMovieVector3 | undefined =
            sample?.point(id).translation ??
            at?.(film, support.state?.(film) ?? {})?.point;
          return moved === undefined
            ? { x: 0, y: 0, z: 0 }
            : AutoMovieEngineVector3.subtract(
                moved,
                AutoMovieEngineVector3.add(
                  now.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    AutoMovieEngineQuaternion.multiply(now.rotation, turned),
                    offset,
                  ),
                ),
              );
        };
      };
      // Each pedal with the readers of how far its part strayed and of its ankle.
      const rides: IPedalRide[] = pedals.map(
        (pedal: placeRideFeet.IRidePedal): IPedalRide => ({
          pedal,
          leg: prepareLeg(pedal.side),
          ball: prepareHumanFootOffset(context.body, pedal.side, "ball")(),
          strayed: prepareStrayed(pedal.id, pedal.began),
          ankled: HumanMountRider.prepareAnkled(context.body, pedal.side),
        }),
      );
      const saddleStrayed =
        sat === undefined || saddle === undefined
          ? undefined
          : prepareStrayed(saddle, sat);
      const taking = HumanMountRider.prepareTaking(context.body);
      const leftHold = HumanMountRider.prepareHold(context.body, "left");
      const rightHold = HumanMountRider.prepareHold(context.body, "right");
      const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
        AutoMovieEngineMotionSampling.prepareMinimumJerk();
      const carrying: ReturnType<typeof prepareCarryHumanPosture> =
        prepareCarryHumanPosture(origin);
      const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
        context.body,
      );
      // Each placed foot's acquisition of its surface, from the carried pose.
      const acquiring: IAcquiring[] = placed.map(
        (foot: placeRideFeet.IRideFoot): IAcquiring => ({
          side: foot.side,
          acquire: placeRideFeet.prepareAcquire(foot),
        }),
      );
      const playback = AutoMovieEngineRigidCarrierSample.playback(support.prop);
      // The pose and any certified candidate use the same actual carrier read.
      const prepareWritten = <T>(
        publish: (
          posture: IAutoMovieMotionHumanPosture,
          frame: IAutoMovieRigidTransform,
        ) => T,
      ): ((t: number) => T) => (t: number): T => {
        const film: number = context.offset + Math.min(duration, Math.max(0, t));
        const now: IAutoMovieRigidTransform = support.frame(film);
        const sample: AutoMovieEngineRigidCarrierSample.IRead | undefined =
          playback?.sample(film);
        const taken: number = share(Math.min(1, t / TAKE));
        const grips: ReturnType<IHumanRideHandsHands["gripsAt"]> = gripsAt(
          film,
          now,
          sample,
        );
        const leant: IAutoMovieMotionHumanPosture = posture(
          grips,
          now,
          reach.lean(t),
          taken === 1 ? film : undefined,
        );
        const carried: IAutoMovieMotionHumanPosture = carrying(leant)(now);

        // The pelvis keeps its place on the seat, so it tips with a support that leans or pitches; the heading stays the unwrapped one the carry gives.
        const tipped: Pick<IAutoMovieMotionHumanPosture, RideWrittenTipped> =
          humanPostureHeadingAngles(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(now.rotation, turned),
              humanPostureHeading(leant),
            ),
          );

        // Rising, the seat lifts off the saddle along the mount's own up and comes back once a stride; the feet stay on their rests.
        const lift: number = posting.lift(t);

        const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          now.rotation,
          {
            x: 0,
            y: 1,
            z: 0,
          },
        );

        // A foot on a part that moves within the support goes with the part: by how far the part has left the place the support alone would have carried it to.
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...carried.limbs,
        };
        for (const { leg, strayed } of rides) {
          const goal: IAutoMovieHumanLimbGoal | undefined = leg.read(
            carried.limbs,
          );
          if (goal === undefined) continue;
          leg.write(limbs, {
            ...goal,
            point: AutoMovieEngineVector3.add(goal.point, strayed(film, now)),
          });
        }
        for (const foot of retained)
          if (foot.side === "left") limbs.leftLeg = foot.at(film, sample);
          else limbs.rightLeg = foot.at(film, sample);
        const seat: IAutoMovieVector3 =
          saddleStrayed === undefined
            ? { x: 0, y: 0, z: 0 }
            : saddleStrayed(film, now, sample);
        const riding: IAutoMovieMotionHumanPosture = {
          ...carried,
          limbs,
          root: {
            x: carried.root.x + seat.x + up.x * lift,
            y: carried.root.y + seat.y + up.y * lift,
            z: carried.root.z + seat.z + up.z * lift,
          },
          yaw: tipped.yaw + 360 * Math.round((carried.yaw - tipped.yaw) / 360),
          pitch: tipped.pitch,
          roll: tipped.roll,
        };
        const out: IAutoMovieMotionHumanPosture =
          equestrian?.at(film - context.offset, riding, now, seat, up) ?? riding;
        if (placeLeftRest !== undefined) limbs.leftArm = placeLeftRest(out);
        if (placeRightRest !== undefined) limbs.rightArm = placeRightRest(out);

        // A hand told to hold a point of the support goes to it on its own trajectory within `TAKE` seconds and stays, turned to it and closed on it (`HumanMountRider.prepareHold`). Two hands on the same ratio of their trajectories start from one free posture (`HumanMountRider.prepareTaking`).
        const grasp: IAutoMovieMotionHumanPosture["joints"] = {};
        const shares: Record<AutoMovieHumanSide, number> = {
          left: ratioLeft(t),
          right: ratioRight(t),
        };
        const together: ReturnType<ReturnType<typeof HumanMountRider.prepareTaking>> | undefined =
          shares.left < 1 &&
          shares.left === shares.right &&
          grips.left !== undefined &&
          grips.right !== undefined
            ? taking(out, shares.left)
            : undefined;
        for (const side of ["left", "right"] as const) {
          const left: boolean = side === "left";
          const grip: ReturnType<IHumanRideHandsHands["gripsAt"]>["left"] =
            left ? grips.left : grips.right;
          if (grip === undefined) continue;
          const closed: IAutoMovieMotionHumanPosture["joints"] =
            (left ? closures.left : closures.right) ?? {};
          const held: ReturnType<ReturnType<typeof HumanMountRider.prepareHold>> =
            together !== undefined
              ? (left ? together.left : together.right)(grip, closed)
              : (left ? leftHold : rightHold)(out, grip, shares[side], closed);
          if (left) limbs.leftArm = held.arm;
          else limbs.rightArm = held.arm;
          Object.assign(grasp, held.fingers);
        }
        if (Object.keys(grasp).length > 0)
          out.joints = { ...out.joints, ...grasp };
        for (const { side, acquire } of acquiring)
          limbs[side === "left" ? "leftLeg" : "rightLeg"] = acquire(
            out,
            film,
            taken,
          );
        if (rides.length === 0) return publish(out, now);

        // Where a pedal is further than the leg reaches with its knee still bent, the foot points down about its ball, as a cyclist's ankle does through the bottom of the stroke.
        const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
          out.root,
          humanPostureHeading(out),
          out.joints.hips,
        );
        for (const { pedal, leg, ball, ankled } of rides) {
          const goal: IAutoMovieHumanLimbGoal | undefined = leg.read(limbs);
          if (goal === undefined) continue;
          const hip: IAutoMovieVector3 =
            pedal.side === "left" ? hips.left : hips.right;
          leg.write(
            limbs,
            ankled(
              // A pedalling foot bears on its ball, so where the ankle cannot give the foot its turn (at the top of the stroke) the ball stays on the pedal and the turn gives way; its knee bends forward, toward a point a thigh's length ahead of its hip (the bend hint picks the side only), whichever way the leg came onto it.
              {
                ...goal,
                contact: goal.contact ?? ball,
                bend: AutoMovieEngineVector3.add(
                  hip,
                  AutoMovieEngineQuaternion.rotateVector(
                    humanPostureHeading(out),
                    {
                      x: 0,
                      y: 0,
                      z: context.body.measure.thigh,
                    },
                  ),
                ),
              },
              hip,
              humanPostureHeading(out),
            ),
          );
        }
        return publish(out, now);
      };
      const writtenPosture: (t: number) => IAutoMovieMotionHumanPosture =
        prepareWritten(WorkingSeatRidePlan.postureOnly);
      const plan: WorkingSeatRidePlan.IPlan = {
        end: duration,
        events: [],
        contacts,

        ...(kept.holds.length === 0 ? {} : { holds: kept.holds }),

        // The seat sat on is passed on, so getting off after the ride still knows it.
        base: entered,
        posture: writtenPosture,
        postureWithFrame: prepareWritten(WorkingSeatRidePlan.withFrame),
      };
      // A pedal the leg cannot reach is refused, never stretched
      // (`placeRideFeet.reach`). Its search reads the seat's own geometry in
      // the frame the support stood in when the ride began: a free seat's
      // lean bends the spine above the hips, so only the part's stray, the
      // seat's and a posting lift move a pedal relative to its hip there. The
      // verdict reads the posture the ride samples, which also carries a
      // working seat's pelvic swing and an articulated saddle.
      if (rides.length !== 0) {
        const level: IAutoMovieQuaternion = humanPostureHeading(seated);
        const sittingHips: Record<AutoMovieHumanSide, IAutoMovieVector3> =
          hipsOf(seated.root, level, seated.joints.hips);
        // Each pedal's goal in the posture the ride sits in is fixed, and so is its ankle's turn.
        const sitting: ISitting[] = rides.map(
          ({ pedal, leg, strayed }: IPedalRide): ISitting => ({
            pedal,
            strayed,
            goal: leg.read(seated.limbs)!,
            turn: ankleRidePedalFoot.prepareTurn(
              context.body,
              pedal.side,
              HumanMountRider.KNEE,
              HumanMountRider.ANKLING,
            ),
          }),
        );
        placeRideFeet.reach({
          context,
          pedals,
          turns: (t: number): ankleRidePedalFoot.ITurn[] => {
            const film: number =
              context.offset + Math.min(duration, Math.max(0, t));
            const now: IAutoMovieRigidTransform = support.frame(film);
            const back: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.inverse(
                AutoMovieEngineQuaternion.multiply(now.rotation, turned),
              );
            const seat: IAutoMovieVector3 = AutoMovieEngineVector3.add(
              saddleStrayed === undefined
                ? { x: 0, y: 0, z: 0 }
                : saddleStrayed(film, now),
              AutoMovieEngineVector3.scale(
                AutoMovieEngineQuaternion.rotateVector(now.rotation, {
                  x: 0,
                  y: 1,
                  z: 0,
                }),
                posting.lift(t),
              ),
            );
            return sitting.map(
              ({ pedal, strayed, goal, turn }: ISitting): ankleRidePedalFoot.ITurn =>
                turn(
                  {
                    ...goal,
                    point: AutoMovieEngineVector3.add(
                      goal.point,
                      AutoMovieEngineQuaternion.rotateVector(
                        back,
                        AutoMovieEngineVector3.subtract(strayed(film, now), seat),
                      ),
                    ),
                  },
                  sittingHips[pedal.side],
                  level,
                ),
            );
          },
          posture: writtenPosture,
        });
      }
      if (placed.length !== 0)
        placeRideFeet.admit(
          context,
          placed,
          (t: number): IAutoMovieMotionHumanPosture => plan.posture(t),
          TAKE,
        );
      if (alternatives === undefined) return plan;
      // At TAKE both reach ratios and the trunk's lean are 1. Without other
      // ride phases, a carrier certified still through the action leaves the
      // authored posture, grip goals, floor goals and pair clearance fixed.
      const fixedStart: number | undefined =
        context.settled === true &&
        !placeFeet &&
        rising === undefined &&
        equestrian === undefined &&
        playback === undefined &&
        support.restsThrough?.(context.offset + duration) === true
          ? TAKE
          : undefined;
      return new WorkingSeatRidePlan(
        plan,
        context.body,
        alternatives,
        plan.postureWithFrame,
        fixedStart,
      );
  }
}

/*
 * A pedal with the reader of how far its part strayed and the reader of its
 * ankle.
 */
interface IPedalRide {
  pedal: placeRideFeet.IRidePedal;
  leg: ILeg;
  ball: IAutoMovieVector3;
  strayed: (
    film: number,
    now: IAutoMovieRigidTransform,
    sample?: AutoMovieEngineRigidCarrierSample.IRead,
  ) => IAutoMovieVector3;
  ankled: (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ) => IAutoMovieHumanLimbGoal;
}

/*
 * A leg's field of a posture's limbs: the reader of its goal and the writer of
 * a goal into a copy of the limbs.
 */
interface ILeg {
  read: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => void;
}

/*
 * The reader and the writer of a side's leg field.
 */
function prepareLeg(side: AutoMovieHumanSide): ILeg {
  return side === "left"
    ? {
        read: (limbs) => limbs.leftLeg,
        write: (limbs, goal): void => {
          limbs.leftLeg = goal;
        },
      }
    : {
        read: (limbs) => limbs.rightLeg,
        write: (limbs, goal): void => {
          limbs.rightLeg = goal;
        },
      };
}

/*
 * A pedal's reader of its stray and its goal in the posture the ride sits in.
 */
interface ISitting {
  pedal: placeRideFeet.IRidePedal;
  strayed: IPedalRide["strayed"];
  goal: IAutoMovieHumanLimbGoal;
  turn: ReturnType<typeof ankleRidePedalFoot.prepareTurn>;
}

/*
 * A placed foot's side with the reader of its acquisition of its surface.
 */
interface IAcquiring {
  side: AutoMovieHumanSide;
  acquire: ReturnType<typeof placeRideFeet.prepareAcquire>;
}

/*
 * The alternatives of `RideWrittenTipped`'s site.
 */
type RideWrittenTipped = "yaw" | "pitch" | "roll";

/*
 * The record of `IRideStridesC`'s site.
 */
type IRideStridesC = { time: number };
