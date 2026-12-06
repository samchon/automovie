import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchorBinding,
  IAutoMovieSoftBodyDomain,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanCordRestParticles } from "../object-cords/createHumanCordRestParticles";
import { prepareDrivenHumanObject } from "../object-articulation/prepareDrivenHumanObject";
import {
  prepareHumanPerformanceProp,
} from "../human-performance-reading/prepareHumanPerformanceProp";
import { findHumanProp } from "../action-placement";
import {
  placeHumanSoftBoundaryAnchor as place,
} from "./placeHumanSoftBoundaryAnchor";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Seed the first placed cord and keep its subsequent model spans for replay. */
export function prepareHumanSoftBoundarySeed(
  state: IHumanPerformanceState,
  domain: IAutoMovieMotionHumanProp.ISoftDomain,
  span: IAutoMovieMotionHumanProp.ISoftSpan | undefined,
  count: number,
): IHumanSoftBoundarySeedResult {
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
    owner === undefined
      ? undefined
      : prepareDrivenHumanObject(state, owner);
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
