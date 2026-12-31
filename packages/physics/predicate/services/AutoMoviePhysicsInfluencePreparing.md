# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the forces on one free body as functions of a second and a state. `prepare` delegates to `src/internal/influence/prepareInfluence.ts`, which prepares the laws in `prepareInfluences.ts` and binds them in `createReader.ts`. The result holds the jumps, pushes, limits, the bounds of the total force and of its change, `release` and `read`. Kinematics calls it in `../kinematics/src/internal/flight-timing/forcesOnFlight.ts` and hands the reader to the flight operations of Physics. The loose simulation prepares its rigid bodies with it.

Each law comes from `laws`, `gravity`, `interval` and `body`. No branch names an action or a subject. `measure` prepares the same laws, so one statement acts alike along a known movement and in free flight. Frame rules, curves and the outline of finite water are read through Geometry.

`IPreparedInfluence.others` names every law that shapes another one: a fluid that fills its place first and a field that pulls the fluid. `preparePull.ts` gives the weight of the fluid from gravity and these fields.

Focused Physics checks cover the signed tie range, changes along a movement, differences between two states, and a push. The full suite, the Flight consumer and independent review were outside these checks. No case joins a field with a fluid.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. `actsWithin.ts` leaves out laws that do not act in the interval, and `prepareInfluences.ts` those on other bodies. `readPulls` keeps a field for a fluid only where both act at one time and the field reaches a link that displaces some of it. `createReader.ts` places no link while nothing acts, which `src/services/AutoMoviePhysicsInfluenceMeasuring.test.ts#skips carrier copies on wave-free flow points and skips link placement when no influence acts (IF2, IF5)` asks for. No count covers the fields that a fluid leaves out.
- Physical response: reviewed and applied. All laws are closed forms of the state, and no simulation starts here. `even` tells the flight that a parabola suffices. A push stays out of the forces, which `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#a push is told with its second and is in none of the forces` asks for.
- Coupling: reviewed and applied. One body is prepared. Everything else enters by frames that the caller gives, so there is no group to solve together. Fluids at one place are ordered by `readRivals`, which `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#a fluid takes what the ones before it leave of a solid` asks for.
- Collision pruning: reviewed and inapplicable. No shapes are paired. A solid and a fluid meet at eight points of the solid.
- Continuous clearance: reviewed and applied to the limits and the total force. `ILimit.bound.most` bounds what `over` tells from above over a time without a knot, from the state at its begin and the greatest speed, turning speed and both accelerations of the root in it. `boundTiePull.ts` bounds the pull of a tie with its damping, and `boundSpan.ts` the way between two points. The flight asks for it in `src/internal/free-flight/walkFlight.ts`, and the loose simulation in `findStepPassing.ts` and `findFlownPassings.ts`. `bound` is absent where a point is told by the caller, laid on a solid by a rule, or placed beside an origin whose turning has no bound. Both consumers then tell the time as `undecided`. For a parting tie `ILimit.bound.range` also encloses the signed excess over the breaking load for nearby roots. `createReader.ts` includes both sides of knots through the closed end, with minus infinity at inactive seconds. `boundTieRange.ts` bounds lengths and radial speeds before applying strain, damping and size. A possible loss of the stated length leaves the range open. `src/internal/free-flight/boundRelease.ts` uses the upper end before release and the lower end for a witness after it, through `boundCrossing.ts`. `IReader.size` bounds the sum of the sizes of all forces in the same way. It is absent beside a fluid, whose push depends on the speed of the body. `IReader.varies.read` bounds how far the forces of two states at the same second differ, whichever second of a time without a knot that is, and `IReader.changes` how fast they change along a movement whose rates the caller states. Both serve the bound on the error of a flight. `src/internal/free-flight/followDrift.ts` asks for both along each step, and `keepsForces.ts` for `changes`. Where no finite pair is available even through `enclosure`, the flight keeps its estimate and tells it as one. For `varies`, `createReader.ts` bounds how far and how fast each link goes from the state at the begin, by the pace that the caller states, and `IGapCase` passes that to every law. A change is always one at the same second. What it is multiplied by counts with the greatest or least size that it can have in the time, which `boundOver.ts`, `boundMeeting.ts` and `boundStray.ts` give from its value at the begin and its rate. Waves count with what `prepareWaveChange.ts` tells of their height and flow. What the fluids before another one leave of a solid differs by no more than their shares do in sum. A fluid that fills all space has that share. For one with a surface, `leaveParts.ts` bounds what each part bears by its own change and that of the ratio of what is left to what is wet. `soakGap.ts` takes from a part what a bed holds of it. A part whose middle may pass a shore within the time counts with its whole share, and one that is farther from it stays on its side.

  `createReader.ts` checks the union of intervals whose laws lack the requested bound. When they cover the request, the member remains absent. For partial coverage the law endpoints remain knots. On each piece the reader considers only the active laws. An active law without a variation bound gives Infinity for both force and moment and for both driving bounds. It need not evaluate the unknown frame. This applies to frames that are told or projected and to waves whose slope has no bound. A told frame may depend on the state that is moved, and nobody states its rate. A projected one may jump from one solid to another. A frame on the points of a loose part is refused with a finding. `varies` can be infinite next to an independently moving centre that pulls a point, where a face without a height breaks a surface, and where the length of a tie may come down to 0. All of these count if they may come about in the time. `changes` applies the same coverage test to rates, including axes that can turn over at once. An active unknown gives Infinity for all six coefficients and the remainder of both vectors. `AutoMoviePhysicsInfluencePreparing.test.ts` checks a 2 N constant pull between two told forces, both sides of their active intervals, the closed end, two overlapping intervals in reverse order and release. A link without its own movement copies the root. A push at its origin therefore has zero lever in both states. `prepareForceGap` uses the rotation rounding allowance for stored moves and aimed axes, including a possible reversal of the latter. A matrix supplied by a caller retains the allowance for its stated orthogonality error. Beside a surface, a bed, a shore and other fluids it holds, with the bends and jumps of the wet share in its `rest`.

  When the source and the mass centre belong to the same link, `prepareFieldLaw` subtracts the two positions in link axes. Their relative vector stays fixed. Only the link rotation and the size curve change the acceleration. `a point source fixed to its own link at %s survives common motion` in `src/internal/free-flight/boundDrift.test.ts` passed for coincidence and a separation of 1e-12 m, including a translation of 1e6 m and a quarter turn. `createReader` supplies `freeFrom` only when all continuous laws end before the closed request endpoint. Release recomputes it for the remaining laws. Pushes still interrupt the free path. `a delayed end to lift still allows the return to the launch height` in `src/services/AutoMoviePhysicsFlightTiming.test.ts` passed with the prepared reader. The inverse square is evaluated with the unit direction and two divisions by distance. A cube outside the representable range leaves the full acceleration in the remainder. `the inverse square at %s remains finite when the cube does not` in `src/services/AutoMoviePhysicsInfluencePreparing.test.ts` passed for distances of 1e-110 and 1e110 m with unit acceleration. Both the size and remainder enclosed the acceleration within a factor of 1.001. The size and mass enter the numerator before dividing when their product with the field coefficient is finite and nonzero. The world and link controls in `AutoMoviePhysicsInfluencePreparing.test.ts` recovered 1e160 N when the unscaled acceleration would overflow. A finite reading alone cannot establish the variation bound.

  A force can have known magnitude and application point even when its direction has no rate. `prepareForceLaw.ts` supplies `IReader.enclosure` through `createReader.ts` for that case. The upper size times the rotated vector length bounds the remainder, separately for force and pure moment. `loadRates.ts` adds the moment about each link and the reader carries it to the root. `prepareForceGap.ts` allows opposite vectors between nearby states when no turn bound exists. The ordinary rate and variation members retain their availability rules. The alternative uses the same knots, active laws and link placements. `carryDrift.ts`, `followDrift.ts` and `driveBall.ts` in `src/internal/free-flight` consume it. The force reversal in `boundDrift.test.ts` passed with a one metre lever and a pure moment, including the change between states. The corresponding public flight and arrival control in `AutoMoviePhysicsFlightTiming.test.ts` passed with and without this member.

  `prepareFieldLaw.ts` can also provide that pair when the field origin has no rate and every affected link has positive volume. The maximum central acceleration is |c|/R² at the radius R of the ball of equal volume. Add the uniform part and scale before taking twice that sum for the variation. Both functions reuse the prepared radii and the ordinary mass and lever calculation. They need no sampled origin to bound the magnitude. In `an unknown field centre has a peak pull only on a link of positive volume` in `boundDrift.test.ts`, a centre switching between opposite poles passed against a bound from the field slope. The point case gave no proof.

  `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#the bound between two near states encloses their difference at every second of a time: %s` compares `varies` with differences of `read` at five seconds of times up to 0.1 s and in eight directions, for a force, a centre outside of a ball, within it and at its border, a taut tie, two solids in a wind, one at a plain surface, in waves, over a bed, between water and wind and between water and oil, and a link that moves. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#the bound between two near states holds where a tie gets taut, and has none where its length may be lost` covers the slack of a tie, `#the bound between two near states holds over waves that also move the water sideways: %s` such waves, and `#a later fluid at one place is bounded by what the first one leaves of a solid` two fluids at one place and a bed out of reach. `#the bound between two near states holds wherever the surfaces of two fluids cut a solid` lays both surfaces at several heights, `#the bound between two near states holds at a shore, and does not see one that is out of reach` moves a shore and an island through a box, and `#a fluid whose surface is told at each call may take any share of what a later one bears` releases a told water. `src/internal/influence/leaveParts.test.ts#encloses what a fluid bears of each part, also where the wet share and the rest come down to 0` compares the shared parts alone with the formula of the law. `#the bound of a change encloses the forces along a movement: %s` compares `changes` with readings at 59 seconds within times up to 0.1 s, in wind, at a surface, in waves, over a bed and a shore and between two fluids. `#nothing bounds what reads a frame that is told or projected, until that statement is released`, `#axes that may turn over at once count twice between two states and have no rate` and `#a frame on the points of a loose part is refused with the body that is not here` ask for what is left out. `#signed tie ranges enclose nearby moving roots, slack, a size jump and release` compares a limit with direct readings and checks both signs, an unavailable frame and the closed end. The size jump belongs to the signed tie range.
