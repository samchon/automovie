# Count physical calculations

For each required preparation, count one build for new or invalidated data and zero when Compiler [retains a valid result](../../../../../.agents/skills/optimization/reuse.md#change-an-input). In both cases, require zero preparations and rebuilds from the first read. Keep scratch buffers and mutable collision state private to the request.

[Measure](../../../../../.agents/skills/optimization/measurement.md) these costs separately.

- Initial ground and wall preparation and subsequent reads
- Candidate pairs and broadphase visits, including probes that yield no witness
- Narrowphase and winding probes
- Solver rounds
- Number and size of coupled groups
- Allocations and simulation starts

For ball queries on a packed surface, reuse one triangle record per workspace. Count face projections and verify that the ball search allocates no additional GJK workspace for each face. Measure the storage retained by the prepared tree separately.

Index each corner's first occurrence once per prepared mesh. Give connectivity a writable copy so a later cut still sees the original index. Count indexing passes and retained bytes when only connectivity is requested and when cuts follow.

Observe coordinate reads on the packed input and its views locally. Leave shared prototypes unchanged. Compare a prepared sequence through edits and undo with independent preparations. Require the observer to detect the extra reads when indexing is deliberately repeated and check all returned values against fresh readings.

For waves, count work exclusive to horizontal displacement. Require zero for vertical motion alone and a positive count when a requested result needs horizontal displacement.

Require zero simulation starts when declaration, [following](../dynamics/loose-parts.md#follow-the-carrier), closed form or direct solve supplies the required response.
