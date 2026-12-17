---
name: measurement
description: Defines what a recovered observation measures, its frame, scale and provenance, and what stays on the device.
---

# Measurement

A recovered value is an observation under stated conditions. Record those conditions with it, and never let a default, an assumption or a fit pose as a measurement.

## Frames and units

Observe registered geometry in millimetres and reconstruct in metres. Convert controls and endpoint values together, once, at the reconstruction boundary.

Map every image transform back to the oriented original: decode orientation once, then undo crops, resizes and mirrored previews. Keep anatomical left and right through mirroring. A pinhole chart uses integer pixel centres with x right and y down, so subtract half a pixel from edge coordinates, including the principal point. An orthographic image chart uses edge coordinates.

## Scale

Name the source of every scale:

| Scale | Source | Claim it supports |
| --- | --- | --- |
| Reference | A known length between registered sites in the measured plane | Metric lengths in that plane |
| Stature | Supplied stature, or the mean that referenced views measure | Lengths relative to that stature |
| Assumed | An author's baseline width or seed | A provisional preview only |
| Relative | The model's own height | Ratios; no metric evidence |

A ruler at unknown depth fixes no scale. Without a metric anchor, hold stature at each trial value across the declared feasible range, refit the other parameters, and report only the tested range. Replacing an assumed reference invalidates every estimate derived from it.

## Provenance

Keep two axes for every field. The value source is given, fit, default or manual. The evidence is supported, ambiguous, excluded, unsupported or inconsistent. A missing optional field stays absent in the editable record. The resolver derives defaulted fields, and their dependence on other controls is tracked.

A detector score is a relative weight, never an error bound. Mark an absent score as absent.

Never infer from a silhouette what it cannot show: girth, sex, pigmentation, tissue composition, maximum jaw excursion or hair geometry. A garment boundary is an outer envelope, not a landmark. When clothing hides both caliper endpoints, request a separate measurement.

## Saved evidence

Save the author's neutral record apart from estimates, priors and resolved snapshots, each with its version. Version a saved evidence document and bind it to the admitted author identity. A checksum detects a mismatch and does not authenticate the author.

Across an edit, keep evidence only for unchanged fields. A manual edit invalidates the evidence that depends on it. On a generator or defaults version mismatch, keep the original and refuse exact replay. Migrate only through a reader for the old schema. Never rewrite a saved file silently.

## Private inputs

Keep photographs, marks and inference on the user's device. Saved documents exclude images, marks, cameras, poses, filenames, EXIF and detector data. Identify no person across photographs.
