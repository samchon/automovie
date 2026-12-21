---
name: benchmarks
description: Compares implementations only through matched, single-stage trials.
---

# Benchmarks

Build each version as [judging on HEAD](../../../../.agents/skills/development/testing/running.md#judging-on-head) describes and judge the versions under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change). Match and divide the trials as follows.

## Match the trials

Record for each trial the revision, subject, stage, store state, threads, exact inputs, ordered requests, every setting and count that defines the work performed, such as detail policy, primitive count or contacts, the diagnostics and a digest of the delivered outputs, plus the backend and camera of a drawn trial.

Check every incompatibility before reading any timing, and report all of them. Compare the union of both records' fields, so a field recorded on one version only is a mismatch. An observation missing from both versions does not make them match.

## Measure one stage

Charge each trial to a single stage, such as construction, rigging, encoding, decoding, sampling or capture. Label its store state as cold, retained, evicted or restored. Run a trial for every stage a change touches, including a stage it moves work into.
