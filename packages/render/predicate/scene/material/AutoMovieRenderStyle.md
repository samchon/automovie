# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.bind

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The scene keeps the style in `SCENE_CARTOONS`, and `drawBeautyScene` reads it at every beauty picture. The path below it, `drawCartoonScene`, reads the bound style, the scene's lights, each mesh's material and geometry and the form that the mesh's maker stated. No file under `cartoon-drawing` names a subject. A mesh that nobody described is a surface with its own normals.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The methods and the sources that were read stand beside the code: the shared shade of a turned-away side and a cast shadow in `createCartoonPatch.ts`, three.js's light loops and MToon's mean ambient light in `cartoonLightGlsl.ts`, toon shading by the normals of a smoother shape in `smoothCartoonNormals.ts` and lines at discontinuities of a depth and id picture in `CARTOON_LINE_SHADER.ts`. X-Toon was read in abstract only.

Broken: several numbers of the shading and of the lines state no origin, unit or range. These are the cosines `EDGE` and `BRIGHT`, the radius of the shadow disc, the depths and the angle from which a line starts, and the shares of a mass's rim. They were judged on stills of one clothed figure and of five objects between 0.2 and 1.4 mm a pixel. A subject of another size, such as a building or a coin, was not drawn, and the depths in millimetres do not follow its size. Repair: derive these lengths from the width of the line on the subject, and state each remaining number with its unit and range.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`drawCartoonScene.test.ts` binds styles to a scene of a car, its clear window, a tree crown and its twigs. It asks that a scene without a style, with the realistic one or with a withdrawn one draws once in its own materials, that a cartoon leaves the scene and the renderer as they were, also after either draw fails, that the copies follow edits and keep their program, and that a style without a line draws no bodies. `smoothCartoonNormals.test.ts` compares the averaging with the closed form of heat flow on two mesh densities.

Unproven: the picture itself. The tests hold no GPU, so no automatic check compiles the programs. Repair: a browser case that draws one lit object, and compares the steps of light with the cosines of its normals.

- satisfied: false

# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.describe

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The mesh keeps the form in `MESH_CARTOON_FORMS`. The five forms state how a mesh is drawn, never what it belongs to: a mass serves hair, fur and leaves alike. The choice, and the length over which normals are averaged, come from the maker of the mesh.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The averaging length is a parameter in metres. `smoothCartoonNormals.ts` states the heat flow, its steps and its stable limit, which bounds the averaging on a mesh whose edges are short beside the length.

Broken: the shares at which a tuft is solid in `CARTOON_TUFTS.ts` were judged on stills of one head, and hold for pictures whose coverage is spread like that of its cards. Repair: measure the kept coverage against the full picture's on cards of leaves and fur as well.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`collectCartoonUnits.test.ts` asks that the form of a skinned part holds for its morph regions, and that surfaces, masses and flat bodies are told apart. `drawCartoonScene.test.ts` asks that omitted detail is hidden during the draw alone and that the mass of a tree counts as one.

Unproven: no test draws a flat body or a mark. Repair: the browser case above, with one mesh of each form.

- satisfied: false
