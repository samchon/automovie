# Reproduce random draws

Supply Geometry with each authored draw's [seed, stream and ordered stable identifiers](../../../../geometry/.agents/skills/numerics/draws.md). Include the repetition index when each repetition draws anew.

For nonzero gusts, compare samples at the same times in different read orders. Require the same phase for the same declared wind. Change the seed and verify that the variation changes.
