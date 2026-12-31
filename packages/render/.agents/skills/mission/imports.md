# Choose dependencies

Import the executable SDK only from `@automovie/compiler`. Use public package roots for shared contracts, drawing operations on compiled data and exchange of rendered geometry. Respect [calculation ownership](ownership.md).

Read every body, including the polygon man, as data. Never import `@automovie/human`.

Expose `three` publicly only in Render and `@automovie/viewer`. In another package's subject module, import `three` to build what Render draws only outside the package barrel and within that package's import rules.

Use injected hosts for files, processes, compression, digests and pages. Follow the [Node built-in restriction](../../../../../.agents/skills/development/implementation.md#determinism) and keep React imports out of shipped Render code.
