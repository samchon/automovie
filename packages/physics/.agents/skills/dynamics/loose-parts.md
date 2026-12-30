# Choose how a loose part moves

Choose the method from the part's declarations alone. Keep it throughout the part's life, including intervals at rest. Use the [initial or resumed state](simulation.md#initial-state) for that method.

## Follow the carrier

Let a carried part follow with its declared lag. If unspecified, use the lag of a pendulum of the same length. Orient the part by weight, wind and water.

Keep an unheld part in its rest shape on the body root. On resumption, use the supplied shape.

Drive loose joints like other joints unless the author names them for simulation.

## Simulate

[Simulate](simulation.md) every part the author names for simulation, including loose joints.

For parts outside that list, keep loose joints under staging control. Simulate any other loose part if and only if a statement holds it at a frame, applies a direct force or impulse to it, or cuts it.

Never start simulation solely for contact proximity, wind, water, a field or a change of rest shape.

## Report

Return each simulated part's state, covered interval and findings to Kinematics. Preserve partial results even when the body remains attached to a carrier. Keep parts that only follow their carrier out of the simulation report.
