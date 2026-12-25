# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.createRenderer

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called once, after the subject is ready.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw is told by `error` and releases the instance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The mount disposes the renderer it made.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.requestFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

One frame is pending at a time.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw during setup releases the mount.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The pending handle is cancelled on dispose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.cancelFrame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Given the handle of the pending frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is collected with the other release failures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called on dispose only when a frame is pending.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.openAudio

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called when sound is first turned on for a subject with sound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A throw turns sound off with its message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The device is closed on dispose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.size

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Read each frame; pictures are laid out from the newest size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A size without pixels draws nothing; a pixel ratio that is not positive is told by `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It is only read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.IPage.open

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Given the sheet size in device pixels before pictures are placed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is told by `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The page stays the host's.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.IPage.place

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Copies the drawn corner to the picture's area in the task that drew it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is told as a picture or drawing error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It keeps no resource.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.IRenderer.render

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Draws the placed scene through the view's camera.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is told by `error` or by that picture.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The renderer is the mount's to dispose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.IRenderer.setPixelRatio

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Set from the fitted drawing size before each resize.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is told by `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It holds nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.IRenderer.setSize

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Sized in CSS pixels with the layout left to the page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is told by `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It holds nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorSceneHost.ts#IAutoMovieViewerInspectorSceneHost.IRenderer.dispose

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Called once when the mount ends or setup fails.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its throw is collected with the other release failures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Frees the renderer the mount created.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it passes a recording host to the internal mount; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a host given to the public `mountScene` on unrelated inputs.

- satisfied: false
