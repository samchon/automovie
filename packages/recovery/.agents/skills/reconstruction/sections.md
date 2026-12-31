# Recover section curves

Cut the frozen registered mesh on distinct physical planes in the [observation frame](../measurement/frames.md). Preserve each loop's winding and correspondence.

Where curves change at a height, cut from below and above. Fill the gap in that plane.

Reduce the number of cubic pieces per section while keeping error in both directions within tolerance at the declared scale. Preserve breaks at required features.

Use Hermite form when a later edit or smooth join needs endpoint derivatives. Otherwise use Bernstein form.
