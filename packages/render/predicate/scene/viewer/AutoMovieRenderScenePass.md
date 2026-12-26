# src/scene/viewer/AutoMovieRenderScenePass.ts#AutoMovieRenderScenePass.release

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The renderer's stage slot is the sole lookup key for release. The response stage retires the targets, textures, programs and geometry it owns regardless of what the camera saw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The renderer loses its stage slot before any disposal event. Nested target groups detach their own references before calling listeners. Each independent release runs even if another fails, with failures reported in order. Releasing an empty slot has no work to do.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

In `scene/viewer/AutoMovieRenderScenePass.test.ts`, “releases only the addressed renderer's haze targets” interleaves 128 by 32 and 48 by 96 hosts. Releasing the first twice preserves the second's target and a later draw opens a new first target. The failed-depth case checks that both remaining targets retire and a repeated release emits no event.

- satisfied: true

# src/scene/viewer/AutoMovieRenderScenePass.ts#AutoMovieRenderScenePass.render

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Lighting follows the pass's sampling trait. The scene declares its medium and the camera supplies the projection. Structural drawing chooses the supplied drawer or the applied scene according to the pass and renderer capabilities. The built-in pose overlay uses the same segment construction for every bone tree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`renderScenePass` routes a selected pass to the current camera and restores the environment and material owners. Setup follows the scene objects and material slots. A panorama draws six cube faces and copies each into an equirectangular picture. `drawPanorama` matches centre sampling densities by rounding the face size up from width divided by pi and twice height divided by pi. Each view pays the chosen drawer's costs. A failed view stops submission and its fault accompanies restoration failures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The call borrows the scene, camera and renderer. The drawer closes before the applied mode and environment restore. A panorama retires its face target, geometry and program even after a failed submission. The medium stage belongs to the renderer until `release`. A lost destination cannot suppress the originating draw error or prevent restoration of the host's clear policy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The public tests in `scene/viewer/AutoMovieRenderScenePass.test.ts` check a structural drawer at four viewport sizes, an orthographic pose with a moved bone and independent wide and tall haze scenes. They observe draw inputs, linear and medium target order, error identity when submission and cleanup both fail, and restoration of borrowed objects. These are renderer-port observations, without a claim about delivered pixels.

- satisfied: true
