import { list } from "./list";
import { unescapeInspectionText } from "./unescapeInspectionText";

/** The patterns of a comma-separated text, each with readable percent codes. */
export function patterns(text: string | null | undefined): string[] {
  const items: string[] = list(text);
  for (const item of items) unescapeInspectionText(item);
  return items;
}