- Contact and convergence: reviewed and inapplicable. Nothing is iterated. Statements that cannot be read are left out and told, which `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#what cannot be read is left out, and the rest still acts` asks for.
- Approximation: reviewed and applied. The public text states that a solid is borne at eight points and pushed by one projected area. It also states how far the eight points miss a solid whose volume `V` is spread evenly over its extents. Below a plane surface `shareBelow.ts` takes the two shorter sides of a part as one uniform interval, which moves at most a twelfth of the part across the surface. So the displaced volume misses by at most `V / 12`. What lies in a part acts at the middle of the part, which adds at most `V / 8` of each half extent to the first moment, beside `V / 24` for the missed volume. Both follow from the integrals over a box and hold at every height and tilt. A part that is thinner along the normal than the tolerance comes in over that depth. Over waves each part has the plane at its own middle. With the greatest second derivative `k` of the surface against that plane, the half diagonal `e` of the part and its longest half side `m` along the normal, the surface leaves the plane by at most `k e² / 2` within the part. That moves at most `k e² / 4m` of the part across it. For waves about as short as the solid this reaches the whole part, and the interface states that a solid does not feel such waves. A centre pulls each displaced part as the ball of its volume in `preparePull.ts`, as `prepareFieldLaw.ts` pulls a link. So a ball as dense as a fluid without a surface has no weight in it, however near the centre is. The mean over a part misses that pull by at most `4 / R²`, and by `e² / (d - e)⁴` where the distance `d` is greater than the half diagonal `e`, both times the size of the centre and with the radius `R` of the ball. No case joins a centre with a fluid. Assumed drag, settling, mass and open meshes are told as findings. `IReader.jumps` holds the jumps of the size and frame of each field that pulls a fluid and of the level and surface of a fluid before it. The bounds are rounded outward. The error of a frame that is read counts in them as a share of 1024 roundings of the lengths added up, which is reasoned from the operations and not measured. `varies` splits the difference of two states into the change through the place at the old speeds and the change through the speeds at the new place. Each product changes by the change of one factor times the greatest size of the other one. `driving` leaves out what takes power from the difference of the speeds: the damping of a tie, the settling on a surface, the push against a stream and the drag of a turn, as long as the state does not move what they work against. For the push that follows from the inequality of Kantorovich up to a ratio of `3 + 2√2` of the shown areas, and `dragGap.ts` states what is left beyond it. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#what only slows the difference of two states is left out of its driving part over a time` asks for that at a surface and in a fluid that the body carries. Over a time the wet share, the span and the weight of a part have a range each, and the settling follows from their ends. As these ends lie apart for equal states too, `brakeGap.ts` also bounds the change by those of its factors at the same second and takes the lesser bound. For a part borne by a fraction p, the wet share s of the solid is at least p divided by the number n of parts. Thus p times the difference of square roots is at most √(n p) times the difference of shares in magnitude. This controls damping even at a dry end and after a rival takes some of that part. Equal states have the bound 0 however long the time is. The bound does not fall to 0 with the way between both states where an aimed frame may turn over, a tie may become slack, a part of a solid passes the height of the tolerance, or its middle may pass a shore. An earlier fluid whose surface has no bound may take any share, so that bound does not fall either. If that fluid is active with no variation bound, `varies` is absent for full coverage or infinite on its active pieces. After release the fluid can still occupy space without exerting its own force. Distinct wave readings count the rounding of the phases and sums. For a direct sum, `prepareWaveChange.ts` uses both the greatest absolute second and the distance of either state from the carrier. With at most 2^16 modes and phase magnitude below 2^16 radians the short reduction of `reduceAngle.ts` and the polynomials in `sineNearZero.ts` and `cosineNearZero.ts` in Geometry admit an allowance of 2^-27 per unit of absolute sum. Else the full allowance remains. The inverse of a wave with sideways motion also retains its residual. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#the bound between two near states covers direct wave phases near and far from the carrier` compares with direct readings at a separation of 16384 wavelengths between the carriers. The public text states these cases. `rangeVectors.ts` also bounds a length by the mean of its endpoint lengths plus or minus half the possible travel and the reading errors. `lengthRates.ts` differentiates the norm through its square, with the transverse speed determining the second order. For drag during a flight, `createReader.ts` asks for the better bound of departure from a line even when the fourth order is known. For a fitted force `pickRates.ts` compares cubic errors where the fourth order is available. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#a change is bounded closer over a shorter time, also where only four orders of the way are known` asks for that.
- Total cost: reviewed and applied. Each immutable solid is measured once and each frame of a field or fluid prepared once for the request. A reading of a fluid with `s` solids reads the frame of each acting field once, where reading it at each point costs `8 s`. The gusts of a stream are drawn once for each fluid and not for each body. The rates of a law are prepared for `measure` and for a reader, and its change between two states only for a reader. One call of `varies.read` places the body once and bounds each point, link and solid once, with eight parts for a solid at each surface that it may touch. That does not depend on the length of the time, so no seconds are sampled within it. One call of `changes` places it twice. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#Prepare active influence readers once per declaration and solid` counts the preparation at two sizes. One bound costs one placement of the body and one bound for each point or solid that it reads. The knots of the total force are listed only when somebody asks for them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A flight reads the forces at many seconds, so volumes, areas, surfaces, waves, rivals, pulling fields and jumps are prepared once. `readSeat` in `prepareInfluences.ts` keeps the frame of a law for all bodies and for the fluids that it pulls. `readStreamOf` keeps the stream of a fluid with its gusts, so a request draws them once. No case counts that. `release` keeps the prepared laws and working memory and takes out one statement.

