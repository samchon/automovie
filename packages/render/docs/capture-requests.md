# Capture requests

Use the same keys in the inspector URL and `capture --module`. For other commands, use only the keys for that mode. Write CLI keys as `--<key>`. In PowerShell, quote values containing spaces, wildcards or semicolon-separated views.

## Times and views

| Key | Instruction |
| --- | --- |
| `subject` | Select the film or other subject to draw. |
| `at` | List exact seconds separated by commas. Omit `from`, `to`, `rate` and `movement`. Allow between-frame times and the exact end for drawn subjects. Require native frame times for files. |
| `from`, `to` | Set a sampling interval in seconds with `0 <= from < to <= duration`. Default to the whole subject. |
| `rate` | Sample evenly from `from` to just before `to`, five times per second by default. Snap each sample to the nearest available source frame, even if its timestamp falls outside the interval. |
| `movement` | Replace `rate` with travel as a fraction of picture height, 0.02 without a value. Keep the frame nearest `from` and the last frame before `to` when later. Target a two-second gap for a still shot. For a file, fall back to ten samples per second and warn. |
| `events`, `window` | Add consecutive native frames around each event second and detected file cut. Give a frame count per side or a duration, default `0.25s`. Round half the duration down to whole frames per side, three at 24 fps. |
| `cue`, `entry` | Select a played source event by ID and, for repeated plays, zero-based sequence entry. Capture its exact pose and native window. Omit `at`, `from`, `to`, `rate`, `movement` and `events`. |
| `threshold` | Set the FFmpeg cut score for video scene detection, default 10. |
| `views` | Separate delivery, fixed or named cameras with semicolons. |
| `passes` | Separate distinct [pass IDs](#passes) with commas. Use the same camera for each. |

Include the nearest available frame and both endpoints in each event or cut window. Allow windows to extend outside the sampling interval. Clip only at source boundaries, merge duplicate frames and record clipped windows.

- Default to `film`. For a fixed eye and target, use `x,y,z:tx,ty,tz`. Specify orthographic scale with `@ortho=<metres per pixel>`, up with `@up=x,y,z` and clipping in metres with `@clip=<near>,<far>`. Reuse the recorded fixed camera text to repeat a framing.
- Fit a named direction such as `front` to drawn geometry. Use `az30-el-15` for an azimuth of 30 degrees from `+Z` toward `+X` and an elevation of −15 degrees from the horizon. Append `-roll90` for a 90-degree roll.
- Add `@ortho` for orthographic projection, `@focus=<pattern>` for a part or `@flagged` for marked findings. Add `@follow` to refit at every sample. Use `side@focus=crane@follow` to follow the crane in right profile.
- Resolve name collisions with `scene/<name>` for the subject's view and `viewpoint/<name>` for the built-in view. Request a subject's own film view as `scene/film`. Select observation stations on sets that offer them with `station/<building>/<space>/<station>`.

## Drawn content

| Key | Instruction |
| --- | --- |
| `parts`, `hide` | Select or hide objects and marks by path pattern. |
| `shade`, `surface` | Choose a [pass](#passes) and whether to draw surfaces. |
| Pass ID | Set the selected pass's options under its name. |
| `marks`, `sliver` | Select marks by kind and add the optional `edge` overlay for triangle edges. |
| `section` | Specify a section in world space. |
| `layers` | Draw section lines for each path pattern. Give each pattern its own color and flag intersections between layers. |
| `xray`, `stroke` | Set whether to draw marks through surfaces and their width in pixels. |
| `label` | Label matching objects and marks by name. Skip overlapping labels. |
| `color` | Override matching objects and mark kinds with `pattern=rrggbb`. |
| `trail`, `reach`, `ticks` | Give a path pattern, seconds on each side and samples per second. |
| `sweep`, `margin` | Draw each matched unit alone and with neighbors within the margin in metres. |
| `grid` | Set the floor rectangle `x0,z0,x1,z1` in metres. Add `@step=` or `@y=` to change spacing or height. Select the `grid`, `grid/axis` and `grid/origin` mark kinds. |
| `underlay` | Place a subject-supplied image by its top-left and bottom-right floor corners with `name:x0,z0,x1,z1`, or map two pixels to floor points with `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`. Allow `@y=` and `@opacity=` on either form. |
| `pick` | Give `u:v` points from the still's top-left corner. Read ordered surface hits from the record, including available node, copy, bone, material and subject `pickDescribers` details. |
| `collisions` | Choose `none` to skip checks, `required` for subject layers, `frame` for all drawn parts at each frame or `motion` to include motion since the preceding frame. Default to `frame` in capture and `required` in the viewer and delivered film. |
| `stages` | Draw each build-up stage with absent parts hidden. Use `color` to shade parts by their entry stage. |

Use `*` within one name and `**` across names. Select an exact path with `!<path>` or include its descendants with `!<path>/**`. Percent-encode reserved characters in names, including `,`, `=`, `@`, `:`, `;`, `!`, `*`, `%` and spaces. Select `lamp, left` on the stage with `!stage/lamp%2C%20left`.

Keep grids and underlays out of delivered frames. Use `--grid=-4,-3,6,5 --marks='grid,grid/**' --label=grid` for a labelled metre grid. For a scale bar spanning 400 pixels and 5 metres, use `--underlay=plan@pin=120,880,0,0@pin=520,880,5,0`. Check the resolved scale of 0.0125 m per pixel and rotation in the legend. Reject rectangles that stretch the image.

Use `--section=y:0.88 --layers='horse/**,soft:blanket' --views=top` to inspect separation and crossings in a horizontal section.

## Passes

| Mode | Pass selection |
| --- | --- |
| Inspector and `capture --module` | Give either `shade` for one pass or `passes` for a list. Default to `beauty`. |
| `capture --file` | Decode existing pixels. Keep the default film view and beauty pass. Omit inspection options, sweeps and played cues. |
| `render --draft` | Give one view and one `--shade`, defaulting to `clay`. Omit `--passes` and `--pick`. |
| `render` without `--draft` | Keep the film's `beauty` pass. List only distinct additional guides in `--passes`. Allow only `--pose` as a pass setting and require the `pose` pass for it. |

| Built-in pass | Use | Settings in order |
| --- | --- | --- |
| `beauty` | Draw the film's own picture. | None |
| `depth` | Draw camera distance in grey, near bright. | Choose `relative` by default, `linear` or `inverse`. For the last two, give the white and black distances in metres. For zero or omitted far, use the far plane. For zero or omitted near, use the near plane for `inverse` or 0 m for `linear`. |
| `mask` | Give each object one flat color. | None |
| `normal` | Show surface directions. | None |
| `position` | Map world x, y and z to red, green and blue independently of the camera. | Give the repeat distance in metres, default 1. |
| `outline` | Draw white lines on black. | Set width in pixels, default 2. Give `1` or `0` for object boundaries, depth steps and folds, all on by default. Set the fold threshold in degrees, default 30. |
| `pose` | Draw skeletons or landmarks. | Use `bone-segments` by default or name a landmark set. |
| `albedo` | Show each material's base color. | None |
| `graphics` | Show only surface graphics over transparency. | None |
| `clay` | Draw all surfaces in one grey under the scene's lights. | None |
| `faces` | Distinguish front and back faces with two colors. | None |

Write the first setting under the pass ID and separate further settings with a colon followed by a comma-separated list. Use `depth=inverse:0.5,20` for inverse distance from 0.5 m to 20 m or `outline=1` for a one-pixel line. Omit trailing settings to keep their defaults.

Use `linear` or `inverse` to keep the grey for each distance fixed across pictures. Use `relative` to normalize inverse distance between each frame's nearest and farthest surfaces.

For `bone-segments`, draw a white line per bone connection on any rig. Define landmark sets in the rig's `landmarks` with points on links and sites and the connections to draw. For human figures, choose `coco18` for COCO-18 points with 21-keypoint hands or `coco-wholebody` to include toe points. Supply sets for unrigged bodies or skin points through `AutoMovieRenderPass.pose`. Draw the requested set on every body that declares it. Omit moving bodies without the set and list their paths.

During transitions, mix shots for `beauty`, `graphics` and `clay` when the subject can place them and inspection leaves the picture unchanged. For other built-in passes or pictures with selections, marks, trails, color overrides, labels, underlays or sections, show only the highest-weight shot. If the other shot cannot be placed, report the omission and show the live shot. Indicate single-shot pictures in the inspector. Overlay findings on `beauty` and `clay`.

Register subject passes in the draw scene's `passes`. Select by ID and supply settings only when drawing that pass, as in `shade=speed` with `speed=12`. List all subject passes and setting controls in the inspector. Refuse unavailable passes in capture and list the available ones.

## Still sheets and comparison

| Key | Instruction |
| --- | --- |
| `reader` | Choose a longest edge and area in pixels. Use `model` by default (1568 and 1,176,000), `model-high` for high-resolution models (2576 and 3,588,000) or `screen` for human viewing (3840 and 8,294,400). |
| `longest`, `smallest` | Set a custom longest edge and minimum cell edge. Use a 200-pixel minimum for named readers. |
| `pixels` | Set a custom maximum sheet area of at least `smallest` squared. |
| `reduction` | Choose area or nearest-pixel reduction into cells. |
| `round`, `compare` | Name the new round and the earlier round to compare against. |
| `tolerance` | Set the per-channel difference counted as unchanged from 0 to 255. |

## Command options

| Option | Instruction |
| --- | --- |
| `--module` | Select a subject module for `capture`, `inspect`, `render` or a picked `review` mark. |
| `--props` | Pass a JSON file to the subject module. |
| `--pick` | Query current-source hits at `u:v` points for a review mark at `--at`. |
| `--file` | Select an encoded video for `capture` or `review`. |
| `--out` | Set the output destination for capture, render or review. |
| `--backend` | Use `gpu` by default or `software` for SwiftShader on the CPU in drawn capture and render. |
| `--timeout-ms` | Limit page silence in drawn capture and render to 120000 ms by default. Restart the timer on each page report. |
| `--port` | Set the inspector server port. |
| `--background` | Use `scene` by default or `transparent` for straight alpha without audio. |
| `--delivery` | For a full render, select `film`, `layer` or a named `automovie.deliveries` entry. Omit `--background`. |
| `--url`, `--seconds` | Give the inspector URL and wall-clock duration for a playback recording. |
| `--at`, `--from`, `--to` | Specify a film second or half-open range for file review. |
| `--mark` | Reopen a review receipt or bind it to a new file position. |
| `--note` | Record the reviewer's observation at the selected position. |
| `--reviewer`, `--decision`, `--viewed` | Record the reviewer, decision and observation method for file review. |
| `--resume` | Reuse an interrupted drawn capture's proven stills. |
| `--world-root`, `--world` | Seal a drawn capture's root for retained comparison and name its coordinate frame. |
| `--retained`, `--record-sha256` | Identify a complete capture's record and SHA-256. |
| `--frames`, `--limit` | Select native frames and cap the number returned per lookup. |
| `--view`, `--pass` | Select the recorded view and pass. |
| `--projection-key`, `--video-sha256`, `--stream` | Identify the retained projection or video stream. |
| `--review-rate`, `--review-frames`, `--decisive` | Plan native frame review. |
| `--checkpoint-dir` | Retain verified render frames. |
| `--supersample` | Use 1 or 2 beauty samples per side for `capture --module` and `render`, default 2. |
| `--track` | Specify points to follow through the film with `render --passes`. |
| `--flow` | Request forward optical flow for each output frame with `render --passes`. Omit with `--draft`. |
| `--draft` | Render a bounded review clip. |
| `--fps` | Set draft source samples per second, defaulting to the subject's rate. |
| `--size` | Set even draft pixel dimensions as `<width>x<height>`, defaulting to the subject's size. |
| `--slow-motion` | Set draft playback speed above zero and at most one. |
| `--overlay` | Show diagnostic witness cubes in the draft. |

Choose exactly one capture mode with `--module`, `--file`, `--retained` or `--review-rate`. Unless overridden, read capture output in `media/capture/<subject>/`, render output in `media/automovie/<subject>/videos/` and playback review in `media/automovie/review/`.

For file stills, use 8 bits per sample for 8-bit streams and 16 for deeper streams. For PQ or HLG, provide an `SDR view`, preserve source values in `<still>.source.png` and record both outputs and the curve.

Use `review --file film.mp4 --at 2.5 --note <note> --pick 0.42:0.61 --module src/subjects.ts` to draw one `film` cell at the marked frame into the mark's `pick/` folder. Record hits under each point with the cell's record and SHA-256. Treat picks as `current-source` only. Never infer from them which source produced the delivered file. On rebind, pick the earlier points again on the new file.

Run `capture --module <file> --resume` in a production git checkout. Reuse only proven stills from the same plan and source, draw the rest and print the reuse count.

Use `--world-root <role>=<path> --world <name>` to seal the inputs for later comparison. Read the role's root at `path`. To trace that root, select it with `trail`. Give each set's coordinate frame a distinct name. Compare only takes with the same frame name.

Use `capture --retained <record> --record-sha256 <hex> --frames <first>:<end> --subject <name>` to read native stills from a complete capture. Include the first frame and exclude the end. Return the whole range unless a positive integer `--limit` caps the count. In the JSON line, give each verified file and SHA-256. Set `next` to the first omitted frame or `null` at the end. Exit with status 1 for an unverifiable frame.

Specify the recorded `--view` and `--pass`, defaulting to `film` or `file` and `beauty`. Require the exact `--projection-key` for drawn records and `--video-sha256` and `--stream` index for decoded records.

Use `capture --review-rate <n>[/<d>] --review-frames <first>:<last>` to print a native frame plan at that exact rate. Include both endpoints of the review range and each `--decisive <a>:<b>,...` interval. Keep decisive intervals inside the review range. Include every decisive frame. Elsewhere use the longest whole-frame stride within 0.1 seconds, or every frame at slower rates. Never infer frame availability or completed review from a plan.

Use `render --checkpoint-dir <folder>` to retain native draw data for each completed frame, including guide passes. On retry, verify each saved frame's digest and input identity before reuse. Include the browser, machine, SDK and every production file outside packages and outputs in the identity. Use a separate folder for changed inputs. Set damaged frames aside as `<name>.damaged` and redraw them. Report reused and retained frame indices and name every redrawn file.

With `render --passes`, write requested guides for every frame to `controls/` beside the video. For a transparent render, write the beauty layer as `film.mov` under `media/automovie/<subject>/transparent/` by default. Preserve coverage in the separate guides' alpha channels.

Use `automovie --help` to list commands and `automovie <command> --help` to list options.
