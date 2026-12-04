import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSoftBody,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchorBinding,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanObjectCord } from "./HumanObjectCord";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import {
  readHumanPerformancePerson,
} from "../../internal/human-performance-reading/readHumanPerformancePerson";
import {
  findHumanProp,
} from "../../internal/action-placement";
import { placeHumanSoftBoundaryAnchor as place } from "./placeHumanSoftBoundaryAnchor";

/*
 * Companion of prepareHumanPerformanceSoftBoundary: the grip record, the bone
 * reader and the small helpers the soft pass shares.
 */
export namespace HumanPerformanceSoftBoundary {
  /*
   * A grip that binds a particle to a hand's socket for a window.
   */
  export interface IGripAnchor {
    /*
     * The particle held.
     */
    particle: number;

    /*
     * The gripping person.
     */
    person: string;

    /*
     * The gripping hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The grip's first film second.
     */
    start: number;

    /*
     * The grip's last film second.
     */
    end: number;

    /* The world point of its hand's socket by replay step. */
    place: (k: number) => IAutoMovieVector3;
  }

  /*
   * A person's displayed bones by step.
   */
  export type BoneReader = (
    person: string,
  ) => (k: number) => IAutoMovieResolvedBones;

  /*
   * Read the bones named by moving anchors, capsule endpoints and skin weights.
   * Add the grip hand during each grip's step window. The provisional and
   * settled solves share the prepared reads.
   * Parameter state: The performance.
   * Parameter domain: The soft domain as seeded.
   * Parameter windows: The grip windows on the prop, clipped to the performance.
   * Parameter count: The domain's last step.
   * Parameter dt: The domain's fixed step, seconds.
   * Returns: The bones by person and step.
   */
  export function prepareBones(
    state: IAutoMovieMotionHumanPerformanceState,
    domain: IAutoMovieMotionHumanProp.ISoftDomain,
    windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    count: number,
    dt: number,
  ): BoneReader {
    const actors: Map<string, ISoftBoneDemand> = new Map();
    const demandOf = (subject: string): ISoftBoneDemand => {
      let found: ISoftBoneDemand | undefined = actors.get(subject);
      if (found === undefined) {
        readHumanPerformancePerson(state, subject);
        found = { fixed: new Set(), windows: [] };
        actors.set(subject, found);
      }
      return found;
    };
    for (const { binding } of domain.anchors)
      if (binding?.kind === "actor-bone")
        demandOf(binding.actor).fixed.add(binding.bone);
    for (const collider of domain.colliders) {
      if (collider.kind !== "body-capsule") continue;
      const fixed: Set<AutoMovieHumanoidBone> = demandOf(collider.actor).fixed;
      fixed.add(collider.capsule.from);
      fixed.add(collider.capsule.to);
    }
    if ("lattice" in domain && domain.skin !== undefined && domain.skin !== null) {
      const { skin } = domain;
      const fixed: Set<AutoMovieHumanoidBone> = demandOf(skin.actor).fixed;
      for (const particle of skin.particles)
        for (const { bone } of particle.weights) fixed.add(bone);
    }
    for (const { subject, side, start, end } of windows)
      demandOf(subject).windows.push({
        first: Math.max(0, Math.floor(start / dt)),
        last: Math.min(count, Math.ceil(end / dt)),
        hand: side === "left" ? 1 : 2,
      });

    // Keep one forward-kinematics demand for each hand combination. Like ozz's
    // LocalToModelJob bounds, the engine reads only the requested hierarchy.
    // https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/include/ozz/animation/runtime/local_to_model_job.h#L84-L107
    const read: Map<string, readonly (IAutoMovieResolvedBones | undefined)[]> =
      new Map();
    for (const { performer: { subject } } of state.people) {
      const demand: ISoftBoneDemand | undefined = actors.get(subject);
      if (demand === undefined) continue;
      const readers: ((time: number) => IAutoMovieResolvedBones)[] = [];
      const samples: (IAutoMovieResolvedBones | undefined)[] = Array.from(
        { length: count + 1 },
        (_: unknown, k: number): IAutoMovieResolvedBones | undefined => {
          let hands: number = 0;
          for (const { first, last, hand } of demand.windows)
            if (first <= k && k <= last) hands |= hand;
          if (hands === 0 && demand.fixed.size === 0) return undefined;
          let shown: ((time: number) => IAutoMovieResolvedBones) | undefined =
            readers[hands];
          if (shown === undefined) {
            const names: Set<AutoMovieHumanoidBone> = new Set(demand.fixed);
            if ((hands & 1) !== 0) names.add("leftHand");
            if ((hands & 2) !== 0) names.add("rightHand");
            shown = prepareHumanPerformanceBones(state, subject, [
              ...names,
            ]);
            readers[hands] = shown;
          }
          return shown(k * dt);
        },
      );
      read.set(subject, samples);
    }
    return (person: string): ((k: number) => IAutoMovieResolvedBones) => {
      const samples: readonly (IAutoMovieResolvedBones | undefined)[] =
        read.get(person)!;
      const empty: IAutoMovieResolvedBones = [];
      return (k: number): IAutoMovieResolvedBones => samples[k] ?? empty;
    };
  }

