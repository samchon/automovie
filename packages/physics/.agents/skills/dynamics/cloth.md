# Calibrate and settle cloth

## Fabric

Use the [sheet solver](../mission/solvers.md) with one set of measured coefficients for all pieces of the same fabric.

- Take rest lengths, angles and areas from the flat panel to preserve preload.
- Measure strain over whole faces. An edge check can miss a face failure.
- Keep fabric thickness separate from added collision clearance.
- Distinguish the fabric's extension limit from the delivery threshold.

## Layers

- Weld stitched corners that move together. Keep coincident unjoined layers separate.
- Count mass once per layer.
- Settle layers from the inside out, using each settled layer to guide the next.
- Check self-contact only where declared.

## Contact forces

Report force and support from contacts in the delivered state. Leave pressure unverified unless both calibrated material response and contact forces are available.
