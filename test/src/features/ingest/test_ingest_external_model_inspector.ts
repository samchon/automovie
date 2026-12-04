import { test_ingest_external_model_inspector as verify } from "../../../../packages/ingest/src/model/test_ingest_external_model_inspector.test";

/**
 * Motion inspection grounds every semantic mapping in the exact glTF node
 * hierarchy, local rest transforms, and declared spatial interpretation.
 *
 * Scenarios:
 *
 * 1. A valid motion source returns stable node ids, source indices and names,
 *    parent ids, canonical local TRS, and the meter/right-handed/Y-up profile.
 * 2. Out-of-range, multiply parented, and cyclic node hierarchies fail before an
 *    adoption receipt can cite them.
 * 3. Malformed or non-numeric TRS, non-positive scale, and non-unit rotation fail
 *    instead of becoming a guessed source rest basis.
 * 4. A node matrix is refused because this profile promises explicit TRS and does
 *    not silently decompose or discard shear.
 * 5. JSON glTF and GLB refuse duplicate object members, including names that
 *    become equal only after JSON escape decoding.
 * 6. A document nested 100,000 levels deep is accepted when its members are unique
 *    and refused when the deepest object repeats a member, so the duplicate
 *    scan never turns nesting depth into call-stack depth.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls motion byte inspection and observes canonical node facts or precise structural/JSON refusal; lost rest transforms, guessed matrix decomposition or duplicate-member acceptance fails.
 * @evidence contracts/development/testing.md#independent-expectations Authored node TRS and parent links supply canonical facts, and decoded JSON member identity defines duplicates; glTF/GLB headers and explicit little-endian samples define the fixture independently.
 * @evidence contracts/development/common.md#meaningful-documentation Lists the 6 numbered scenarios it runs, each sentence naming the input and the behavior it pins (first: A valid motion source returns stable node ids, source indices and names, parent ids, canonical local TRS, and the meter/right-handed/Y-up...).
 */
export function test_ingest_external_model_inspector(): void {
  verify();
}
