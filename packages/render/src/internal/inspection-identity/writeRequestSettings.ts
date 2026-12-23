import { RENDER_PASSES } from "../render-passes/RENDER_PASSES";
import { awaitsSubjectSettings } from "../render-passes/awaitsSubjectSettings";
import { isBuiltInPass } from "../render-passes/isBuiltInPass";
import { readPassSettings } from "../render-passes/readPassSettings";
import { writePassSettings } from "../render-passes/writePassSettings";

/**
 * Write the settings of the passes as a request's values: the built-in ones in
 * their order without defaults, then those of the subject's passes that are
 * among `asked`. The key of a subject's pass has a meaning only in a request
 * that draws the pass, so its settings leave the request with it.
 */
export function writeRequestSettings(
  settings: Readonly<Record<string, string>>,
  asked: readonly string[],
): [key: string, value: string][] {
  const values: [key: string, value: string][] = [];
  for (const pass of RENDER_PASSES) {
    const text: string | undefined = settings[pass.id];
    if (text === undefined) continue;
    const written: string | null = awaitsSubjectSettings(pass, text)
      ? text
      : writePassSettings(pass, readPassSettings(pass, text));
    if (written !== null) values.push([pass.id, written]);
  }
  for (const id of new Set<string>(asked)) {
    const text: string | undefined = settings[id];
    if (text !== undefined && !isBuiltInPass(id)) values.push([id, text]);
  }
  return values;
}
