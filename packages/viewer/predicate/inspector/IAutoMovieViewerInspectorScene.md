# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.apply

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

The next frame installs the newest request; the same object again does nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A request whose first second cannot be resolved or that the scene refuses keeps the drawing and is told by `refused`. A disposed mount ignores it, as dispose documents.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Changes only this mount and its borrowed playhead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the public `mountScene` result's `apply` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.overlay

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Shows or hides witness cubes on the next frame; checks continue.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes a boolean.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the public `mountScene` result's `overlay` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.refine

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Chooses delivery or one-sample paused pictures; the report's `precision` tells which is shown.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes a boolean.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the public `mountScene` result's `refine` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.sound

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Off at first; the soundtrack is mixed on first use and playback then follows what was heard.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A failure is told by the report's `sound` with its message; a subject without sound says so in its facts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Dispose stops, releases and closes the device once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `createInspectorSound.test.ts` tests the internal owner and `mountInspectorScene.test.ts` the internal mount. Repair: drive `sound` through `mountScene` with a host that opens audio.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.holdView

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Writes the camera the view was last drawn through as a fixed view.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/inspection/findInspectorCamera.ts` returns nothing for an unknown view text, and `holdInspectorView.ts:26` then answers that no picture has been drawn, which is untrue and does not name the input. Repair: say the view is not drawn.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the public `mountScene` result's `holdView` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.frameView

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Writes a view that frames what the inspection leaves drawn, from the view's direction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An unknown view text is answered with `No picture has been drawn yet` (`src/internal/inspection/frameInspectorView.ts:33`). Repair: name the view.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the public `mountScene` result's `frameView` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.dispose

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

No report or drawing follows except the final clearing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Release failures are thrown, together when more than one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Runs once and attempts every step; a late instance is disposed on arrival.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the public `mountScene` result's `dispose` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IFacts.colorsOf

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Gives the own colours of the surfaces and marks at a path or beneath it, with textures by their linear mean.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A path without surface or mark gives null; an unreadable texture is told by `textured`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/createInspectorPathColors.test.ts` calls the internal helper, not this member (it covers materials, textures, marks and group paths (6 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through the facts of a public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.ready

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told once, with facts read before the inspection adds its objects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A setup failure is told by `error` instead.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.frame

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the second of the shown pictures after each drawing; a standing picture redrawn as delivered tells the same second again, which the declaration calls the same frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A failed draw tells no frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.legend

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told after a request is applied and after each paused draw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A gap of a transition tells an empty legend.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.labels

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the labels placed on the paused picture and cleared on playback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Dropped labels are listed with their reason.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.error

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told once until a frame draws again, then cleared with null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Carries the message and any admission findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.diagnostics

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the findings and coverage of the painted sample when the subject observes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Unchecked work is reported as not checked.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.motionTrails

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the trails of the drawn selection with their second, and an empty list to clear.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A trail that cannot be read is refused alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.sampling

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told while a paused picture waits for trail samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Ends false on failure as on success.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.picks

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told picks in request order through each view, with metres per pixel at each hit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An empty list clears on playback or no points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.pictures

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told where the pictures lie before they are drawn and on each change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A picture that cannot be drawn carries its reason.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.drawing

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the drawn size before the first draw and on each change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A size the device reduces carries the wanted size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.precision

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told on each change how many samples the picture has.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`drawing` is told while the delivery samples are taken.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.alone

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told which shot a transition picture shows alone, and null otherwise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It states a limit of the pass or request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.unprepared

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the drawing steps left out without a WebGL renderer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It states what is missing instead of drawing it wrong.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.sound

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told off, preparing or on with what the soundtrack leaves out.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A failure is off with its message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.value

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told each subject report's value at the painted second, undefined where none.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A gap tells undefined for every report.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.diagnosticIncident

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told a confirmed error's first visit and closed spans of the current mount.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It reports findings without changing them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorScene.ts#IAutoMovieViewerInspectorScene.IReport.refused

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the request still drawn and why the new one was refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Carries admission findings when the cue cannot be resolved.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Called only by its own mount; after dispose only clearing calls follow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it drives the mount with host and report doubles; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through a report given to the public `mountScene` on unrelated inputs.

- satisfied: false
