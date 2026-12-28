---
name: benchmarks
description: Compares implementations only through matched, single-stage trials.
---

# Benchmarks

Follow the [measurement rules](../../../../.agents/skills/optimization/measurement.md) before running or interpreting a trial.

- Record each trial's revision, inputs, ordered requests, threads, all settings that define the work, diagnostics and output digest. Include backend and camera for drawn trials.
- Compare every field before reading timings. Reject missing fields and mismatched workloads. For changed digests, check decoded values against the required accuracy. Compare ordered findings, including repeats.
- Charge each trial to a single stage, such as construction, sampling or capture, and label its store state as cold, retained, evicted or restored. Measure total time on the whole request separately.
