---
name: reconstruction
description: Turns a registered mesh into saved curve, chart and metaball coefficients and replays them as a model.
---

# Reconstruction

Report open contacts, local failures and unsupported coverage as a partial result.

- Cut the frozen registered mesh at distinct physical planes. Preserve each loop's winding and correspondence. Where curves change at a height, cut from both below and above and fill the gap in that plane.
- Represent each section curve by the fewest cubic pieces that keep its form, and break at every feature that must stay. Use Hermite when a later edit or smooth join needs the endpoint derivatives, and Bernstein otherwise.
- Keep a compact chart refit only when it passes two-way [qualification](../qualification/SKILL.md) against the source. Otherwise keep the observed sections.
- Fit each rounded volume component that forms one closed, outward-facing shell without self-intersections. Mark all others invalid. The fit residual measures density. Measure millimeters on the regenerated mesh.
- Give each shared boundary exactly one owner. Adjacent charts reuse it and never refit it. Report conflicting incidence instead of averaging the claims.

Keep saved inputs immutable. Use replacement curves only with the exact artifacts whose hashes they name. Leave out and name a curve that conflicts with its original.
