# Package test coverage

Keep pure unit tests and their fixtures in the package they exercise. Put shared test helpers and the runner in `@automovie/config`.

Verify that the [no-emit program](../../../tsconfig.json) includes each affected package test. For files it misses, follow the [type-checking rules](../../../../.agents/skills/development/testing/running.md#type-checking).

Leave type checking of the website to its own CI job.
