# Assembly and handoff

Assemble the delivered video to the scope in [project context](project-context.md).

## Film assembly

Verify [subject registration](../development/modules.md#shots-and-films) and repeat the [motion preflight](../motion/compose/refusals.md#motion-preflight) on the assembled film before capture.

Build one film per screenplay folder. Check [scene realization](../contracts/development/composition.md#screenplay-realization) and [order](../contracts/development/films.md#scene-order) for missing or unintended repeated beats. Carry the composed cuts, pauses, transitions, titles and [control channels](../motion/control-channels.md) into assembly. Schedule cuts with [frame evaluation](../motion/frame-evaluation.md).

The render, capture and inspector use the film's `playback` transitions. `crossDissolve` mixes overlapping shots. `fade` dips through black. Both require [`seekShot`](../development/modules.md#shots-and-films).

## Render

<!-- @reference `AutoMovieRenderVideo.planVideoEncoding`, `AutoMovieRenderProductionAacProfile` and `AutoMovieRenderMp4SrgbColour` in `@automovie/render` define the native profile. -->

Check the [delivery profile](project-context.md#the-delivery-profile) against the native encoder before committing to a render. Its normal output is full-range sRGB H.264 MP4 at a positive even raster and an exact frame rate. Set a duration that yields whole frames.

The encoder writes one 48 kHz stereo AAC track when given a soundtrack. Plan separate assembly for other formats, color encodings or additional tracks. Check the decoded final file after any conversion.

For a new host or changed export, decode a shot through a join before scaling. Compare matched frames with the delivery renderer or graded take and on both sides of any conversion or lossy intermediate. Verify darks, highlights and colors under the declared color range.

After [segment review](../motion/segment-review.md), render the whole hint or direct 3D film with the render command. For generated film, assemble finished takes and any [composited elements](../video/diffusion/finishing.md#compositing).

Declare the render audit's checks on the film production, or the render report lists support, grip, custody and continuity as unsupported and blocks nothing. Return them from `inspectionChecks` with `AutoMovieRenderInspection.selectPlacedChecks` from `@automovie/render`:

- `supports` for each planted support of a staged person;
- `grips` for each held prop;
- `custody` for each prop that changes hands;
- `continuity` for the tracks that run through the film's cut.

Bind each grip and support to a socket with a rigid, right-handed world frame. Under the Human representation's `AutoMovieHumanCanonicalBody.REFLECTION`, apply that reflection to the socket to cancel the mirror. For other rigs verify the actual socket transforms. Custody reads the holder from the scene graph, so parent a held prop under its holder's socket for each hold.

Mark each check `required: true`. A required check that fails, or that the render cannot observe, blocks the render.

Declare an intentional blackout or still hold in `delivery.allowances` if it triggers a content check. Name the detector and exact interval. Verify those frames in the decoded cut.

To resume a render, pass `--checkpoint-dir` and `--checkpoint-identity`. Hash the manifest of the exact source, dependencies, props, assets and browser installation with SHA-256. Include any speech file or receipt that drives the picture. Keep the manifest with the report. Use a new identity and directory when those inputs change.

Include only commissioned [sound](../audio/film-sound.md) and [captions](captions.md). [Measure](../review/delivery-review.md#measurement-and-comparison) the assembled file against its profile.

## Repair and delivery

Follow [delivery repairs](../review/delivery-review.md#repairs) for a failed cut. Hand off the candidate with:

- revision, media IDs, fixed inputs, source, dependencies and rerun commands;
- checks, observers and outstanding limits;
- for a hint, shot names, frame ranges, cameras and lenses;
- rights, attribution, generation requests and the derivatives they produced;
- takes with content credentials and the locked cut's required disclosures.
  - Include a cue sheet when music rights or the release require one.

For an AutoMovie render, take frame ranges from `cut` in the [verified render report](media-records.md#render-reports). For an external assembly, take them from the decoded cut's presentation times. Keep secrets out of the handoff.
