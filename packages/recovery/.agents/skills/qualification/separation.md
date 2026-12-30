# Qualify a field from two-sided rows

Treat other parameters that can hide the target field change, such as camera pose or scale, as nuisance variables. Claim detection only if no allowed change to those variables can hide the target change.

Use only weighted, two-sided measurement rows. Exclude priors, damping and one-sided constraints such as [garment envelopes](../measurement/silhouettes.md).

For a ratio, include the common scale of the two lengths as a nuisance column.

Bound the smallest residual that nuisance changes can leave. Never decide separation or compensation from rank and condition numbers alone.

- Compute the lower bound by dual projection.
- Compute the upper bound by bounded least squares.

With no two-sided measurements or no known precision threshold, leave detectability undecided. Otherwise use the bounds on the original weighted rows.

| Bound | Decision |
| --- | --- |
| Lower bound above the threshold | Separation |
| Upper bound at or below the threshold | Compensation |
| Neither | Undecided |

If each endpoint can err by at most e pixels, require a projected difference greater than 4e to separate two spans.
