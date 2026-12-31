# Choose how a loose part moves

Use the simplest method that supplies the required response for the part's active demand. Use the [initial or resumed state](simulation.md#initial-state) for the chosen method.

## Follow the carrier

Let a carried part follow with its declared lag, or the lag of a pendulum of the same length when unspecified. Orient the part by weight, wind and water.

Keep an unheld part in its rest shape on the body root, or in the supplied shape on resumption.

Keep loose joints under staging control unless simulated.

## Simulate

[Simulate](simulation.md) a loose part or loose joint only over affected parts and intervals when [simpler methods](../../../../../.agents/skills/optimization/work.md#method) and [following](#follow-the-carrier) cannot supply the required response.

Never treat an existing simulation flag or API alone as forcing simulation when a simpler method supplies the required response. Never start simulation solely for contact proximity, wind, water, a field or a change of rest shape.

## Report

Return each simulated part's state, covered interval and findings to Kinematics. Preserve partial results even when the body remains attached to a carrier. Keep parts that only follow their carrier out of the simulation report.
