# Inspection and faults

Define views, passes, marks and request keys in Render for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest` for inspection and `AutoMovieRenderCapture.parsePlanRequest` for the full plan consistent with the [instrument reference](../../../docs/instrument.md) and [request keys reference](../../../docs/capture-requests.md).

Bound inspection work by deterministic comparison counts, never wall-clock time, and report unchecked pairs.

## One request, one picture

To repeat a drawn view, copy the serialized request from the inspector URL, CLI or component props. Keep the subject and inputs fixed. On a single-picture page, show the first view and pass and report the remaining count. Check the capture record for every planned combination.

Set the same explicit `collisions` mode when comparing the inspector and capture. Report unequal coverage separately.

## Plan and record

Before drawing, assign stable names to cells in stage, selection, time, view and pass order. Merge event and cut windows with the sampled frames. Check planned indices against the [review cadence](../../../../../.agents/skills/visual-debugging/capture.md#times).

Report the cause of every refusal in the plan. Check for unavailable views, passes or mark kinds, invalid pass settings, unmatched sweeps, out-of-range times, ambiguous cues and duplicate cell names.

Write stills, sheets and record in the capture or round folder. List files before writing and mark complete after the last write. Refuse folders with unlisted files. Choose a distinct round unless authorized to replace an interrupted capture. In a production git checkout, use `--resume` to reuse stills verified for the same plan and source.

Record revision, request, budget, layout, times and event windows. Record each cell's outcome in `success` and every failure's cause. For each drawn cell, record path, hash, backend, camera, topmost matches and counts per pattern, any requested build-up stage and hits under each requested pick. Check the contents and faults before accepting a successful cell. Leave missing, stale or substituted pictures unverified.

When a subject or film states `costLimits`, measure each picture on the renderer across all passes. Record every exceeded limit with the largest contributing objects. Identify unmeasurable costs. Block delivery on an exceeded limit only with `blocks: true`. On a custom page, use `AutoMovieRenderBudgetPreflight.measurePicture` and `recordAllocations` for the same measurements.

Decode camera text from a drawn cell with `AutoMovieRenderInspectionCamera.decodeRecorded`. Read `value` on success and `errors` on failure. Identify the invalid field and repair in each error. Never infer projection identity from successful decoding of descriptive settings.

## Drawing faults

Enforce the applicable [age and coverage safeguards](../../../../../.agents/skills/visual-debugging/capture.md#human-subjects) before drawing a view or fallback. Omit a view when its safeguards cannot be established.

Before drawing capture cells, validate the plan and enforce the capture folder rules, refusing folders with unlisted files even without name collisions. See the [instrument reference](../../../docs/instrument.md) for request details.

For an admitted request that cannot be drawn exactly, return the closest safe picture with a drawing fault. Report omissions, defaults and stale images. Leave the requested cell unverified. Never use a substitute to judge the requested view.

Stop when the request is invalid, the required rendering backend is unavailable or an input is damaged.
