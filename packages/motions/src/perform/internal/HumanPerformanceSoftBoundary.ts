import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSoftBody,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorBinding,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieSoftCollider,
  IAutoMovieSoftColliderBodyCapsule,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanObjectCord } from "./HumanObjectCord";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { findHumanProp } from "./findHumanProp";

/*
 * One step's boundary of a soft prop in a performance: every moving anchor's
 * world point (an `actor-bone` binding on its person's displayed bone, a `node`
 * binding on a rigid prop's frame or a span endpoint on that prop, a grip's
 * particle on the gripping hand's grip socket), the grips' particles released
 * at this step, every body capsule on its person's displayed bones, and the
 * skin actor's displayed bones when the domain declares a skin.
 * Parameter state: The performance.
 * Parameter domain: The soft domain with its grips' anchors added.
 * Parameter grips: The grips that bind particles.
 * Parameter gripped: The particles whose anchors this replay assigned to grips.
 * Parameter bones: The displayed bones by person and step.
 * Returns: Of the absolute step, its film second and a span's world endpoints for
 * the first and last particles at it, the step's boundary sample.
 */
export function prepareHumanPerformanceSoftBoundary(
  state: IAutoMovieMotionHumanPerformanceState,
  domain: IAutoMovieSoftBodyDomain,
  grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
  gripped: readonly number[],
  bones: HumanPerformanceSoftBoundary.BoneReader,
): (
  k: number,
  t: number,
  spanEnds?: IAutoMovieMotionHumanObject.ISpanEnds,
) => IAutoMovieSoftBodyBoundarySample {
  const anchors: readonly Anchored[] = domain.anchors.flatMap(
    (anchor: IAutoMovieSoftAnchor): readonly Anchored[] =>
      anchor.binding === undefined
        ? []
        : [
            prepareAnchor(
              state,
              domain,
              grips,
              gripped,
              bones,
              anchor.particle,
              anchor.binding,
            ),
          ],
  );
  const capsules: readonly ICapsule[] = domain.colliders
    .filter(
      (c: IAutoMovieSoftCollider): c is IAutoMovieSoftColliderBodyCapsule =>
        c.kind === "body-capsule",
    )
    .map(
      (c: IAutoMovieSoftColliderBodyCapsule): ICapsule => ({
        id: c.id,
        radius: c.capsule.radius,
        read: bones(c.actor),
        from: AutoMovieEngineBoneIndex[c.capsule.from],
        to: AutoMovieEngineBoneIndex[c.capsule.to],
      }),
    );
  const skin: ((k: number) => IAutoMovieResolvedBones) | undefined =
    domain.skin === undefined || domain.skin === null
      ? undefined
      : bones(domain.skin.actor);
  return (
    k: number,
    t: number,
    spanEnds?: IAutoMovieMotionHumanObject.ISpanEnds,
  ): IAutoMovieSoftBodyBoundarySample => {
    const placed: readonly IPlaced[] = anchors.map(
      (anchor: Anchored): IPlaced => anchor(k, t, spanEnds),
    );
    const released: readonly number[] = placed.flatMap(
      ({ particle, position }: IPlaced): number[] =>
        position === undefined ? [particle] : [],
    );
    return {
      step: k,
      anchors: placed.flatMap(
        ({
          particle,
          position,
        }: IPlaced): IAutoMovieSoftBodyBoundarySample["anchors"] =>
          position === undefined ? [] : [{ particle, position }],
      ),
      capsules: capsules.map(
        ({
          id,
          radius,
          read,
          from,
          to,
        }: ICapsule): IAutoMovieSoftBodyResolvedCapsule => {
          const placedBones: IAutoMovieResolvedBones = read(k);
          return {
            id,
            from: { ...placedBones[from]!.worldPosition },
            to: { ...placedBones[to]!.worldPosition },
            radius,
          };
        },
      ),
      ...(released.length === 0 ? {} : { released: [...released] }),
      ...(skin === undefined
        ? {}
        : {
            bones: skin(k).filter(
              (bone: IAutoMovieResolvedBone | undefined) => bone !== undefined,
            ),
          }),
    };
  };
}

/*
 * One moving anchor's world point at a step; a grip's particle is released at a
 * step no grip holds it.
 */
