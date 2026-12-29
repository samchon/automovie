# Validate a fit

Check each claim independently of the cost that produced the fit. Convergence proves only that the solver stopped.

Never tune a seed, weight or threshold to one photo or object. Correct the camera or shape model or identify the missing evidence. Check the change on independent observations.

1. Reserve validation views or corners before the first fit. Use each board capture only once, either for fitting or for validation.
2. Score held-out observations without refitting the lens. On a validation board, fit only the pose from its anchors and score only the unused corners.
3. Keep every held-out error and report errors beyond tolerance alongside the result.

Limit validation claims to the measured region and capture mode. Without held-out evidence, return `null` for validation error, never zero.
