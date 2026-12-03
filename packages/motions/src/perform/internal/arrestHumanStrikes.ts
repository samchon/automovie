import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineCompositionContact,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePlantChain,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { prepareHumanColliderDistanceBody } from "../../posture/internal/prepareHumanColliderDistance";
import { humanLimbChain } from "../../posture/internal/humanLimbChain";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanSegmentClock } from "./HumanSegmentClock";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";
import { composeHumanPerson } from "./composeHumanPerson";
import { composeHumanSegment } from "./composeHumanSegment";
import { humanMotionChannels } from "./humanMotionChannels";
import { prepareReadHumanFrame } from "./readHumanFrame";
import { prepareSweepHumanWeapon } from "./prepareSweepHumanWeapon";

/*
 * Where each striking limb first meets another body, and its arrest there as
 * data: the limb holds the place its end met the contact at. Each search reads
 * the bodies as the stops found before it leave them, whose readers are
 * prepared where the stops change.
 * Parameter self: The performance, every action placed.
 * Returns: The contacts, in time order.
 */
export function arrestHumanStrikes(
  self: IAutoMovieMotionHumanPerformanceState,
): IAutoMovieMotionHumanPerformanceState.IStrike[] {
  const strikes: readonly IStriking[] = self.people.flatMap(
    (person: IAutoMovieMotionHumanSegment.IPerson): IStriking[] =>
      person.segments.flatMap(
        (segment: IAutoMovieMotionHumanSegment): IStriking[] =>
          segment.motion.weapons.map(
            (weapon: IAutoMovieMotionHumanPreparedWeapon): IStriking => ({
              person,
              segment,
              weapon,
              limb: limbOf(weapon.bone),
              swept: prepareSweepHumanWeapon(self, person, segment, weapon),
            }),
          ),
      ),
  );
  if (strikes.length === 0) return [];
  const byWeapon: Map<string, IStriking> = new Map();
  for (const strike of strikes)
    if (!byWeapon.has(strike.swept.id)) byWeapon.set(strike.swept.id, strike);
  const events: readonly IAutoMovieResolveContactEvents.IEvent[] =
    AutoMovieEngineCompositionContact.prepareResolveEvents({
      weapons: strikes.map(
        (strike: IStriking): IHumanSweptWeapon => strike.swept,
      ),
      bodies: self.people.map(
        (
          person: IAutoMovieMotionHumanSegment.IPerson,
        ): IAutoMovieResolveContactEvents.IBody =>
          prepareBody(person, strikes, byWeapon),
      ),
      step: HumanSegmentClock.CONTACT,
    })(
      Math.min(...strikes.map((s: IStriking): number => s.swept.start)),
      Math.max(...strikes.map((s: IStriking): number => s.swept.end)),
    );
  const contacts: IAutoMovieMotionHumanPerformanceState.IStrike[] = events.map(
    (
      event: IAutoMovieResolveContactEvents.IEvent,
    ): IAutoMovieMotionHumanPerformanceState.IStrike => {
      const strike: IStriking = byWeapon.get(event.weapon)!;
      return {
        subject: strike.person.performer.subject,
        segment: strike.segment,
        weapon: strike.weapon,
        against: event.against,
        time: event.time,
        velocity: incomingVelocity(strike.swept, event.time),
      };
    },
  );
  for (const person of self.people) {
    if (!strikes.some((strike: IStriking): boolean => strike.person === person))
      continue;
    stopped(person, byWeapon, events).forEach(
      (segment: IAutoMovieMotionHumanSegment, i: number): void => {
        person.segments[i]!.stops = segment.stops;
        person.segments[i]!.motion = segment.motion;
      },
    );
    composeHumanPerson(person);
  }
  return contacts;
}

/* Differentiate the free path inside the weapon's live span. */
function incomingVelocity(
  weapon: IHumanSweptWeapon,
  t: number,
): IAutoMovieVector3 {
  const from: number = Math.max(weapon.start, t - HumanSegmentClock.CONTACT);
  const to: number =
    from < t ? t : Math.min(weapon.end, t + HumanSegmentClock.CONTACT);
  return to <= from
    ? AutoMovieEngineVector3.create()
    : AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(
          weapon.carried(to).position,
          weapon.carried(from).position,
        ),
        1 / (to - from),
      );
}

/*
 * One weapon of one placed action.
 */
interface IStriking {
  /* Its person. */
  person: IAutoMovieMotionHumanSegment.IPerson;

  /* Its action. */
  segment: IAutoMovieMotionHumanSegment;

  /* The weapon. */
  weapon: IAutoMovieMotionHumanPreparedWeapon;

  /* The limb it strikes with; none for a weapon on the head or the trunk. */
  limb: AutoMovieHumanLimb | undefined;

  /* The weapon as the search sweeps it. */
  swept: IHumanSweptWeapon;
}

/*
 * The limb a bone belongs to, a hand's digits among its arm.
 */
