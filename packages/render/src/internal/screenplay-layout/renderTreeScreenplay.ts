import type {
  IAutoMovieScript,
  IAutoMovieScriptNode,
} from "@automovie/interface";

import { screenplayDialogueLines } from "./screenplayDialogueLines";
import { screenplaySceneSlug } from "./screenplaySceneSlug";

/**
 * A script tree walked depth-first in declared child order: the intent header,
 * acts, scene slugs, bracketed group rationale, beats with direction,
 * dialogue and shot captions.
 */
export function renderTreeScreenplay(
  script: Pick<IAutoMovieScript, "beats">,
  tree: IAutoMovieScriptNode[],
): string {
  const beatNames: Map<string, string> = new Map(
    script.beats.map(
      (beat: IAutoMovieScript["beats"][number]): [string, string] => [
        beat.id,
        beat.name,
      ],
    ),
  );
  const children: Map<string | null, IAutoMovieScriptNode[]> = new Map();
  for (const node of tree) {
    const list: IAutoMovieScriptNode[] = children.get(node.parent) ?? [];
    list.push(node);
    children.set(node.parent, list);
  }

  const lines: string[] = [];
  function walk(node: IAutoMovieScriptNode): void {
    switch (node.kind) {
      case "intent":
        lines.push(
          `LOGLINE: ${node.payload.logline}`,
          `THEME: ${node.payload.theme}`,
        );
        break;
      case "act":
        lines.push("", `ACT, ${node.payload.purpose}`);
        break;
      case "scene": {
        const slug: string = screenplaySceneSlug(node.payload);
        lines.push("", slug);
        if (node.payload.description !== null)
          lines.push(node.payload.description);
        break;
      }
      case "group":
        lines.push("", `[${node.payload.rationale}]`);
        break;
      case "beat": {
        const name: string =
          beatNames.get(node.payload.beat) ?? node.payload.beat;
        lines.push("", `BEAT, ${name}`, node.payload.direction);
        for (const line of node.payload.dialogue)
          lines.push(...screenplayDialogueLines(line));
        if (node.payload.caption !== null)
          lines.push(`[Shot: ${node.payload.caption}]`);
        break;
      }
    }
    for (const child of children.get(node.id) ?? []) walk(child);
  }

  for (const root of children.get(null) ?? []) walk(root);
  return `${lines.join("\n")}\n`;
}
