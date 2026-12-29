# Advance and resume a simulation

## Coupling

Separate groups that share only a prescribed support. Couple them when a reaction can pass between them.

- Solve each body's contacts, friction, joints and holds together. Correcting one alone can break another.
- Never treat a prescribed attachment as proof that friction carries the load.
- Keep changes due to part order within the solver's tolerance.
- Evaluate each curved constraint and its gradient at the corrected position. Otherwise each pass projects onto the first tangent plane.
- When support changes, match the new anchor to the outgoing anchor's position and velocity.

## Initial state

Settle each loose part once on its holders and supports. Save the settled shape with the asset and start each run from it to prevent initial jerks. Resettle only at the author's request.

## Steps

Advance coupled bodies, cloth and moving colliders on one deterministic schedule.

Fix each interval's step count from the motion and its tolerance. Never halve a step to meet an error target.

- Check all [pairs that can touch](clearance.md) within each step.
- Reuse a pair list only while its margin covers motion since creation.
- Report what each step skipped.
- Report unresolved contacts and inverted elements. Never conceal them by clipping or damping.

## Resume

Save every value carried between steps. A display frame alone cannot resume a run.

If a supplied state conflicts with the request, report the conflict and continue from its positions and speeds alone.