`createReader.ts` compares the second and all thirteen numbers of the state before it uses the last placement again. `sample.epoch` lets a told frame be read once within one call and anew in the next one.

The bounders of the frames and the knots of a limit are prepared once with its law. The knots of the total force join seconds that are listed already and are kept from the first question on. The bounds of links live for one call, since each time has its own. The bounders of `varies` and `changes` are prepared with their laws as well and stay with them through `release`. Both share one list of knots, which also names those of the laws that shape another one.

Nothing outlives the request. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#reuses the prepared solid through immersion edits and restores the fresh force and findings` compares an edit and its undo with a fresh reader. It was not run on this source, and no case edits a field that pulls a fluid or a tie whose pull is bounded.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameMade.undecided

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller takes each second at which a rule names no single frame, with the reason that Geometry gives. `src/internal/influence/prepareMade.ts` calls it, and `isUnheard.ts` tells in `prepareInfluences.ts` where nobody takes such seconds. The rule itself stays in Geometry, and no branch names a subject.

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts#a rule that may name no frame is told when nobody takes such seconds, also inside of another` asks for the finding. It was not run on this source, and nobody else has reviewed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. The callback runs only where the rule returns a doubt. A frame of a field that pulls a fluid is read once for each reading, so the callback does not repeat for every point of a solid. No case counts this.
- Physical response: reviewed and inapplicable. It reports and moves nothing.
- Coupling: reviewed and inapplicable. It concerns one frame.
- Collision pruning: reviewed and inapplicable. There are no pairs.
- Continuous clearance: reviewed and inapplicable. It tells of the seconds that are read and claims nothing between them.
- Contact and convergence: reviewed and inapplicable. There are no rounds.
- Approximation: reviewed and inapplicable. Nothing is fitted. The assumed frame is used, and the callback or the finding tells so. `src/internal/influence/prepareFrameLoad.test.ts#tells where its members have no nearest attitude` asks for the doubt.
- Total cost: reviewed and applied. A reading without a doubt costs one comparison and no call. `prepareMade.ts` allocates the places of the members once. Only a rule inside of another one allocates a list of shares at each reading, since these shares outlive it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Whether somebody takes the seconds is asked once for each statement, so the finding is told once. The rule and the places of its members are bound before the first reading. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#shares placements across read and IPush.read without limits, reuses scratch on release and restores undecided doubts` compares the doubts after an edit and its undo. It was not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameTold.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller writes the frame of something that Physics does not move, as eighteen numbers. `src/internal/influence/prepareFrameReader.ts` calls it and refuses a short buffer, a place or speed beyond binary64 and axes that are no right-handed rotation. The laws read this frame as any other one and name no carrier.

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts#rejects overflowing translations and velocities in told frames` asks for the refusal. It was not run on this source, and nobody else has reviewed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. A frame that several laws share is read once within one call, which `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#shares a told frame within one read and refreshes it on the next read at the same second` asks for. A field outside of its time does not read its frame for a fluid.
- Physical response: reviewed and inapplicable. The frame is given.
- Coupling: reviewed and inapplicable. Nothing acts back on the carrier here.
- Collision pruning: reviewed and inapplicable. There are no pairs.
- Continuous clearance: reviewed and applied. One second is read and nothing claimed between two. A limit that reads such a frame has no `bound`, so its consumers tell the time as `undecided`.
- Contact and convergence: reviewed and inapplicable. There are no rounds.
- Approximation: reviewed and applied. The frame is taken as it is told. Its axes may miss a rotation by 1e-4 in each of the six products of their rows. So they change the length of a turned vector by less than 1.6e-4 of it, and what misses by more is refused. `boundTurned.ts` counts that in the bound of a force.
- Total cost: reviewed and applied. Each reading costs a fixed number of checks and allocates nothing. With `n` laws on one frame it costs one call where each law by itself costs `n`. A shared frame keeps one copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader is bound once for each told frame of a request. `sample.epoch` changes with each call of `read`, `over`, a bound and `IPush.read` and with each reading of a measurement, so a carrier that moved is read anew at the same second. A frame that only one law reads keeps no copy. No case covers a told frame of a field that pulls a fluid.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

