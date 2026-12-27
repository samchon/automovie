import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseCase } from "./ILooseCase";
import { leavesOf } from "./leavesOf";

/**
 * Tell which forces turn a cord about its own line where its shape would show the twist and it shows none.
 *
 * A cord that is alike around its line and straight at rest looks the same however it is twisted, so there is nothing
 * to tell of it. A force twists the pieces whose twist a link holds. A push of one second twists none, because a cord
 * has no inertia about its line.
 */
export function tellTwists(
  report: IFindingReport,
  { curls, gripped, pieces, pushes }: Pick<ILooseCase, "curls" | "gripped" | "pieces" | "pushes">,
): void {
  const shown: readonly number[] = [
    ...new Set(curls.flatMap(({ pieces: own }) => own)),
  ];
  const loose: readonly number[] = shown.filter((piece) => !gripped.has(piece));
  for (const { law: { type, statement, moment }, at } of pushes) {
    if (moment === null) continue;
    const turned: ReadonlySet<number> = new Set(
      leavesOf(at, true).flatMap(({ points, site, along }) =>
        (site?.site.tangent ? site.points : along?.axes ? points : []),
      ),
    );
    const reached = (piece: number): boolean => turned.has(pieces[2 * piece]) &&
      turned.has(pieces[2 * piece + 1]);
    if (type === "force" && loose.some(reached))
      report.tell("missing", statement, "what holds the cord against a turn about its line", `As far as statement ${statement} turns a cord about its own line, the root of its body bears it and the cord shows no twist, because no link holds the twist of that cord.`, "Fix two neighbouring points of the cord to a link and state the `twist` of the cord, or turn it across its line alone.", [statement]);
    if (type === "impulse" && shown.some(reached))
      report.tell("missing", statement, "how long the push on the cord lasts", `As far as statement ${statement} turns a cord about its own line, the root of its body takes the push and the cord shows no twist, because a cord has no inertia about its line.`, "State a force over the seconds that the push lasts, on a cord whose twist a link holds, or turn it across its line alone.", [statement]);
  }
}
