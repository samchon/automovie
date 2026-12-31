import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import { assumeMass } from "../influence/assumeMass";

/**
 * Read the mass of a flying body. One that nobody stated is assumed, and told only once something uses it.
 *
 * @param counts Whether anything of the flight can depend on it. If not, no solid is measured, and one kilogram stands for
 *   a mass that nobody stated.
 */
export function readFlightMass(
  report: IFindingReport,
  { body, mass: stated, solids }: Pick<AutoMoviePhysicsFlight.IBody, "body" | "mass" | "solids">,
  counts: boolean,
): {
  /** Kilograms. */
  readonly mass: number;

  /** Tell that the mass is used, which is a finding when it is assumed. */
  readonly need: () => void;
} {
  if (stated !== null && stated > 0) return { mass: stated, need: (): void => {} };
  const mass: number = counts ? assumeMass(solids) : 1;
  return {
    mass,
    need: (): void =>
      report.tell("missing", stated === null ? [body, mass] : [body, stated, mass], "a mass above 0 kilograms", `The mass of body ${body} is not known. ${mass} kilograms are assumed.`, "Give the body a mass, or its material a density."),
  };
}
