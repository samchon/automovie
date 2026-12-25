import type {
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigLooseVolume,
} from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import { WATER } from "../influence/WATER";

type IMatter = IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume;

/**
 * Give matter whose density is no number above 0 that of water, which is told.
 *
 * Without a mass nothing could be moved, and with one it falls and answers as other matter does.
 *
 * @param body Number of the body, for the finding.
 */
export function fillDensity(
  report: IFindingReport,
  body: number,
  matter: IMatter,
): IMatter {
  function tell(stated: number, taken: number): number {
    report.tell(
      "range",
      [body, stated, taken],
      "a density above 0",
      `Loose part "${matter.id}" of body ${body} states a density of ${stated}, with which nothing moves. ${taken} is taken, as if it were of water.`,
      "State a density above 0.",
    );
    return taken;
  }
  function fill(stated: number, water: number): number {
    return stated > 0 && stated < Infinity ? stated : tell(stated, water);
  }
  if (matter.type === "cord")
    return { ...matter, density: fill(matter.density, WATER * Math.PI * matter.radius * matter.radius) };
  if (matter.type === "volume")
    return { ...matter, density: fill(matter.density, WATER) };
  return {
    ...matter,
    density: fill(matter.density, WATER * matter.thickness),
    ...(matter.panels
      ? {
          panels: matter.panels.map((panel) =>
            panel.density === undefined
              ? panel
              : { ...panel, density: fill(panel.density, WATER * (panel.thickness ?? matter.thickness)) },
          ),
        }
      : {}),
  };
}