It gives the momentum and moment of momentum of one push at its second, about the origin of the root, for a state that the caller gives. `src/internal/influence/createReader.ts` builds it from the impulse, its place, its axes and its size. The flight applies it, so the push is in no force.

`src/services/AutoMoviePhysicsInfluencePreparing.test.ts#a push is told with its second and is in none of the forces` asks for both parts. It was not run on this source, and nobody else has reviewed it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. Only the asked push is read, at its own second. Links that are placed for that second and state already are used again.
- Physical response: reviewed and applied. The push is a closed form, and no simulation starts.
- Coupling: reviewed and inapplicable. One push acts on one body.
- Collision pruning: reviewed and inapplicable. There are no pairs.
- Continuous clearance: reviewed and inapplicable. A push has one second.
- Contact and convergence: reviewed and inapplicable. There are no rounds.
- Approximation: reviewed and inapplicable. The frames, the size and the lever are read directly.
- Total cost: reviewed and applied. With `l` links the cost is one placement of `l` links, or none where they stand already, and one sum over them. Working memory is shared with `read`, which `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#shares placements across read and IPush.read without limits, reuses scratch on release and restores undecided doubts` asks for. The two turned vectors are allocated at each call, which happens once for each push of a flight.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The place, the axes and the shares of the links are prepared with the reader. The placement is kept between `read`, `over` and a push at one second and state. `release` drops the pushes of the released statement and keeps the others. The case above was not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.varies

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

