import type { IAutoMovieStagingStatement } from "@automovie/interface";

/**
 * Whether statements say anywhere what has to come of them.
 *
 * An outcome is a goal, a way, a meeting, a required condition, or a contact that is made or
 * given up, as at both ends of a flight. Joint angles alone are none, and neither is a contact
 * that only lasts, such as that of standing feet: every motion that keeps the body on its place
 * would do for these.
 */
export function statesOutcome(statements: readonly IAutoMovieStagingStatement[]): boolean {
  return statements.some((one) => {
    switch (one.type) {
      case "goal": case "path": case "meeting": return true;
      case "relation": return one.begin !== undefined || one.during.to !== null;
      case "condition": return one.required === true;
      case "group": return statesOutcome(one.statements);
      case "cycle": return one.members.some((member) => statesOutcome(member.statements));
      case "choice": return one.groups.every((group) => statesOutcome(group.statements));
      default: return false;
    }
  });
}
