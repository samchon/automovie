# Advance and resume a simulation

## Coupling

Separate groups that share only a prescribed support. Couple them when a reaction can pass between them.

- Solve each body's contacts, friction, joints and holds together.
- Never treat a prescribed attachment as proof that friction carries the load.
- Keep changes due to part order within the solver's tolerance.
- Evaluate each curved constraint and its gradient at the corrected position on each pass.
- When support changes, match the new anchor to the outgoing anchor's position and velocity.

## Initial state

For a fresh staging, start from the asset's rest shape. Only when the author requests `settles`, settle each simulated part once on its holders and supports before playback. Keep the asset's rest shape unchanged.

When preparing a settled asset, save its settled shape for reuse. Resettle only on request. At a continuation, [resume](#resume) from the supplied state.

## Steps

Advance coupled bodies, cloth and moving colliders on one deterministic schedule.

Fix each interval's step count from the motion and its tolerance. Never halve a step to meet an error target.

- Check all [pairs that can touch](clearance.md) within each step.
- Reuse a pair list only while its margin covers motion since creation.
- Report what each step skipped.
- Report unresolved contacts and inverted elements. Never conceal them by clipping or damping.

## Resume

Save every value carried between steps. Never resume from a display frame alone.

If a supplied state conflicts with the request, report the conflict and continue from its positions and speeds alone.
