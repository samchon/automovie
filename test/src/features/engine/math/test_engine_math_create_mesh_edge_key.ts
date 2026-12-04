import { test_engine_math_create_mesh_edge_key as verify } from "../../../../../packages/engine/src/math/test_engine_math_create_mesh_edge_key.test";

/**
 * `createMeshEdgeKey` encodes an ordered vertex pair injectively.
 *
 * Scenarios:
 *
 * 1. A population of 10 gives from * 10 + to: (2, 3) is 23 and (0, 0) is 0.
 * 2. A population of 2^27 squares past the safe integers and keys the pair as
 *    `from/to`.
 * 3. A negative population is refused.
 * 4. Seven identities: every ordered pair (including self and reversed) keys to
 *    from * 7 + to and all 49 keys are distinct. At
 *    floor(sqrt(MAX_SAFE_INTEGER)) the key stays numeric and exact; at 2^27 the
 *    pair near 2^54 would collapse in doubles yet keys stay distinct; one above
 *    the boundary uses delimited keys that keep adjacent endpoints and
 *    direction distinct. Counts 0 and 1 prepare; MAX_SAFE_INTEGER prepares
 *    exact directed keys; its next count, and a negative count, are refused
 *    with "nonnegative safe vertex count".
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers directed key uniqueness, the numeric-to-string boundary, and safe population admission.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the encoder with concrete populations and reads directed pairs, including all 49 pairs for seven vertices. It exercises invalid preparation with the same factory.
 * @evidence contracts/development/testing.md#independent-expectations Exact BigInt arithmetic establishes the largest safe numeric keys and shows a pair collision if larger integers were rounded to doubles. Delimited keys keep direction and adjacent integer endpoints distinct.
 */
export function test_engine_math_create_mesh_edge_key(): void {
  verify();
}
