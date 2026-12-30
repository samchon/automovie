# Reuse recovery data

Skip decoding and refinement exclusive to refused or unrequested work. Never prepare predictions just to read a model's layout.

Prepare reusable assets, coefficients, indexes and charts once per distinct input while the caller's session retains them. Match assets by source, name, byte length and digest.

Check that concurrent reads of the same asset share the load. Require repeated reads of a retained asset to skip decoding.

Invalidate only results that depend on a changed input. Verify that a failed replacement leaves the previous result usable.

Release sessions and buffers even on [cancellation](../estimation/limits.md). Check that late loads cannot repopulate a closed session.
