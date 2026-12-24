# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.bind

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The scene keeps the style in `SCENE_CARTOONS`, and `drawBeautyScene` reads it at every beauty picture. The path below it, `drawCartoonScene`, reads the bound style, the scene's lights, each mesh's material and geometry and the form that the mesh's maker stated. No file under `cartoon-drawing` names a subject. A mesh that nobody described is a surface with its own normals.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The methods and the sources that were read stand beside the code:

- `createCartoonPatch.ts`: the shared shade of a turned-away side and a cast shadow. X-Toon was read in abstract only.
- `cartoonLightGlsl.ts`: three.js's light loops, MToon's mean ambient light, and a cast shadow averaged on a disc that lies on the surface.
- `smoothCartoonNormals.ts`: toon shading by the normals of a smoother shape, as heat flow in Runge-Kutta-Legendre super steps.
- `CARTOON_PAINT_GLSL.ts`: the Kuwahara filter, which leaves faint small marks out.
- `CARTOON_LINE_SHADERS.ts`: lines at discontinuities of a depth and body picture, kept where they hold along their own direction.

Every length is a multiple of the width of the line on the subject, which `readCartoonLine.ts` reads from the camera, so a coin and a building that fill the same part of a picture are drawn alike. `CARTOON_TONES.ts` and `CARTOON_LINE_RULES.ts` give each remaining number with its unit, range and origin. The five that are taste are open to the author: where shade begins, where the third step begins, the detail kept, the step and the angle that start a line.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`drawCartoonScene.test.ts` binds styles to a scene of a car, its clear window, a tree crown and its twigs. It asks that a scene without a style, with the realistic one or with a withdrawn one draws once in its own materials, that a cartoon leaves the scene and the renderer as they were, also after either draw fails, that the copies follow edits and keep their program, and that a style without a line draws no bodies. `smoothCartoonNormals.test.ts` compares the averaging with the closed form of heat flow on two mesh densities and over eight edges. `readCartoonLine.test.ts` asks for one line on a coin and on a building.

Unproven: the picture itself. `test_e2e_render_cartoon.ts` draws one lit ball in each form and compares its tones with the cosines of its normals, its cast shadow and its rim with their places. It has not run yet. Repair: read its first run in continuous integration.

- satisfied: false

# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.describe

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The mesh keeps the form in `MESH_CARTOON_FORMS`. The five forms state how a mesh is drawn, never what it belongs to: a mass serves hair, fur and leaves alike. The choice, and the length over which normals are averaged, come from the maker of the mesh.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The averaging length is a parameter in metres. `smoothCartoonNormals.ts` states the heat flow, its steps and its stable limit, which bounds the averaging on a mesh whose edges are shorter than a fourteenth of the length.

The shares at which a tuft is solid stand in `CARTOON_TUFTS.ts` with what they do to cards of leaves, needles, fur and hair, and `CARTOON_TUFTS.test.ts` measures leaves and fur again.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`collectCartoonUnits.test.ts` asks that the form of a skinned part holds for its morph regions, and that surfaces, masses and flat bodies are told apart. `drawCartoonScene.test.ts` asks that omitted detail is hidden during the draw alone and that the mass of a tree counts as one.

Unproven: the browser case above draws every form, also a flat body and a mark, and has not run yet. Repair: read its first run in continuous integration.

- satisfied: false
