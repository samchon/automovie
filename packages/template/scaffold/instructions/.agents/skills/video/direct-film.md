# Direct 3D film

A direct 3D film is the programmed film itself, rendered at its commissioned detail from the entities, their light and the renderer.

Accept motion, staging and camera on coarse forms first. Detail the same entities and preserve their performance.

## Appearance

### Detail

Select each subject's commissioned [detail option](../development/entities.md#detail), building a missing one under [3D modeling](../3d-modeling/SKILL.md#commissioned-detail) from its record and canon references.

Keep accepted skeleton and proportions. Use the Human package's detail or bind a sourced mesh to the same skeleton under [rigging](../3d-modeling/rigging.md). Keep hair and wardrobe in its detail option, with costume variants by story day.

Cloth and hair follow the body only as far as the installed packages simulate them; tell the user where that limits the film.

### Look

Use the look adopted in [project context](../production/project-context.md#overview-and-look), including the cinematography record on long work.

Use the entity's [materials](../3d-modeling/materials.md) for its detailed surfaces.

### Faces and speech

Use the representation's supported face, expressions and mouth shapes for scripted expression and speech. Check package APIs and report missing controls.

Take accepted speech from [audio acquisition](../audio/acquisition.md). Record the speech model's IPA phoneme chunks in the line's [receipt](../audio/acquisition.md#take-adoption), or, for finer timing, a forced aligner's one-phoneme chunks with the aligner named.

Give the film a `speak` member that keeps the mouths the capture and the render hand it. In `seek` and `seekShot`, layer each speaking actor's mouth over the authored expression in the form its representation takes:

| Representation | What moves its mouth |
| --- | --- |
| The polygon man or the Human | `jaw` from loudness, even with phonemes |
| A VRM or imported model | `visemes` from phonemes or `aa` from loudness |

The inspector reads no sound and shows the authored mouth.

On stills, check that each shape the installed face performs lands on the frames of its sound. The mouth closes where the line closes the lips.

`render-report.json` measures the lip-sync lag of each phoneme-driven line whose actor the film moved by `visemes`, where a phoneme-driven line has phoneme chunks. A line whose sound leads its mouth by more than 45 ms or trails it by more than 125 ms blocks the render. Correct its phoneme chunks or start frame.

The report lists every other line as unmeasured, with a reason `IAutoMovieDialogueLipSync`'s JSDoc in `@automovie/interface` defines. An unmeasured line never blocks. For `mouth-not-drawn`, read the actor's mouth in `seek` and `seekShot`. For `speaker-not-bound`, bind the speaker to one actor in `sound.speakers`.

Ask the user to watch and listen to the sync as a whole. Neither stills nor the lag show whether a line is bound to the right actor.

## Light

### Light sources

[Cameras and lights](../motion/cameras-and-lights.md) place each light at its motivated source, the sun included. A detailed film keys from that source, then adds a fill that sets the look's contrast. It adds an edge or back light where a figure would merge with its background.

State light in physical units: lux for the sun and other directional lights, candela for lamps and cd/m² for panels. A practical shows its flame or lit screen as [entity work](../development/entities.md#flames-screens-and-lettering) authors it. An emissive surface lights nothing, so give a screen that should light its surroundings a staged area light. Get environment maps for image lighting from [sources](../3d-modeling/sources.md).

### Indirect light

When the scene has image lighting, return `occlusion` from the film's `shading` beside its `optics`. Creases, corners and the ground under each figure then darken as the look's contact shadows require. Set its `radius` to the gaps that should darken. Use about 0.5 m for a room's corners and a figure's footing, and less for close-ups of small props.

Add `probes` to the same `shading` where the set's own light should bounce. An interior lit by practical lamps or by sun through a window needs them. Put the static set and its lights on the probes' `layer`, and keep moving actors off it so they receive the bounce without casting it. Space the probes about 0.5 to 1 m apart over the lit space, at most 2048 in all. Keep them out of walls and furniture where possible. Change `revision` whenever a light or set piece of that layer changes.

## Renderer

Prepare the light above and the camera response below with the supported renderer settings. Inspect them with the capture command before assembly renders the final picture. Before that render, review the whole film at reduced resolution and samples as contact sheets of at least one frame per second. A defect then costs a preview instead of a full render. Report missing required effects during delivery review.

Use an external renderer only through a documented scene export. Report unsupported exports. Use the generated-film route for neural generation.

### Camera response

Return the camera response from the film's `optics`, in the film module as [source layout](../development/source-layout.md#source) places it. The response holds:

- the exposure in EV100;
- the white balance as the key light's kelvin;
- the tone curve;
- any glare around practical lamps and bright windows;
- the adopted grade as ASC CDL values.

Choose the tone curve by the look, as `AutoMovieToneMapping`'s JSDoc describes each:

- `neutral` keeps every input's hue;
- `agx` rolls highlights off toward white more gently than ACES;
- `acesFilmic` desaturates and turns the hue of saturated highlights.

Without `optics`, physical light renders white, and the film's `shading` and any staged `medium` are refused.

Under the adopted [metering rule](../production/project-context.md#finishing-approach), meter each scene's key subject with `AutoMovieEngineExposure.meterAutoMovieIlluminance` from `@automovie/engine`. Set `ev100` from `AutoMovieEngineExposure.autoMovieIncidentEv100` of its lux. Run `AutoMovieEngineExposure.checkAutoMovieExposureContinuity` over the cuts, grouped by screenplay scene. Use `change: true` for an exposure change the screenplay calls for. Review reported changes against the adopted look and staged action. Record the reason for any deliberate change you retain.

Give the optics a `shutter`, 180 degrees unless the look decides otherwise, and `samples` for motion blur. For depth of field, set `fNumber` and `focus` on the frame action. Fill `optics.lens` from `AutoMovieEngineCamera.resolveAutoMovieLensAt`. Pass shot-local `time` and the camera's world position and forward axis at that time.

## What to look for

Check the beauty render at delivery size, under the visual debugging skill, for these:

- each subject matches its record and canon references;
- coarse and detailed segments match, as [entity work](../development/entities.md#detail) compares them;
- light direction, color and exposure hold across each scene's cuts;
- contact shadows ground every figure and object;
- consecutive frames show no aliasing, shimmering, flicker or popping;
- no intersecting or flickering surfaces, including wardrobe against the body
- faces and mouths show what the screenplay decided, with sync left to the user.

Measure camera speed in frame widths per second from the resolved path. [RED's guideline](https://www.reddigitalcinema.com/red-101/camera-panning-speed) is about one frame width per seven seconds at 24 fps with a 180-degree shutter. Ask the user to watch moves above the applicable threshold for judder. Fix observed judder with a slower move, a cut, or the optics' `shutter` and `samples`.
