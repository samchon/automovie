import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseRigid } from "./ILooseRigid";
import { keyInside } from "./keyInside";

/** Tell once that the centre of a field is within a link whose solids bound no volume. */
export function tellCentre(
  report: IFindingReport,
  rigid: Pick<ILooseRigid, "body" | "link">,
  statement: number,
  second: number,
): void {
  if (!report.once(keyInside(rigid, statement))) return;
  report.tell(
    "missing",
    [statement, second],
    "solids that bound a volume",
    `The centre of the field of statement ${statement} is within link ${rigid.link} of body ${rigid.body} at second ${second}, and no solid of that link bounds a volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`,
    "Close a mesh of the link, or give it a solid with a volume.",
  );
}
