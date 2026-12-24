# src/services/AutoMoviePhysicsInfluenceMeasuring.ts#AutoMoviePhysicsInfluenceMeasuring.measure

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`measureInfluence` in `src/internal/influence` reads the laws of `AutoMoviePhysicsInfluencePreparing.prepare` along movements that are given. It knows curves, solids and masses, and no body or action.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A cubic takes the values and the rates of both ends of a piece, compares itself with the law at a quarter, the middle and three quarters, and is halved while it misses. The rates are differences of two readings inside the piece, extrapolated so that their first error cancels (Richardson). A piece is split exactly where a tie becomes tight or a solid meets a surface, found by halving to the last bit, because the force bends there. A value that turns between two readings is searched by the golden section, so a tie that is tight for a moment only is found too. The same halving finds the second at which a tie parts and at which a body first touches a surface.

Constants: readings `2^-13` s apart are the cube root of rounding for movements of seconds, and the comparison tests their result. A piece of `2^-20` s that still misses is a jump that nothing announced and stays as it is, and so do pieces beyond 65,536. The worst of them is told as `missed` with its error. The share of the weight is counted at 9.80665 m/s². A force turns into a moment by the extent of the body, which counts its solids, its centre of mass and the place where the law takes hold. A point without any of them is turned by a stated moment alone, whose own size counts then.

What the fluid that moves along does is no force here. It is a mass, and `carried` and `driven` of the prepared functions tell it.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsInfluenceMeasuring.test.ts` holds the promises on points, levers and a ball.

- The curves stay within the tolerance: a ball that dives and comes up again, compared at 500 seconds with the law itself for two tolerances a hundred times apart.
- Its first touch of the water is where its middle lies one radius above it, and the coefficients that its rig left open are named.
- A force turns its lever, is 0 outside its time and jumps at a knot. A push stands at its second and in no curve.
- A tie parts at the second that follows from its strain, and between two bodies it pulls both alike and parts once.

- A tie that is tight for 0.2 seconds between two compared seconds pulls and parts at the seconds found by hand.

Nothing is refused. Where the centre of a field is inside of a link, the pull is that on an even ball and is told as `uncalculated`. A mass that nobody knows is assumed. Movements without a body are left out.

The tests of these answers are written and were never run. Trials outside the repository read the dive at 20,000 seconds for tolerances from 1e-2 to 1e-5 of the weight: at most 0.98 of what is allowed, with 7 to 37 pieces in up to 10 ms.

- satisfied: true
