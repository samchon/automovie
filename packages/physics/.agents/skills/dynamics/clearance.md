# Prove clearance over time

Prepare collision hierarchies and broadphase frontiers once per request for the required bodies.

## Exclude a pair

Bound both surfaces' motion and deformation over the [whole interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval). Round bounds outward to cover binary64 error.

Skip a contact test only when the bound excludes contact. For a clearance request, prove the requested gap within its tolerance. Two separated surfaces can still be too close.

Run narrowphase, winding or containment tests only when the bound cannot decide. Check for cloth wholly inside a closed obstacle even when the surfaces never cross.

Reuse a proof only for the same moving surfaces, a covered interval and a gap it proves. Excluding contact gives no exact distance.

## Report the result

Report each collision's pair, time and witnesses.

Mark a pair as untested when its distance or motion bound is unavailable. If the search exhausts its budget without proving clearance or finding a breach, report the unresolved intervals as undecided.

Never drop an active contact or relax a requested tolerance to clear a failure.