function prepareAnchor(
  state: IAutoMovieMotionHumanPerformanceState,
  domain: IAutoMovieSoftBodyDomain,
  grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
  gripped: readonly number[],
  bones: HumanPerformanceSoftBoundary.BoneReader,
  particle: number,
  binding: IAutoMovieSoftAnchorBinding,
): Anchored {
  if (gripped.includes(particle)) {
    const owner: ReturnType<typeof HumanPerformanceSoftBoundary.prepareOwner> =
      HumanPerformanceSoftBoundary.prepareOwner(grips, particle);
    return (k: number, t: number): IPlaced => ({
      particle,
      position: owner(t)?.place(k),
    });
  }
  if (binding.kind === "node") {
    const first: boolean = particle === 0;
    const last: boolean = particle === domain.lattice.rows - 1;
    const displayed: ReturnType<typeof HumanPerformanceRead.prepareProp> =
      HumanPerformanceRead.prepareProp(state, binding.node);
    return (
      _k: number,
      t: number,
      spanEnds: IAutoMovieMotionHumanObject.ISpanEnds | undefined,
    ): IPlaced => ({
      particle,
      position:
        (first ? spanEnds?.from : last ? spanEnds?.to : undefined) ??
        place(displayed(t), binding.offset),
    });
  }
  const read: (k: number) => IAutoMovieResolvedBones = bones(binding.actor);
  const index: number = AutoMovieEngineBoneIndex[binding.bone];
  return (k: number): IPlaced => {
    const bone: IAutoMovieResolvedBone = read(k)[index]!;
    return {
      particle,
      position: AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          bone.worldRotation,
          binding.offset,
        ),
      ),
    };
  };
}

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
   * the steps of each grip window for its gripping person. The solves replay
   * from step 0 once per grip, so each of these reads serves every replay.
   * Parameter state: The performance.
   * Parameter domain: The soft domain as seeded.
   * Parameter windows: The grip windows on the prop, clipped to the performance.
   * Parameter count: The domain's last step.
   * Parameter dt: The domain's fixed step, seconds.
   * Returns: The bones by person and step.
   */
  export function prepareBones(
    state: IAutoMovieMotionHumanPerformanceState,
    domain: IAutoMovieSoftBodyDomain,
    windows: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    count: number,
    dt: number,
  ): BoneReader {
    const skin: IAutoMovieSoftSkin | null = domain.skin ?? null;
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
   * The grip that holds a particle at a second: the one that closed last among
   * those open.
   */
  export function prepareOwner(
    grips: readonly IGripAnchor[],
    particle: number,
  ): (t: number) => IGripAnchor | undefined {
    const own: readonly IGripAnchor[] = grips.filter(
      (g: IGripAnchor): boolean => g.particle === particle,
    );
    return (t: number): IGripAnchor | undefined => {
      let last: IGripAnchor | undefined;
      for (const grip of own)
        if (
          grip.start <= t &&
          t < grip.end &&
          (last === undefined || grip.start >= last.start)
        )
          last = grip;
      return last;
    };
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
    domain: IAutoMovieSoftBodyDomain,
    span: IAutoMovieMotionHumanProp.ISoftSpan | undefined,
    count: number,
  ): IHumanPerformanceSoftBoundarySeedResult {
    if (span === undefined) return { seed: domain };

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
   * The node name prefix of an anchor a grip makes.
   */
  export const GRIP: string = "grip:";

  /*
   * Step 0's positions: the rest with the first boundary's anchors applied, as
   * the engine starts.
   */
  export function rest(
    domain: IAutoMovieSoftBodyDomain,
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
    seed: IAutoMovieSoftBodyDomain;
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

/*
 * Express a rigid prop's local anchor offset in world metres.
 */
function place(
  frame: IAutoMovieRigidTransform,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
  );
}

/*
 * A moving anchor at a step, with its film second and the span's ends at it.
 */
type Anchored = (
  k: number,
  t: number,
  spanEnds: IAutoMovieMotionHumanObject.ISpanEnds | undefined,
) => IPlaced;

/*
 * An anchor's particle and its world point; none where no grip holds it.
 */
interface IPlaced {
  /* The particle. */
  particle: number;

  /* The world point. */
  position: IAutoMovieVector3 | undefined;
}

/*
 * A body capsule between two bones.
 */
interface ICapsule {
  /* Its id. */
  id: string;

  /* Its radius, metres. */
  radius: number;

  /* Its person's bones by step. */
  read: (k: number) => IAutoMovieResolvedBones;

  /* The first bone's index. */
  from: number;

  /* The second bone's index. */
  to: number;
}
