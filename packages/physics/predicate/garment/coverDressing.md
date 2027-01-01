# src/garment/coverDressing.ts#coverDressing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[coverDressing](../../src/garment/coverDressing.ts) returns the neutral drawing, its fit report and the layers contributing to each covered triangle. [evaluateDressing](../../src/internal/dressing/evaluateDressing.ts) binds the declared and placed layers once, collects names in a set per triangle and calls update on the neutral skin with its obstacle positions. It preserves binding errors before any coverage error. A failed report retains the placed surfaces. A successful draw replaces positions and bounds for matching IDs and clears stale normals.

Compiler [installDressing](../../../compiler/src/internal/session/dressing/dressingProvider.ts) registers human.covered with the supplied solver and request observer. The dressed product skips that query when no coverage is requested and combines placement findings with the answer otherwise. The same path accepts any region assignment. Geometry supplies the mesh operations and Physics owns fit admission. No animation is compiled.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. [evaluateDressing](../../src/internal/dressing/evaluateDressing.ts) calls update once with touching false. Each contributing triangle and layer name appears at most once in the output. A failed report skips all replacement mesh copies.
- Physical response: Reviewed and applied. Neutral coordinates take the zero displacement path in [createDressingFit](../../src/internal/dressing/createDressingFit.ts). This draws existing charts with zero carrying or settling starts, including for sewn charts.
- Coupling: Reviewed and applied. The L placed surfaces remain prescribed. There are zero dynamic groups. Layer order still determines which of the L(L−1)/2 possible lower surfaces can obstruct another.
- Collision pruning: Reviewed and incomplete. The neutral update prunes physical boxes first. The revised loop also checks drawn boxes when a physically separated lower chart rounds toward an exact upper chart. The actual narrowphase and winding counts remain unverified.
- Continuous clearance: Reviewed and inapplicable. Neither a second pose nor elapsed time enters the neutral report.
- Contact and convergence: Reviewed and applied to the neutral path. There are zero response iterations and zero optional gap-table reads. A failed clearance or unresolved area makes the report unsuccessful. [evaluateDressing](../../src/internal/dressing/evaluateDressing.ts) describes rejected regions in declaration order and includes the available face detail.
- Approximation: Reviewed and partly applied. Physical coverage runs first. Only success with changed draw coordinates requires a second coverage pass. The final contributor callback belongs to the selected pass. This avoids replacing a failed physical fit with an apparently valid rounded drawing. Obstacle membership requires a separate clearance decision.
- Total cost: Reviewed and incomplete. For B bound layers and N position components, draw reserves B buffers totalling 4N bytes and releases them in reverse order in finally, including when a later reservation fails. Exact draws need one coverage evaluation instead of two. Successful replacement copies at most N components for uniquely named matching layers. Those counts exclude the binding and projection scratch. An equal-accuracy comparison requires counting the additional rounded obstacle queries.

The [rounded membership controls](../../src/internal/dressing/measureDressingCoverage.test.ts) require failed clearance to retain the placed layers. The revised neutral path remains unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The buffers, contributor map and face descriptions in [evaluateDressing](../../src/internal/dressing/evaluateDressing.ts) belong to one call. The compiler query owns reuse of a complete answer. One binding supplies both coordinate representations, and [createCoverageReader](../../src/internal/dressing/createCoverageReader.ts) shares the neutral patches across them. A changed draw needs posed projections.

Within the same update, [createDressingFit](../../src/internal/dressing/createDressingFit.ts) compares the ordered lower index references and rejects reuse for changed lower coordinates or a different count. A change of lower identity at equal count must still reach a newly prepared reader. Fresh parity, undo and the resulting compiler report remain unverified.

- satisfied: false
