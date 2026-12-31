import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseEndSite } from "./ILooseEndSite";
import { placeEndSite } from "./placeEndSite";

/** A missing orientation has no response to a point or root speed. */
const NONE: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];

/** Differentiate the site once at this second, in the same frame as playback. */
export function turnEndSite(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts">,
  end: ILooseEndSite,
  places: Float64Array,
  states: Float64Array,
  second: number,
  demand: "all" | "root" = "all",
  side: "left" | "right" = "right",
): AutoMovieGeometryLooseSiteOperations.ILooseSiteTurns {
  const { rotation, own }: ReturnType<typeof placeEndSite> = placeEndSite(
    one,
    end,
    places,
    states,
    second,
    side,
  );
  return AutoMovieGeometryLooseSiteOperations.turnLooseSite(end.site, own, rotation, demand) ?? {
    points: demand === "root" ? [] : end.points.map((): readonly number[] => NONE),
    root: NONE,
  };
}