  /*
   * The grips holding particles at a second, in input order. On a shared
   * particle, the most recent active close owns the boundary and its load.
   */
  export function selectOwners(
    grips: readonly IGripAnchor[],
    t: number,
  ): IGripAnchor[] {
    const held: Map<number, IGripAnchor> = new Map();
    for (const grip of grips) {
      if (grip.start > t || t >= grip.end) continue;
      const previous: IGripAnchor | undefined = held.get(grip.particle);
      if (previous === undefined || grip.start >= previous.start)
        held.set(grip.particle, grip);
    }
    return grips.filter(
      (grip: IGripAnchor): boolean => held.get(grip.particle) === grip,
    );
  }

  /* Prepare each hand's fixed socket and bone reader once for all replays. */
  export function prepareGripSockets(
    state: IAutoMovieMotionHumanPerformanceState,
    bones: BoneReader,
    windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  ): (person: string, side: AutoMovieHumanSide) => (k: number) => IAutoMovieVector3 {
    const hands = new Map<string, Map<AutoMovieHumanSide, (k: number) => IAutoMovieVector3>>();
    for (const { subject, side } of windows) {
      let own = hands.get(subject);
      if (own === undefined) hands.set(subject, (own = new Map()));
      if (!own.has(side)) own.set(side, prepareGripSocket(state, bones, subject, side));
    }
    return (person, side) => hands.get(person)!.get(side)!;
  }

