import type { IAutoMovieInspectionColorAssignment } from "@automovie/interface";

import { list } from "./list";
import { unescapeInspectionText } from "./unescapeInspectionText";

/**
 * The `pattern=rrggbb` pairs of a comma-separated text.
 */
export function colors(
  text: string | null | undefined,
): IAutoMovieInspectionColorAssignment[] {
  return list(text).map((item: string): IAutoMovieInspectionColorAssignment => {
    const pair: RegExpExecArray | null = /^(.+)=([0-9a-fA-F]{6})$/u.exec(item);
    if (pair === null)
      throw new Error(`Inspection color "${item}" is not pattern=rrggbb`);
    const pattern: string = pair[1]!.trim();
    unescapeInspectionText(pattern);
    return { pattern, color: Number.parseInt(pair[2]!, 16) };
  });
}