function limbOf(bone: AutoMovieHumanoidBone): AutoMovieHumanLimb | undefined {
  const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
  switch (channel) {
    case "leftArm":
    case "leftHand":
      return "leftArm";
    case "rightArm":
    case "rightHand":
      return "rightArm";
    case "leftLeg":
    case "rightLeg":
      return channel;
    default:
      return undefined;
  }
}

/*
 * A person's actions with the stops of their weapons, each composed again where
 * a stop changes it. A stop's goal is read on the action as the stops before it
 * leave it.
 */
function stopped(
  person: IAutoMovieMotionHumanSegment.IPerson,
  byWeapon: ReadonlyMap<string, IStriking>,
  stops: IAutoMovieResolveContactEvents.IStops,
): readonly IAutoMovieMotionHumanSegment[] {
  const contacts: Map<
    IAutoMovieMotionHumanSegment,
    IAutoMovieResolveContactEvents.IEvent[]
  > = new Map();
  let segments: readonly IAutoMovieMotionHumanSegment[] = person.segments;
  for (const event of stops) {
    const strike: IStriking = byWeapon.get(event.weapon)!;
    const { limb, weapon }: IStriking = strike;
    if (strike.person !== person) continue;
    let applicable: IAutoMovieResolveContactEvents.IEvent[] | undefined =
      contacts.get(strike.segment);
    if (applicable === undefined) {
      applicable = [];
      contacts.set(strike.segment, applicable);
    }
    applicable.push(event);
    // A stop reader can keep its prefix. Give it fresh records before the next
    // stop extends the prefix.
    const told: IAutoMovieMotionHumanPrepared | undefined =
      haltHumanMotion(
        strike.segment.motion,
        applicable.map(
          ({ weapon, against, time }): IAutoMovieMotionWeaponContact => ({
            weapon: byWeapon.get(weapon)!.weapon.id,
            against,
            time,
          }),
        ),
      );
    if (told === undefined && limb === undefined) continue;
    const previous: readonly IAutoMovieMotionHumanSegment[] = segments;
    segments = previous.map(
      (segment: IAutoMovieMotionHumanSegment): IAutoMovieMotionHumanSegment => {
        if (segment.index !== strike.segment.index) return segment;
        // An action that takes its stops itself shows its own dwell and
        // recoil; any other's limb holds its contact.
        if (told !== undefined) {
          const own: IAutoMovieMotionHumanSegment = {
            ...segment,
            motion: told,
          };
          return {
            ...own,
            composed: composeHumanSegment(
              { ...person, segments: previous },
              own,
            ),
          };
        }
        if (limb === undefined) return segment;
        const held: IAutoMovieMotionHumanSegment = {
          ...segment,
          stops: [
            ...segment.stops,
            {
              weapon: weapon.id,
              against: event.against,
              time: event.time,
              limb,
              goal: goal(person, previous, limb, event.time),
            },
          ],
        };
        return {
          ...held,
          composed: composeHumanSegment(
            { ...person, segments: previous },
            held,
          ),
        };
      },
    );
  }
  return segments;
}

/*
 * A motion that takes its stops itself, told of its contacts; none for any
 * other motion.
 */
export function haltHumanMotion(
  motion: IAutoMovieMotionHumanPrepared,
  contacts: readonly IAutoMovieMotionWeaponContact[],
): IAutoMovieMotionHumanPrepared | undefined {
  return motion.tracks.some(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "posture" && track.stop !== undefined,
  )
    ? {
        ...motion,
        tracks: motion.tracks.map(
          (
            track: IAutoMovieMotionHumanPreparedTrack,
          ): IAutoMovieMotionHumanPreparedTrack => {
            if (track.type !== "posture" || track.stop === undefined)
              return track;
            const { prepareRead: _prepareRead, ...base } = track;
            return { ...base, ...track.stop(contacts) };
          },
        ),
      }
    : undefined;
}

/*
 * A stopped limb's planted goal: its end joint and middle joint as its action
 * displays them at the stop.
 */
function goal(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segments: readonly IAutoMovieMotionHumanSegment[],
  limb: AutoMovieHumanLimb,
  time: number,
): IAutoMovieHumanLimbGoal {
  const chain: IAutoMoviePlantChain = humanLimbChain(limb);
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    person.performer.body,
    [chain.effector, chain.lower],
  )(
    prepareReadHumanFrame({
      performer: person.performer,
      initial: person.initial,
      standing: person.standing,
      ready: person.ready,
      segments,
    })(time).pose,
  );
  const end: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[chain.effector]]!;
  return {
    point: end.worldPosition,
    rotation: end.worldRotation,
    bend: bones[AutoMovieEngineBoneIndex[chain.lower]]!.worldPosition,
    planted: true,
  };
}

/*
 * A person's body as the contact search measures it.
 */
