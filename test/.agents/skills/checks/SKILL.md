---
name: checks
description: Assigns test code and verifies coverage of the no-emit program and executable CI checks.
---

# Test coverage

Keep pure unit tests and their fixtures in the packages they exercise. Put shared test helpers and the runner in `@automovie/config`. The website checks its own types.

Check that the [no-emit program](../../../tsconfig.json) reaches each affected package test. Follow [type checking](../../../../.agents/skills/development/testing/running.md#type-checking) for files it misses.

Put checks that Node runs directly in `src/executable/`. Git ignores this folder, so [register each check](../../../../.agents/skills/pull-request/commits.md) and run it from a step of an existing CI job.
