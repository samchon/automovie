---
name: reconstruction
description: Turns a registered mesh into saved curve, chart and metaball coefficients and replays them as a model.
---

# Reconstruction

The saved coefficients define the recovered model. Retain the source mesh for comparison. A caller supplies the recovered model to the compiler for admission and any derived physical properties.

## Observe sections

Cut the frozen registered millimetre mesh at distinct physical planes, in the requested order, and keep each loop's winding and cross-section correspondence. Open contacts, local failures and unsupported slab evidence make the result partial; they never drop silently.

In an automatic sweep, cut just below and just above each critical height, never through it. Record a plateau, a nonmanifold or higher-order critical vertex and an unresolvable height as a topology gap.

Choose the cubic basis by what must survive editing. Bernstein is the default. Hermite preserves physical span widths and records endpoint derivatives, so use it when a later edit or a smooth join needs those values.

Break a span at every feature the approximation must not smooth over: span seams, stationary points and coordinate extrema always break, and curvature zeros break unless both velocity components are constant to working precision. Root candidates are numerical and do not certify that every feature was found.

## Approximate curves

Fit positive-weight rational quadratics, which represent conic sections exactly, with endpoint weights of one. A near-flat chart may become a line.

- Tangent-aligned fitting balances sampled radial displacement. It needs derivatives through third order and curvature of one sign on each arc.
- Bitangent fitting balances signed normal extrema. It needs derivatives through fourth order. Each arc needs curvature of one sign and monotone sampled affine curvature.

Both take one-sided derivatives at each break and check samples excluded from the fit.

To store fewer values, refit whole smooth charts with cubic to quintic pieces or, in mixed mode, conics. Keep a compact refit only when it passes two-way [qualification](../qualification/SKILL.md) against the source. Otherwise keep the observed sections. Source breaks still split the result. Source knots only place samples, so the pieces carry no source span identity.

Qualified arcs or pieces survive an undecided interval as a partial result. A work limit that stops refinement records the omitted intervals. Callback or admission failure returns no arcs.

## Fit rounded volumes

Admit each component only as one closed, outward, non-self-crossing shell. Record an inadmissible component as invalid and fit the others.

Place every seed and every moved centre inside the shell. Coverage is the area share of sampled probes whose inner and outer points fall on the correct sides of the field. The fit meets tolerance only at full coverage. Its residual is in density, not distance, so measure millimetres on the regenerated mesh.

## Own each boundary once

A shared boundary has exactly one owner, a complete cubic, and its endpoint names keep their saved values. Adjacent charts reuse it and never refit it. Corner coefficients must match exactly and native parents stay unchanged. Report conflicting incidence as a local diagnostic instead of averaging the claims.

Keep saved inputs immutable. A replacement curve binds to the verified hashes of the artifacts it extends; a hash, identity or ownership conflict throws before anything is published.

## Replay in metres

Apply the [unit conversion](../measurement/SKILL.md#frames-and-units) of the saved artifact at realization. The recipe keeps coefficient authority, and a generated mesh exists only when triangles were emitted.

Unsupported coverage gives a partial model. Admission and callback failures return diagnostics without one. Cancellation keeps geometry that was already generated and marks the result cancelled.

Qualify every replay against the source as the [qualification](../qualification/SKILL.md) skill directs.
