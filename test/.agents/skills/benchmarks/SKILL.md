---
name: benchmarks
description: Compares implementations only through matched, single-stage trials.
---

# Benchmarks

Judge the versions under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change).

- Record for each trial the revision, inputs, ordered requests, threads, every setting that defines the work performed, the diagnostics and a digest of the outputs, plus the backend and camera of a drawn trial.
- Compare the union of both records' fields before reading any timing, so that a field recorded on one version only is a mismatch.
- Charge each trial to a single stage, such as construction, sampling or capture, and label its store state as cold, retained, evicted or restored.
