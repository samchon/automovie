# Capture requests

The inspector URL and the CLI accept the same capture request keys. In a command, write a key as `--<key>`. Quote values with spaces, wildcards or semicolon-separated views in PowerShell.

## Times and views

| Key | What it selects |
| --- | --- |
| `subject` | The film or other subject to draw |
| `at` | One or more exact seconds, separated by commas |
| `from`, `to` | The time range in seconds for even sampling or sampling by movement |
| `rate` | Even samples snapped to source frames, five per second by default |
| `movement` | Instead of `rate`, limit movement between frames to this fraction of the picture's height, 0.02 without a value. A still shot gets one frame every two seconds. |
| `events`, `window` | Consecutive source frames around each event: a time such as `0.1s`, half of it on each side, or a number of frames on each side; `0.25s` by default, three frames on each side at 24 frames per second |
| `cue`, `entry` | The exact id of a played source event with its native frames, and which play of it by the sequence entry from 0 when it plays more than once |
| `threshold` | Video cut score for FFmpeg scene detection, 10 by default |
| `views` | A semicolon-separated list of delivery, fixed or named cameras |
| `passes` | Several passes drawn with the same camera |

The default view is `film`. A fixed view uses `x,y,z:tx,ty,tz` for the eye and target, with optional `@ortho=<metres per pixel>`, `@up=x,y,z` or `@clip=<near>,<far>` in metres. A named view such as `front` fits the drawn geometry. `az30-el-15` fits it from any angle, in degrees from `+Z` toward `+X` and above the horizon, and `-roll90` after it turns the camera. Add `@ortho` for an orthographic view, `@focus=<pattern>` for a part or `@flagged` for marked findings. Add `@follow` to fit independently at each second. `scene/<name>` takes only the subject's own view of a name and `viewpoint/<name>` only the built-in one, for a name that both have; a subject's view named `film` is `scene/film`. A subject may also offer views of its own, such as a built set's `station/<building>/<space>/<station>` observation stations. Reuse a recorded cell's fixed camera text to repeat its framing.

`side@focus=crane@follow` fits the same right-profile camera as `right` to the selected object at each sampled second.

## Drawn content

