import { checks } from "../../../../../packages/render/src/scene/test_render_scene_inspection_coverage_key.test";

/**
 * The shared diagnostic identity and delivery gate decide the same obligation
 * and blocking outcome for every reader.
 *
 * Scenarios:
 *
 * 1. A coverage row and a finding with the same check and key share one identity.
 *    Pairs that differ only in where a separator falls, and pairs whose fields
 *    contain JSON or control characters, stay distinct.
 * 2. Only a confirmed error blocks delivery. A candidate error and either warning
 *    do not.
 * 3. Only required deferred or unsupported coverage is unresolved. Checked,
 *    excluded and optional rows are not.
 * 4. The episode reducer reports the same gate the predicates give for one sample
 *    of each finding and coverage row.
 */
export function test_render_scene_inspection_coverage_key(): void {
  for (const [, verify] of checks) verify();
}
