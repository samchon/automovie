# Cameras and lights

Cameras and lights are entities whose behavior follows the action.

## Cameras

Realize [shots and cuts](../story/layers/shots.md) with the installed camera types. Derive field of view from a decided lens. Report views the grammar cannot supply.

## Lights

Light from the set and story day's sources. Keep direction and color continuous across cuts.

Place the sun of an exterior, or of window light, at the story's site, date and hour. Solve its position with `AutoMovieEngineEnvironment.solveSunPosition` from `@automovie/engine`, and turn it into a world direction with `AutoMovieEngineEnvironment.sunDirection` from the set's north and up. Stage the sun as a directional light from that direction as its JSDoc sets. Use the same direction for any daylight instant the scene declares for that hour. A sun below the horizon lights nothing directly.

A motion hint stages no `medium`, because a medium is refused without the film's `optics`, which a hint lacks. A direct 3D film gives a hazy, smoky or dusty set the stage's `medium` beside its `optics`, rather than `fog`. Each lamp and window then casts a visible beam. Carry haze in a generated film's shared prompt description.

## Framing checks

Inspect each shot's full action at delivery aspect and scale:

- Show where the action happens, its cause, reaction and outcome.
- Keep decisive poses and props readable and in focus.
- Check unintended occlusion, clipping and crowding.
- Aim a camera close to a wall or in an opening away from the bare wall.
- Check screen direction, eyelines and light against the intended join.

Inspection warns when surfaces nearer than 1 m cover more than half a frame. Set `nearSurface` in `inspectionCamera` to apply the shot's limit, using `IAutoMovieRenderFilmProduction` from `@automovie/render`.

Use diagnostic views for hidden physical relationships, and judge audience understanding in the film camera. Fix framing within the beat's placement, or revise the screenplay's camera or space entry. Send lighting defects to the light entity, and gaze, contact or penetration to the performing module.