It bounds how far the momentum and the moment of momentum that `IPush.read` writes differ between a state and every other one that is no farther away. `src/internal/influence/prepareInfluences.ts` prepares it with `prepareForceGap.ts`, which bounds a force in the same way, and `createReader.ts` asks it at the second of the push. No branch names a subject.

The bound of the error of a flight needs it behind a push. `src/internal/free-flight/carryDrift.ts`, called by `boundDrift.ts` and `boundWalk.ts`, asks for it for each push at the end of a movement that another one follows, with the state there and how far the true flight may be from it. It adds the answer to the difference of the speeds and proves nothing where the function is absent. `judgeDrift.ts` asks for that bound only where the estimate of a flight meets the tolerance, for `AutoMoviePhysicsFlight` through `flyBody.ts` and `keepTolerance.ts` and for `AutoMoviePhysicsFlightTiming` through `timeFlight.ts`. `flyBody.ts` also asks it for the top of a flight. Physics Flight owns these files.

That a flight asks for it shows the demand, and not that every push has a bound. The function is absent where a frame of the push is told at each call or laid on a solid. A flight with a push is proved only where the reader has `varies` and `changes` for its other forces too, and the flight comes to the push at all only where the movement before it has a bound. In each other case it keeps its estimate and tells it as one. `boundDrift.test.ts` and `keepTolerance.test.ts` in `src/internal/free-flight/` state the answer of the push by hand, so they ask for its use and not for its size. The case under the next heading asks for the size. The focused run covered the size of the bound. It did not exercise both sides through an actual flight.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. Only the asked push is bounded, at its own second. A size of 0 returns before a frame is read.
- Physical response: reviewed and applied. The bound is a closed form, and no simulation starts.
- Coupling: reviewed and inapplicable. One push acts on one body.
- Collision pruning: reviewed and inapplicable. There are no pairs.
- Continuous clearance: reviewed and inapplicable. A push has one second, so the bound covers a time without a length.
- Contact and convergence: reviewed and inapplicable. There are no rounds.
- Approximation: reviewed and applied. The push turns with the axes in which it is stated, and its lever by the turn of the root where a link carries the place. Each change is that of one factor times the greatest size of the other one, rounded outward. No speed enters it. Axes that may turn over at once count with twice the size of the push, which the public text states. `src/services/AutoMoviePhysicsInfluencePreparing.test.ts#the bound of a push encloses how far it differs between two near states` compares it with differences of `read` at three sizes and in eight directions, in the axes of the body and of the world. This case passed.
- Total cost: reviewed and applied. One call costs at most one placement of the links and one bound for each frame that places the push. A reading at the same state uses the placement again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

What bounds the frames, the sizes of the push and the share that the body carries are prepared once with the push and stay with it through `release`. The bounds of links live for one call, since each state has its own. Nothing outlives the request.

- satisfied: true
