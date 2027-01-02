# Evaluate face corrections

Split the validation faces before training. Use one half to choose corrections. Report errors on the other half and on boundary faces separately.

For each field, compare mean absolute errors in millimeters. Enable a correction only if it reduces error compared with both the uncorrected projection and the training-mean correction.

Return no correction when the predicted fraction of the chord lost in projection is negative, reaches one or exceeds the largest loss seen in training.

Count the uncorrected error whenever the model abstains.

Never use synthetic errors to claim accuracy on a photographed person.
