# Measure browser work

During authorized verification, use a [matching export](export.md#local-inspection) and the backend the page uses. On the development host, run benchmarks, profiles or wall-clock timings only on [explicit user orders](../../../../.agents/skills/optimization/measurement.md#find-the-cause). Otherwise report untimed observations and leave elapsed times unverified.

## People

Check prebuilt selection and on-device construction separately. Match the visible frame to the request. Never identify an edit by a shared figure ID or a ready indicator alone.

Construct each on-device figure in the page itself, including repeats and undo. Verify that construction starts from the current parameters without reusing earlier construction results. Count query reuse within each request separately.

Share requests only for prebuilt selections. When consecutive inputs select the same prebuilt adult, report the second input separately from new requests.

- If the selected adult is already visible, record an unchanged selection. Expect no new frame from that input.
- If the same adult is still loading, count the additional input as sharing the pending request. Keep the original request and count the frame once.

On the exported page, exercise a successful on-device build, a rejected fit, rapid edits and a mode change during a build. Cancel superseded builds and verify that a late result cannot replace the current figure. Check that a failed fit never appears as a completed edit.

Publish readiness only after the canvas copy. Observe the first visible frame separately after publication. If you cannot verify when it appeared, report visibility as unverified.

### Authorized timing

For each new request, measure from input to the first visible frame showing that selection or edit. Keep the original start time for shared requests. Timestamp the build result as soon as it becomes available and the canvas copy when it completes. Label later observations by their actual endpoints.

Report both intervals ending at the canvas copy. Start `frameMs` at input and `displayMs` when the on-device result becomes available. Never infer first visibility from either interval.

Measure construction from parameters through the complete neutral mesh with final normals separately from fitting clothes and displaying the figure. Never sum nested query times.
