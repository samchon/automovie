# Manage drawing resources

Give each buffer, program, probe, layout, listener and shader patch one owner. Prepare once per dependency change and upload only changed ranges.

Read prepared template views in place. Never copy or dispose of a shared view as a reader. Doing so forces other readers to upload again. Detach an instance's mutable buffers on its first write.

Release or restore resources and temporary payloads exactly once on completion, interruption or failure.

[Check resource counts and uploads](work.md) across changes and interruptions.
