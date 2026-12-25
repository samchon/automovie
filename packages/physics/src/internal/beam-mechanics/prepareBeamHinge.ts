import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFindingReport } from "../findings/IFindingReport";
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
  for (const [name, value, unit] of [
    ["length", props.length, "m"],
    ["radius", props.radius, "m"],
    ["tip", props.tip, "m"],
    ["stiffness", props.stiffness, "Pa"],
  ] as const) {
    if (!(value > 0) || !Number.isFinite(value))
      report.tell(
        "range",
        value,
        `${name} above 0 ${unit}`,
        `Beam on link "${props.link}" states ${name} of ${value} ${unit}. Zero hinge stiffness is taken.`,
        `State a finite ${name} above 0 ${unit}.`,
      );
  }
  if (!(props.damping >= 0) || !Number.isFinite(props.damping))
    report.tell(
      "range",
      props.damping,
      "a damping ratio of 0 or more",
      `Beam on link "${props.link}" states a damping ratio of ${props.damping}. Damping is left unstated.`,
      "State a finite damping ratio of 0 or more.",
    );

  const stiffness: number = taperedBeamHingeStiffness(props);
  const inertia: number | null = subtreeTurningInertia(props);
  if (inertia === null)
    report.tell(
      "missing",
      null,
      "the mass of all links carried by this hinge",
      `The damping of the beam on link "${props.link}" follows from its carried inertia, and at least one carried link has no stated mass.`,
      "State the mass of all carried links, or state hinge damping directly.",
    );

  const damping: number | null =
    inertia !== null &&
    stiffness > 0 &&
    props.damping >= 0 &&
    Number.isFinite(props.damping)
      ? criticalHingeDamping({
          stiffness,
          inertia,
          damping: props.damping,
        })
      : null;

  return answerWith(
    {
      stiffness,
      inertia,
      damping,
      friction: 0,
    },
    report.findings,
  );
}
