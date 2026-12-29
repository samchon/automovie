# Interpret silhouettes

Report silhouette lofts as [partial](../qualification/coverage.md). Leave hidden concavities and unsupported caps unresolved.

With exact calibration and masks, the visual hull contains the object but fills hollows absent from every outline. Report any clipping or increased grid spacing that limits the sampled mesh.

Never infer girth, sex, pigmentation, tissue composition, maximum jaw excursion or hair geometry from a silhouette.

Treat a garment boundary as an outer envelope, never as a landmark. Use it only as an upper bound at the same anatomical level and only with a known edge allowance. Treat occluded or unconfirmed edges as unknown.

Never match silhouette edges across views as one material point. [Check each proposed measurement](fields.md).
