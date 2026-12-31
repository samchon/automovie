# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.circularSecondMoment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the second moment of area `I = π r⁴ / 4` of a solid circular section, m⁴. `circularSecondMoment` passes the caller's `radius` to `src/internal/beam-mechanics/measureCircularSection.ts`, which evaluates `circularSecondMoment.ts` beside it and reads nothing else. No branch depends on a subject.

A radius of 0 or less gives a `range` error that names it. A positive radius whose moment overflows or rounds to zero gives one too, since a real section has a positive moment.

The rigidity and the deflection of a round section need this number. `src/internal/wind/measureBeam.ts` takes the rigidity of a beam in the wind from the radius that its model declares, and the bend under each gust needs it. `packages/render/src/internal/wind-bend/prepareWindBend.ts` reaches that through `AutoMoviePhysicsWind.plates`. Any stem, mast or arm with a round section is served by the same formula, and it is written nowhere else in Physics.

The public form adds the admission of a radius to that law. The wind path admits the radius with findings of its own, which name the beam, and reads the law alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An admitted radius takes three multiplications and builds no list of inputs. A radius of 0 or less evaluates nothing.
- Physical response: Reviewed and applied. The closed form needs no simulation, so none starts.
- Coupling: Reviewed and not applicable. One section has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The section does not move.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and not applied. The formula is exact. Its roundings add up to less than 3 ε of a normal result.
- Total cost: Reviewed and applied. The bound is one evaluation for each request, refused or not. An earlier version evaluated a refused radius twice and exceeds it. The factor `π / 4` precedes the last multiplication, which keeps a radius of 1e77 in range without an exponent split.

In `src/services/AutoMoviePhysicsBeamMechanics.test.ts`, `rescales second moment, hinge stiffness, inertia, and critical damping by physical units` compares a rescaled section and a radius of 1e77 within 1e-12. `refuses a positive property that rounds to zero` has a radius of 1e-100, whose fourth power rounds to zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three multiplications cost less than any key, so direct calculation is right and nothing is prepared or stored. The files hold constants alone, so equal radii give equal answers after any edit or undo. The refused path passes the value already calculated to `measureProperty`. `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` changes the radius and restores it. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.hingeStiffness

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the base hinge stiffness that gives a linearly tapered round cantilever its tip deflection under a transverse tip load, `k = 3 E I (t / r) / L`, N·m/rad. `src/internal/beam-mechanics/cantileverHingeStiffness.ts` states the law, and `taperedBeamHingeStiffness.ts` beside it admits the inputs. They read only `length`, `radius`, `tip` and `stiffness`, so any round beam of any material is served, whether it narrows or widens.

`src/internal/beam-mechanics/prepareBeamHinges.ts` runs the same admission and law for `beamHinges`. `packages/kinematics/src/internal/rig-making/modelSprings.ts` writes the result on every hinge of a model that stands for a bent beam. `src/internal/wind/measureBeam.ts` reads the law and divides it by the squared length for the frequency of a beam in the wind.

Invalid inputs give one `range` error each, in declared order. A stiffness that overflows or rounds to zero gives a `range` error, and only an infinite length gives zero, as the limit of the law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An invalid beam evaluates no law. Inputs within `2^±128` take one product and decompose no number. Only other magnitudes split four exponents.
- Physical response: Reviewed and applied. The closed form replaces a deflection integral and starts no simulation.
- Coupling: Reviewed and not applicable. One beam has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The result is a constant of the beam.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and applied by the declared model. With `r(x) = t + (r - t) x / L` measured from the tip, the unit deflection is the integral of `4 x² / (π E r(x)⁴)`. Its antiderivative is `4 x³ / (3 π E t r(x)³)`, which gives `4 L³ / (3 π E t r³)` over the beam. The hinge deflects `L² / k`, so `k` keeps the tip deflection of the Euler-Bernoulli beam exactly. It does not keep the bent shape, and the operation promises none. The roundings add up to less than 4 ε of a normal result on both paths.
- Total cost: Reviewed and applied. The bound is one evaluation for each beam, refused or not. A numerical integral of n steps evaluates n sections, and an earlier version evaluated a refused beam twice.

