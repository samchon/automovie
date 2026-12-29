# Integrate the recovery runtime

Limit runtime dependencies in `src/` to `@automovie/geometry` and `@automovie/interface`. Exclude `node:` modules and `three` even from dynamic imports. Use the compiler SDK only in tests.

Delegate mesh distance, winding, outlines on parallel planes, tetrahedral cell cuts and array numerics to `@automovie/geometry`.

Take surface owner names from the caller or an `@automovie/interface` contract. Never copy another package's internal part names.

Test the package root and `./photo` on unrelated shapes, scales, poses and axes. Include refusals and undecided cases.
