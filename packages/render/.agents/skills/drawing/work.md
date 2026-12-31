# Measure drawing work

During verification, [count operations](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) across repeated frames, isolated changes, interrupted captures and varied size, resolution and depth. Count allocations, uploads, changed slots, passes, compiler sessions opened (zero extra sessions on prepared reads) and resources released. Apply the [development host limits](../../../../../.agents/skills/optimization/measurement.md#find-the-cause) to timing, profiling and benchmarks.

## Pending uploads

In in-memory tests, simulate the first upload with the attribute's `onUploadCallback`.

For instancing, withhold the next upload while repeatedly changing one hidden instance. Bound the number of pending ranges by the number of distinct slots changed.

When the instance becomes visible, check that the upload contains the latest values. Check that a pending full rewrite still uploads the entire buffer after a partial edit.
