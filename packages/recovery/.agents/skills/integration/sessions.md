# Reuse recovery data

Skip decoding and refinement exclusive to refused or unrequested work. Never prepare predictions just to read a model's layout.

Prepare reusable assets, coefficients, indexes and charts once per distinct input while retained in the caller's session, matching assets by source, name, byte length and digest and sharing concurrent loads of the same asset. Follow the [invalidation and edit rules](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

Release sessions and buffers even on [cancellation](../estimation/limits.md). Check that late loads cannot repopulate a closed session.