In `src/services/AutoMoviePhysicsBeamMechanics.test.ts`, `matches numerical tip deflection integration of a tapered round cantilever` compares the hinge with 20,000 steps within 0.001. `balances large and small radii without forming a fourth power` covers the exponent split. `refuses a positive property that rounds to zero` covers a finite beam whose stiffness does.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareBeamHinges.ts` calculates the stiffness of a beam once and passes it to the damping. The refused path passes the value already calculated to `measureProperty`. The files hold constants alone, so equal beams give equal answers after any edit or undo, and a key would cost more than the product. `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` changes the radius, compares with a cloned input and restores it. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.criticalDamping

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the viscous damping `c = 2 ζ √(k J)` of a hinge with a spring and an inertia, N·m·s/rad. `src/internal/beam-mechanics/criticalHingeDamping.ts` reads only `stiffness`, `inertia` and `damping`, so it serves any hinge with one degree of freedom.

`src/internal/beam-mechanics/prepareBeamHinges.ts` calls it for each beam that has a positive stiffness and inertia, and `packages/kinematics/src/internal/rig-making/modelSprings.ts` writes the result on the joint. Invalid inputs give one `range` error each. A ratio of zero gives zero, and a positive ratio whose damping overflows or rounds to zero gives a `range` error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An invalid input and a ratio of zero take no root. Other inputs take two roots.
- Physical response: Reviewed and applied. The oscillator has a closed form and no simulation starts.
- Coupling: Reviewed and not applicable. The hinge has one degree of freedom.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The result does not depend on time.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and not applied. The law is exact. Both roots are taken before the product, and the smallest factor meets the largest first, so no step leaves the range before the result does. The roundings add up to at most 2 ε of a normal result from normal inputs.
- Total cost: Reviewed and applied. The bound is two roots for each hinge. An earlier version took four for a refused one. One root of the product `k J` would save a root and lose the range that two roots keep.

In `src/services/AutoMoviePhysicsBeamMechanics.test.ts`, `rescales second moment, hinge stiffness, inertia, and critical damping by physical units` compares stiffness and inertia of 1e200 and of 1e-200 within 1e-12. `refuses a positive property that rounds to zero` covers a positive ratio whose damping does.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A hinge calls the law at most once, with the stiffness and inertia already measured. The refused path passes the value already calculated to `measureProperty`. The file holds no state, so equal inputs give equal answers after any edit or undo. `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` sets the ratio to zero and restores it. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.subtreeTurningInertia

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the turning inertia of a link and everything it carries about an axis through the link's origin, kg·m². `src/internal/beam-mechanics/subtreeTurningInertia.ts` composes the carried mass in `prepareCarriedMass.ts` and projects it in `measureTurningInertia.ts`. Every value comes from `link`, `axis`, `joints` and `links`. The operation serves any joint graph. Where a link has several parents or carries itself, each reachable link counts once.

`beamHinges` runs the same composition, projection and findings for each beam, and `packages/kinematics/src/internal/rig-making/modelSprings.ts` uses the damping that follows from them. This form answers for one link and axis with the same calculation.

An unusable axis and an unusable mass give `range` errors, and an unstated mass gives a `missing` warning. Each leaves the inertia `null`. `listMassFaults.ts` lists a link's finding before those of the links it carries, in joint order.

`src/internal/rigid-inertia/isRigidInertia.ts` admits a tensor whose principal moments are nonnegative and obey the triangle inequality. It tests half the trace times the unit matrix, less the tensor, for negative principal values. Two principal values of that matrix add up to a moment, so this one test decides both conditions. `src/internal/parting/partBody.ts` and `AutoMoviePhysicsLinkInertia.isRigid` read the same decision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The walk reaches only carried links and reads only their masses. A subtree with an unusable mass is not joined further up.
- Physical response: Reviewed and applied. The parallel-axis theorem is a closed form at the rest pose and starts no simulation.
- Coupling: Reviewed and not applicable. The carried links form one rigid body by the question asked.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The rest pose does not move.
- Contact and convergence: Reviewed and not applicable. No solver runs. Admission of a tensor eliminates at most two pivots.
- Approximation: Reviewed and applied to admission alone. Rods and flat plates lie on the boundary of the condition, so an exact decision could refuse them for a rounding. A violation of 256 ε of the largest entry is admitted. An entry that was rotated and shifted has about 16 roundings, 8 ε. An entry of the tested matrix then has at most 14 ε, and each of two eliminations enlarges that at most four times, which is 224 ε. The derivation covers a tensor whose entries err by no more than that. One further off is refused with a finding. The projection of an admitted tensor on its null axis can round below zero and is read as zero.
- Total cost: Reviewed and applied. For J joints, L links and C carried links the bound is one visit of each joint and link for the index, C - 1 placements and joins, and one listing of each fault. An earlier version copied the faults of every subtree into the one above it, which takes about C² / 2 copies on a chain without masses and exceeds the bound. The pivoted factorization replaces exact integer arithmetic.

In `src/services/AutoMoviePhysicsBeamMechanics.test.ts`, `reads only carried masses among %i link declarations` counts one mass read among 8 and among 16 links. `projects rotated link inertia tensors with nonzero moments and off-diagonal products` compares a rotated and shifted tensor with a hand calculation. `refuses a negative principal minor or triangle-inequality violation even when the selected axis has positive inertia` keeps clear violations refused and exact boundaries admitted. `terminates cleanly on cyclic joint graphs and counts each carried link once` covers one cycle.

`admits a rod and a plate that a rotation or a sum of links has rounded` takes both from `AutoMoviePhysicsLinkInertia.combine` and turns the rod about its own axis. `counts a link with two parents once for each beam that reaches it` covers a graph that is no tree. `lists each unusable mass once, a link before the links it carries, in joint order` covers a chain beside a sibling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call indexes the rig once, weighs each carried link once and ends with its store. Nothing outlives it, so an edit or undo is calculated afresh from the inputs. Callers with several beams of one rig use `beamHinges`, which shares the index and the composed masses. `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` changes and restores a mass through `beamHinge`. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the spring and the damping that let one hinge stand for an elastic tapered beam. `beamHinge` is `src/internal/beam-mechanics/prepareBeamHinges.ts` for one beam. Stiffness comes from the beam, inertia from the carried links and damping from both. All findings arrive together beside the usable parts of the result, and no input is specific to a subject.

`packages/kinematics/src/internal/rig-making/modelSprings.ts` runs the same implementation through `beamHinges`, with one beam for a rig that has one. The single form adds no calculation of its own to that path.

A refused stiffness is `null`, as an unknown inertia is, and leaves the damping `null`. So a caller can tell it from the limp limit of an infinite length. A hinge whose inertia or stiffness is zero does not swing and has a damping of zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The damping law runs only for a positive stiffness and inertia. An invalid damping ratio is still reported otherwise. Uncarried masses are not read.
- Physical response: Reviewed and applied. Three closed forms give the hinge and no simulation starts.
- Coupling: Reviewed and not applicable. One hinge has one degree of freedom.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The result describes the rest pose.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and applied as in `hingeStiffness`, whose tip deflection the hinge keeps, and as in `subtreeTurningInertia` for admission of a tensor.
- Total cost: Reviewed and applied. The bound is one stiffness, one index of the rig, one join for each carried link below the first and at most one damping. A caller that repeats this for many beams of one rig repeats the index, which `beamHinges` avoids.

In `src/services/AutoMoviePhysicsBeamMechanics.test.ts`, `reports a missing warning and leaves damping null when any carried link has no mass` keeps the stiffness of a partial result. `reports range errors and returns null inertia on a zero axis or invalid beam inputs` requires six independent errors and a stiffness of `null`. `distinguishes an undamped hinge from invalid section, elastic and damping inputs` gives a beam without end a positive inertia and requires zero stiffness and damping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stiffness and inertia are measured once and passed to the damping. Nothing is kept after the call, so an edit or undo is calculated afresh. `restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work` changes a carried mass, restores it and compares with fresh inputs for 8 and 16 links. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsBeamMechanics.ts#AutoMoviePhysicsBeamMechanics.beamHinges

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the hinges of all elastic beams of one rig. `src/internal/beam-mechanics/prepareBeamHinges.ts` gives one answer for each beam, in their order, each with its own findings, by the law of `beamHinge`. The rig, the beams and their ratios come from the caller. No answer depends on another beam.

`packages/kinematics/src/internal/rig-making/modelSprings.ts` collects every joint that turns a declared beam, in joint order, and calls the operation once. It makes no call for a model without such a joint. Each answer returns to its own joint, and its errors and warnings name that joint. A joint whose stiffness is `null` keeps its declared motion and is left out of the loose set.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An empty list returns before the rig is indexed. Links that no beam carries are not weighed.
- Physical response: Reviewed and applied. The closed forms of `beamHinge` serve every beam and no simulation starts.
- Coupling: Reviewed and applied. Beams share the masses that they carry, not an equation, so each hinge is a group of one.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The results describe the rest pose.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and not applied. No value is interpolated or fitted. Composing from the leaves up rounds differently from one flat sum. To first order an entry gains about 22 roundings for each link joined into it, 11 ε of S, where S is the carried mass times the squared distances plus the traces. So C carried links err by at most about 11 C ε S. This count comes from reading and has not been compared with a run.
- Total cost: Reviewed and applied. For B beams in a tree of J joints and L links the bound is one index of J joints and L links and at most L placements for all beams together. One `beamHinge` call for each beam takes B indexes and joins nested subtrees again, so B nested beams on a chain take about B² / 2 joins and exceed it. Listing the faults costs their number in the answers. In a graph that is no tree each beam walks its own links. `modelSprings.ts` always passes a tree.

In `src/services/AutoMoviePhysicsBeamMechanics.test.ts`, `gives every beam of a rig the answer of a single call and reads each carried mass once` passes nested, repeated and refused beams on chains of 8 and 16 links. It compares results and findings with single calls and with a hand sum. It counts one mass read for each link, and requires more than twice as many from the single calls. It also requires no read of a joint without a beam. `counts a link with two parents once for each beam that reaches it` covers a graph that is no tree. No case passes several beams on a cyclic graph. In `packages/kinematics/src/internal/rig-making/modelSprings.test.ts`, `gives way at its tip as the beam does and dies out by its damping ratio` and `has no damping while a mass that it carries is unknown` pass one beam. `keeps the declared motion of a joint whose beam has invalid dimensions, and names the joint` expects a refused joint to stay as declared and out of the loose set.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/beam-mechanics/prepareCarriedMass.ts` indexes the rig before the first beam and keeps each composed subtree for the beams above it. A subtree is shared only where every link has one parent and the walk met no cycle, since only then does it hold for any beam. The faults of a subtree are referred to and not copied.

The store belongs to the call and ends with it, so an edit or undo is calculated afresh. `packages/kinematics/src/internal/rig-making/modelRig.ts` calls `modelSprings` once for each rig that it makes, and neither keeps anything between rigs. `gives every beam of a rig the answer of a single call and reads each carried mass once` covers the sharing. No test covers an edit or an undo of several beams.

- satisfied: true
