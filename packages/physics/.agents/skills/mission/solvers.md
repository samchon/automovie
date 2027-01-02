# Choose a calculation

## Choose the response

Express movement through timed curves, target frames and [secondary motion](../dynamics/loose-parts.md). Keep gravity, mass, volume, impulses, equilibrium and collision response out of motion generation and validation. Never add a simulator, fallback or archive provider. Report an unsupported request with the best available pose and affected interval.

## Parameters

For requested measurements use the supplied geometry, transforms, units and tolerances. Apply a [contact default](../dynamics/contact.md) only for a missing value.

## Correct a law

Correct geometric decisions for every affected input. Never tune a branch or margin to one subject. Use the [least work](../../../../../.agents/skills/optimization/work.md#method) meeting the requested accuracy.
