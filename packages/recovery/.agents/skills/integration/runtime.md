# Integrate the recovery runtime

Limit external package dependencies of the published entries to `@automovie/geometry` and `@automovie/interface`, including dynamic imports. Bundle inference libraries with the [photo assets](assets.md).

Apply the [runtime import rules](../../../../../.agents/skills/development/implementation.md#determinism). Use the compiler SDK only in tests.

Delegate mesh distance, winding, outlines on parallel planes, tetrahedral cell cuts and array numerics to `@automovie/geometry`.

Take surface owner names from the caller or an `@automovie/interface` contract. Never copy another package's internal part names. Keep subject-general operations free of body- or object-specific assumptions, and read named subjects from caller-replaceable declarations.

Test photo operations through the package root on unrelated shapes, scales, poses and axes. Include refusals and undecided cases.
