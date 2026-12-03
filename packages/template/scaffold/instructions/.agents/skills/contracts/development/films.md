# Films

Each exported function and method of a screenplay film in `src/composition/films/<film>.ts` answers these items in its doc comment, beside [implementation](implementation.md). A film plays a screenplay folder rather than serving callers, so it documents that realization here instead of under [common](common.md). Without narrative passes, the film also cites the instructions it realizes. The catalog film answers [catalog](catalog.md) instead.

## Scene order

Does the film play every scene file of its screenplay folder in screenplay order, with their transitions, titles and subtitles?

Cite each scene file in the order the film plays it, as `@evidence docs/body/screenplay/<film folder>/<scene file> <what it plays>`. Every scene file belongs to a film. Record an authorized whole-scene omission with `@evidenceExclude` on the film. For fixed text, keep the omitted [scene file](../../story/document-layout.md#intake-of-existing-work) verbatim.

Keep transitions specified in the screenplay in the film's `playback` sequence. Preserve the words and placement of required screen text. Draw it in the film or [composite](../../video/diffusion/finishing.md#compositing) it from a clean render.

## Delivery profile

Does the film take its raster, frame rate and running time from the delivery profile? For a direct 3D film with commissioned sound, does its loudness record take the profile's targets?

Use the [delivery profile](../../production/project-context.md#the-delivery-profile) for raster, frame rate and running time. A [channel render](../../video/diffusion/requests.md#request-render) may use the model's format.

When a direct 3D film includes commissioned sound, its [loudness record](../../audio/soundtrack.md#loudness-record) takes the delivery profile's targets. Check `delivery.loudness` against the profile.

## Camera response

For a direct 3D film, do its camera response choices follow its adopted look, finishing approach and metering?

Check the grade, tone curve and each scene's `ev100` under [camera response](../../video/rendering/optics.md#camera-response). For each deliberate exposure change, locate its staging choice or screenplay cue. For each `change: true`, cite the screenplay cue that authorizes the diagnostic exemption.

## Sound list

Where the film declares a sound list, does it carry each line and cue assigned to it? Is each speaker bound to the staged actor who plays that speaker?

Check `sound.lines`, `sound.cues` and `sound.speakers` under [sound list](../../audio/soundtrack.md#sound-list). Compare them with the cited scene files and the subjects their scenes bind. Keep required wording and each line's start frame within its beat.

## Composition only

Does the film use only its scenes, accepted module capabilities and installed operators to assemble the screenplay?

Resolve the ordered scenes once from one seed. Follow [composition rules](../../development/modules.md#how-the-parts-work-together) and [frame evaluation](../../motion/frame-evaluation.md#output-time-and-performance).

Trace film choices in [source comments](../../development/modules.md#documenting-source) to the screenplay, staged scenes or adopted delivery requirements.
