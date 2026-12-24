---
name: measurement
description: Defines what a recovered observation measures, its frame, scale and provenance.
---

# Measurement

Never let a default, an assumption or a fit pose as a measurement.

## Frames and units

Observe registered geometry, section curves and chart controls in millimetres, and convert them once at reconstruction. Metaball fields and image lofts are fitted and saved in metres.

Map every image transform back to the oriented original, and keep anatomical left and right through mirroring. A pinhole chart uses integer pixel centres, so subtract half a pixel from edge coordinates, including the principal point. An orthographic image chart uses edge coordinates.

## Scale

Name the source of every scale:

| Scale | Source | Claim it supports |
| --- | --- | --- |
| Reference | A known length between registered sites in the measured plane | Metric lengths in that plane |
| Stature | Supplied stature, or the mean that referenced views measure | Lengths relative to that stature |
| Assumed | An author's explicit baseline width or seed | A preview labelled with that assumption, without metric evidence |
| Relative | The model's own height | Ratios only, without metric evidence |

A span never measures the scale it establishes, and a ruler at unknown depth fixes none. Without a metric anchor, refit at each trial stature across the feasible range and report only that range. Leave out an invalid explicit reference and name it. Never present another scale as that reference. Replacing a reference invalidates every estimate derived from it.

## Provenance

Record for every field where its value came from and whether the evidence supports it. A detector score is a relative weight, never an error bound.

Never infer from a silhouette what it cannot show: girth, sex, pigmentation, tissue composition, maximum jaw excursion or hair geometry. A garment boundary is an outer envelope, not a landmark. Never match silhouette edges across views as one material point. A loft fitted from silhouettes is always partial.

## Portraits

A frontal chord measures a dimension only when its endpoints share a depth, or with a [qualified correction](../qualification/SKILL.md#learned-corrections).

When a field fails a check, keep its baseline value and record the failed check. Never clip a value into range or average a field over several portraits. The detector cannot reveal a closed-lip smile or a mirrored photo, so require the end user's confirmation of a neutral, unmirrored portrait.

## Saved evidence

Save the author's neutral record apart from estimates, priors and resolved snapshots, each with its version. Across an edit, keep evidence only for unchanged fields. Keep an original of another version, report that it cannot be replayed exactly and never rewrite a saved file silently.
