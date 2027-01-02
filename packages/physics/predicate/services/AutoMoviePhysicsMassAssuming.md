# src/services/AutoMoviePhysicsMassAssuming.ts#AutoMoviePhysicsMassAssuming.assume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`assume` forwards the caller's link solids to `src/internal/influence/assumeLinkMass.ts#assumeLinkMass`. It returns the documented fallback mass properties: water-equivalent mass for the solid volume, one kilogram when solids bound no volume, zero mass for no solids, and an even-ball inertia about their centre; ground solids count as no solid. Inputs are only the supplied solids and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each solid is read once; a ground is skipped without volume calculation; no solids returns the zero record immediately; a single solid sphere uses the direct formula path.
- Animation separation: Reviewed and applied. Static mass assumption only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One link mass record is assembled in the link's own frame with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No collision pair exists.
- Continuous clearance: Reviewed and inapplicable. Mass properties are static.
- Geometric refinement: Reviewed and inapplicable. No iterative solver runs; volume of a closed solid uses Geometry's closed-form/discrete measure.
- Approximation: Reviewed and applied by documented assumption: water density times solid volume with even-ball inertia, or one kilogram when no volume; the value is explicitly a guess and callers report it. No interpolation across time.
- Total cost: Reviewed and applied. One pass over solids with constant storage; a sphere avoids general face passes and a link with no solids avoids volume work. No cache or table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads only the supplied solids and keeps nothing; edit/undo yields a fresh assumed mass and no cache exists.

- satisfied: true
