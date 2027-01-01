# src/garment/bindDressingFit.ts#bindDressingFit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[bindDressingFit](../../src/garment/bindDressingFit.ts) gives the caller the drawable layers and a reader of their fit on a posed skin. [createDressingFit](../../src/internal/dressing/createDressingFit.ts) looks up the first declaration of each placed ID. A missing colour or missing indices exclude that layer and produce a finding at its declaration. A region with no surviving assigned layer gets its own finding. The other layers keep their placement order. In Compiler, [installDressing](../../../compiler/src/internal/session/dressing/dressingProvider.ts) propagates placement and fit findings and withholds an empty failed fit for a nonempty declaration.

The caller supplies poses. Physics decides whether a chart can follow them and whether physical and drawn triangles satisfy the garment constraints. Geometry supplies seam rows, thickness and held particles via AutoMovieGeometryGarment. A bend uses garmentSurfaceBinding for a rigid patch or the supplied carrying solver for sewn material. Translation, rigid motion and deformation depend on coordinates and topology alone. No motion schedule or subject identity selects the law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. In [createDressingFit](../../src/internal/dressing/createDressingFit.ts), D declarations cost D index visits if any layer was placed and zero otherwise. A mismatch in skin length or buffer count returns before a layer draw. Omitting coverage skips construction of the coverage reader.
- Physical response: Reviewed and applied. The translation and readRigidMotion paths start zero cloth solves. On a successful nonrigid update each of S sewn layers calls its settlement once. [prepareGarmentSettle](../../src/internal/garment-carry/prepareGarmentSettle.ts) owns the response to the prescribed skin.
- Coupling: Reviewed and applied. For L accepted layers, layer i can read i lower layers and the skin. No reaction goes back to an already placed layer. This gives at most L one-layer bindings and L(L−1)/2 lower-layer links.
- Collision pruning: Reviewed and incomplete. Each physical layer visits all earlier boxes. [separated](../../src/internal/dressing/separated.ts) excludes a pair on an axis gap above the midpoint of maximum thicknesses. At most L physical and L drawn clearance queries follow. Previously, a physical separation could hide a rounded lower layer. The revised loop tests the rounded lower box even for an exact upper chart. A lower height of 1 − 2⁻²² − 2⁻²⁶ rounds to 1 − 2⁻²² and enters the margin 2⁻²² + 2⁻²⁷ below height 1.
- Continuous clearance: Reviewed and inapplicable. The reader certifies one supplied pose. It has no time interval or motion bounds.
- Contact and convergence: Reviewed and applied to reporting. A requested contact table with a solver prepares L gap readers for L positive and measures L(L+1)/2 pairs. Without touching it measures zero. [createDressingFit](../../src/internal/dressing/createDressingFit.ts) reports binding errors, pierced faces and unresolved movement. Its settlement helper caps the finishing loop at eight rounds. A cap alone cannot certify contact.
- Approximation: Reviewed and incomplete. [garmentStretchAdmitted](../../src/internal/dressing/garmentStretchAdmitted.ts) checks the triangle metric against the squared allowed stretch with a binary64 grid for close comparisons. A changed Float32 draw must pass a second admission. The rounded clearance decision still needs verification independently of stretch.
- Total cost: Reviewed and partly applied. For P placed layers the declaration map takes D insert probes and P lookups instead of up to DP comparisons, with at most D entries. On a new pose with N chart coordinates the draw writes N floats. Physical and rounded predicates can require two passes. An omitted rounded query cannot count as a saving. The full narrowphase and winding costs remain open for that case.

The [rounded membership controls](../../src/internal/dressing/measureDressingCoverage.test.ts) require a drawn query for the newly overlapping pair and a different lower identity for an equal count. Both failed before the correction. Their results after the change remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[createDressingFit](../../src/internal/dressing/createDressingFit.ts) snapshots neutral geometry, topology and requirements. Its read function compares skin values, restores caller buffers and clones reports on replay. Contact demand can extend a cached report. Obstacle positions are checked separately. A contributor callback prevents use of a cached report that would omit callbacks. Failed bindings can retry on later deformation.

The [rounded membership controls](../../src/internal/dressing/measureDressingCoverage.test.ts) require a drawn query for the newly overlapping pair and a different lower identity for an equal count. Both failed before the correction. Their results after the change remain unverified.

- satisfied: false
