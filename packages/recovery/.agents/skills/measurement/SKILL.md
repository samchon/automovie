---
name: measurement
description: Defines what a recovered observation measures, its frame, scale and provenance.
---

# Measurement

Never record a default, an assumption or a fit as a measurement. State for every field where its value came from and whether the evidence supports it.

- Observe registered geometry, section curves and chart controls in millimeters, and convert them once at reconstruction. Fit and save metaball fields and image lofts in meters.
- Map every image transform back to the oriented original, and keep anatomical left and right through mirroring.
- A pinhole chart uses integer pixel centers, so subtract half a pixel from edge coordinates, including the principal point. An orthographic image chart uses edge coordinates.

## Scale

Name the source of every scale:

| Scale | Source | Claim it supports |
| --- | --- | --- |
| Reference | A known length between registered sites in the measured plane | Metric lengths in that plane |
| Stature | Supplied stature, or the mean that referenced views measure | Lengths relative to that stature |
| Assumed | An author's explicit baseline width or seed, or the height to expect of an unscaled person | A labeled preview, whose lengths are all assumed |
| Relative | The model's own height | Ratios only, no metric length |

- A span never measures the scale it establishes, and a ruler at unknown depth fixes none.
- Without a metric anchor, report ratios. Give an unscaled person lengths only at the expected height, and name that height and every measure that rests on it as assumed.
- Leave out an invalid reference and name it. Never present another scale as that reference. Replacing a reference invalidates every estimate derived from it.

## Silhouettes and portraits

- Never infer from a silhouette girth, sex, pigmentation, tissue composition, maximum jaw excursion or hair geometry. A loft fitted from silhouettes is partial. A hull carved from them contains the object but lacks every hollow that no outline shows.
- A garment boundary is an outer envelope, not a landmark. Never match silhouette edges across views as one material point.
- A frontal chord measures a dimension only when its endpoints share a depth, or with a [qualified correction](../qualification/SKILL.md#learned-corrections).
- When a field fails a check, keep its baseline value and record the failed check. Never clip a value into range or average a field over portraits.
- A detector score is a relative weight, never an error bound. The detector cannot reveal a closed-lip smile or a mirrored photo, so require the end user's confirmation of a neutral, unmirrored portrait.

## Saved evidence

Save the author's neutral record apart from estimates, priors and resolved snapshots, each with its version. Across an edit, keep evidence only for unchanged fields. Never rewrite a saved file of another version. Report that it cannot be replayed exactly.
