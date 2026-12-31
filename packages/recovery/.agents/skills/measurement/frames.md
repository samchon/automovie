# Set observation frames

Observe registered geometry, section curves and chart controls in millimeters. Convert them once to meters at reconstruction.

Fit and save metaball fields and image lofts in meters.

Map every image transform back to the oriented original. Preserve anatomical left and right through mirroring.

- For a pinhole chart, use integer pixel centers. Subtract half a pixel from each axis only when converting edge coordinates, including those of the principal point.
- For an orthographic image chart, keep edge coordinates.
