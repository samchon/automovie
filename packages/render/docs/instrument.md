# Instrument

Use Render's [capture request format](capture-requests.md) in both the viewer inspector and the capture host.

## Drawing

### One request, one picture

To repeat a drawn view, copy the serialized request from the inspector URL, CLI or component props. Keep the subject and inputs fixed. On a single-picture page, show the first view and pass and report the remaining count. Check the capture record for every planned combination.

Set the same explicit [`collisions` mode](capture-requests.md#drawn-content) when comparing the inspector and capture. Report unequal coverage separately.

### Selection by identity

Use scene paths joined with `/` to [select](../../../.agents/skills/visual-debugging/capture.md#subject), hide, label, color or frame objects and marks. Refuse empty matches.

For a sweep, expand each pattern into units. Plan each unit alone and with neighbors whose boxes lie within the margin. Draw a unit without neighbors only once.

### Marks

Have each owner supply [marks](../../../.agents/skills/visual-debugging/capture.md#passes) with paths, kinds, legend labels, colors, anomaly flags and followed objects. Use points, polylines, segments or arrows. Measure mesh edges, defects and trails. Flag failed bounds.

For every rig, mark staged bodies from compiled motion at the displayed second.

| Kind | Draw |
| --- | --- |
| `joint` | Place a point at each joint. |
| `bone` | Draw a line along each link. |
| `contact` | Mark each active relation with a point. Check apparent gaps against the physical query at that instant before judging contact. |
| `force` | Draw the force at each relation for that second alone. Scale the longest arrow to a quarter of the picture height. Give its magnitude in newtons in the legend. For an unknown force, flag the point and name the missing input. |

Use `--section` with `--layers` to cut drawn meshes by a plane at the captured second. Give each layer pattern its own line color. Flag intersections of different layers. Require no separate entry in `marks`. Refuse a layer that selects no drawn mesh. For undrawn surfaces, pass them to `AutoMovieRenderInspection.markSectionLayers` and return the marks.

Refuse unsupported mark kinds before drawing. Give each kind a distinct color and count. Use the flag color for flagged marks. Keep labels apart and report dropped labels.

To supply a decoded font for labels, legends and captions, set `labelFont` on the draw scene or film production. Bundle no font with Render. Without a supplied font, draw ASCII with the built-in dots and spell other characters as code points such as `[d55c]`. List missing characters in the capture plan. Expect left-to-right text without shaping or joined letters.

In the authoring inspector, play the mounted film and show its findings at the displayed sample. Take the film second from the placed packet. For a standalone take, pass its SDK result as `validation` to `AutoMovieRenderInspectionOverlay.createDiagnosticOverlay().render`. Supply `filmTime` for timed points and use `holdMotionWitnesses: true` to retain route and motion errors through playback.

Draw located errors in red and warnings in amber over all marks. Fill confirmed route and motion errors with translucent red. Show untimed world points on every picture.

### Views and passes

Choose the subject's delivery camera, a fixed eye and target, a subject view name or a named direction fitted to the drawing. Borrow the delivery lens for other views. For parallel delivery, retain the camera height in metres.

Use orthographic views for scale-true lengths. Use a fixed orthographic camera to specify scale and roll. Fit a named direction to all geometry, a selected part or flagged marks. Use `side` or `right` for the right profile.

Fit a named direction once across planned times. For a follow view, refit at every second and use trails to track travel.

Reuse each recorded camera's fixed request text in later [comparisons](../../../.agents/skills/visual-debugging/comparison.md#matched-cells).

Combine shade and marks in each pass. Use inspection controls to hide or section surfaces or draw marks through them. Set mark width in output pixels. At a [transition](capture-requests.md#passes), check which shots and cameras each pass used. Apply the [pass comparison rules](../../../.agents/skills/visual-debugging/capture.md#passes) to distinguish the delivery mix from single-shot pictures.

### Motion

Read stills in [time order](../../../.agents/skills/visual-debugging/capture.md#times). On trails, mark selected paths with one tick per sample and highlight the captured instant.

## Capture output

### Plan

Before drawing, assign stable names to cells in stage, selection, time, view and pass order. Merge [event and cut windows](capture-requests.md#times-and-views) with the sampled frames. Check planned indices against the [review cadence](../../../.agents/skills/visual-debugging/capture.md#times).

Report the cause of every refusal in the plan. Check for unavailable views, passes or mark kinds, invalid pass settings, unmatched sweeps, out-of-range times, ambiguous cues and duplicate cell names.

### Reader budget

Follow the [reader budget](../../../.agents/skills/visual-debugging/capture.md#stills-and-sheets) and [sheet limits](capture-requests.md#still-sheets-and-comparison). Count captions outside cells toward sheet size. Downsize sheets over either limit. Use area averaging or select the nearest pixel for exact values. Keep stills at or below source size.

### Record

Write stills, sheets and record in the capture or round folder. List files before writing and mark complete after the last write. Refuse folders with unlisted files. Choose a distinct round unless authorized to replace an interrupted capture. In a production git checkout, use `--resume` to reuse stills verified for the same plan and source.

Record revision, request, budget, layout, times and event windows. Record each cell's outcome in `success` and every failure's cause. For each drawn cell, record path, hash, backend, camera, topmost matches and counts per pattern, any requested build-up stage and hits under each requested pick. Check the contents and faults before accepting a successful cell. Leave missing, stale or substituted pictures unverified.

When a subject or film states `costLimits`, measure each picture on the renderer across all passes. Record every exceeded limit with the largest contributing objects. Identify unmeasurable costs. Block delivery on an exceeded limit only with `blocks: true`. On a custom page, use `AutoMovieRenderBudgetPreflight.measurePicture` and `recordAllocations` for the same measurements.

Decode camera text from a drawn cell with `AutoMovieRenderInspectionCamera.decodeRecorded`. Read `value` on success and `errors` on failure. Identify the invalid field and repair in each error. Never infer projection identity from successful decoding of descriptive settings.

### Comparison

[Match cells](../../../.agents/skills/visual-debugging/comparison.md#matched-cells) and compare same-backend pixels at the stated tolerance. Show the earlier still, later still and difference for each changed pair.

### Video files

Sample the video itself. Detect cuts at the `threshold` key's FFmpeg score. Extract cut and event windows by frame index. Label frame and second. Match source cells by second. Record cut scores or zero cuts.

## Left out by decision

- Judge coarse form by silhouette and structure. Exclude field shades and raking lights.
- Use time-ordered stills and trails. Omit ghost poses.
- Compare capture sheets outside the page.
- Judge sound by listening to the film. Keep captures silent.
- Supply skin weights, UVs and curvature as marks.

## Hosts

### The inspector page

Mount the viewer inspector with `AutoMovieViewerInspector.mountPage` over the same subject module as capture.

Keep one request across all panels. Encode it in the address and show the corresponding capture command. Match [collision coverage](#one-request-one-picture) before comparing findings. For an invalid address, open an empty request and show the refusal.

For modules without their own page, use the CLI's inspect mode. Serve the inspector from the production or package Vite dev server. Print its address and serve until Ctrl+C.

### The capture command

Run `automovie` in the production folder. Read the production or package in the working directory. Use the [request keys](capture-requests.md) to select a subject module or video and the browser backend.

Serve the production page from its own Vite dev server without a build. Prepare Human skins in a Node child process and draw in headless Chromium. Default to the GPU, draw with SwiftShader on request and record the backend. Sample video via FFmpeg from the production file or the path specified in the environment, using the file's clock and size.

Record the production commit and whether the working tree differs from it. Exit with failure for any missing cell. Print failures and causes, and list unmatched or changed pairs.
