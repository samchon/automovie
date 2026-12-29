# Fit camera or shape parameters

Keep the subject root in its own frame and give each view one rigid transform.

Without a metric anchor, use the initial view pair's baseline as the unit. Report all remaining gauge freedoms, including changes of frame or scale that the observations cannot distinguish.

Treat each unverified intrinsic as a nuisance column, even in a trial that holds it fixed. Share a camera block only across views with evidence of common calibration.

Record the reason for each rejected corner and view. Once refinement starts, never remove an observation to improve a trial.

Require full undamped rank before each camera trial. Damping can hide a singular camera mode.

Compare costs only under the same robust loss.

Keep the poses that meet the pixel tolerance in `pose` and `alternatives` until an independent site or another view resolves the ambiguity. Check for competing poses on distant planar targets.
