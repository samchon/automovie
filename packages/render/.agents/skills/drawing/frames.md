# Frames

Placing a second writes the compiler's sample to the scene, for playback, seeking, capture and encoding alike. Read only the rig and the sample, and never branch on an action, a kind of body or a body part. Only a guide pass whose output format names body parts, such as OpenPose, may read those names.

When a placed pose is wrong, correct the declaration or the compiler service that produced it. Never offset, smooth or solve a pose while placing it, and never substitute a frame grid of your own.

- Take the frame count and seconds from one published grid: encoded for captions, sequences and stills, edited production for drawn video with cuts, and presentation for takes and timeline controls. Only the last includes the exact end.
- Apply the expression before the pose, and take the contacts and strain of a skin from the geometry service over both.
- After writing bones or morph influences outside the pose writer, invalidate the pose of each affected skinned mesh.
- Place the drawn second again after sampling shutter times or trails.
- A seek replaces the placement in use, even while a pass of the earlier one is pending.
- Restore the rest vertices when a contact ends, and test a contact through separated, overlapping and separated poses.
- Upload only what changed. An unchanged repeat uploads nothing.

## Verify

- Require that reading a frame of a prepared motion runs no solve, search or integration. Only a live pose solves its contacts, when no kept result fits.
- Check a cut between output samples, and a duration that is not a whole number of frames on both sides of its last frame.
- An in-memory test never uploads, so call the attribute's `onUploadCallback` before checking a partial upload.
