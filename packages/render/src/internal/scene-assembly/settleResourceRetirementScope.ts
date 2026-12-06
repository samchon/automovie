import type { IResourceRetirementOutcome } from "./IResourceRetirementOutcome";
import type { IResourceRetirementScope } from "./IResourceRetirementScope";
import { reportSceneRetirement } from "./reportSceneRetirement";

/**
 * Await every actual attempt, including ones tracked while settling, and keep
 * failed entries for every later caller.
 *
 * Successful attempts leave the scope. The stored causes are reported in
 * attempt order; nothing is retried.
 */
export async function settleResourceRetirementScope(
  scope: IResourceRetirementScope,
): Promise<void> {
  const failures: unknown[] = [];
  const observed: Set<() => Promise<void>> = new Set<() => Promise<void>>();
  while (true) {
    const next: [() => Promise<void>, Promise<IResourceRetirementOutcome>][] = [
      ...scope.entries,
    ].filter(
      ([retire]: [
        () => Promise<void>,
        Promise<IResourceRetirementOutcome>,
      ]): boolean => !observed.has(retire),
    );
    if (next.length === 0) break;
    const outcomes: IResourceRetirementOutcome[] = await Promise.all(
      next.map(
        ([, outcome]: [
          () => Promise<void>,
          Promise<IResourceRetirementOutcome>,
        ]): Promise<IResourceRetirementOutcome> => outcome,
      ),
    );
    for (const [index, [retire]] of next.entries()) {
      observed.add(retire);
      const outcome: IResourceRetirementOutcome = outcomes[index]!;
      if (outcome.success) scope.entries.delete(retire);
      else failures.push(outcome.error);
    }
  }
  reportSceneRetirement(
    failures.map(
      (error: unknown): (() => never) => (): never => {
        throw error;
      },
    ),
  );
}
