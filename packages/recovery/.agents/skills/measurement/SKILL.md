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

Identify the source of each scale.

| Scale | Source | Claim it supports |
| --- | --- | --- |
| Reference | A known length between registered sites in the measured plane | Metric lengths in that plane |
| Stature | Supplied stature, or the mean that referenced views measure | Lengths relative to that stature |
| Assumed | An author's explicit baseline width or seed, or the height to expect of an unscaled person | A labeled preview, whose lengths are all assumed |
| Relative | The model's own height | Ratios only, no metric length |

- A span never measures the scale it establishes, and a ruler at unknown depth fixes none.
- Without a metric anchor, report ratios. Give lengths for an unscaled person only at the expected height. Label that height and every dependent measure as assumed.
- Leave out an invalid reference and name it. Never present another scale as that reference. Replacing a reference invalidates every estimate derived from it.

## Silhouettes and portraits

- Never infer girth, sex, pigmentation, tissue composition, maximum jaw excursion or hair geometry from a silhouette. Silhouette lofts are partial. A silhouette hull contains the object but misses hollows absent from every outline.
- Treat a garment boundary as an outer envelope. Never use it as a landmark or match silhouette edges across views as one material point.
- A frontal chord measures a dimension only when its endpoints share a depth, or with a [qualified correction](../qualification/SKILL.md#learned-corrections).
- When a field fails a check, keep its baseline value and record the failed check. Never clip a value into range or average a field over portraits.
- Use detector scores only as relative weights, never as error bounds. Require the end user to confirm a neutral, unmirrored portrait. The detector cannot identify a closed-lip smile or a mirrored photo.

## Saved evidence

Save the author's neutral record apart from estimates, priors and resolved snapshots, each with its version. Across an edit, keep evidence only for unchanged fields. Never rewrite a saved file of another version. Report that it cannot be replayed exactly.
