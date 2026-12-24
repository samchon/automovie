import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { INSPECTION_TEXTS } from "./INSPECTION_TEXTS";
import { readRequestSettings } from "./readRequestSettings";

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
 * | `shade`         | The id of a pass the subject has, as `AutoMovieRenderPass.describe` lists them                                                                                                                                                                                                          | `beauty`           |
 * | A pass's id     | The settings of that pass: the first, then after a colon the others separated by commas, in the order of its description, such as `depth=inverse:0.5,20`                                                                                                                                | The defaults       |
 * | `surface`       | A switch                                                                                                                                                                                                                                                                                | On                 |
 * | `marks`         | Kind patterns separated by commas, such as `curve/section,defect`                                                                                                                                                                                                                       | No mark            |
 * | `sliver`        | A positive aspect limit                                                                                                                                                                                                                                                                 | No sliver measured |
 * | `section`       | `x:0.2` cuts away everything beyond x = 0.2 m, `-x:0.2` everything before it, likewise `y` and `z`; or `px,py,pz:nx,ny,nz`, a point in metres and the direction cut away                                                                                                                | No cut             |
 * | `layers`        | Path patterns separated by commas, each a layer that `section` cuts into lines                                                                                                                                                                                                          | No layer           |
 * | `xray`          | A switch                                                                                                                                                                                                                                                                                | Off                |
 * | `stroke`        | A positive width in output pixels                                                                                                                                                                                                                                                       | 3                  |
 * | `label`         | Path patterns separated by commas                                                                                                                                                                                                                                                       | No label           |
 * | `color`         | `pattern=rrggbb` pairs separated by commas, such as `hero/arm=ff8800,curve/section=00ff00`                                                                                                                                                                                              | No colour          |
 * | `trail`         | Path patterns of the objects whose travel is drawn, separated by commas                                                                                                                                                                                                                 | No trail           |
 * | `reach`         | Seconds a trail samples before and after the drawn second, positive                                                                                                                                                                                                                     | 1                  |
 * | `ticks`         | Trail samples per second, positive                                                                                                                                                                                                                                                      | 5                  |
 * | `grid`          | `x0,z0,x1,z1`, a floor rectangle in metres, with optional `@step=` a positive spacing (1) and `@y=` the floor height (0)                                                                                                                           | No grid            |
 * | `underlay`      | `name:x0,z0,x1,z1`, a supplied reference image from its top-left to its bottom-right floor corner, or `name@pin=u0,v0,x0,z0@pin=u1,v1,x1,z1`, two image pixels from its top-left corner with the floor points they show; either with optional `@y=` (0) and `@opacity=` in (0, 1] (0.5) | No underlay        |
 * | `pick`          | `u:v` points separated by commas, fractions of the picture from its top-left corner in [0, 1]                                                                                                                                                                                           | No point           |
 * | `collisions`    | `none`, `required`, `frame` or `motion`: which drawn parts are tested against each other | By the host |
 *
 * A switch is on for the empty string, `1` or `true` and off for `0` or
 * `false`. Any other text or a number out of range throws an `Error` that
 * names the key, the text and what is accepted. The settings of a built-in pass
 * are checked here and written in their shortest form. Whether the subject has
 * the asked pass, and whether a pass of its own takes its settings, is checked
 * where the subject is known; the key of such a pass is read only when `shade`
 * or `passes` names it. In a pattern a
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
 *
 * @param read The text of a key.
 * @param passes Passes drawn besides the `shade`, whose settings are read too.
 */
export function parseInspectionRequest(
  read: (key: string) => string | null | undefined,
  passes: readonly string[] = [],
): IAutoMovieInspectionRequest {
  const request: Partial<Omit<IAutoMovieInspectionRequest, "settings">> = {};
  function assign<Key extends keyof typeof INSPECTION_TEXTS>(key: Key): void {
    request[key] = INSPECTION_TEXTS[key].read(read(key));
  }
  for (const key of Object.keys(INSPECTION_TEXTS))
    assign(key as keyof typeof INSPECTION_TEXTS);
  const plain: Omit<IAutoMovieInspectionRequest, "settings"> =
    request as Omit<IAutoMovieInspectionRequest, "settings">;
  return {
    ...plain,
    settings: readRequestSettings(read, [plain.shade, ...passes]),
  };
}
