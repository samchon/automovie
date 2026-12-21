---
name: benchmarks
description: Compares implementations only through matched, single-stage trials.
---

# Benchmarks

A timing means nothing until the two runs are shown to do the same work.

## Match the trials

Record for each trial the revision, subject, stage, store state, threads, exact inputs, ordered requests, effective parts, instances, primitive count, topology digest, detail policy, contacts, witnesses, diagnostics and a digest of the delivered outputs, plus the backend and camera of a drawn trial. Build each version as [judging on HEAD](../../../../.agents/skills/development/testing/running.md#judging-on-head) describes and run the versions under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change).

Check every incompatibility before reading any timing, and report all of them. Compare the union of both records' fields, so a field recorded on one version only is a mismatch. An observation missing from both versions does not make them match.

## Measure one stage

Charge each trial to a single stage, such as construction, rigging, encoding, decoding, sampling or capture. Label its store state as cold, retained, evicted or restored. A mixture of cold and retained work in one number cannot be attributed to either.
