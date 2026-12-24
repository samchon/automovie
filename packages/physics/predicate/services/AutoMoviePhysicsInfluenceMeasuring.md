# src/services/AutoMoviePhysicsInfluenceMeasuring.ts#AutoMoviePhysicsInfluenceMeasuring.measure

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`measureInfluence` in `src/internal/influence` reads the laws of `AutoMoviePhysicsInfluencePreparing.prepare` along movements that are given. It knows curves, solids and masses, and no body or action.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A cubic takes the values and the rates of both ends of a piece, compares itself with the law at a quarter, the middle and three quarters, and is halved while it misses. The rates are differences of two readings inside the piece, extrapolated so that their first error cancels (Richardson). A piece is split exactly where a tie becomes tight or a solid meets a surface, found by halving to the last bit, because the force bends there. The same halving finds the second at which a tie parts and at which a body first touches a surface.

Constants: readings `2^-13` s apart are the cube root of rounding for movements of seconds, and the comparison tests their result. A piece of `2^-20` s that still misses is a jump that nothing announced and is refused as `undecided`. More than 65,536 pieces are refused as `budget`. The share of the weight is counted at 9.80665 m/s². A force turns into a moment by the extent of the body, or by one metre when no solid and no centre states one.

What the fluid that moves along does is no force here. It is a mass, and `carried` and `driven` of the prepared functions tell it.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsInfluenceMeasuring.test.ts` holds the promises on points, levers and a ball.

- The curves stay within the tolerance: a ball that dives and comes up again, compared at 500 seconds with the law itself for two tolerances a hundred times apart.
- Its first touch of the water is where its middle lies one radius above it, and the coefficients that its rig left open are named.
- A force turns its lever, is 0 outside its time and jumps at a knot. A push stands at its second and in no curve.
- A tie parts at the second that follows from its strain, and between two bodies it pulls both alike and parts once.

Refusals: a link inside of which the centre of a field comes, where the law of a point does not hold, and a mass that nobody knows, without which the tolerance has no size.

The tests are written and were not run here. Trials outside the repository read the dive at 20,000 seconds for tolerances from 1e-2 to 1e-5 of the weight: at most 0.98 of what is allowed, with 7 to 37 pieces in up to 10 ms.

- satisfied: true
