import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineText,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import {
  IAutoMovieResolvedBones,
  type AutoMovieMotionHumanChannel,
  type AutoMovieHumanoidBone,
  type AutoMovieHumanoidRegion,
  type IAutoMovieHumanoidSurfaces,
  type IAutoMovieInteractionEvent,
  type IAutoMovieMotionHumanBody,
  type IAutoMovieMotionHumanPerformanceState,
  type IAutoMovieMotionHumanPropFlight,
  type IAutoMovieMotionHumanPropOutcome,
  type IAutoMovieMotionHumanSegment,
  type IAutoMovieResolvedBone,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBlastImpulse } from "./readHumanBlastImpulse";
import { HumanSegmentClock } from "./HumanSegmentClock";
import { prepareSweepHumanWeapon } from "./sweepHumanWeapon";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPropFlight } from "./HumanPropFlight";
import { prepareHumanCollidersNearest } from "../../posture/internal/humanCollidersNearest";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";

/*
 * The hit record of a performance: every contact that strikes a person or a
 * thing, as the one shared record (`IAutoMovieInteractionEvent`) a reaction, a
 * force, a breakage or a review reads. Three producers write it:
 *
 * - Melee stops: each weapon's resolved first contact with another person
 *   (`HumanPerformanceContacts`), its velocity the central difference of the
 *   weapon's free path over the contact scan's step, its mass the striking
 *   limb's distal long segment's from the striker's profile (the forearm or the
 *   shank; provisional, since no source on effective striking mass has been
 *   read, and Walilko, Viano and Bir 2005 measured far more for an Olympic
 *   punch), its outcome `stick`, the limb stopping on the body;
 * - Blasts: one hit per person within a blast's radius (`readHumanBlastImpulse`), with an
 *   impulse along the line from the blast to the nearest point of their
 *   colliders and no mass;
 * - Flights: each first and continuation contact (`HumanPropFlight`), with the
 *   prop's incoming velocity and mass, its outcome and outgoing velocity.
 *
 * A hit on a person names the bone it struck and the region nearest the point;
 * its normal is the struck surface's outward normal. Hits are in time order,
 * with ties sorted by event id.
 */
export namespace HumanPerformanceHits {
  /*
   * Every hit of the performance in time order, or those on one subject.
   * Parameter self: The placed performance.
   * Parameter subject: The struck person or prop; every hit when absent.
   * Returns: The hits.
   */
  export function hits(
    self: IAutoMovieMotionHumanPerformanceState,
    subject?: string,
  ): readonly IAutoMovieInteractionEvent[] {
    // The hits the performance prepared, or, while the schedule is resolved,
    // those the placed performance gives now.
    const all: readonly IAutoMovieInteractionEvent[] = self.hits ?? solve(self);
    return subject === undefined
      ? all
      : all.filter(
          (h: IAutoMovieInteractionEvent): boolean => h.target === subject,
        );
  }

  /*
   * Every hit of the performance as it is placed now, in time order with ties
   * by event id: what the performance prepares once every action, stop and
   * flight is resolved (`IAutoMovieMotionHumanPerformanceState.hits`).
   * Parameter self: The placed performance.
   * Returns: The hits.
   */
  export function solve(
    self: IAutoMovieMotionHumanPerformanceState,
  ): IAutoMovieInteractionEvent[] {
    const people: readonly IStruck[] = self.people.map(
      (person: IAutoMovieMotionHumanSegment.IPerson): IStruck =>
        prepareStruck(self, person),
    );
    return [
      ...melee(self, people),
      ...blasts(self, people),
      ...flights(self, people),
    ].sort(
      (a: IAutoMovieInteractionEvent, b: IAutoMovieInteractionEvent): number =>
        a.time - b.time || AutoMovieEngineText.compareCodeUnits(a.id, b.id),
    );
  }

