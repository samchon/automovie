import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import { criticalHingeDamping } from "./criticalHingeDamping";
import { subtreeTurningInertia } from "./subtreeTurningInertia";
import { taperedBeamHingeStiffness } from "./taperedBeamHingeStiffness";

/**
 * Compute equivalent hinge stiffness, carried turning inertia, and viscous
 * critical damping for an elastic tapered beam hinge, returning all findings
 * beside the result without refusing.
 */
export function prepareBeamHinge(
  props: AutoMoviePhysicsBeamMechanics.IBeamHingeProps,
): IAutoMovieStagingResult<
  AutoMoviePhysicsBeamMechanics.IBeamHinge,
  AutoMoviePhysicsBeamMechanics.IBeamHinge
> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsBeamMechanics.beamHinge",
  );
  const stiffness: number | null = report.take(
    taperedBeamHingeStiffness(props),
  );
  const inertia: number | null = report.take(subtreeTurningInertia(props));
  let damping: number | null = null;
  if (stiffness !== null && inertia !== null && inertia > 0)
    damping =
      report.take(criticalHingeDamping({ stiffness, inertia, damping: props.damping }));
  else if (props.damping >= 0 && Number.isFinite(props.damping)) {
    if (stiffness !== null && inertia === 0) damping = 0;
  } else
    report.tell(
      "range", props.damping, "a damping ratio of 0 or more",
      `Beam on link "${props.link}" states a damping ratio of ${props.damping}.`,
      "Give a nonnegative damping ratio.",
    );
  return answerWith(
    { stiffness: stiffness ?? 0, inertia, damping, friction: 0 },
    report.findings,
  );
}
