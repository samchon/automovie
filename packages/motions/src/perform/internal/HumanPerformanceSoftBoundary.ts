import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSoftBody,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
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
 * Parameter k: The absolute step.
 * Parameter seconds: Its film second.
 * Parameter spanEnds: A span's world endpoints for the first and last particles at
 * this step.
 * Returns: The step's boundary sample.
 */
export function HumanPerformanceSoftBoundary(
  state: IAutoMovieMotionHumanPerformanceState,
  domain: IAutoMovieSoftBodyDomain,
  grips: readonly HumanPerformanceSoftBoundary.IGripAnchor[],
  gripped: readonly number[],
  bones: HumanPerformanceSoftBoundary.BoneReader,
  k: number,
  seconds: number,
  spanEnds?: IAutoMovieMotionHumanObject.ISpanEnds,
): IAutoMovieSoftBodyBoundarySample {
  const anchors: IHumanPerformanceSoftBoundaryAnchorsItem[] = [];
  const released: number[] = [];
  for (const anchor of domain.anchors) {
    const binding: IAutoMovieSoftAnchorBinding | undefined = anchor.binding;
    if (binding === undefined) continue;
    if (gripped.includes(anchor.particle)) {
      const g: HumanPerformanceSoftBoundary.IGripAnchor | undefined =
        HumanPerformanceSoftBoundary.owner(grips, anchor.particle, seconds);
      if (g === undefined) released.push(anchor.particle);
      else
        anchors.push({
          particle: anchor.particle,
          position: HumanPerformanceSoftBoundary.gripSocket(
            state,
            bones,
            g.person,
            g.side,
            k,
            seconds,
          ),
        });
      continue;
    }
    if (binding.kind === "node") {
      const endpoint: IAutoMovieVector3 | undefined =
        anchor.particle === 0
          ? spanEnds?.from
          : anchor.particle === domain.lattice.rows - 1
            ? spanEnds?.to
            : undefined;
      anchors.push({
        particle: anchor.particle,
        position:
          endpoint ??
          place(
            HumanPerformanceRead.prop(state, binding.node, seconds),
            binding.offset,
          ),
      });
      continue;
    }
    const bone: IAutoMovieResolvedBone = bones(binding.actor, k, seconds)[
      AutoMovieEngineBoneIndex[binding.bone]
    ]!;
    anchors.push({
      particle: anchor.particle,
      position: AutoMovieEngineVector3.add(
        bone.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          bone.worldRotation,
          binding.offset,
        ),
      ),
    });
  }
  const capsules: IAutoMovieSoftBodyResolvedCapsule[] = domain.colliders
    .filter(
      (c: IAutoMovieSoftCollider): c is IAutoMovieSoftColliderBodyCapsule =>
        c.kind === "body-capsule",
    )
    .map(
      (
        c: IAutoMovieSoftColliderBodyCapsule,
      ): IAutoMovieSoftBodyResolvedCapsule => {
        const read: IAutoMovieResolvedBones =
          bones(c.actor, k, seconds);
        return {
          id: c.id,
          from: { ...read[AutoMovieEngineBoneIndex[c.capsule.from]]!.worldPosition },
          to: { ...read[AutoMovieEngineBoneIndex[c.capsule.to]]!.worldPosition },
          radius: c.capsule.radius,
        };
      },
    );
  const skin: IAutoMovieSoftSkin | null = domain.skin ?? null;
  return {
    step: k,
    anchors,
    capsules,
    ...(released.length === 0 ? {} : { released }),
    ...(skin === null
      ? {}
      : {
          bones: bones(skin.actor, k, seconds).filter(
            (bone: IAutoMovieResolvedBone | undefined) => bone !== undefined,
          ),
        }),
  };
}

