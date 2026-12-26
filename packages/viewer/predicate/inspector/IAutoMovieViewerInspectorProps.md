# src/inspector/IAutoMovieViewerInspectorProps.ts#IAutoMovieViewerInspectorProps.readSound

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Asked for each file the subject's sound names when sound is first turned on.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

A rejection turns sound off with its message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Its bytes are mixed and not kept by the reader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. The page that calls it is never rendered in a test. Repair: render `AutoMovieViewerInspectorPage` with the callback.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorProps.ts#IAutoMovieViewerInspectorProps.onRequestChange

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Told the address of the request at mount and after each change.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error is React's to report; the request is unaffected.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

Nothing is kept between calls and nothing is opened or started.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. The page that calls it is never rendered in a test. Repair: render `AutoMovieViewerInspectorPage` with the callback.

- satisfied: false

# src/inspector/IAutoMovieViewerInspectorProps.ts#IAutoMovieViewerInspectorProps.onPlayback

## @evidence .agents/skills/contracts/clauses.md#playback-fidelity

Given one playback object at mount. React StrictMode, which `mountPage` uses, may run the effect twice in development with the same object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#refusal-and-report

Its error is React's to report.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#release-and-isolation

The playback drives this page's playhead only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls this member or the code behind it. The page that calls it is never rendered in a test. Repair: render `AutoMovieViewerInspectorPage` with the callback.

- satisfied: false
