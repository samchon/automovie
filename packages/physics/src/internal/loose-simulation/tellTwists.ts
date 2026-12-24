import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseCase } from "./ILooseCase";
import { leavesOf } from "./leavesOf";

/**
 * Tell which forces turn a cord about its own line where its shape would show the twist and nothing holds it.
 *
 * A cord that is alike around its line and straight at rest looks the same however it is twisted, so there is nothing
 * to tell of it. A push of one second twists nothing, because a cord has no inertia about its line.
 */
export function tellTwists(
  report: IFindingReport,
  { curls, gripped, pieces, pushes }: Pick<ILooseCase, "curls" | "gripped" | "pieces" | "pushes">,
): void {
  const loose: readonly number[] = [...new Set(curls.flatMap(({ pieces: own }) => own))].filter(
    (piece) => !gripped.has(piece),
  );
  for (const { law: { type, statement, moment }, at } of pushes) {
    if (type === "impulse" || moment === null) continue;
    const turned: ReadonlySet<number> = new Set(
      leavesOf(at, true).flatMap(({ points, site, along }) =>
        (site?.site.tangent ? site.points : along?.axes ? points : []),
      ),
    );
    if (loose.some((piece) => turned.has(pieces[2 * piece]) && turned.has(pieces[2 * piece + 1])))
      report.tell("missing", statement, "what holds the cord against a turn about its line", `Statement ${statement} turns a cord about its own line, and no link holds the twist of that cord. The root of its body bears that part of the moment, and the cord shows no twist.`, "Fix two neighbouring points of the cord to a link and state the `twist` of the cord, or turn it across its line alone.", [statement]);
  }
}
