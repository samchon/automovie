import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseOpenLimit } from "./ILooseOpenLimit";

/** Tell once for each statement that its limit may be passed between the seconds that were read. */
export function tellOpenLimit(
  report: IFindingReport,
  { statement, type, second }: ILooseOpenLimit,
): void {
  if (!report.once(`open/${type}/${statement}`)) return;
  if (type === "parts")
    report.tell(
      "undecided",
      [statement, second],
      "a pull that is proved to stay within what the tie bears",
      `Behind second ${second} it is not proved that the tie of statement ${statement} holds between the seconds that were read. It lets go at the first of them at which it is pulled too hard.`,
      "Give its ends movements that are known, or let it bear more.",
      [],
      "warning",
    );
  else
    report.tell(
      "undecided",
      [statement, second],
      "a centre that is proved to stay outside of what bounds no volume",
      `Behind second ${second} it is not proved that the centre of the field of statement ${statement} stays outside of the links whose solids bound no volume between the seconds that were read.`,
      "Close the meshes of the body, or give the field a movement that is known.",
      [],
      "warning",
    );
}
