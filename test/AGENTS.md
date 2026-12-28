# Test program

`@automovie/test` compares implementations through [matched benchmark trials](.agents/skills/benchmarks/SKILL.md) and type-checks package tests without emitting files. The website checks its own types.

Keep pure unit tests and their fixtures in the packages they exercise. Shared test helpers and the runner belong to `@automovie/config`.

- Put a check that Node runs directly in `src/executable/`. Git ignores the folder, so register the check under the [commit rules](../.agents/skills/pull-request/commits.md) and run it from a step of an existing CI job.
