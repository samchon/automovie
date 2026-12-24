---
name: reconstruction
description: Turns a registered mesh into saved curve, chart and metaball coefficients and replays them as a model.
---

# Reconstruction

Report open contacts, local failures and unsupported coverage as a partial result. They never drop silently.

- **Sections:** cut the frozen registered mesh at distinct physical planes and keep each loop's winding and correspondence. Cut a height where the curves change from below and from above, and fill what lies between in its plane.
- **Curves:** represent a section by the fewest cubic pieces that keep its form, under [sketch profiles](../../../../../.agents/skills/3d-modeling/crafting/recovery.md#sketch-profiles). Break at every feature the approximation must not smooth over. Use Hermite when a later edit or smooth join needs the endpoint derivatives, and Bernstein otherwise.
- **Charts:** keep a compact refit only when it passes two-way [qualification](../qualification/SKILL.md) against the source. Otherwise keep the observed sections.
- **Rounded volumes:** fit each component that is one closed, outward, non-self-crossing shell, and record any other as invalid. The residual of the fit is in density, so measure millimetres on the regenerated mesh.
- **Shared boundaries:** give each exactly one owner. Adjacent charts reuse it and never refit it. Report conflicting incidence instead of averaging the claims.

Keep saved inputs immutable. Use replacement curves only with the exact artifacts whose hashes they name. Leave out and name a curve that conflicts with its original, and keep the original.
