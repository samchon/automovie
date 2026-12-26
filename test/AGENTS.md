# Test program

`@automovie/test` owns benchmarks and the monorepo no-emit test type-check program. Keep all tests and their fixtures as pure unit tests in their owning packages.

| Task | Skill |
| --- | --- |
| Write a benchmark or match its trials | [Benchmarks](.agents/skills/benchmarks/SKILL.md) |

- Put a check that Node runs directly in `src/executable/`. Git ignores the folder, so register the check under the [commit rules](../.agents/skills/pull-request/commits.md) and run it from a step of an existing CI job.
