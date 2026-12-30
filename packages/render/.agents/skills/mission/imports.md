# Choose dependencies

Import the executable SDK only from `@automovie/compiler`. Use public package roots for shared contracts, drawing operations on compiled data and exchange of rendered geometry. Respect [calculation ownership](ownership.md).

Read every body, including the polygon man, as data. Never import `@automovie/human`.

Expose `three` publicly only in Render and `@automovie/viewer`. In another package's subject module, import `three` to build what Render draws only outside the package barrel and within that package's import rules.

Use injected hosts for files, processes, compression, digests and pages. Keep React imports and static or dynamic `node:` lookups out of shipped Render code.

Allow Node built-ins in unpublished tests and test helpers. Keep test dependencies out of every shipped import path.
