import type { IAutoMovieStagingStatement } from "@automovie/interface";

/**
 * Whether statements declare an authored motion outcome.
 *
 * An outcome is a goal, path, meeting, base pose, additive motion, control run,
 * required condition, or a contact relation.
 */
export function statesOutcome(statements: readonly IAutoMovieStagingStatement[]): boolean {
  return statements.some((one) => {
    switch (one.type) {
      case "goal": case "path": case "meeting": case "base": case "addition": case "keys": case "relation": return true;
      case "condition": return one.required === true;
      case "group": return one.run !== undefined || one.phasePose !== undefined || statesOutcome(one.statements);
      case "cycle": return one.members.some((member) => statesOutcome(member.statements));
      case "choice": return one.groups.every((group) => statesOutcome(group.statements));
      default: return false;
    }
  });
}
