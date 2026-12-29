# Choose how a loose part moves

Choose the method from the part's declarations alone. Keep it throughout the part's life, regardless of movement.

## Follow the carrier

Let a carried part follow with its declared lag. If unspecified, use the lag of a pendulum of the same length. Orient the part by weight, wind and water.

Keep an unheld part in its rest shape on the body root. On resumption, use the supplied shape.

Drive loose joints like other joints.

## Simulate

[Simulate](simulation.md) a part the author names for simulation. Otherwise simulate a part other than loose joints only when a statement holds it at a frame, applies a direct force or impulse to it, or cuts it.

Wind or water alone does not require simulation.

## Report

Report a part only when its body comes free of all carriers.
