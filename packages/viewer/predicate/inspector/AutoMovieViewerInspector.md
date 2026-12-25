# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.showFinding

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

`src/internal/inspection/showInspectorFinding.ts:17-18` seeks before it pauses, and a seek while playing is clamped to the played interval: a witness outside a chosen interval is shown, located and written into the request at the interval's end. Repair: pause before seeking.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Findings without a drawn object are told by a refusal after the location edit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It keeps nothing; it moves the given playhead and dispatches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/showInspectorFinding.test.ts` calls the internal helper, not this member (it covers drawn and undrawn subjects of a playing review without a chosen interval; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.showFinding` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.buildPathTree

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Lists paths in first-appearance order, counts objects at each and selects each node by the render package's own pattern.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Every string list is a valid input; an empty list gives no tree.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/buildInspectorPathTree.test.ts` calls the internal helper, not this member (it covers ordering, counts and an empty list; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.buildPathTree` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.createAddressWriter

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Writes the given query text on the current path and fragment with the current history state, only when it differs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A `replaceState` error reaches the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Holds only the given location and history.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/createInspectorAddressWriter.test.ts` calls the internal helper, not this member (it covers one case of replace and no-op; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.createAddressWriter` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.createSoundReader

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Reads the named file below the base, escaping `?` and `#`, and returns its bytes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A status that is not ok or an HTML page instead of the file throws with the name and address.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/createInspectorSoundReader.test.ts` calls the internal helper, not this member (it covers escaping and two refusals; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.createSoundReader` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.useReport

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Reads the newest report of the kind and subscribes to that kind alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It has no refusal; before the first report it gives the kind's initial value.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

React removes the subscription it adds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven for redraw: `src/internal/inspection-ui/InspectorSection.test.ts` calls it through server rendering with one kind, which reads but never subscribes. Repair: render in a way that subscribes and publish another and the same kind.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.ownReports

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the kinds the inspector publishes with their initial values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

