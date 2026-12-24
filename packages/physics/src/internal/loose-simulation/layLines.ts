import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { IMeshChange } from "./IMeshChange";
import { crossCord } from "./crossCord";
import { crossSheet } from "./crossSheet";
import { divideMesh } from "./divideMesh";
import { namesPart } from "./namesPart";

/**
 * Lay the known lines of cuts into the meshes, before anything opens.
 *
 * So a cut is where it was stated, and nothing is weaker before its second. A line that goes past
 * its part cuts nothing, which is told.
 *
 * @returns For each matter its change, or `null` when no line is left to lay.
 */
export function layLines(
  { matters, props: { changes }, report }: Pick<ILooseCase, "matters" | "props" | "report">,
): readonly (IMeshChange | null)[] | null {
  const laid: readonly (IMeshChange | null)[] = matters.map((
    { part, declared, mesh, rest },
  ) => {
    const cuts: ILooseCut[] = [];
    const done: number[] = [];
    for (const change of changes) {
      if (
        change.type !== "cut" || mesh.laid.includes(change.statement) || !namesPart([change.part], part)
      )
        continue;
      done.push(change.statement);
      const own: readonly ILooseCut[] = declared.type === "cord" ? crossCord(mesh, rest, declared.radius, change) : declared.type === "sheet" ? crossSheet(mesh, rest, change) : [];
      if (own.length === 0)
        report.tell("missed", change.statement, "a line that goes through the part", `The line of cut ${change.statement} does not go through loose part "${declared.id}" of body ${part.body}. Nothing is cut there.`, "State the line on the rest shape of the part.", [change.statement]);
      cuts.push(...own);
    }
    if (cuts.length === 0) return null;
    const divided: IMeshChange = divideMesh(mesh, rest, cuts, []);
    return { ...divided, mesh: { ...divided.mesh, laid: [...mesh.laid, ...done] } };
  });
  return laid.some((change) => change !== null) ? laid : null;
}