/*
 * Companion of HumanPerformanceSoftBoundary: the grip record, the bone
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
    from: number;

    /*
     * The grip's last film second.
     */
    to: number;
  }

  /*
   * Displayed bones by person and step.
   */
  export type BoneReader = (
    person: string,
    k: number,
    seconds: number,
  ) => IAutoMovieResolvedBones;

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
    const read: readonly (readonly (IAutoMovieResolvedBones | undefined)[])[] =
      state.people.map(
        ({
          performer: { subject },
        }: IAutoMovieMotionHumanSegment.IPerson): readonly (
          | IAutoMovieResolvedBones
          | undefined
        )[] =>
          Array.from(
            { length: count + 1 },
            (_: unknown, k: number): IAutoMovieResolvedBones | undefined =>
              actors.includes(subject) ||
              windows.some(
                (
                  window: IAutoMovieMotionHumanPerformanceState.IGrip,
                ): boolean =>
                  window.subject === subject &&
                  Math.max(0, Math.floor(window.from / dt)) <= k &&
                  k <= Math.min(count, Math.ceil(window.to / dt)),
              )
                ? HumanPerformanceRead.bones(state, subject, k * dt)
                : undefined,
          ),
      );
    return (person: string, k: number): IAutoMovieResolvedBones =>
      read[
        state.people.findIndex(
          ({ performer }: IAutoMovieMotionHumanSegment.IPerson): boolean =>
            performer.subject === person,
        )
      ]![k]!;
  }

  /*
   * The grip that holds a particle at a second: the one that closed last among
   * those open.
   */
  export function owner(
    grips: readonly IGripAnchor[],
    particle: number,
    seconds: number,
  ): IGripAnchor | undefined {
    return grips
      .filter(
        (g: IGripAnchor): boolean =>
          g.particle === particle && seconds >= g.from && seconds <= g.to,
      )
      .reduce<
        IGripAnchor | undefined
      >((last: IGripAnchor | undefined, g: IGripAnchor): IGripAnchor => (last === undefined || g.from >= last.from ? g : last), undefined);
  }

  /*
   * A hand's grip socket in the world at a step.
   */
  export function gripSocket(
    state: IAutoMovieMotionHumanPerformanceState,
    bones: BoneReader,
    person: string,
    side: AutoMovieHumanSide,
    k: number,
    seconds: number,
  ): IAutoMovieVector3 {
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      HumanPerformanceRead.person(state, person).performer.body.surfaces
        .sockets[
        `grip${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidSocket
      ];
    const hand: IAutoMovieResolvedBone = bones(person, k, seconds)[
      AutoMovieEngineBoneIndex[`${side}Hand`]
    ]!;
    return AutoMovieEngineVector3.add(
      hand.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.point),
    );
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

    const initial: IAutoMovieMotionHumanObject.ISpanEnds = placedSpan(
      state,
      domain,
      span,
      0,
    );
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
    const dt: number = domain.solver.fixedStepSeconds;
    for (let step: number = 1; step <= count; ++step)
      spans.push(placedSpan(state, domain, span, step * dt));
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
   * The owner's span ends in world metres, from one prop frame and at most one
   * posed model read.
   */
  function placedSpan(
    state: IAutoMovieMotionHumanPerformanceState,
    domain: IAutoMovieSoftBodyDomain,
    binding: IAutoMovieMotionHumanProp.ISoftSpan,
    seconds: number,
  ): IAutoMovieMotionHumanObject.ISpanEnds {
    const owner: IAutoMovieMotionHumanProp | undefined = findHumanProp(state, binding.owner)?.prop;
    const frame: IAutoMovieRigidTransform = HumanPerformanceRead.prop(
      state,
      binding.owner,
      seconds,
    );
    const posed: IAutoMovieMotionHumanProp.IPosed | undefined =
      owner === undefined
        ? undefined
        : HumanPerformanceObject.driven(state, owner, seconds);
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
    const from: IAutoMovieSoftAnchorBinding | undefined =
      domain.anchors[0]?.binding;
    const to: IAutoMovieSoftAnchorBinding | undefined =
      domain.anchors[1]?.binding;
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
 * The record of `IHumanPerformanceSoftBoundaryAnchorsItem`'s site.
 */
type IHumanPerformanceSoftBoundaryAnchorsItem = {
  particle: number;
  position: IAutoMovieVector3;
};
