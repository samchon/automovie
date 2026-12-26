# Instrument

The inspector in `viewer` and the capture host in `host` drive this package's core with the same request text. This page states what the instrument draws, plans, records and omits; the [capture request reference](capture-requests.md) documents the request keys.

## Drawing

### One request, one picture

The inspector URL, CLI and component props use the same text request parsed by `render`. Copy its serialized request to reproduce a view in another host.

### Selection by identity

Use scene paths joined with `/` to [select](../../../.agents/skills/visual-debugging/capture.md#subject), hide, label, color or frame objects and marks. An empty match is refused.

A sweep expands a pattern into units and plans each unit alone and with the neighbors whose boxes lie within a stated margin; a unit with no neighbor is drawn once.

### Marks

Owners supply [marks](../../../.agents/skills/visual-debugging/capture.md#passes) as paths, kinds, legend labels, colors, points, polylines, segments or arrows, anomaly flags and followed objects.

The instrument measures mesh edges, defects and trails. Flag failed bounds.

A film marks the bodies of a staged play from its compiled motion, in the same way for every rig. `joint` draws a point at each joint, `bone` a line along each link, `contact` a point at each relation that holds at that second and `force` an arrow for the force that passes there, computed for that second alone. The longest arrow of the picture is a quarter of it high, and the legend tells its newtons. Where the force cannot be told, a flagged point names what is missing. A limb drawn away from its contact point has missed it.

`--section` with `--layers` cuts any drawn meshes by any plane at the captured second, such as clothes over a body, a wall with its insulation or a motor. Each path pattern of `layers` is one layer with a line color of its own, and a flagged point stands where the lines of two layers cross. The marks need no entry in `marks`. A layer that selects no drawn mesh is refused. A subject can pass surfaces that it does not draw to `AutoMovieRenderInspection.markSectionLayers` and return the marks.

Refuse unsupported mark kinds before drawing. Give each kind a distinct color and count. Flagged marks use the flag color. Keep labels apart and report dropped labels.

`labelFont` of a draw scene or a film production names the decoded font that its labels, legends and captions are stamped in. No font is shipped. Without one, a built-in set of dots draws ASCII and any other letter is spelled as its code points, such as `[d55c]`. The capture plan names each letter that the font lacks. Letters stand from left to right and are not joined, so Arabic and other joined writing is not shaped.

The authoring inspector plays the mounted film and shows its findings at the displayed film sample. A host reviewing a standalone take can pass its SDK result as `validation` to `AutoMovieRenderInspectionOverlay.createDiagnosticOverlay().render`. Located errors draw in red and warnings in amber, over every mark. Confirmed route and motion errors have translucent red fills. A placed packet supplies the displayed film second. A standalone take can pass `filmTime` for timed points and use `holdMotionWitnesses: true` to keep route and motion errors visible through playback. Untimed world points appear on every picture.

### Views and passes

A view is one of three things:

- the subject's delivery camera, of any kind;
  - Every other view borrows its lens, so a parallel delivery camera gives parallel views at its own height in metres.
- a fixed camera given by its point and target
  - An orthographic camera may specify scale and roll.
- a subject's own view name or a named direction fitted to the drawing

A named direction may be orthographic for scale-true lengths, and may frame only a selected part or only the flagged marks. `side` is another name for the `right` profile.

A named direction uses one camera fitted across the planned times. A follow view fits each time separately. Use trails to track travel in follow views.

A draw scene that states `asComposed` is drawn only through its delivery camera and its own `views`, and whole. The capture plan, the preview, the draw page and the inspector refuse every other view, and `parts`, `hide`, `surface=0`, `section`, `xray`, `sweep` and `stages`, before a picture is drawn. The inspector has no free camera for it. Passes, marks and labels stay as they are.

Reuse each recorded camera's fixed request text in later [comparisons](../../../.agents/skills/visual-debugging/comparison.md#matched-cells).

A pass combines shade and marks. It can hide or section surfaces or draw marks through them. Set mark width in output pixels. Keep the same camera across passes of a view.

### Motion

Read stills in [time order](../../../.agents/skills/visual-debugging/capture.md#times). Trails mark selected paths with a tick per sample and highlight the captured instant.

## Capture output

### Plan

Plan cells before drawing, ordered by selection, time, view and pass, with stable names. Use five samples a second snapped to source frames by default, or exact times. Include all frames in each event window, three before and after by default.

The plan refuses, naming the cause:

- a view the subject does not offer;
- a view or a selection that recomposes a subject drawn only as composed;
- a mark kind the subject does not supply;
- a sweep that matches nothing;
- a time outside the subject;
- two cells that would take one name.

### Reader budget

Follow the [reader budget](../../../.agents/skills/visual-debugging/capture.md#stills-and-sheets). The [sheet keys](capture-requests.md#still-sheets-and-comparison) set its defaults; the reader downsizes a sheet over either limit. Captions count toward sheet size outside the cell. Downsample by averaging or nearest pixel for exact values. Keep stills at or below source size.

### Record

Write stills, sheets and record in the capture or round folder. List files before writing and mark complete after the last write. Refuse folders with unlisted files. Replace an interrupted capture on rerun, unless `--resume` asks to reuse the stills it proved for the same plan and source; resuming needs the production in a git checkout.

Record revision, request, budget, layout, times and event windows. Record each cell's outcome by `success`. Per drawn cell, record path, hash, backend, camera, topmost matches and counts for each pattern, the build-up stage it draws when the plan draws stages, and what lies under each requested pick. Record each failed cell with its cause.

A subject or film that states `costLimits` has every picture measured from the renderer itself, over all its passes. The record lists each cost over its limit with the objects that took most of it, and a cost that could not be measured as such. A limit stops a delivery only with `blocks: true`. `AutoMovieRenderBudgetPreflight.measurePicture` and `recordAllocations` give the same numbers to a page of your own.

`AutoMovieRenderInspectionCamera.decodeRecorded` reads the camera text from a drawn cell. Read `value` on success and `errors` on failure. Each error identifies the invalid input field and the repair. A camera with descriptive settings and no projection identity can still decode.

### Comparison

Match cells under [comparison](../../../.agents/skills/visual-debugging/comparison.md#matched-cells). Compare same-backend pixels at the stated tolerance. Show the earlier still, later still and difference for each changed pair.

### Video files

Sample the video itself. Detect cuts at the `threshold` key's FFmpeg score. Extract cut and event windows by frame index. Label frame and second. Match source cells by second. Record cut scores or zero cuts.

## Left out by decision

| Capability | Reason |
| --- | --- |
| Field shades and raking lights | Coarse form by silhouette and structure |
| Ghost poses | Use time-ordered stills and trails |
| In-page comparison | The capture writes sheets for still inspection |
| Sound | The instrument draws pictures; a film's sound is judged by listening |

Supply skin weights, UVs and curvature as marks.

## Hosts

### The inspector page

Mount the viewer inspector with `AutoMovieViewerInspector.mountPage` over the same subject module as capture.

The page's state is one request: every panel edits it, the address carries it, and the page shows the capture command that repeats the picture. An address the grammar refuses opens the request that asks for nothing and shows the refusal.

Use the CLI's inspect mode for modules without their own page. It serves the inspector page from the Vite dev server of the production or package, prints its address and serves until Ctrl+C stops it.

### The capture command

Run `automovie` in the production folder. Use the [request keys](capture-requests.md) and select the subject module or video and the browser backend. The command reads the production or package in its working directory.

Serve the production's page from its own Vite dev server without a build, prepare Human skins in a Node child process, and draw in headless Chromium. Default to the GPU, draw with SwiftShader on request, and record the backend. Sample video via FFmpeg from the production's file or the environment-named path, using its clock and size.

Record the production commit and whether the working tree differs from it. Exit with failure for any missing cell. Print failures and causes, and list unmatched or changed pairs.
