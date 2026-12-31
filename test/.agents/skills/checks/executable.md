# Executable CI checks

Put checks that Node runs directly in `test/src/executable/`. [Register each new check as an ignored path](../../../../.agents/skills/pull-request/commits.md) only as part of an authorized commit. Type-check them separately under [type checking](../../../../.agents/skills/development/testing/running.md#type-checking).

Include the check in a step of an existing [CI job](../../../../.agents/skills/development/testing/running.md#ci).
