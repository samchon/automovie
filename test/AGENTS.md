# Test program

`@automovie/test` owns workspace host scenarios, installed SDK fixtures and benchmarks. Keep Vitest suites and their fixtures in the owning package, also when they call another package in memory.

| Task | Skill |
| --- | --- |
| Prove behavior across a process, installation, browser or file boundary | [Host scenarios](.agents/skills/scenarios/SKILL.md) |
| Write a benchmark or match its trials | [Benchmarks](.agents/skills/benchmarks/SKILL.md) |

When a correct scenario fails, correct the package that owns the behavior. Wait only for a state the caller can observe. Never add a retry, a fixed delay or a special path that hides the failure, and never ask a package for an option that only a test uses.

- Put a workspace host scenario in `src/e2e/<workflow>/test_e2e_<behavior>.ts` and export a function named after the file stem.
- Put a case that needs installation or published exports in `src/fixtures/e2e-template-sdk/test_sdk_<behavior>.ts`. It runs against the installed packages, so keep workspace-only helpers out of it, and add any file it imports from outside that folder to `copySdkCases` in the [template runner](../scripts/e2e-template.ts).
- Put a check that Node runs directly in `src/executable/`. Git ignores the folder, so register the check under the [commit rules](../.agents/skills/pull-request/commits.md) and run it from a step of an existing CI job.
- The [CI jobs](../.github/workflows/e2e.yml) select scenarios by a substring of the name, so use `test_e2e_export_native` in a name only for a scenario that needs the native importers.
