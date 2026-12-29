# Executable CI checks

Put checks that Node runs directly in `test/src/executable/`. Git ignores this directory, so [register each new check](../../../../.agents/skills/pull-request/commits.md) under the rules for ignored paths.

Run the check in a step of an existing CI job.
