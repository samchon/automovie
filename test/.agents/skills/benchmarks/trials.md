# Matched trials

Follow the [measurement rules](../../../../.agents/skills/optimization/measurement.md) before running or interpreting a trial.

## Record each trial

Time one stage per trial. Measure the total time for the whole request separately.

- Identify the revision, stage and store state (cold, retained, evicted or restored).
- Record the inputs, request sequence, thread count and all other settings that define the workload. For rendered output, include the backend and camera.
- Include diagnostics and the output digest.

## Diagnostic profiles

Measure baseline wall time without CPU sampling or work counters. Check that the instrumented run reproduces the same inputs, outputs and ordered findings before using it to explain that time.

Report incomplete requests separately. Never add cumulative checkpoints or sum different groupings of the same samples. Distinguish time spent in a function itself from time including its callees.

## Animation

Measure cold preparation separately from playback. Include binding, curve construction, attachment placement and findings in the applicable request. Keep the same actors, targets and timing across comparisons.

Check position and orientation in the intended frame at arrival, throughout the hold and on release. Compare arbitrary, reverse and repeated seeks with forward samples, including rates and event order. Report missing visual inspection separately from numerical agreement.

## Walking slip

Read both left and right limits at every sampled time. Measure the greatest horizontal separation between any two observations of the same material corner in the supporting frame during contact, keeping toe pivots separate from flat sole contacts.

Group consecutive observations into balanced spans. Skip a pair only when a conservative bound, including rounding error, puts every separation below the current maximum or all separations are zero. Compare original samples directly for ties, subnormal scales and uncertain bounds, requiring the exact maximum of an exhaustive comparison.

## Compare results

Before reading timings, compare every field in each record with the requested workload and the corresponding record from the other revision.

- Require exactly the requested cases and repetitions in order.
- Reject any missing, extra or mismatched workload or configuration field between records.
- Compare findings in order, including repeats.
- If output digests differ, check the decoded values against the required accuracy.
