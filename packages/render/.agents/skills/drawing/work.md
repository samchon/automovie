# Measure drawing work

During verification, [count operations](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) on repeated frames, isolated changes and interrupted captures. Vary size, resolution and depth. Apply the [development host limits](../../../../../.agents/skills/optimization/measurement.md#find-the-cause) to timing, profiling and benchmarks.

Count allocations, uploads, changed slots, passes, compiler sessions opened and resources released. Check prepared reads for unnecessary compiler sessions.

## Pending uploads

In in-memory tests, simulate the first upload with the attribute's `onUploadCallback`.

For instancing, withhold the next upload while repeatedly changing one hidden instance. Bound the number of pending ranges by the number of distinct slots changed.

When the instance becomes visible, check that the upload contains the latest values. Check that a pending full rewrite still uploads the entire buffer after a partial edit.
