import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";

/** Report disorder even when the requested time needs no mass interpolation. */
export function checkShapeTimes(
  report: IFindingReport,
  body: number,
  shape: readonly AutoMoviePhysicsFlight.IShape[],
): boolean {
  if (
    shape.length > 0 &&
    !shape.some(({ second }, entry) => entry > 0 && second <= shape[entry - 1].second)
  ) return true;
  report.tell(
    "range",
    shape.map(({ second }) => second),
    "one entry or more at rising seconds",
    `The mass of body ${body} is not given at rising seconds. ${shape.length === 0 ? "It lies at the root" : "The entries are ordered, and the first one at each second counts"}.`,
    "Give at least one entry, and order them by their second.",
  );
  return false;
}
