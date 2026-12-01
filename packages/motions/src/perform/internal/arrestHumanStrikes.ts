import { AutoMovieEngineCompositionContact } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanSegmentClock } from "./HumanSegmentClock";
import { composeHumanPerson } from "./composeHumanPerson";
import { humanMotionChannels } from "./humanMotionChannels";
import { readHumanFrame } from "./readHumanFrame";
import { sweepHumanWeapon } from "./sweepHumanWeapon";
import { humanCollidersDistance } from "../../posture/internal/humanCollidersDistance";
import { humanCollidersDistanceToSegment } from "../../posture/internal/humanCollidersDistanceToSegment";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";

/*
 * Where each striking limb first meets another body, and its arrest there as
 * data: the limb holds the joints it met the contact with. Found once on the
 * placed motions, whose paths an arrest only shortens, so no motion is prepared
 * again.
 */
export function arrestHumanStrikes(
  self: IAutoMovieMotionHumanPerformanceState,
): void {
  const strikes: readonly IStriking[] = self.people.flatMap(
    (person: IAutoMovieMotionHumanSegment.IPerson): IStriking[] =>
      person.segments.flatMap(
        (segment: IAutoMovieMotionHumanSegment): IStriking[] =>
          segment.motion.weapons.map(
            (weapon: IAutoMovieMotionHumanPreparedWeapon): IStriking => ({
              person,
              segment,
              weapon,
              swept: sweepHumanWeapon(
                self,
                person.performer.subject,
                segment,
                weapon,
              ),
            }),
          ),
      ),
  );
  if (strikes.length === 0) return;
  const bodies: readonly IAutoMovieResolveContactEvents.IBody[] = [
    ...self.people,
  ].map(
    (
      person: IAutoMovieMotionHumanSegment.IPerson,
    ): IAutoMovieResolveContactEvents.IBody => body(self, person),
  );
  const events: readonly IAutoMovieResolveContactEvents.IEvent[] =
    AutoMovieEngineCompositionContact.resolveEvents({
      weapons: strikes.map(
        (strike: IStriking): IHumanSweptWeapon =>
          strike.swept,
      ),
      bodies: [...bodies],
      from: Math.min(...strikes.map((s: IStriking): number => s.swept.from)),
      to: Math.max(...strikes.map((s: IStriking): number => s.swept.to)),
      step: HumanSegmentClock.CONTACT,
    });
  for (const event of events) {
    const strike: IStriking = strikes.find(
      (each: IStriking): boolean => each.swept.id === event.weapon,
    )!;
    strike.segment.stops = [
      ...strike.segment.stops,
      {
        weapon: strike.weapon.id,
        against: event.against,
        seconds: event.seconds,
        joints: limb(strike, event.seconds),
      },
    ];
    self.strikes.push({
      subject: strike.person.performer.subject,
      segment: strike.segment,
      weapon: strike.weapon,
      against: event.against,
      seconds: event.seconds,
    });
  }
  for (const person of self.people)
    if (strikes.some((strike: IStriking): boolean => strike.person === person))
      composeHumanPerson(person);
}

/*
 * One weapon of one placed action.
 */
interface IStriking {
  person: IAutoMovieMotionHumanSegment.IPerson;
  segment: IAutoMovieMotionHumanSegment;
  weapon: IAutoMovieMotionHumanPreparedWeapon;
  swept: IHumanSweptWeapon;
}

/*
 * A person's body as the contact search measures it. A body that shows no
 * motion between two seconds holds still there.
 */
function body(
  self: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
): IAutoMovieResolveContactEvents.IBody {
  const requested: readonly AutoMovieHumanoidBone[] =
    person.performer.body.skeleton.bones.map(
      ({ bone }: IAutoMovieBone): AutoMovieHumanoidBone => bone,
    );
  function bones(
    seconds: number,
  ): IAutoMovieResolvedBones {
    return HumanPerformanceRead.bones(
      self,
      person.performer.subject,
      seconds,
      requested,
    );
  }
  return {
    id: person.performer.subject,
    distance: (point: IAutoMovieVector3, seconds: number): number =>
      humanCollidersDistance(person.performer.body, bones(seconds), point)
        .distance,
    axis: (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      seconds: number,
      _stops: IAutoMovieResolveContactEvents.IStops,
      taper?: readonly [number, number],
    ): number =>
      humanCollidersDistanceToSegment(
        person.performer.body,
        bones(seconds),
        a,
        b,
        taper,
      ).distance,
    speed:
      (): IAutoMovieResolveContactEvents.Speed =>
      (from: number, to: number): number | undefined =>
        still(person, from, to) ? 0 : undefined,
  };
}

/*
 * Whether a person's composed motion has no key between two seconds and no
 * live input, so their pose holds.
 */
function still(
  person: IAutoMovieMotionHumanSegment.IPerson,
  from: number,
  to: number,
): boolean {
  return (
    person.segments.every(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.entryTime > to ||
        (segment.start + segment.motion.duration < from &&
          segment.motion.inputs.length === 0 &&
          humanMotionChannels(segment.composed.motion).length === 0),
    ) && person.layers.length === 0
  );
}

/*
 * A striking limb's joints at a film second.
 */
function limb(
  strike: IStriking,
  seconds: number,
): IAutoMovieMotionHumanPosture["joints"] {
  const shown: IAutoMovieMotionHumanPosture["joints"] = readHumanFrame(
    strike.person,
    seconds,
  ).posture.joints;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(shown) as AutoMovieHumanoidBone[])
    if (motionHumanChannel(bone) === motionHumanChannel(strike.weapon.bone))
      joints[bone] = shown[bone]!;
  return joints;
}
