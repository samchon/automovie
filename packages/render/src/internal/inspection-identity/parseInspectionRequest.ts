import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { INSPECTION_TEXTS } from "./INSPECTION_TEXTS";

/**
 * Read an inspection request from named text values, the form both a page
 * address and a command line supply.
 *
 * `read` returns the text of a key, or null or undefined when the key is
 * absent. A key that is present without a value reads as the empty string,
 * which turns a switch on. `AutoMovieRenderInspectionKeys` lists every key
 * read, and `formatInspectionRequest` writes a request back as these values.
 *
 * | Key             | Text                                                                                                                                                                                                                                                                                    | Absent             |
 * | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
 * | `parts`, `hide` | Path patterns separated by commas                                                                                                                                                                                                                                                       | No pattern         |
 * | `shade`         | `beauty`, `depth`, `mask`, `normal`, `outline`, `pose`, `albedo`, `graphics`, `clay` or `faces`                                                                                                                                                                                                     | `beauty`           |
 * | `depth`         | `linear`, `relative`, or a range in metres as `linear:near,far` or `inverse:near,far`, the normalization of the `depth` shade                                                                                                                                                                                                                          | `linear`           |
 * | `pose`          | `coco18`, `coco-wholebody` or `bone-segments`, what the `pose` shade draws                                                                                                                                                                                                              | `coco18`           |
 * | `surface`       | A switch                                                                                                                                                                                                                                                                                | On                 |
 * | `marks`         | Kind patterns separated by commas, such as `curve/section,defect`                                                                                                                                                                                                                       | No mark            |
 * | `sliver`        | A positive aspect limit                                                                                                                                                                                                                                                                 | No sliver measured |
 * | `section`       | `x:0.2` cuts away everything beyond x = 0.2 m, `-x:0.2` everything before it, likewise `y` and `z`; or `px,py,pz:nx,ny,nz`, a point in metres and the direction cut away                                                                                                                | No cut             |
 * | `xray`          | A switch                                                                                                                                                                                                                                                                                | Off                |
 * | `stroke`        | A positive width in output pixels                                                                                                                                                                                                                                                       | 3                  |
 * | `label`         | Path patterns separated by commas                                                                                                                                                                                                                                                       | No label           |
 * | `color`         | `pattern=rrggbb` pairs separated by commas, such as `hero/arm=ff8800,curve/section=00ff00`                                                                                                                                                                                              | No colour          |
 * | `trail`         | Path patterns of the objects whose travel is drawn, separated by commas                                                                                                                                                                                                                 | No trail           |
 * | `reach`         | Seconds a trail samples before and after the drawn second, positive                                                                                                                                                                                                                     | 1                  |
 * | `ticks`         | Trail samples per second, positive                                                                                                                                                                                                                                                      | 5                  |
 * | `grid`          | `x0,z0,x1,z1`, a floor rectangle in metres, with optional `@step=` a positive spacing (1) and `@y=` the floor height (0); at most 1,000 steps along each axis                                                                                                                           | No grid            |
 * | `underlay`      | `name:x0,z0,x1,z1`, a supplied reference image from its top-left to its bottom-right floor corner, or `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`, two image pixels from its top-left corner with the floor points they show; either with optional `@y=` (0) and `@opacity=` in (0, 1] (0.5) | No underlay        |
 * | `pick`          | `u:v` points separated by commas, fractions of the picture from its top-left corner in [0, 1]                                                                                                                                                                                           | No point           |
 *
 * A switch is on for the empty string, `1` or `true` and off for `0` or
 * `false`. Any other text, an unknown shade or a number out of range throws
 * an `Error` that names the key, the text and what is accepted. In a pattern a
 * comma of a name is written `%2C`, and every percent code is one character
 * that neither separates nor matches more than itself. Mark kinds are not
 * checked here, because their producers own them; `applyInspection` refuses a
 * kind pattern that matches no kind it is given.
 *
 * ```ts
 * const request = parseInspectionRequest((key) =>
 *   url.searchParams.get(key),
 * );
 * ```
 */
export function parseInspectionRequest(
  read: (key: string) => string | null | undefined,
): IAutoMovieInspectionRequest {
  const request: Partial<IAutoMovieInspectionRequest> = {};
  function assign<Key extends keyof IAutoMovieInspectionRequest>(
    key: Key,
  ): void {
    request[key] = INSPECTION_TEXTS[key].read(read(key));
  }
  for (const key of Object.keys(INSPECTION_TEXTS))
    assign(key as keyof IAutoMovieInspectionRequest);
  return request as IAutoMovieInspectionRequest;
}
