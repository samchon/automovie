import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formatInspectorCommand } from "./formatInspectorCommand";
import { readInspectorAddress } from "./readInspectorAddress";

describe("formatInspectorCommand", (): void => {
  test("quotes capture arguments for POSIX invocation", (): void => {
    assert.deepEqual(formatInspectorCommand(readInspectorAddress("at=1")), {
      options: ["--at=1"],
      text: "automovie capture --at=1",
    });
    assert.equal(
      formatInspectorCommand(readInspectorAddress(`subject=${encodeURIComponent("a b's")}`)).text,
      "automovie capture '--subject=a b'\\''s'",
    );
  });

  test("quotes the executable and literal arguments for PowerShell", (): void => {
    assert.deepEqual(
      formatInspectorCommand(readInspectorAddress(`subject=${encodeURIComponent("editor's ‘$cut’")}`), {
        command: ["C:\\Program Files\\node.exe", "capture", "--module=C:\\Film Work\\O'Brien\\subjects.ts"],
        shell: "powershell",
      }),
      {
        options: ["--subject=editor's ‘$cut’"],
        text: "& 'C:\\Program Files\\node.exe' capture '--module=C:\\Film Work\\O''Brien\\subjects.ts' '--subject=editor''s ‘‘$cut’’'",
      },
    );
    assert.equal(
      formatInspectorCommand(readInspectorAddress("at=1"), { command: ["pnpm", "run", "capture"], shell: "powershell" }).text,
      "pnpm run capture --at=1",
    );
  });
});
