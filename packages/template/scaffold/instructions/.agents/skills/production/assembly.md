# Assembly and handoff

Assemble the delivered video to the scope in [project context](project-context.md).

## Film assembly

Build one film per screenplay folder. Check [scene realization](../contracts/development/composition.md#screenplay-realization) and [order](../contracts/development/films.md#scene-order) for missing or unintended repeated beats. Carry the composed cuts, pauses, transitions, titles and [control channels](../motion/control-channels.md) into assembly. Schedule cuts with [frame evaluation](../motion/frame-evaluation.md).

The render, capture and inspector use the film's `playback` transitions. `crossDissolve` mixes overlapping shots. `fade` dips through black. Both require [`seekShot`](../development/modules.md#shots-and-films).

## Render

<!-- @reference The [FFmpeg codec options](https://github.com/FFmpeg/FFmpeg/blob/master/doc/codecs.texi) define color_range. -->

For a new host or changed export, decode a shot through a join before scaling. Compare matched frames with the delivery renderer or graded take and on both sides of any conversion or lossy intermediate. Verify darks, highlights and colors under the declared color range.

After [segment review](../motion/segment-review.md), render the whole hint or direct 3D film with the render command. For generated film, assemble accepted finished takes. [Composite](../video/finishing.md#compositing) clean renders.

Declare the render audit's checks on the film production, or the render report lists support, grip, custody and continuity as unsupported and blocks nothing. Return them from `inspectionChecks` with `AutoMovieRenderInspection.selectPlacedChecks` from `@automovie/render`:

- `supports` for each planted support of a staged person;
- `grips` for each held prop;
- `custody` for each prop that changes hands;
- `continuity` for the tracks that run through the film's cut.

A drawn person's bones sit under the mirrored root `AutoMovieHumanCanonicalBody.REFLECTION`, whose frames the checks cannot read. Bind each grip and support to a socket, a child of the drawn hand or foot. Give the socket that same reflection as its `matrix`, so its world frame is rigid. Custody reads the holder from the scene graph, so parent a held prop under its holder's socket for each hold.

Mark each check `required: true`. A required check that fails, or that the render cannot observe, blocks the render.

For a render you may need to resume, pass `--checkpoint-dir` with `--checkpoint-identity`. The identity is the SHA-256 of a manifest of the exact source, dependencies, props, assets and browser installation. Keep that manifest with the render report. Use a new folder after changing an input or render host.

Include only commissioned [sound](../audio/film-sound.md) and [captions](captions.md). The render command encodes picture and the film's soundtrack. Use a supporting documented assembly command or approved tool for additional streams. [Measure](../review/delivery-review.md#measurement-and-comparison) the assembled file against the [profile](project-context.md#the-delivery-profile).

## Repair and delivery

Follow [delivery repairs](../review/delivery-review.md#repairs) for a failed cut. Hand off the candidate with:

- revision, media IDs, fixed inputs, source, dependencies and rerun commands
- checks, observers and outstanding limits;
- for a hint, shot names, frame ranges, cameras and lenses;
- rights, attribution, generation requests and the derivatives they produced;
- takes with content credentials and the locked cut's required disclosures
  - Include a cue sheet if required.

Take frame ranges from `cut` in the [verified render report](media-records.md#render-reports). Keep secrets out of the handoff.
