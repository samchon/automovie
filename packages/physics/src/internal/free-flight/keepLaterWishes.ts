import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";

/** Leave out what a flight should do at or before the second at which it begins, and tell it. */
export function keepLaterWishes(
  report: IFindingReport,
  wishes: readonly AutoMoviePhysicsFlight.IWish[],
  begins: number,
): readonly AutoMoviePhysicsFlight.IWish[] {
  return wishes.filter((wish) => {
    if (
      wish.type !== "place" && wish.type !== "attitude" || wish.second === null || wish.second > begins
    )
      return true;
    report.tell(
      "range",
      [wish.statement, wish.second, begins],
      `a second after ${begins}`,
      `Statement ${wish.statement} asks for something at second ${wish.second}, and the body leaves at ${begins}. It is left out.`,
      "Give it a later second, or state it of what holds the body.",
      [wish.statement],
    );
    return false;
  });
}
