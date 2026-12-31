# Test playback

Inject time into each clock.

- Seek past both ends and check the resulting second and playback state for the [transport](transport.md) and [inspector playhead](placement.md#inspector-playhead).
- Verify that a superseded start leaves the current transport unchanged whether it succeeds or fails.
- Check [failure recovery](lifecycle.md#failure-recovery) after a failed placement.
- Queue several seeks during [frame placement](placement.md) and verify that only the newest queued second follows.
- Release the mount during placement and verify that the pending frame never draws.
- [Bound pending draws](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) per seek and rate change.

Compare the state after reverting an edit with a fresh mount.

Verify [complete cleanup](lifecycle.md#release) even when a release step throws.
