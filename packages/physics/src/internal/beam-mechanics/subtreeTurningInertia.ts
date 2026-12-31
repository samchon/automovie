import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { measureTurningInertia } from "./measureTurningInertia";
import { prepareCarriedMass } from "./prepareCarriedMass";

/** Measure the turning inertia of one link and everything it carries. */
export function subtreeTurningInertia(
  props: AutoMoviePhysicsBeamMechanics.ISubtreeInertiaProps,
): IAutoMovieStagingResult<number | null, null> {
  const producer: string = "AutoMoviePhysicsBeamMechanics.subtreeTurningInertia";
  return measureTurningInertia(
    producer,
    props,
    prepareCarriedMass(producer, props.joints, props.links)(props.link),
  );
}
