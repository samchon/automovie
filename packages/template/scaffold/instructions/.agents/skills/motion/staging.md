# Staging

Stage screenplay beats in scene compositions. Recheck a scene after any change to its blocking, cameras or continuity.

## Reading the scene

Read the scene's opening state, action and dialogue. Follow props, supports, entrances, exits, silence and off-screen action through the beats.

Develop blocking, gestures, timing, framing, editing and sound within the screenplay's causes, outcomes, intended reveals and fixed requirements. Choose details that convey the action and atmosphere. [Trace the choices](../development/modules.md#documenting-source) to the beats they serve.

## Blocking

<!-- @reference [DGA](https://www.dga.org/the-guild/councils/west/western-adupm-council/committees-of-the-adupm-west/standing-ad-upm-committees/first-ad-committee/setting-background) on cueing background performers. [Disney Animation](https://cdn.disneyanimation.com/uploads/publications/SIGGRAPH_2025_The_Art_of_Crowds_Animation.pdf) on attention in crowds. [DirectorSKILL](https://github.com/wuwangzhang1216/DirectorSKILL/blob/c65ae0d14457053efb1e354c7e7f7e120d97fad1/references/blocking-and-staging.md#proxemics-distance-is-dialogue) compares who approaches during the same exchange. -->

Stage movement between named zones and landmarks. Resolve coordinates in the set entity.

Use the set plan and labeled dimensions for metric positions. Register a known planar floor reference as the inspection `underlay` with two floor pins. Draw the floor `grid` to compare positions. Use perspective boards for screen relationships such as order, direction and overlap. Time each beat in seconds.

Route a walk through a built set with `AutoMovieEngineBuiltRoute.plan` from `@automovie/engine`. Use the walker's radius and height, start time and obstacle footprints for that static snapshot. Pass the waypoints to the path walk or crowd goal, and choose gaits for the legs. Check moving interference along the played route and coordinate travel or steering where needed. Repair a refused route in the set or blocking it names.

Use [composition](compose/composition.md#choosing-movement) for each person's actions and reactions. Preserve authored pauses and anticipation.

Give each person purposeful behavior, including off camera. Preserve authored stillness.

When the screenplay leaves an approach open, compare who closes the distance and who holds position. Choose the blocking that makes the intended initiative readable.

Give each entity one transform owner. Fix reach and scale at their owners while preserving the authored outcome.

Frame and light the blocked scene under [cameras and lights](cameras-and-lights.md).