  /*
   * Seed the actual first placement and reuse model-span samples across grip
   * replays.
   */
  export function seed(
    state: IAutoMovieMotionHumanPerformanceState,
    domain: IAutoMovieMotionHumanProp.ISoftDomain,
    span: IAutoMovieMotionHumanProp.ISoftSpan | undefined,
    count: number,
  ): IHumanPerformanceSoftBoundarySeedResult {
    if (span === undefined) return { seed: domain };
    if (!("lattice" in domain))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "softSpan",
        value: span.id,
        reason: `the indexed cloth ${domain.id} has no lattice cord endpoints`,
        fix: "bind the cloth's individual particles with authored anchors",
      });

    const placed: (t: number) => IAutoMovieMotionHumanObject.ISpanEnds =
      preparePlacedSpan(state, domain, span);
    const initial: IAutoMovieMotionHumanObject.ISpanEnds = placed(0);
    const seed: IAutoMovieSoftBodyDomain =
      span.length === undefined
        ? domain
        : {
            ...domain,
            rest: HumanObjectCord.rest(
              span.id,
              initial,
              span.length,
              domain.lattice.rows - 1,
              domain.solver.gravity,
            ),
          };
    const spans: IAutoMovieMotionHumanObject.ISpanEnds[] = [initial];
    const dt: number = domain.solver.fixedStepDuration;
    for (let step: number = 1; step <= count; ++step)
      spans.push(placed(step * dt));
    return { seed, spans };
  }

  /*
   * Step 0's positions: the rest with the first boundary's anchors applied, as
   * the engine starts.
   */
  export function rest(
    domain: IAutoMovieMotionHumanProp.ISoftDomain,
    first: IAutoMovieSoftBodyBoundarySample,
  ): number[] {
    const out: number[] =
      AutoMovieEngineSoftBody.softBodyRestConfiguration(domain);
    for (const a of first.anchors) {
      out[a.particle * 3] = a.position.x;
      out[a.particle * 3 + 1] = a.position.y;
      out[a.particle * 3 + 2] = a.position.z;
    }
    return out;
  }

  /** The bones an actor's fixed boundaries and grip windows read. */
  interface ISoftBoneDemand {
    readonly fixed: Set<AutoMovieHumanoidBone>;
    readonly windows: IGripBoneWindow[];
  }

  /** The inclusive steps where a hand can supply a grip observation. */
  interface IGripBoneWindow {
    first: number;
    last: number;
    hand: 1 | 2;
  }

  /*
   * A hand's grip socket in the world at a step.
   */
  function prepareGripSocket(
    state: IAutoMovieMotionHumanPerformanceState,
    bones: BoneReader,
    person: string,
    side: AutoMovieHumanSide,
  ): (k: number) => IAutoMovieVector3 {
    const { sockets } = readHumanPerformancePerson(state, person).performer
      .body.surfaces;
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      sockets[side === "left" ? "gripLeft" : "gripRight"];
    const read: (k: number) => IAutoMovieResolvedBones = bones(person);
    const index: number = AutoMovieEngineBoneIndex[`${side}Hand`];
    return (k: number): IAutoMovieVector3 => {
      const hand: IAutoMovieResolvedBone = read(k)[index]!;
      return AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          hand.worldRotation,
          socket.point,
        ),
      );
    };
  }

  /*
   * The record of `IHumanPerformanceSoftBoundarySeedResult`'s site.
   */
  type IHumanPerformanceSoftBoundarySeedResult = {
    seed: IAutoMovieMotionHumanProp.ISoftDomain;
    spans?: readonly IAutoMovieMotionHumanObject.ISpanEnds[];
  };

  /*
   * The owner's span ends in world metres, from one prop frame and at most one
   * posed model read.
   */
  function preparePlacedSpan(
    state: IAutoMovieMotionHumanPerformanceState,
    domain: IAutoMovieSoftBodyDomain,
    binding: IAutoMovieMotionHumanProp.ISoftSpan,
  ): (t: number) => IAutoMovieMotionHumanObject.ISpanEnds {
    const owner: IAutoMovieMotionHumanProp | undefined = findHumanProp(
      state,
      binding.owner,
    )?.prop;
    const from: IAutoMovieSoftAnchorBinding | undefined =
      domain.anchors[0]?.binding;
    const to: IAutoMovieSoftAnchorBinding | undefined =
      domain.anchors[1]?.binding;
    const displayed: ReturnType<typeof prepareHumanPerformanceProp> =
      prepareHumanPerformanceProp(state, binding.owner);
    const driven: ReturnType<typeof HumanPerformanceObject.prepareDriven> | undefined =
      owner === undefined
        ? undefined
        : HumanPerformanceObject.prepareDriven(state, owner);
    return (t: number): IAutoMovieMotionHumanObject.ISpanEnds => {
      const frame: IAutoMovieRigidTransform = displayed(t);
      const posed: IAutoMovieMotionHumanProp.IPosed | undefined = driven?.(t);
      if (posed !== undefined) {
        if (posed.span === undefined)
          throw new Error(
            `Prop "${binding.owner}" does not supply posed endpoints for span "${binding.id}".`,
          );
        const ends: IAutoMovieMotionHumanObject.ISpanEnds = posed.span(
          binding.id,
        );
        return { from: place(frame, ends.from), to: place(frame, ends.to) };
      }
      if (
        from?.kind !== "node" ||
        to?.kind !== "node" ||
        from.node !== binding.owner ||
        to.node !== binding.owner
      )
        throw new Error(
          `Cord "${domain.id}" needs both of its model span anchors.`,
        );
      return { from: place(frame, from.offset), to: place(frame, to.offset) };
    };
  }
}
