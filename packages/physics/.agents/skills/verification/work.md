# Count physical calculations

For each required preparation, count one build for new or invalidated data and zero when Compiler [retains a valid result](../../../../../.agents/skills/optimization/reuse.md#change-an-input). In both cases, require zero preparations and rebuilds from the first read. Keep scratch buffers and mutable collision state private to the request.

[Measure](../../../../../.agents/skills/optimization/measurement.md) these costs separately.

- Initial ground and wall preparation and subsequent reads
- Candidate pairs and broadphase visits, including probes that yield no witness
- Narrowphase and winding probes
- Solver rounds
- Number and size of coupled groups
- Allocations and simulation starts

Require zero simulation starts when declaration, [following](../dynamics/loose-parts.md#follow-the-carrier), closed form or direct solve supplies the required response.

Feature-specific counts — packed-surface ball queries reusing one triangle record per workspace with no extra GJK workspace per face and separately measured prepared-tree storage, corner indexing once per prepared mesh with a writable connectivity copy and retained-byte counts, local coordinate-read observation without touching shared prototypes, and wave work exclusive to horizontal displacement — are recorded in [the design record](../../../../../.wiki/ci-engine/instruction-moves.md) and owned by the corresponding physics query tests.
