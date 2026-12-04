import { verifyWorkContractAddresses } from "../../../../packages/evidence/src/internal/claims/verifyWorkContractAddresses.test";

/**
 * Admits exact work contracts to the factory that owns their answer.
 *
 * Scenarios:
 *
 * 1. A nested principle or obligation with Windows separators is canonical.
 * 2. Both factories reject paths with empty, relative or wildcard segments.
 * 3. The checklist keeps naturalness, rejects duplicate paths and reserves duties.
 * 4. A population claim selects a duty once per file and rejects other families.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exact-path, canonicalization and independent answer roles under test.
 * @evidence contracts/development/testing.md#behavioral-verification Calls both claim constructors as used by the graph and checks their emitted references and refusals in memory.
 * @evidence contracts/development/testing.md#independent-expectations Literal target paths establish the slash form and matching report, and one principle and one duty establish type of answer. Neighboring invalid paths differ in one segment or reserved owner.
 */
export function test_evidence_work_contract_addresses(): void {
  verifyWorkContractAddresses();
}
