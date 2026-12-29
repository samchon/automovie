# Compare regenerated models

Regenerate the model from accepted parameters through the public API. Measure it again under the [mesh recovery rules](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#recovery-from-a-mesh).

For photo comparisons, fix the observed sites, scale and camera pose before comparing candidates. Never prefer a candidate that loses a required site.

Cut the regenerated surface at each marked height. A correct width can occur at the wrong level.

Test cases with known answers. Examples include scale ambiguity, coplanar capture and a caliper reading over clothing that removes the target derivative. Assert undecided results as strictly as successes.
