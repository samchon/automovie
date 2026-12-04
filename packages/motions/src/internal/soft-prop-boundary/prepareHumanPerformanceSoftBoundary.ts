import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorBinding,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyResolvedCapsule,
  IAutoMovieSoftCollider,
  IAutoMovieSoftColliderBodyCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import type {
  IHumanSoftGripAnchor,
} from "../../internal/soft-prop-boundary/IHumanSoftGripAnchor";
import type {
  HumanSoftBoundaryBoneReader,
} from "../../internal/soft-prop-boundary/HumanSoftBoundaryBoneReader";
import { placeHumanSoftBoundaryAnchor as place } from "./placeHumanSoftBoundaryAnchor";
import type { prepareHumanPerformanceCuffHandoff } from "../human-performance-reading/prepareHumanPerformanceCuffHandoff";

/*
 * Sample each fixed boundary once. Each integration span supplies its
 * remaining authored anchors and its current grip windows.
 */
export function prepareHumanPerformanceSoftBoundary(
  state: IAutoMovieMotionHumanPerformanceState,
  domain: IAutoMovieMotionHumanProp.ISoftDomain,
  bones: HumanSoftBoundaryBoneReader,
  dt: number,
  spans: readonly IAutoMovieMotionHumanObject.ISpanEnds[] | undefined,
  handoff: ReturnType<typeof prepareHumanPerformanceCuffHandoff> | undefined,
): (
  declared: readonly IAutoMovieSoftAnchor[],
) => (
  k: number,
  active: readonly IHumanSoftGripAnchor[],
) => IAutoMovieSoftBodyBoundarySample {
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
    !("lattice" in domain) || domain.skin === undefined || domain.skin === null
      ? undefined
      : bones(domain.skin.actor);
  const fixed: IAutoMovieSoftBodyBoundarySample[] = [];
  const authored: Map<IAutoMovieSoftAnchor, Anchored> = new Map();
  const translations: IAutoMovieVector3[] = [];
  const base = (k: number): IAutoMovieSoftBodyBoundarySample =>
    (fixed[k] ??= {
      step: k,
      anchors: [],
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
      ...(skin === undefined
        ? {}
        : {
            bones: skin(k).filter(
              (bone: IAutoMovieResolvedBone | undefined) => bone !== undefined,
            ),
          }),
    });
  return (declared) => {
    const anchors: Anchored[] = [];
    for (const anchor of declared) {
      const { particle, binding } = anchor;
      if (binding === undefined) continue;
      let read: Anchored | undefined = authored.get(anchor);
      if (read === undefined) {
        const prior: Anchored = prepareAnchor(
          state,
          domain,
          bones,
          particle,
          binding,
        );
        const target: IAutoMovieVector3 | undefined = handoff?.targets.get(
          particle,
        );
        const samples: IPlaced[] = [];
        if (target === undefined || handoff === undefined)
          read = (k, t, spanEnds) => (samples[k] ??= prior(k, t, spanEnds));
        else {
          const placed: IPlaced = { particle, position: target };
          read = (k, t, spanEnds) => {
            if (k < handoff.step) return (samples[k] ??= prior(k, t, spanEnds));
            if (handoff.velocity === undefined || k === handoff.step) return placed;
            const translation: IAutoMovieVector3 = (translations[k] ??=
              AutoMovieEngineVector3.scale(handoff.velocity, (k - handoff.step) * dt));
            return (samples[k] ??= {
              particle,
              position: AutoMovieEngineVector3.add(target, translation),
            });
          };
        }
        authored.set(anchor, read);
      }
      anchors.push(read);
    }
    return (k, active): IAutoMovieSoftBodyBoundarySample => {
      if (anchors.length === 0 && active.length === 0) return base(k);
      const t: number = k * dt;
      const resolved: IAutoMovieSoftBodyBoundarySample["anchors"][number][] = [];
      const released: number[] = [];
      for (const anchor of anchors) {
        const { particle, position } = anchor(k, t, spans?.[k]);
        if (position === undefined) released.push(particle);
        else resolved.push({ particle, position });
      }
      for (const { particle, place } of active)
        resolved.push({ particle, position: place(k) });
      return {
        ...base(k),
        anchors: resolved,
        ...(released.length === 0 ? {} : { released }),
      };
    };
  };
}

/* An authored moving anchor's world point at each step. */
function prepareAnchor(
  state: IAutoMovieMotionHumanPerformanceState,
  domain: IAutoMovieMotionHumanProp.ISoftDomain,
  bones: HumanSoftBoundaryBoneReader,
  particle: number,
  binding: IAutoMovieSoftAnchorBinding,
): Anchored {
  if (binding.kind === "node") {
    const first: boolean = particle === 0;
    const last: boolean =
      "lattice" in domain && particle === domain.lattice.rows - 1;
    const displayed: ReturnType<typeof prepareHumanPerformanceProp> =
      prepareHumanPerformanceProp(state, binding.node);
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
