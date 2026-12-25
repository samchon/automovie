# src/scene/viewer/IAutoMovieRenderSemanticMaskHandle.ts#IAutoMovieRenderSemanticMaskHandle.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/viewer/IAutoMovieRenderSemanticMaskHandle.ts` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path reaches module-level `WeakMap`/`WeakSet` stores that keep state from one request to the next: `SCENE_NODE_IDS` (`src/internal/semantic-mask/SCENE_NODE_IDS.ts:4`), `SHADER_BINDINGS` (`src/internal/material-textures/SHADER_BINDINGS.ts:6`). The handle comes from `AutoMovieRenderSemanticMask.apply`. `.agents/skills/optimization/reuse.md:9` forbids storing in them. Repair: keep that state on an owner that is handed in and released with its subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Fewer than two test blocks exercise this member through a public export on unrelated inputs. No test reaches it. Repair: drive it through the public unit that returns or takes `IAutoMovieRenderSemanticMaskHandle`, on two unrelated scenes.

- satisfied: false
