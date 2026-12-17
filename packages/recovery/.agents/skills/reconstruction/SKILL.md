---
name: reconstruction
description: Turns a registered mesh into saved curve and chart coefficients and replays them as an analytic model.
---

# Reconstruction

The saved coefficients are the model. Generated meshes are derived from them, and the source mesh stays as the comparison.

## Observe sections

Cut the frozen registered millimetre mesh at distinct physical planes, in the requested order, and keep each loop's winding and cross-section correspondence. Open contacts, local failures and unsupported slab evidence make the result partial; they never drop silently.

Choose the cubic basis by what must survive editing. Bernstein is the default. Hermite preserves physical span widths and records endpoint derivatives, so use it when a later edit or a smooth join needs those values.

Break a span at every feature the approximation must not smooth over: span seams, stationary points and coordinate extrema always break, and curvature zeros break unless both velocity components are constant to working precision. Root candidates are numerical and do not certify that every feature was found.

## Approximate curves

Fit positive-weight rational quadratics, which represent conic sections exactly, with endpoint weights of one. A near-flat chart may become a line.

- Tangent-aligned fitting by sampled radial displacement needs both endpoint jets at each break. Use it when the curve's tangents are known.
- Bitangent fitting balances signed normal extrema and qualifies held-out samples. Qualified arcs survive an unresolved interval as a partial result.

A work limit that stops refinement records the omitted intervals. Callback or admission failure returns no arcs.

## Own each boundary once

A shared boundary has exactly one owner, a complete cubic, and its endpoint names keep their saved values. Adjacent charts reuse it and never refit it. Corner coefficients must match exactly and native parents stay unchanged. Report conflicting incidence as a local diagnostic instead of averaging the claims.

Keep saved inputs immutable. A replacement curve binds to the verified hashes of the artifacts it extends; a hash, identity or ownership conflict throws before anything is published.

## Replay in metres

Convert controls and endpoint values together from millimetres to metres, once, at realization. The recipe keeps coefficient authority, and a generated mesh exists only when triangles were emitted. Unsupported coverage gives a partial model, and admission, callback or cancellation failures return diagnostics without one.

A fitted decomposition is one possible decomposition. Metaball or chart IDs do not identify functional controls; give an asset that must vary shared dimensions and formulas instead of recovered coefficients.

Qualify every replay against the source as the [qualification](../qualification/SKILL.md) skill directs.
