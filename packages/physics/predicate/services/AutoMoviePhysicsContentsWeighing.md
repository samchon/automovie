# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns what the links of a rig weigh while their rooms are as full as the coordinates say. The answer comes from the caller's `rig`, `masses` and `read`. [fillLink](../../src/internal/contents-weighing/fillLink.ts) takes the contents of rest out of a stated mass and puts in those of now. An assumed mass lacks them, so all are added.

[readFill](../../src/internal/contents-weighing/readFill.ts) and [spanFill](../../src/internal/contents-weighing/spanFill.ts) hold the law of the fill for this service and for `LinkInertia.atRest`, so what is put in at rest is what is later taken out. Any number of links and rooms is taken, and no branch names a vessel. The pose and the layout of the coordinates stay outside, behind `read`.

In Kinematics `sweepTree`, `weighFilled`, `massesOfLinks`, `listMassParts`, `weighBody` and `impactBody` take these masses, so balance, influence and impact weigh a vessel alike.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. `masses` itself returns when no link holds anything, with no coordinate read. A room of a stated mass whose share is that of rest reads no row. Two different shares beyond the same end row select the same contents, which are left alone. A link without a changed room keeps its mass object.
- Physical response: Reviewed and applied. Masses, first moments and inertias about one point add by formula, with no simulation.
- Coupling: Reviewed and inapplicable. Each link is weighed alone.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. One second is asked for.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. Between two rows the contents are defined as the mixture of both, in `IAutoMovieRigContents.rows`, so the linear step is the law itself and has no fit error. Beyond the ends the end row counts. Removing and adding one room takes about 8 roundings, so a remainder below 16 ε of the mass at rest for each changed room counts as an empty vessel.
- Total cost: Reviewed and applied. A room costs its channels, twice for a stated mass, and at most two searches of `floor(log2 n) + 1` comparisons over `n` rows. A linear scan takes up to `n`, so it exceeds that bound from four rows on. All links share one array of ten numbers and one index of the channels, which is built only when a room names one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct sum fits, because each request asks for one set of coordinate values and the contents change with them. Within it the links share the channel index, the array of ten numbers and, with more than one channel reference, the values already read. Each request with a filled room builds that index again, which costs one pass over the coordinates. A sweep of many poses makes such a pass for each pose anyway.

Nothing survives a request, so an undone edit gives the first masses again. `deduplicates shared coordinate reads across filled links and restores masses after edits` in `src/services/AutoMoviePhysicsContentsWeighing.test.ts` compares an edit and its undo with fresh inputs. It has not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.IProps.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller gives the value of a coordinate by its number, in metres, degrees or a share, at the second asked for. `weigh` calls it only for a channel that a room names and the rig has, and [readFill](../../src/internal/contents-weighing/readFill.ts) multiplies it by the factor of that channel. How a coordinate is stored and at which second it is read is decided behind the callback, so Physics needs neither a pose nor a curve.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. There are zero calls without contents, without channels or for a name that the rig lacks. The share of rest uses the stated rest values and calls nothing.
- Physical response: Reviewed and inapplicable. The callback returns a number.
- Coupling: Reviewed and inapplicable. No body is solved.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. One second is asked for.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and inapplicable. The value is used as given.
- Total cost: Reviewed and applied. The calls equal the number of distinct coordinates that are named. A control without the shared values calls once for each reference and exceeds that as soon as two rooms share a channel. The map is made only for more than one reference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Values are kept for one request only, so none is read twice in it and a later request sees every edit. A single reference needs no map and calls directly. `deduplicates shared coordinate reads across filled links and restores masses after edits` in `src/services/AutoMoviePhysicsContentsWeighing.test.ts` counts the calls and restores a changed value. It has not run on this source.

- satisfied: true
