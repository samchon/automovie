# Matched trials

Follow the [measurement rules](../../../../.agents/skills/optimization/measurement.md) before running or interpreting a trial.

## Record each trial

Time one stage per trial. Measure the total time for the whole request separately.

- Identify the revision, stage and store state (cold, retained, evicted or restored).
- Record the inputs, request sequence, thread count and all other settings that define the workload. For rendered output, include the backend and camera.
- Include diagnostics and the output digest.

## Compare results

Before reading timings, compare every field in each record with the requested workload and the corresponding record from the other revision.

- Require exactly the requested cases and repetitions in order.
- Reject a record missing any required field or any field present in the other record.
- Reject mismatches in the stage, store state, inputs, request sequence or workload settings.
- Compare findings in order, including repeats.
- If output digests differ, check the decoded values against the required accuracy.