function prepareBody(
  person: IAutoMovieMotionHumanSegment.IPerson,
  strikes: readonly IStriking[],
  byWeapon: ReadonlyMap<string, IStriking>,
): IAutoMovieResolveContactEvents.IBody {
  const measured: (
    stops: IAutoMovieResolveContactEvents.IStops,
  ) => Measured = prepareMeasured(person, strikes, byWeapon);
  return {
    id: person.performer.subject,
    stopped: measured,
    ...measured([]),
  };
}

/*
 * A body's measures under the stops of a search.
 */
type Measured = Omit<IAutoMovieResolveContactEvents.IBody, "id" | "stopped">;

/*
 * A body's readers under stops. A body that shows no motion between two seconds
 * holds still there.
 *
 * The limb a weapon met may be striking too. Its capsule and the collider the
 * striker measured are two measures of that one limb, so the capsule nearest
 * the striker's axis stops with it.
 */
function prepareMeasured(
  person: IAutoMovieMotionHumanSegment.IPerson,
  strikes: readonly IStriking[],
  byWeapon: ReadonlyMap<string, IStriking>,
): (stops: IAutoMovieResolveContactEvents.IStops) => Measured {
  const { body } = person.performer;
  const own: readonly IStriking[] = strikes.filter(
    (strike: IStriking): boolean => strike.person === person,
  );
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const segmentOf: ReturnType<typeof prepareHumanColliderDistanceBody> =
    prepareHumanColliderDistanceBody(body);
  return (stops: IAutoMovieResolveContactEvents.IStops): Measured => {
    const segments: readonly IAutoMovieMotionHumanSegment[] = stopped(
      person,
      byWeapon,
      stops,
    );
    const frame: ReturnType<typeof prepareReadHumanFrame> =
      prepareReadHumanFrame({
        performer: person.performer,
        initial: person.initial,
        standing: person.standing,
        ready: person.ready,
        segments,
      });
    const still: (from: number, to: number) => boolean = prepareStill(
      person,
      segments,
    );
    const free: readonly IStriking[] = own.filter(
      ({ swept }: IStriking): boolean =>
        !stops.some(
          ({ weapon }: IAutoMovieResolveContactEvents.IEvent): boolean =>
            weapon === swept.id,
        ),
    );
    function bones(t: number): IAutoMovieResolvedBones {
      return posed(frame(t).pose);
    }
    return {
      distance: (point: IAutoMovieVector3, t: number): number =>
        segmentOf(bones(t))(point, point).distance,
      axis: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
        _stops: IAutoMovieResolveContactEvents.IStops,
        taper?: readonly [number, number],
      ): number => segmentOf(bones(t))(a, b, taper).distance,
      speed:
        (): IAutoMovieResolveContactEvents.Speed =>
        (from: number, to: number): number | undefined =>
          still(from, to) ? 0 : undefined,
      carried: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        t: number,
      ): string | undefined => {
        const limb: AutoMovieHumanLimb | undefined = limbOf(
          segmentOf(bones(t))(a, b).bone,
        );
        if (limb === undefined) return undefined;
        return free
          .filter(
            (strike: IStriking): boolean =>
              strike.limb === limb &&
              strike.swept.start <= t &&
              t < strike.swept.end,
          )
          .reduce<INearest | undefined>(
            (
              best: INearest | undefined,
              { swept }: IStriking,
            ): INearest | undefined => {
              const frame: IAutoMovieResolveContactEvents.IWeaponFrame =
                swept.carried(t);
              const distance: number =
                AutoMovieEngineMath.segmentSegmentDistance(
                  a,
                  b,
                  frame.position,
                  frame.tail!,
                );
              return best === undefined || distance < best.distance
                ? { id: swept.id, distance }
                : best;
            },
            undefined,
          )?.id;
      },
    };
  };
}

/*
 * A weapon and its distance from a striking one.
 */
interface INearest {
  /* The weapon's id. */
  id: string;

  /* The distance, metres. */
  distance: number;
}

/*
 * Whether a person's composed motion has no key between two seconds and no
 * live input, so their pose holds.
 */
function prepareStill(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segments: readonly IAutoMovieMotionHumanSegment[],
): (from: number, to: number) => boolean {
  const moving: readonly IMoving[] = segments.map(
    (segment: IAutoMovieMotionHumanSegment): IMoving => ({
      start: segment.entryTime,
      end:
        segment.motion.inputs.length === 0 &&
        humanMotionChannels(segment.composed.motion).length === 0
          ? segment.offset + segment.motion.end
          : Infinity,
    }),
  );
  const layered: boolean = person.layers.length !== 0;
  return (from: number, to: number): boolean =>
    moving.every(
      ({ start, end }: IMoving): boolean => start > to || end <= from,
    ) && !layered;
}

/*
 * The film seconds an action may move the body in.
 */
interface IMoving {
  /* The first. */
  start: number;

  /* The last. */
  end: number;
}