| Key | What it selects |
| --- | --- |
| `parts`, `hide` | Objects and marks by path pattern |
| `shade`, `surface` | The [pass](#passes) to draw in, such as `clay` or `faces`, and whether to draw surfaces |
| A pass's name | The settings of that [pass](#passes), such as `depth=inverse:0.5,20` |
| `marks`, `sliver` | Marks by kind and optional `edge` overlay for triangle edges |
| `section` | A world-space section for inspection |
| `layers` | Path patterns that the `section` cuts into lines, one color for each pattern, with a flagged point where two of them cross |
| `xray`, `stroke` | Whether marks draw through surfaces, and their width in pixels |
| `label` | Names of matching objects and marks, with overlapping labels skipped |
| `color` | `pattern=rrggbb` overrides for matching objects and mark kinds |
| `trail`, `reach`, `ticks` | A path pattern, seconds on each side and samples per second |
| `sweep`, `margin` | Each matched unit alone and with neighbours within the margin in metres |
| `grid` | A metre grid on the floor rectangle `x0,z0,x1,z1`, with optional `@step=` and `@y=`, drawn as the `grid`, `grid/axis` and `grid/origin` mark kinds |
| `underlay` | A reference image the subject supplies, as `name:x0,z0,x1,z1` from its top-left to its bottom-right floor corner at the image's own aspect ratio, or as `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`, two image pixels with the floor points they show; either with optional `@y=` and `@opacity=` |
| `pick` | `u:v` points of the still, from its top-left corner, whose ordered surface hits the capture record lists, each with what is known of the object there: node, copy, bone, material and what the subject's `pickDescribers` tell |
| `collisions` | Which drawn parts are tested against each other: `none`, `required` layers of the subject, all at each drawn `frame`, or also the `motion` since the frame before. A capture tests by `frame`, the viewer and the frames of a delivered film by `required` |
| `stages` | Each stage of the subject's build-up, with absent parts hidden; `color` also shades parts by the stage they entered |

A subject that states `asComposed` refuses `parts`, `hide`, `surface=0`, `section`, `xray`, `sweep` and `stages`, and takes only `film` and its own views in `views`, without `@ortho`, `@focus` or `@follow`.

In a pattern, `*` matches within one name and `**` across names. `!<path>` selects only what sits exactly at that path, and `!<path>/**` also everything beneath it. Write a character of a name that the grammar uses, such as `,`, `=`, `@`, `:`, `;`, `!`, `*`, `%` or a space, as its percent code: `!stage/lamp%2C%20left` selects the object named `lamp, left`.

`--grid=-4,-3,6,5 --marks=grid,grid/** --label=grid` draws every metre from x = -4 to 6 and z = -3 to 5 on the floor, each line labelled by its coordinate. Neither the grid nor the underlay is ever part of a delivered frame.

`--underlay=plan@pin=120,880,0,0@pin=520,880,5,0` lays the image `plan` with its scale bar's ends, 400 pixels apart, on a 5 m span of the x axis, so the plan's scale is 0.0125 m per pixel. The legend names the resolved scale and turn. A corner rectangle that would stretch the image is refused.

`--section=y:0.88 --layers=horse/**,soft:blanket --views=top` shows in one plane how far a blanket stands off the body and where it passes through it. A cut through a gearbox or a wall is asked for in the same way.

## Passes

`shade` names the pass a picture is drawn in, and `passes` several of them.

| Pass | Picture | Settings in order |
| --- | --- | --- |
| `beauty` | The film's own picture | None |
| `depth` | Distance from the camera as grey, near bright | The range `relative` (the default), `linear` or `inverse`. For the last two, give the distances in metres drawn white and black. A zero or omitted far distance uses the camera's far plane. A zero or omitted near distance uses the near plane for `inverse` and 0 m for `linear`. |
| `mask` | One flat colour for each object | None |
| `normal` | The direction each surface faces | None |
| `position` | World x, y and z as red, green and blue, so a still surface keeps its colours while the camera moves | The metres after which the colours repeat, 1 by default |
| `outline` | White lines on black | The width in pixels, 2 by default; then, each `1` or `0`, the lines around objects, at steps in depth and along folds, all on by default; then the angle in degrees from which a fold has a line, 30 by default |
| `pose` | The skeletons of the scene | `bone-segments` (the default), or the name of the landmark set to draw of every body that has one, such as `coco18` of a person |
| `albedo` | Each surface in its material's base colour | None |
| `graphics` | Only the graphics on surfaces, over transparency | None |
| `clay` | Every surface in one grey under the scene's lights | None |
| `faces` | The front of every surface in one colour and its back in another | None |

A pass takes its settings under its own name: the first, then after a colon the others separated by commas. `depth=inverse:0.5,20` draws inverse distance from 0.5 m to 20 m, and `outline=1` a thinner line. Settings left out at the end keep their defaults.

`linear` and `inverse` keep the grey of a distance from picture to picture. `relative` stretches inverse distance to each frame's own nearest and farthest surface, as the depth annotators of control adapters normalize. A landmark set says which points a body has, where each lies on its links and sites, and what is drawn between them. A rig states its sets in `landmarks`. That of a person has `coco18`, the COCO-18 keypoints with 21-keypoint hands as DWPose draws them, and `coco-wholebody`, which adds the toe keypoints Wan2.2-Animate draws. A subject gives a set to a body without a rig, or one with points on a skin, by `AutoMovieRenderPass.pose`. A moving body without the set is left out and listed by path. `bone-segments`, the default, draws a white line per bone connection of any skeleton.

Inside a transition, `beauty`, `graphics` and `clay` mix the shots as the delivered film does. Every other pass shows the shot of the most weight alone, because the mean of two distances, directions or ids means nothing. So does a picture with a selection, marks, a trail, a colour, a label, an underlay or a cut, which are made on one shot. The inspector says when a picture shows one shot alone. The witnesses of findings are drawn over `beauty` and `clay`.

A subject may add passes of its own through `passes` of its draw scene. A request names one by its id and gives its settings the same way, as `shade=speed` with `speed=12`. That key is known only in a request that draws the pass. The inspector lists every pass of the subject with a control for each setting, and a capture refuses a pass the subject lacks and lists those it has.

## Still sheets and comparison

| Key | What it controls |
| --- | --- |
| `reader` | Who reads the sheets: `model` by default (1568 pixels on the longest edge, 1,176,000 in area), `model-high` for a vision model with high resolution (2576 and 3,588,000), or `screen` for a person at a display (3840 and 8,294,400) |
| `longest`, `smallest` | Another reader's longest edge and minimum cell edge; a named reader has 200 pixels as the minimum |
| `pixels` | Another reader's largest sheet area in pixels, at least `smallest` squared |
| `reduction` | Area or nearest-pixel reduction into cells |
| `round`, `compare` | The new named round and the earlier round to compare against |
| `tolerance` | Per-channel difference from 0 to 255 that counts as unchanged in a comparison |

## Command options

| Option | What it controls |
| --- | --- |
| `--module` | Subject module for `capture`, `inspect`, `render` or a picked `review` mark |
| `--props` | JSON file passed to the subject module |
| `--pick` | `u:v` points a `review` mark at `--at` asks the current source what lies under |
| `--file` | Encoded video for `capture` or file `review` |
| `--out` | Destination for capture, render or review records and media |
| `--backend` | `gpu` by default or `software` (SwiftShader on the CPU) for a drawn capture and render |
| `--timeout-ms` | The longest silence of the page in a drawn capture and render, 120000 ms by default. Each report of the page starts it again |
| `--port` | Inspector server port |
| `--background` | `scene` by default or `transparent` for a straight-alpha render without audio |
| `--url`, `--seconds` | Inspector URL and wall-clock duration for a playback recording |
| `--at`, `--from`, `--to` | A film second or a half-open time range in file review |
| `--mark` | A review receipt to reopen or bind to a new file position |
| `--note` | The reviewer's observation at the selected position |
| `--reviewer`, `--decision`, `--viewed` | The reviewer, decision and observation method for file review |
| `--resume` | Reuse an interrupted drawn capture's proven stills |
| `--world-root`, `--world` | Seal a drawn capture's root for a retained comparison, and name the frame it is measured in |
| `--retained`, `--record-sha256` | A complete capture's record and its SHA-256 |
| `--frames`, `--limit` | Retained native frames and the most one lookup returns |
| `--view`, `--pass` | The recorded view and pass of retained stills |
| `--projection-key`, `--video-sha256`, `--stream` | Which retained record |
| `--review-rate`, `--review-frames`, `--decisive` | A native review plan |
| `--checkpoint-dir` | Verified render frames |
| `--supersample` | Beauty samples per side for `capture --module` and `render`, 1 or 2, 2 by default |
| `--track` | Points that `render --passes` follows through the film |
| `--flow` | Forward optical flow of each output frame for `render --passes`, not with `--draft` |
| `--draft` | A bounded review clip from `render` |
| `--fps` | Source samples per second for `render --draft`, the subject's own rate by default |
| `--size` | Even pixel `<width>x<height>` for `render --draft`, the subject's own size by default |
| `--slow-motion` | Playback speed above zero and at most one for `render --draft` |
| `--overlay` | Diagnostic witness cubes for `render --draft` |

For capture, `--module` is required when no `--file` is supplied. Stills of a file keep the depth of its stream: 16 bits a sample when it has more than 8. A file in PQ or HLG gives each still as a view for a normal screen, captioned `SDR view`, and keeps the values as they are in `<still>.source.png`; the record names both and the curve. `review --file film.mp4 --at 2.5 --note <note> --pick 0.42:0.61 --module src/subjects.ts` draws one `film` cell of the subject at the marked frame into the mark's `pick/` folder and records the hits under each point with the cell's record and its SHA-256. The picks describe the production as it builds now, `current-source`, not proven to be the source of the delivered file. A rebind picks the earlier points again on the new file. The default output is `media/capture/<subject>/` for capture, `media/automovie/<subject>/videos/` for render and `media/automovie/review/` for playback review.

`capture --module <file> --resume` reuses the stills an interrupted capture of the same plan and source proved, draws the rest and prints how many it reused. It needs the production in a git checkout, which proves the source each still was drawn from.

`--world-root <role>=<path> --world <name>` seals a drawn capture's inputs so a later retained comparison can read the role's root at `path`; `trail` also selects it. The name stands for the coordinate frame of the set. Only takes that give the same name are compared, so give each set its own.

`capture --retained <record> --record-sha256 <hex> --frames <first>:<end> --subject <name>` opens a complete capture's recorded native stills instead of capturing. The end frame is excluded, and one lookup returns at most `--limit` frames, 1 to 256 and 32 by default. `--view` and `--pass` name the recorded view and pass, `film` or `file` and `beauty` by default. A drawn record also needs its exact `--projection-key`, and a decoded one its `--video-sha256` and `--stream` index. It prints one JSON line with each frame's file and SHA-256, and exits 1 when a frame cannot be verified.

`capture --review-rate <n>[/<d>] --review-frames <first>:<last>` prints the native review frames planned at that exact frame rate, both ends included. `--decisive <a>:<b>,...` lists intervals reviewed at every frame. Neither read mode opens a browser, a decoder or the capture folder.

`render --checkpoint-dir <folder>` retains the native draw data of every completed frame, guide passes included, so a retry reuses each saved frame after checking its digest and the identity of its inputs. The host computes that identity from every file of the production except packages and outputs, the browser, the machine and the SDK, and keeps changed inputs in a folder of their own. A damaged frame is drawn again and set aside as `<name>.damaged`. The render report lists the reused and retained frame indices and names each file that was drawn again.

With `render --passes`, guide passes other than `beauty` are drawn at each frame into `controls/` beside the video. A transparent render writes `film.mov` under `media/automovie/<subject>/transparent/` by default. It draws only the beauty pass.

`automovie --help` lists the commands, and `automovie <command> --help` lists the options of one.
