import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { ICarriedMass } from "./ICarriedMass";
import { criticalHingeDamping } from "./criticalHingeDamping";
import { measureTurningInertia } from "./measureTurningInertia";
import { prepareCarriedMass } from "./prepareCarriedMass";
import { taperedBeamHingeStiffness } from "./taperedBeamHingeStiffness";

/**
 * Compute the spring and the damping of every beam of one rig, in the order of
 * the beams, each with its own findings.
 *
 * The rig is indexed once, and the beams share the masses that they carry.
 */
export function prepareBeamHinges(
  { joints, links, beams }: AutoMoviePhysicsBeamMechanics.IBeamHingesProps,
): readonly IAutoMovieStagingResult<
  AutoMoviePhysicsBeamMechanics.IBeamHinge,
  AutoMoviePhysicsBeamMechanics.IBeamHinge
>[] {
  if (beams.length === 0) return [];
  const carriedBy: (link: string) => ICarriedMass = prepareCarriedMass(
    INERTIA_PRODUCER,
    joints,
    links,
    beams.length > 1,
  );
  return beams.map((beam) => hingeOf(beam, carriedBy(beam.link)));
}

const INERTIA_PRODUCER: string = "AutoMoviePhysicsBeamMechanics.subtreeTurningInertia";

function hingeOf(
  beam: AutoMoviePhysicsBeamMechanics.IHingedBeam,
  carried: ICarriedMass,
): IAutoMovieStagingResult<
  AutoMoviePhysicsBeamMechanics.IBeamHinge,
  AutoMoviePhysicsBeamMechanics.IBeamHinge
> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsBeamMechanics.beamHinge",
  );
  const stiffness: number | null = report.take(taperedBeamHingeStiffness(beam));
  const inertia: number | null = report.take(
    measureTurningInertia(INERTIA_PRODUCER, beam, carried),
  );
  let damping: number | null = null;
  if (stiffness !== null && stiffness > 0 && inertia !== null && inertia > 0)
    damping = report.take(
      criticalHingeDamping({ stiffness, inertia, damping: beam.damping }),
    );
  else if (beam.damping >= 0) {
    // Without a spring or without inertia nothing swings, so nothing dies out.
    if (stiffness !== null && inertia !== null) damping = 0;
  } else
    report.tell(
      "range", beam.damping, "a damping ratio of 0 or more",
      `Beam on link "${beam.link}" states a damping ratio of ${beam.damping}.`,
      "Give a nonnegative damping ratio.",
    );
  return answerWith(
    { stiffness, inertia, damping, friction: 0 },
    report.findings,
  );
}
