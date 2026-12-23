import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { CAPTURE_PLAN_KEYS } from "../capture-host/CAPTURE_PLAN_KEYS";
import { RENDER_PASSES } from "../render-passes/RENDER_PASSES";
import { awaitsSubjectSettings } from "../render-passes/awaitsSubjectSettings";
import { isBuiltInPass } from "../render-passes/isBuiltInPass";
import { readPassSettings } from "../render-passes/readPassSettings";
import { writePassSettings } from "../render-passes/writePassSettings";

/**
 * Read the settings of the passes from a request, each under its pass's id.
 *
 * A built-in pass's settings are checked and written in their shortest form,
 * and defaults are left out. `asked` names the passes the request draws: what
 * is no built-in one is the subject's, whose text is kept as it stands until
 * the subject is known. So is the text of a built-in pass with a value that
 * only a subject can have added.
 *
 * @throws When a built-in pass does not take its settings, or an asked pass has
 *   the name of a request key, which would then hold its settings.
 */
export function readRequestSettings(
  read: (key: string) => string | null | undefined,
  asked: readonly string[],
): Record<string, string> {
  const settings: Record<string, string> = {};
  for (const pass of RENDER_PASSES) {
    if (pass.parameters.length === 0) continue;
    const text: string | null | undefined = read(pass.id);
    if (text === undefined || text === null) continue;
    if (awaitsSubjectSettings(pass, text)) {
      settings[pass.id] = text;
      continue;
    }
    const values: IAutoMovieInspectionPass.IValues = readPassSettings(
      pass,
      text,
    );
    pass.admit?.(values);
    const written: string | null = writePassSettings(pass, values);
    if (written !== null) settings[pass.id] = written;
  }
  for (const id of asked) {
    if (isBuiltInPass(id)) continue;
    if (CAPTURE_PLAN_KEYS.includes(id))
      throw new Error(`The pass "${id}" has the name of a request key`);
    const text: string | null | undefined = read(id);
    if (text !== undefined && text !== null) settings[id] = text;
  }
  return settings;
}
