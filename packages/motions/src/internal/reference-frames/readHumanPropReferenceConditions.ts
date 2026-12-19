import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
} from "@automovie/interface";

import { holdsEntryProp } from "../motion-compiler/composition/holdsEntryProp";
import { portableHumanPropSphere } from "../prop-contact/portableHumanPropSphere";
import { readHumanFrameProp } from "./readHumanFrameProp";

/** Check the named prop's sites, holding and travel limits at the action second. */
export function readHumanPropReferenceConditions(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "prop" | "subject"> & {
    entry: Pick<IAutoMovieMotionHumanActionContext["entry"], "holds">;
  },
  props: IAutoMovieMotionHumanFrame.IAffordsProps,
): boolean {
  const reader = readHumanFrameProp(context, props.prop);
  if (reader === undefined) return false;
  const prop = reader.prop;
  const film = context.offset + props.time;
  if (props.ball !== undefined) {
    const held = reader.holderAt === undefined
      ? holdsEntryProp(context.entry.holds, props.prop)
      : reader.holderAt(film)?.subject === context.subject;
    const ball = held &&
      prop.soft === undefined &&
      portableHumanPropSphere(prop) !== undefined;
    if (ball !== props.ball) return false;
  }
  const sites = prop.affordances ?? [];
  if (props.sites?.some((id) => !sites.some((site) => site.id === id)))
    return false;
  if (!props.articulations?.length) return true;
  const state = reader.state?.(film);
  return props.articulations.every(({ id, minimum, maximum }) => {
    const site = sites.find((candidate) => candidate.id === id);
    if (site === undefined) return false;
    const angular = ["hinge", "knob", "wheel", "crank"].includes(site.kind);
    if (
      !angular && !["slider", "button", "pedal", "trigger"].includes(site.kind)
    )
      return false;
    const tolerance = angular ? AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE
      : AutoMovieCoreFilmTolerance.REFINEMENT;
    const value = state?.[id] ?? 0;
    return minimum <= maximum && value >= minimum - tolerance && value <= maximum + tolerance;
  });
}
