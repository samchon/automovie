import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { readCommandOffers } from "./readCommandOffers";

describe("readCommandOffers", (): void => {
  /** What the page shows for one option: each offer's name with the text that it copies. */
  function show(
    command: Parameters<typeof readCommandOffers>[0],
  ): (string | null)[][] {
    return readCommandOffers(command).map(
      ({ label, format }: AutoMovieViewerInspector.ICaptureCommandOffer): (string | null)[] => {
        const { text, note }: AutoMovieViewerInspector.ICommandText = format(["--name=a b"]);
        return [label, text, note];
      },
    );
  }

  test("writes a plain command with its options for every shell", (): void => {
    assert.deepEqual(show(["pnpm", "run", "capture"]), [
      ["POSIX (sh, bash, zsh)", "pnpm run capture '--name=a b'", null],
      ["fish", "pnpm run capture '--name=a b'", null],
      ["PowerShell", "pnpm run capture '--name=a b'", null],
      ["Command Prompt (cmd)", 'pnpm run capture ^"--name=a b^"', null],
    ]);
  });

  test("shows a host's own offers alone, and nothing without a command", (): void => {
    assert.deepEqual(
      show([{
        id: "nu",
        label: "Nushell",
        format: ([option]: readonly string[]): AutoMovieViewerInspector.ICommandText => ({
          text: `^automovie r#'${option}'#`, note: "Needs Nushell 0.98.",
        }),
      }]),
      [["Nushell", "^automovie r#'--name=a b'#", "Needs Nushell 0.98."]],
    );
    assert.deepEqual([show(undefined), show([])], [[], []]);
  });
});
