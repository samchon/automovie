import { AutoMovieGeometryMath } from "@automovie/geometry";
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

  const axisLength: number = AutoMovieGeometryMath.hypot(
    props.axis.x,
    props.axis.y,
    props.axis.z,
  );
  const axisValid: boolean = axisLength > 0 && Number.isFinite(axisLength);
  if (!axisValid)
    report.tell(
      "range",
      [props.axis.x, props.axis.y, props.axis.z],
      "a finite nonzero hinge axis direction",
      `Beam on link "${props.link}" states a zero or non-finite hinge axis. Carried inertia and damping are left unstated.`,
      "State a finite nonzero hinge axis direction.",
    );

  const stiffness: number = taperedBeamHingeStiffness(props);
  const inertia: number | null = axisValid ? subtreeTurningInertia(props) : null;
  if (axisValid && inertia === null) {
    const missing: boolean = hasMissingCarriedMass(props);
    if (missing)
      report.tell(
        "missing",
        null,
        "the mass of all links carried by this hinge",
        `The damping of the beam on link "${props.link}" follows from its carried inertia, and at least one carried link has no stated mass.`,
        "State the mass of all carried links, or state hinge damping directly.",
      );
    else
      report.tell(
        "range",
        null,
        "finite non-negative mass and inertia on every link carried by this hinge",
        `The damping of the beam on link "${props.link}" follows from its carried inertia, and at least one carried link has non-finite or negative mass properties.`,
        "State finite non-negative mass, moments, and finite centre and products on every carried link.",
      );
  }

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

/** Whether any link carried by `props.link` has an absent or `null` mass entry. */
function hasMissingCarriedMass(
  props: AutoMoviePhysicsBeamMechanics.IBeamHingeProps,
): boolean {
  const childrenByParent: Map<string, string[]> = new Map();
  for (const joint of props.joints) {
    const existing: string[] | undefined = childrenByParent.get(joint.parent);
    if (existing !== undefined) existing.push(joint.child);
    else childrenByParent.set(joint.parent, [joint.child]);
  }
  const masses: Map<string, unknown> = new Map(
    props.links.map((entry): readonly [string, unknown] => [entry.id, entry.mass]),
  );
  const visited: Set<string> = new Set([props.link]);
  const queue: string[] = [props.link];
  for (let head: number = 0; head < queue.length; ++head) {
    const current: string = queue[head]!;
    if ((masses.get(current) ?? null) === null) return true;
    const outgoing: readonly string[] | undefined = childrenByParent.get(current);
    if (outgoing === undefined) continue;
    for (const child of outgoing) {
      if (visited.has(child)) continue;
      visited.add(child);
      queue.push(child);
    }
  }
  return false;
}
