import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import type { IInspectionText } from "./IInspectionText";
import { INSPECTION_TEXTS } from "./INSPECTION_TEXTS";
import { writeRequestSettings } from "./writeRequestSettings";

/**
 * Write an inspection request as the named text values
 * `parseInspectionRequest` reads, so a request made in one host repeats in
 * another as an address or a command line.
 *
 * Keys come in the order of `AutoMovieRenderInspectionKeys`, and a key whose
 * value is the parser's absent value is left out, so the request that asks
 * for nothing is the empty list. Lists are joined by commas, colours written
 * `pattern=rrggbb`, switches are written `1` or `0`, numbers in JavaScript's
 * shortest form that reads back to the same number, and a cut always in its
 * general `px,py,pz:nx,ny,nz` form. A bare comma inside a pattern is written
 * as its percent code, which matches it. The settings of the passes follow the
 * `shade`, each under its pass's id; those of a pass the subject adds are
 * written only when the pass is drawn. For every request the parser returns,
 * parsing the written values gives an equal request.
 *
 * ```ts
 * const address = new URLSearchParams(formatInspectionRequest(request));
 * ```
 *
 * @param request The request to write.
 * @param passes Passes drawn besides the `shade`, whose settings are written
 *   too.
 */
export function formatInspectionRequest(
  request: IAutoMovieInspectionRequest,
  passes: readonly string[] = [],
): [key: string, value: string][] {
  const values: [key: string, value: string][] = [];
  function append<Key extends keyof typeof INSPECTION_TEXTS>(key: Key): void {
    const form: IInspectionText<IAutoMovieInspectionRequest[Key]> =
      INSPECTION_TEXTS[key];
    const text: string | null = form.write(request[key]);
    if (text !== null && text !== form.write(form.read(undefined)))
      values.push([key, text]);
    if (key === "shade")
      values.push(
        ...writeRequestSettings(request.settings, [request.shade, ...passes]),
      );
  }
  for (const key of Object.keys(INSPECTION_TEXTS))
    append(key as keyof typeof INSPECTION_TEXTS);
  return values;
}