  /*
   * The melee stops.
   */
  function melee(
    self: IAutoMovieMotionHumanPerformanceState,
    people: readonly IStruck[],
  ): IAutoMovieInteractionEvent[] {
    return self.strikes.map(
      (
        strike: IAutoMovieMotionHumanPerformanceState.IStrike,
      ): IAutoMovieInteractionEvent => {
        const t: number = strike.time;
        const striker: IAutoMovieMotionHumanSegment.IPerson =
          HumanPerformanceRead.person(self, strike.subject);
        const swept: IHumanSweptWeapon = prepareSweepHumanWeapon(
          self,
          striker,
          strike.segment,
          strike.weapon,
        );
        const point: IAutoMovieVector3 = swept.position(t);
        const end: IAutoMovieVector3 = swept.tail(t);
        const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(
            point,
            swept.position(t - HumanSegmentClock.CONTACT),
          ),
          1 / HumanSegmentClock.CONTACT,
        );
        const struck: IPersonResult = named(
          self,
          people,
          strike.against,
        ).nearest(t, point, end);
        const mass: number | undefined = distalMass(
          striker.performer.body,
          distal(motionHumanChannel(strike.weapon.bone)),
        );
        return {
          id: `hit:${strike.subject}:${strike.weapon.id}:${strike.against}:${t.toFixed(6)}`,
          kind: "hit",
          source: "collisionSolver",
          time: t,
          actor: strike.subject,
          target: strike.against,
          object: null,
          point: struck.point,
          actionIndex: strike.segment.entry,
          reaction: null,
          bone: struck.bone,
          region: struck.region,
          velocity,
          normal: struck.normal,
          ...(mass === undefined ? {} : { mass }),
          outcome: "stick",
          exit: { x: 0, y: 0, z: 0 },
        };
      },
    );
  }

  /*
   * The blasts' hits.
   */
  function blasts(
    self: IAutoMovieMotionHumanPerformanceState,
    people: readonly IStruck[],
  ): IAutoMovieInteractionEvent[] {
    const out: IAutoMovieInteractionEvent[] = [];
    for (const blast of self.blasts) {
      const t: number = HumanPerformanceLayers.instant(self, blast.time);
      for (const { subject, nearest } of people) {
        const struck: IPersonResult = nearest(t, blast.point, blast.point);
        if (struck.distance > blast.radius) continue;
        const away: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          struck.point,
          blast.point,
        );
        const reach: number = AutoMovieEngineVector3.length(away);
        const along: IAutoMovieVector3 =
          reach > 0
            ? AutoMovieEngineVector3.scale(away, 1 / reach)
            : struck.normal;
        out.push({
          id: `blast:${blast.id}:${subject}`,
          kind: "hit",
          source: "impactOutput",
          time: t,
          actor: null,
          target: subject,
          object: blast.id,
          point: struck.point,
          actionIndex: null,
          reaction: null,
          bone: struck.bone,
          region: struck.region,
          normal: struck.normal,
          impulse: AutoMovieEngineVector3.scale(
            along,
            readHumanBlastImpulse(blast, reach),
          ),
        });
      }
    }
    return out;
  }

  /*
   * Each recorded impact, with the departure from the following leg if one
   * exists.
   */
  function flights(
    self: IAutoMovieMotionHumanPerformanceState,
    people: readonly IStruck[],
  ): IAutoMovieInteractionEvent[] {
    const out: IAutoMovieInteractionEvent[] = [];
    for (const { prop } of self.props) {
      const flown: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
        HumanPropFlight.prepareFlights(self, prop.subject)();
      const bases: readonly string[] = flown.map(
        (f: IAutoMovieMotionHumanPropFlight.IFlight): string =>
          `flight:${f.prop}:${f.launch.toFixed(6)}`,
      );
      for (const [k, f] of flown.entries()) {
        let contact: IAutoMovieMotionHumanPropFlight.IContact | undefined =
          f.contact;
        let time: number = f.end;
        const base: string = bases[k]!;
        const occurrence: number = bases
          .slice(0, k)
          .filter((other: string): boolean => other === base).length;
        const id: string =
          occurrence === 0 ? base : `${base}:launch:${occurrence}`;
        for (let index: number = 0; contact !== undefined; ++index) {
          const next: IAutoMovieMotionHumanPropOutcome.ILeg | undefined =
            f.legs?.[index];
          const struck: IAutoMovieMotionHumanPropFlight.IStruck =
            contact.struck;
          const region: AutoMovieHumanoidRegion | undefined =
            struck.kind === "person"
              ? named(self, people, struck.subject).region(time, contact.point)
              : undefined;
          out.push({
            id: index === 0 ? id : `${id}:${index}`,
            kind: struck.kind === "ground" ? "contact" : "hit",
            source: "collisionSolver",
            time,
            actor: f.source.subject,
            target: struck.kind === "ground" ? null : struck.subject,
            object: f.prop,
            point: contact.point,
            actionIndex: f.source.entry,
            reaction: null,
            ...(struck.kind === "person" ? { bone: struck.bone } : {}),
            ...(region === undefined ? {} : { region }),
            velocity: contact.velocity,
            normal: contact.normal,
            ...(prop.body === undefined ? {} : { mass: prop.body.mass }),
            outcome: contact.outcome,
            exit:
              next === undefined
                ? { x: 0, y: 0, z: 0 }
                : next.at(next.start).velocity,
          });

          // The outgoing leg's end carries the next impact on the launch clock.
          if (next === undefined) break;
          contact = next.contact;
          time = f.launch + next.end;
        }
      }
    }
    return out;
  }

  /*
   * A person as the hit record reads them.
   */
  interface IStruck {
    /*
     * Their subject.
     */
    subject: string;

    /*
     * Where a segment meets them at a film second: the bone, the surface point,
     * its normal and the nearest region.
     */
    nearest: (
      t: number,
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
    ) => IPersonResult;

    /*
     * Their region nearest a point at a film second.
     */
    region: (
      t: number,
      point: IAutoMovieVector3,
    ) => AutoMovieHumanoidRegion | undefined;
  }

  /*
   * A person as the hit record reads them: the bones each reading resolves are
   * the regions' owners, and for contact the colliders' too.
   */
  function prepareStruck(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
  ): IStruck {
    const { subject, body } = person.performer;
    const frames: IRegions = regionFrames(body);
    const owners: readonly AutoMovieHumanoidBone[] = frames.map(
      ([, frame]): AutoMovieHumanoidBone => frame.bone,
    );
    const contact: (t: number) => IAutoMovieResolvedBones =
      HumanPerformanceRead.prepareBones(self, subject, [
        ...body.colliders.bones,
        ...owners,
      ]);
    const regions: (t: number) => IAutoMovieResolvedBones =
      HumanPerformanceRead.prepareBones(self, subject, owners);
    const nearestRegion: ReturnType<typeof prepareNearestRegion> =
      prepareNearestRegion(frames);
    const nearestOf: ReturnType<typeof prepareHumanCollidersNearest> =
      prepareHumanCollidersNearest(body);
    return {
      subject,
      nearest: (
        t: number,
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
      ): IPersonResult => {
        const bones: IAutoMovieResolvedBones = contact(t);
        const near = nearestOf(bones)(a, b);
        const region: AutoMovieHumanoidRegion | undefined = nearestRegion(
          bones,
          near.point,
        );
        return { ...near, ...(region === undefined ? {} : { region }) };
      },
      region: (
        t: number,
        point: IAutoMovieVector3,
      ): AutoMovieHumanoidRegion | undefined =>
        nearestRegion(regions(t), point),
    };
  }

  /*
   * A person a hit names, resolved from the subject once; refused, listing the
   * available performers, where the performance declares none under it.
   */
  function named(
    self: IAutoMovieMotionHumanPerformanceState,
    people: readonly IStruck[],
    subject: string,
  ): IStruck {
    const place: number = self.people.findIndex(
      ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
        performer.subject === subject,
    );
    // A subject no person of the performance has is refused by the owner.
    if (place < 0) HumanPerformanceRead.person(self, subject);
    return people[place]!;
  }

  /*
   * The body's named region whose point lies nearest a world point.
   */
  function prepareNearestRegion(
    frames: IRegions,
  ): (
    bones: IAutoMovieResolvedBones,
    point: IAutoMovieVector3,
  ) => AutoMovieHumanoidRegion | undefined {
    const indices: readonly number[] = frames.map(
      ([, frame]): number => AutoMovieEngineBoneIndex[frame.bone],
    );
    const points: readonly ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
    >[] = frames.map(([, frame]) =>
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        frame,
      ),
    );
    return (
      bones: IAutoMovieResolvedBones,
      point: IAutoMovieVector3,
    ): AutoMovieHumanoidRegion | undefined => {
      let best: AutoMovieHumanoidRegion | undefined;
      let nearest: number = Infinity;
      for (let i: number = 0; i < frames.length; ++i) {
        const [region] = frames[i]!;
        const bone: IAutoMovieResolvedBone | undefined = bones[indices[i]!];
        if (bone === undefined) continue;
        const distance: number = AutoMovieEngineVector3.distance(
          points[i]!(bone),
          point,
        );
        if (best === undefined || distance < nearest) {
          best = region;
          nearest = distance;
        }
      }
      return best;
    };
  }

  /*
   * The distal segment of the limb a striking weapon's channel names.
   */
  function distal(channel: AutoMovieMotionHumanChannel): IDistal {
    switch (channel) {
      case "leftArm":
        return "leftLowerArm";
      case "rightArm":
        return "rightLowerArm";
      case "leftLeg":
      case "leftHand":
        return "leftLowerLeg";
      default:
        return "rightLowerLeg";
    }
  }

  /*
   * The four original distal source segments emitted by the melee limb mapping.
   */
  type IDistal =
    | "leftLowerArm"
    | "rightLowerArm"
    | "leftLowerLeg"
    | "rightLowerLeg";

  /*
   * The profile's mass of a distal segment, its first record of the bone; none
   * when the profile has none.
   */
  function distalMass(
    body: IAutoMovieMotionHumanBody,
    bone: IDistal,
  ): number | undefined {
    return body.profile.segments.find(
      (
        segment: IAutoMovieMotionHumanBody["profile"]["segments"][number],
      ): boolean => segment.bone === bone,
    )?.mass;
  }

  /*
   * The body's regions with their bone-local frames, in the body's entry order,
   * which strict first-minimum selection keeps.
   */
  function regionFrames(body: IAutoMovieMotionHumanBody): IRegions {
    return Object.entries(body.surfaces.regions) as IRegions;
  }

  /*
   * The body's original entry order, used unchanged by strict first-minimum
   * selection.
   */
  type IRegions = readonly (readonly [
    AutoMovieHumanoidRegion,
    IAutoMovieHumanoidSurfaces.IFrame,
  ])[];
}

/*
 * The record of `IPersonResult`'s site.
 */
type IPersonResult = {
  distance: number;
  bone: AutoMovieHumanoidBone;
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  region?: AutoMovieHumanoidRegion;
};
