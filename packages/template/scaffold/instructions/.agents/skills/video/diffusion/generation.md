# Generation

After meeting generation prerequisites, submit each [request](requests.md) through the adopted provider's connector, CLI or API. Inspect and choose its takes.

## Requests

### First path

If the chosen path is unproven for a required cue, try a representative request within the authorized budget. Use the planned inputs. Compare the decoded take with the intended cue, identity and action. For native sound, inspect the picture and audio together under [listening](../../audio/listening.md#listening-and-acceptance).

Fix a failure in the source, input or model choice before repeating it across requests. Reuse the take if it passes adoption checks.

### Submission

Before submission, check the [request record](requests.md#record) and [prompt](prompts.md#pre-submission-check). Fill a cue gap at its source or choose an input the model can use. Record the exact input bytes and source revision under [media records](../../production/media-records.md). Check the existing job before retrying. Respect cost and quality limits and retain downloaded originals separately.

Check the provider's content policy, including refusal billing and account limits. If the endpoint refuses a request, choose a permitted input, depiction or endpoint that preserves the cue within the recorded scope. Refer reserved decisions or scope changes to the user.

## Takes

### Inspection and choice

<!-- @reference [fal's clay-render case study](https://blog.fal.ai/from-clay-3d-render-to-a-real-action-short-a-3d-to-ai-pipeline-with-total-control/) describes correcting the framing in the source camera. -->

Compare takes within the recorded limit. Stop a batch when a shared input or setting causes the same failure. If the model supports drafts, check the promoted take before adopting it.

Compare takes with matched hint frames for contacts, outcomes, identity, placement, camera and motion. Before adoption, decode and inspect the intended interval under [capture timing](../../visual-debugging/capture.md#times). Watch the take continuously. Obtain any missing [listening](../../audio/listening.md#listening-and-acceptance) or playback observation from the designated reviewer.

Repair a take by its cause:

| Flaw | Repair |
| --- | --- |
| Lost action, identity or causality | Fix source, request or selection |
| A local flaw in an otherwise right take | Repair it under [partial repair](finishing.md#partial-repair) |
| Repeated loss of framing | Compare the hint with the request and take |
| Drifting motion or camera | Try a supported control or a shorter request |

If the hint loses the intended framing, repair its [camera](../../motion/cameras-and-lights.md). If the take drifts, revise the input or interval. Adjust adherence only where the endpoint offers a relevant setting.

### Placement in time

<!-- @reference The [FFmpeg filter guide](https://ffmpeg.org/ffmpeg-filters.html) covers trim, setpts and fps. -->

Place takes by decoded timestamps and time base. Keep trims, retimes and rebases distinct. Check that aligned picture and sound keep the required material.

If an extension returns its input joined to new footage, place only the new footage. Measure every edit. Recheck new takes, trims and speed changes against their neighbors.

Choose in and out frames from the take's consecutive frames. Record them within the available range in its [record](../../production/media-records.md#records).

## Handoff

[Finish](finishing.md) the takes and recheck altered intervals and joins. Hand timing, source relationships and limits to assembly.
