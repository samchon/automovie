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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three multiplications cost less than constructing a key. Only constants survive the call. The refused path passes the computed value to `measureProperty`, and each edit or undo uses the current radius.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareBeamHinges.ts` computes each stiffness once and passes it to the damping calculation. A refusal passes the computed value to `measureProperty`. No input survives the call, so editing and restoring the beam also restores its findings.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each hinge uses the already measured stiffness and inertia at most once for damping. A refusal passes its computed value to `measureProperty`. Changing a ratio or restoring it evaluates the current arguments directly.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`subtreeTurningInertia.ts` requests one root. `prepareCarriedMass.ts` omits the child ownership set and the maps for sharing between roots. It still indexes joints and links once, follows each reachable link once and lists faults in joint order. No state survives the call, so edits and restoration cannot reuse an old mass or an old finding.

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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The one-beam path in `prepareBeamHinges.ts` skips all cross-root storage. It passes the once-computed stiffness and inertia to damping. A different mass, axis or damping ratio takes effect immediately on the next call, including after undo.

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
- Approximation: Reviewed and not applied. No value is interpolated or fitted. A leaf-first composition rounds differently from a flat sum. To first order an entry gains about 22 roundings per link joined, or 11 ε of S, where S includes the translated mass times squared distances and the traces. Sharing preserves the child order of each composition and adds no rounding.
- Total cost: Reviewed and applied. B beams in a tree with J joints and L links need one index of J joints and L links and at most L placements. B separate calls build B indexes and can require B(B−1)/2 joins for a chain of B links. For a graph with cycles or multiple parents, each distinct successful root and each refused request can require a separate walk. Each carried link has at most one mass admission across the batch, where previously every walk repeated it. Two roots reaching N common links now admit those N masses once instead of twice. The walk retains at most one admitted record per reached link and one successful aggregate per requested root. An individual projection and its findings remain specific to the requested axis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`src/internal/beam-mechanics/prepareCarriedMass.ts` indexes the rig before the first beam. A subtree is shared with ancestors only when each link has at most one parent and the walk found no cycle. In a general graph, the first path in breadth-first joint order fixes the frame for each reachable link. The per-link admission depends only on that link. A successful aggregate can be reused for the same root, never as the child of a different walk. Failed walks share individual findings and reconstruct their ordered fault trees without retaining a separate tree per root.

`packages/kinematics/src/internal/rig-making/modelRig.ts` calls `modelSprings` once per rig. Each invocation of `prepareBeamHinges` creates its own reader, with shared storage only for multiple beams. Edited or restored declarations therefore cannot observe the preceding rig's masses or findings.

- satisfied: true
