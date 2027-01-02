# Verify inspector changes

Use [unit tests](../playback/checks.md) for clocks, transport and cleanup. Never accept static markup as proof of interactive panel behavior, WebGL drawing or audible playback.

During authorized visual verification, inspect changed panels and drawings on an inspector page served by a production or a package's `inspect` script. Check the requested views and passes against those shown.

On a single-canvas page, expect only the first combination. Report missing pictures separately.

Follow [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md) and compare changed drawings in [matched captures](../../../../../.agents/skills/visual-debugging/comparison.md#matched-cells).

During authorized playback checks, judge sound by ear.

Watch the approach, hold and departure at playback speed. Scrub the cue to check target alignment and look for drift on a moving support. Report visible errors separately from clock errors.

Report uninspected panels and drawings or unheard audio as unverified.
