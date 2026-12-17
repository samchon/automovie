---
name: scenarios
description: Proves behavior across real process, installation, browser and file boundaries.
---

# Host scenarios

A scenario proves what an in-memory unit test cannot: that behavior survives a real boundary such as a separate process, an installed package, a browser, a file format or a native importer.

## Cross the boundary as a user does

Reach the code through its published entry points, a separate process or the installed packages, never through workspace internals. Give the far side only what a real caller would have. Keep reference data on the near side. For example, a child process that regenerates a person receives only the public proposals, while the original mesh stays in the parent for comparison.

## Judge from independent evidence

Derive expected bytes and values without the code path under test, such as encoding the expected wire format directly from its specification. Read results through the boundary's own outputs: files, exit status, JSON reports, decoded media or pixels.

Assert the observable contract, including refusals and partial results, rather than an internal intermediate the boundary does not publish.

## Leave nothing behind

Release every process, server, browser and temporary path the scenario created in `finally`, so a failing assertion still cleans up. Stop only processes the scenario itself started.
