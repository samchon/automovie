# Preserve attachments across time

## Coupling

Use a shared local frame for the held feature and moving anchor. At any requested time compose the anchor transform with the stored offset. Constrain only the declared moving role.

## Initial state

Start from the authored pose or supplied continuation. Preserve the asset's rest shape.

## Steps

Blend toward the target position and orientation at the cue. Keep the offset through the hold except on declared free axes. At a handover express the outgoing world pose in the incoming anchor's frame at the same instant. Begin the departure there and match the intended rates.

## Resume

Carry the anchor, offset, curve phase, sided pose and rates across cuts. Preserve independent seeks without advancing from a prior frame. Report missing or conflicting continuation data and retain usable channels.
