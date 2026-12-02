# Staging

Stage screenplay beats in scene compositions. Recheck a scene after any change to its blocking, cameras or continuity.

## Reading the scene

Read the scene's opening state, action and dialogue. Follow props, supports, entrances, exits, silence and off-screen action through the beats.

Develop blocking, gestures, timing, framing, editing and sound within the screenplay's causes, outcomes, intended reveals and fixed requirements. Choose details that convey the action and atmosphere. [Trace the choices](../development/modules.md#documenting-source) to the beats they serve.

## Blocking

<!-- @reference [DGA](https://www.dga.org/the-guild/councils/west/western-adupm-council/committees-of-the-adupm-west/standing-ad-upm-committees/first-ad-committee/setting-background) on cueing background performers. [Disney Animation](https://cdn.disneyanimation.com/uploads/publications/SIGGRAPH_2025_The_Art_of_Crowds_Animation.pdf) on directing attention within a crowd. -->

Stage movement between named zones and landmarks. Resolve coordinates in the set entity.

Read a supplied storyboard, sketch or reference image into numbers before authoring motion. Place each actor and camera on a metric grid over the set's plan, and time each beat in seconds. Take the image's labeled dimensions over its pixels, because a generated image need not be drawn to scale. Lay it as the inspection `underlay`, pinned at two points of known floor position such as a scale bar's ends. Draw the floor `grid`, and read positions from the capture.

Route a walk through a built set with `AutoMovieEngineBuiltRoute.plan` from `@automovie/engine`. Pass each walker's radius and height, the shot second it walks at and any staged obstacles. Then pass its waypoints to the path walk or the crowd goal, and choose the gait from each leg. Fix a refusal at the set record or the blocking it names, never by hand-placing points around it.

Use [composition](compose/composition.md#choosing-movement) for each person's actions and reactions. Preserve authored pauses and anticipation.

Give each person purposeful behavior, including off camera. Preserve authored stillness.

Give each entity one transform owner. Fix reach and scale at their owners while preserving the authored outcome.

Frame and light the blocked scene under [cameras and lights](cameras-and-lights.md).
