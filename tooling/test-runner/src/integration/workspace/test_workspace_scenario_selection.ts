import { verifyScenarioSelectionContract } from "../../support/verifyScenarioSelectionContract";

/**
 * A narrow test request never degrades into the default full selection.
 *
 * Scenarios:
 *
 * 1. Empty argv, repeated groups, multiple terms, and equals forms preserve the
 *    complete request; every blank, valueless, unknown, or positional token
 *    fails.
 * 2. Include and exclude terms each match a synthetic basename, and their final
 *    intersection must retain a scenario without changing substring semantics.
 *    Default candidates apply before sharding and yield to an explicit
 *    include.
 * 3. Invalid argv never reaches discovery; valid discovery admits no module and
 *    returns an execution filter for exactly the frozen selected basenames.
 * 4. Empty discovery and discovery failure cannot produce an execution filter.
 * 5. A shard keeps every count-th name of the name-sorted selection, the slices
 *    partition it, one slice keeps it all, and every malformed shard refuses.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls argv parsing, basename selection and discovery-filter preparation, observing accumulated terms, exact selected names, refusal before discovery and preserved discovery failure identity; silently widening a narrow request, admitting a discovery callback for execution or admitting later names fails.
 * @evidence contracts/development/testing.md#independent-expectations Literal argv, fixture basenames and the caller-supplied default set determine each substring result and refusal. The shard of [a, b, c, d, e] assigns a, c and e to slice zero and b and d to slice one. Authored callbacks independently report discovery and a preserved Error identity.
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios cover argv forms and refusals, substring and default-candidate selection, frozen execution admission after discovery and deterministic shard partitioning.
 */
export function test_workspace_scenario_selection(): Promise<void> {
  return verifyScenarioSelectionContract();
}
