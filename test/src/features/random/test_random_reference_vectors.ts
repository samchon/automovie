import { test_random_reference_vectors as verifyReferenceVectors } from "../../../../packages/engine/src/random/test_random_reference_vectors.test";

/**
 * The pinned generator reproduces its published algorithms and stays pure,
 * seekable and stream-independent.
 *
 * Scenarios:
 *
 * 1. Philox4x32-10 reproduces the Random123 known-answer vectors for zero,
 *    all-ones and pi-digit counters and keys.
 * 2. 64-bit FNV-1a reproduces the reference hashes of "", "a" and "foobar".
 * 3. A stream's values are pure in their index: reading in reverse order gives the
 *    same values, and the float lies in [0, 1).
 * 4. Derived seeds separate IDs by a terminator and change with any ID.
 *    Streams keyed by different IDs differ.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls Philox, FNV-1a and seed derivation directly. Reads a stream in opposite index orders and compares child streams keyed by distinct IDs.
 * @evidence contracts/development/testing.md#independent-expectations Published vectors fix the Philox and FNV-1a results. Forward and reverse reads of the same indices must agree, while changing an ID or its boundary must distinguish the seed.
 * @evidence contracts/development/common.md#meaningful-documentation Names the reference vectors, seekable stream reads and seed separation.
 */
export function test_random_reference_vectors(): void {
  verifyReferenceVectors();
}