It takes no input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/inspection/INSPECTOR_REPORTS.ts:4` is one unfrozen module record returned by reference, and `ILabels.labels` is a mutable array, so a caller that appends to the initial labels changes what every inspector reads. Repair: freeze the record or return copies.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. Repair: call it and read each kind through a store on two inspectors.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.createCanvasHost

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Uses the canvas window's frame clock, size, pixel ratio and audio device; the caption height is the canvas's computed line height.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A canvas without a 2D context and a failed WebGL renderer throw when the mount creates one, and the scene reports it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

One hidden canvas is kept per page canvas in a WeakMap so that a later renderer draws on the same context; the mount disposes each renderer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. `createInspectorDrawingPage.test.ts` covers only the page copy. Repair: call it with a canvas double and window ports, and inspect drawing in a browser.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.stopTime

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns a time edit at the snapshot's second only on the change from playing to paused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Null states there is nothing to edit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/showInspectorFinding.test.ts` calls the internal helper, not this member (it covers the three transitions on `stopInspectorTime`; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.stopTime` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.reduceState

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Applies the edits to a copy and reads the result back through the capture grammar; `restore` and `refuse` set exactly what they carry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused edit keeps the request and names why in `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The given state and request are not mutated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/reduceInspectorState.test.ts` calls the internal helper, not this member (it covers each action, atomic edits and refusals (8 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.reduceState` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.createState

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Reads the address text with the capture grammar.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused text opens the empty request with the refusal in `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/reduceInspectorState.test.ts` calls the internal helper, not this member (it starts from requests made by the reducer's text action; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.createState` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.handleKey

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Runs the first command of the key on the given playhead and returns the second it asked to show.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

`src/internal/inspection-ui/handleInspectorKey.ts:20-21` keeps only `time` actions: a host command that dispatches any other edit returns `handled: true` while the edit is lost. Repair: accept a dispatch from the caller or refuse such an action.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

It keeps nothing between presses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/inspection-ui/handleInspectorKey.test.ts` calls `AutoMovieViewerInspector.handleKey` through the public root with other durations, frame rates, modifiers, targets, host commands and two commands on one key. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.formatAddress

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Returns the render package's address text of the request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

The grammar owner's refusal reaches the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. Repair: round-trip other requests through `formatAddress` and `readAddress`.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.readAddress

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Reads the text with the render package's capture grammar.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused key throws with its name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven: tests build requests with the internal `readInspectorAddress`; none calls `AutoMovieViewerInspector.readAddress`. Repair: round-trip accepted and refused texts through it.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.formatCommand

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Writes one `--key=value` argument for each request option after the host command, POSIX by default.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A shell outside the four throws a TypeError at `src/internal/inspection/formatInspectorCommand.ts:27` that does not name the shell, while `offerCommand` refuses it by name. Repair: refuse it the same way.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/formatInspectorCommand.test.ts` calls the internal helper, not this member (it covers POSIX, PowerShell and one refused argument; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.formatCommand` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.offerCommand

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Offers each shell in order, the wanted one first, with each argument quoted by that shell's rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

An unknown shell is refused with the known ones; an argument a shell cannot pass gives no text and a note.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/shell/offerShellCommand.test.ts` calls the internal helper, not this member (it covers order, quoting, paths with spaces and notes; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.offerCommand` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.mountPage

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Renders the inspector for the given subjects with the page's query and address writer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused address is shown on the page; React reports render errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/inspection-ui/mountInspectorPage.tsx:40,47` writes and deletes the window's `__automoviePlayback` without checking whose it is, so unmounting one page removes the playback another page set. Repair: delete only its own.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. No test renders the page in a DOM. Repair: mount two pages on doubles, or inspect in a browser and record it.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.mountScene

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Draws the placed second and reports what was drawn; a pending seek drops intermediate seconds, never changes one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A refused request keeps the last drawing and is told by `refused`; a setup or draw failure is told by `error`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Dispose attempts every release step and throws their failures; a late instance is disposed on arrival.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/mountInspectorScene.test.ts` calls the internal helper, not this member (it covers lifecycle, seeks, requests, pictures and release with host doubles (32 tests); it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.mountScene` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.ICaptureCommandOffer.format

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Appends the request options to the host command, one argument each.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Returns null text with a note when the shell cannot pass an argument.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/shell/offerShellCommand.test.ts` calls the internal helper, not this member (it calls `format` of the internal offers; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.offerCommand` on unrelated inputs.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.ICommand.refusal

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Asked before a command runs; a reason keeps it off.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

The reason is shown by the command's button.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`handleInspectorKey.test.ts` calls `AutoMovieViewerInspector.handleKey` without a subject, where the frame commands refuse, and with one. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.ICommand.run

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Runs once for its key on the given context.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error reaches the caller of `handleKey` or the page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`handleInspectorKey.test.ts` runs an added and a replaced command through the public `handleKey`. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.ICommandContext.dispatch

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Receives the edit a command asks for.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Under `handleKey` every edit but `time` is discarded silently (`src/internal/inspection-ui/handleInspectorKey.ts:20-21`). Repair: pass the caller's dispatch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Public tests observe only `time` edits through `handleKey`; no test drives another edit of a public caller. Repair: add them after the refusal repair.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.IHandleKeyEventTarget.closest

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Asked for the nearest control; a key inside one of the inspector's own controls, or any control without a root, stays with the page.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Null means no control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`handleInspectorKey.test.ts` passes targets with and without a control, with and without a root. CI `unit (rest)` job 160235514070 at 0c3c9c9833 passed `packages/viewer` (104 files, 394 tests, 2 skipped); viewer source is the same at the commit of this statement.

- satisfied: true

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.IPageHandle.unmount

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Unmounts the React root and its scene.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Release errors are React's to report.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

`src/internal/inspection-ui/mountInspectorPage.tsx:47` deletes the window's playback even when a later page set it. Repair: delete only its own.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. Repair: unmount one of two pages and read the window.

- satisfied: false

# src/inspector/AutoMovieViewerInspector.ts#AutoMovieViewerInspector.IShowFindingRequest.dispatch

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Gets the location edit after the playhead stopped, then a refusal for undrawn objects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error reaches the caller of `showFinding`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Unproven through the public SDK: `src/internal/inspection/showInspectorFinding.test.ts` calls the internal helper, not this member (it records the dispatched actions; it passed in CI `unit (rest)` 160235514070). Repair: drive the same cases through `AutoMovieViewerInspector.showFinding` on unrelated inputs.

- satisfied: false
