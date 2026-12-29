# Report coverage

Report damaged inputs, assumptions, omissions and undecided fits alongside any usable result. Never fill a missing domain with a default or a neighboring value.

For [recovery results](../../../src/internal/contracts/recovery/reconstruction/IAutoMovieRecoveryResult.ts), distinguish coverage from the reason work stopped.

- Report `complete` only when the result covers the requested domain.
- Report `partial` for usable but incomplete coverage, including open contacts, local reconstruction failures and unsupported regions. Identify what the observations establish and give the residual or bound for each undecided domain.

Keep the reason for stopping even when a result remains usable.

- Preserve `cancelled` and any usable checkpoint on cancellation.
- For an `undecided` stop, report the residual, bound or budget that prevented a decision.
- If a failed start or exhausted budget established nothing, report `failed`. Reserve `refused` for a request the operation cannot admit.
