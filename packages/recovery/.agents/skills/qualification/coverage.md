# Report coverage

Report damaged inputs, assumptions, omissions and undecided fits alongside any usable result. Never fill a missing domain with a default or a neighboring value.

For [recovery results](../../../src/internal/contracts/recovery/reconstruction/IAutoMovieRecoveryResult.ts), identify the operation and its version in `operator`. Use one `type` for coverage or termination.

Read `success` separately.

## Coverage

- Use `complete` only for success covering the requested domain.
- Use `partial` for usable but incomplete output, including open contacts, local reconstruction failures and unsupported regions.
- Report whether the operation succeeded or failed. Identify what the observations establish and give the residual or bound for each unresolved region.

## Termination

Report a stop as a failure. Preserve its `type` even when returning a checkpoint or diagnostic value. Use `null` when no value remains.

- Use `refused` when the operation cannot admit the request.
- Use `cancelled` on cancellation. Retain any usable checkpoint.
- Use `undecided` when the evidence cannot decide the question. Include the residual, bound or budget in the `undecided` findings.
- Use `failed` when a failed start or exhausted budget established nothing.
