# Package test coverage

Keep pure unit tests and their fixtures in the package they exercise. Put shared test helpers and the runner in `@automovie/config`.

Verify that each affected package test exists and that the [no-emit program](../../../tsconfig.json) includes it. Report missing files separately from existing files outside the program. For the latter, follow the [type-checking rules](../../../../.agents/skills/development/testing/running.md#type-checking).

Check execution separately against the [CI results](../../../../.agents/skills/development/testing/running.md#ci) for the owning package and every affected consumer. Never count test authoring or type checking as a passing run.

Leave type checking of the website to its own CI job, as under [type checking](../../../../.agents/skills/development/testing/running.md#type-checking).
