import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchorBinding,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { findHumanProp } from "../action-placement";
import {
  prepareHumanPerformanceProp,
} from "../human-performance-reading/prepareHumanPerformanceProp";
import { recordHumanRefusal } from "../human-refusal-diagnostics/recordHumanRefusal";
import { prepareDrivenHumanObject } from "../object-articulation/prepareDrivenHumanObject";
import { createHumanCordRestParticles } from "../object-cords/createHumanCordRestParticles";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Seed the first placed cord and keep its subsequent model spans for replay. */
export function prepareHumanSoftBoundarySeed(
  state: IHumanPerformanceState,
  domain: IAutoMovieMotionHumanProp.ISoftDomain,
  span: IAutoMovieMotionHumanProp.ISoftSpan | undefined,
  count: number,
): IHumanSoftBoundarySeedResult {
  if (span === undefined) return { seed: domain };
  if (!("lattice" in domain)) {
    recordHumanRefusal(state, new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "softSpan",
        value: span.id,
        reason: `the indexed cloth ${domain.id} has no lattice cord endpoints`,
        fix: "bind the cloth's individual particles with authored anchors",
      }),
    );
    return { seed: domain };
  }

  const placed: (t: number) => IAutoMovieMotionHumanObject.ISpanEnds =
    prepareHumanSoftPlacedSpan(state, domain, span);
  const initial: IAutoMovieMotionHumanObject.ISpanEnds = placed(0);
  const seed: IAutoMovieSoftBodyDomain =
    span.length === undefined
      ? domain
      : {
          ...domain,
          rest: createHumanCordRestParticles(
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

/**
 * The record of `IHumanPerformanceSoftBoundarySeedResult`'s site.
 */
type IHumanSoftBoundarySeedResult = {
  seed: IAutoMovieMotionHumanProp.ISoftDomain;
  spans?: readonly IAutoMovieMotionHumanObject.ISpanEnds[];
};

/**
 * The owner's span ends in world metres, from one prop frame and at most one
 * posed model read.
 */
function prepareHumanSoftPlacedSpan(
  state: IHumanPerformanceState,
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
  const driven: ReturnType<typeof prepareDrivenHumanObject> | undefined =
    owner === undefined ? undefined : prepareDrivenHumanObject(state, owner);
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
      const point: (local: IAutoMovieVector3) => IAutoMovieVector3 =
        AutoMovieEngineRigidTransform.preparePoint(frame);
      return { from: point(ends.from), to: point(ends.to) };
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
    const point: (local: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(frame);
    return { from: point(from.offset), to: point(to.offset) };
  };
}
