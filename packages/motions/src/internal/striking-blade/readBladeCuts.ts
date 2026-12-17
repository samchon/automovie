import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Let any action follow from an instant on, the weapon still in the hand. */
export function readBladeCuts(
  start: string | number,
): ReturnType<typeof defineHumanCuts> {
  return defineHumanCuts({
    rows: [
      { target: "any", window: { start, end: 1 }, blend: 0.15, keep: ["grip"] },
    ],
  });
}
