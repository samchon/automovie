---
name: benchmarks
description: Compares implementations only through matched, single-stage trials.
---

# Benchmarks

Judge the versions under [measurement](../../../../.agents/skills/optimization/measurement.md#judge-the-change). Run no local benchmark, profile or wall-clock timing on the development host unless the user explicitly orders one; prove performance changes with deterministic work-count unit tests.

- Record each trial's revision, inputs, ordered requests, threads, all settings that define the work, diagnostics and output digest. Include backend and camera for drawn trials.
- Compare every field in either record before reading timings. A missing field on one side is a mismatch. For pure optimizations, compare all findings in order, including repeats.
- Charge each trial to a single stage, such as construction, sampling or capture, and label its store state as cold, retained, evicted or restored. Measure total time on the whole request separately.
