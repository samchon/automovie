# Cameras and lights

Cameras and lights are entities whose behavior follows the action.

## Cameras

Compose [shots and cuts](shots.md) with the installed camera types. The frame action's `focalLength` records lens intent. Set geometric field of view on the scene camera's `fovY`. The framing solve uses that field of view, subject size and delivery aspect ratio. Report views the grammar cannot supply.

## Lights

Light from the set and story day's sources. Keep direction and color continuous across cuts.

Place the sun of an exterior, or of window light, at the story's site, date and hour. Solve its position with `AutoMovieEngineEnvironment.solveSunPosition` from `@automovie/engine`, and turn it into a world direction with `AutoMovieEngineEnvironment.sunDirection` from the set's north and up. Stage the sun as a directional light from that direction as its JSDoc sets. Use the same direction for any daylight instant the scene declares for that hour. A sun below the horizon lights nothing directly.

A motion hint stages no `medium`, because a medium is refused without the film's `optics`, which a hint lacks. A direct 3D film gives a hazy, smoky or dusty set the stage's `medium` beside its `optics`, rather than `fog`. Each lamp and window then casts a visible beam. Carry haze in a generated film's shared prompt description.

## Framing checks

Inspect each shot's full action at delivery aspect and scale:

- Show the space, cause, reaction and outcome when the viewer needs them.
- Keep each revealed pose and prop readable when it matters to the beat.
- Check unintended occlusion, clipping and crowding.
- Aim a camera close to a wall or in an opening away from the bare wall.
- Check screen direction, eyelines and light against the intended join.

Inspection warns when surfaces nearer than 1 m cover more than half a frame. Set `nearSurface` in `inspectionCamera` to apply the shot's limit, using `IAutoMovieRenderFilmProduction` from `@automovie/render`.

Use diagnostic views for hidden physical relationships, and judge audience understanding in the film camera. Repair framing in the composition within the beat's required view and space. Send lighting defects to the light entity, and gaze, contact or penetration to the performing module.
