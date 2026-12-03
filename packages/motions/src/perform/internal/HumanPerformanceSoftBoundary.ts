import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSoftBody,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieHumanoidSurfaces, IAutoMovieMotionHumanObject, IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanProp, IAutoMovieMotionHumanSegment, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieRigidTransform, IAutoMovieSoftAnchor, IAutoMovieSoftAnchorBinding, IAutoMovieSoftBodyBoundarySample, IAutoMovieSoftBodyDomain, IAutoMovieSoftCollider, IAutoMovieSoftSkin, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanObjectCord } from "./HumanObjectCord";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { findHumanProp } from "./findHumanProp";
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
   * The displayed bones a soft pass reads, read before its solves: every step
   * of each person a moving anchor (`actor-bone`), a body capsule or the skin
   * names, and
   * the steps of each grip window for its gripping person. The provisional
   * and settled solves share these bone reads.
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
    const skin: IAutoMovieSoftSkin | null =
      "lattice" in domain ? (domain.skin ?? null) : null;
    const actors: readonly string[] = [
      ...domain.anchors.flatMap((anchor: IAutoMovieSoftAnchor): string[] =>
        anchor.binding?.kind === "actor-bone" ? [anchor.binding.actor] : [],
      ),
      ...domain.colliders.flatMap((collider: IAutoMovieSoftCollider): string[] =>
        collider.kind === "body-capsule" ? [collider.actor] : [],
      ),
      ...(skin === null ? [] : [skin.actor]),
    ];
    for (const subject of [
      ...actors,
      ...windows.map(
        (window: IAutoMovieMotionHumanPerformanceState.IGrip): string =>
          window.subject,
      ),
    ])
      HumanPerformanceRead.person(state, subject);

    // A grip's particle is bound from the step nearest its closing second and
    // its socket read at every step it holds.
    const read: readonly IRead[] = state.people.map(
      ({ performer: { subject } }: IAutoMovieMotionHumanSegment.IPerson): IRead => {
        const acts: boolean = actors.includes(subject);
        const own: readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
          windows.filter(
            (window: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
              window.subject === subject,
          );
        const shown: ReturnType<typeof HumanPerformanceRead.prepareBones> =
          HumanPerformanceRead.prepareBones(state, subject);
        return {
          subject,
          bones: Array.from(
            { length: count + 1 },
            (_: unknown, k: number): IAutoMovieResolvedBones | undefined =>
              acts ||
              own.some(
                ({
                  start: from,
                  end: to,
                }: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
                  Math.max(0, Math.floor(from / dt)) <= k &&
                  k <= Math.min(count, Math.ceil(to / dt)),
              )
                ? shown(k * dt)
                : undefined,
          ),
        };
      },
    );
    return (person: string): ((k: number) => IAutoMovieResolvedBones) => {
      const found: IRead | undefined = read.find(
        ({ subject }: IRead): boolean => subject === person,
      );
      return (k: number): IAutoMovieResolvedBones => found!.bones[k]!;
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

  /*
   * A hand's grip socket in the world at a step.
   */
  function prepareGripSocket(
    state: IAutoMovieMotionHumanPerformanceState,
    bones: BoneReader,
    person: string,
    side: AutoMovieHumanSide,
  ): (k: number) => IAutoMovieVector3 {
    const { sockets } = HumanPerformanceRead.person(state, person).performer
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

  /*
   * The record of `IHumanPerformanceSoftBoundarySeedResult`'s site.
   */
  type IHumanPerformanceSoftBoundarySeedResult = {
    seed: IAutoMovieMotionHumanProp.ISoftDomain;
    spans?: readonly IAutoMovieMotionHumanObject.ISpanEnds[];
  };

  /*
   * A person's displayed bones by step, those no reader reads left out.
   */
  interface IRead {
    /*
     * The person.
     */
    subject: string;

    /*
     * The bones.
     */
    bones: readonly (IAutoMovieResolvedBones | undefined)[];
  }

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
    const displayed: ReturnType<typeof HumanPerformanceRead.prepareProp> =
      HumanPerformanceRead.prepareProp(state, binding.owner);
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
