import assert from "node:assert/strict";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { describe, test } from "vitest";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { offerShellCommand } from "./offerShellCommand";

describe("offerShellCommand", (): void => {
  /** What one shell writes for a program and its options. */
  function write(
    shell: AutoMovieViewerInspector.CommandShell,
    command: readonly [string, ...string[]],
    options: readonly string[],
  ): AutoMovieViewerInspector.ICommandText {
    return offerShellCommand(command, shell)[0]!.format(options);
  }

  test("offers every shell, the wanted one first and the others in their order", (): void => {
    const ids = (first?: AutoMovieViewerInspector.CommandShell): string[] =>
      offerShellCommand(["automovie"], first).map(({ id }: { id: string }): string => id);
    assert.deepEqual(ids(), ["posix", "fish", "powershell", "cmd"]);
    assert.deepEqual(ids("powershell"), ["powershell", "posix", "fish", "cmd"]);
    assert.throws(
      (): string[] => ids("tcsh" as AutoMovieViewerInspector.CommandShell),
      /"tcsh"; known are posix, fish, powershell, cmd/,
    );
  });

  test("leaves plain words alone and quotes the others by each shell's rule", (): void => {
    const cases: readonly (readonly [string, string, string, string, string])[] = [
      ["--at=1.5", "--at=1.5", "--at=1.5", "--at=1.5", "--at=1.5"],
      ["--hide=a,b", "--hide=a,b", "--hide=a,b", "'--hide=a,b'", '^"--hide=a,b^"'],
      ["it's", "'it'\\''s'", "'it\\'s'", "'it''s'", "^\"it's^\""],
      ["\u2018x\u2019", "'\u2018x\u2019'", "'\u2018x\u2019'", "'\u2018\u2018x\u2019\u2019'", '^"\u2018x\u2019^"'],
      ["piston & rod", "'piston & rod'", "'piston & rod'", "'piston & rod'", '^"piston ^& rod^"'],
      ["100%", "100%", "'100%'", "'100%'", '^"100^%^"'],
      ['x\\"y', "'x\\\"y'", "'x\\\\\"y'", "'x\\\"y'", '^"x\\\\\\^"y^"'],
      ["a b\\", "'a b\\'", "'a b\\\\'", "'a b\\'", '^"a b\\\\^"'],
      ["", "''", "''", "''", '^"^"'],
    ];
    for (const [argument, posix, fish, powershell, cmd] of cases) {
      assert.equal(write("posix", ["run"], [argument]).text, `run ${posix}`);
      assert.equal(write("fish", ["run"], [argument]).text, `run ${fish}`);
      assert.equal(write("powershell", ["run"], [argument]).text, `run ${powershell}`);
      assert.equal(write("cmd", ["run"], [argument]).text, `run ${cmd}`);
    }
  });

  test("runs a program whose path has a space", (): void => {
    const program: [string] = ["C:\\Program Files\\node.exe"];
    assert.equal(write("powershell", program, []).text, "& 'C:\\Program Files\\node.exe'");
    assert.equal(write("cmd", program, []).text, '"C:\\Program Files\\node.exe"');
    assert.equal(write("posix", program, []).text, "'C:\\Program Files\\node.exe'");
  });

  test("says what a shell may read wrongly and refuses what it cannot pass", (): void => {
    assert.match(String(write("powershell", ["run"], ['x"y']).note), /before 7\.3/);
    assert.match(String(write("cmd", ["run"], ['x"y']).note), /batch file/);
    assert.equal(write("powershell", ["run"], ["x y"]).note, null);
    const broken: AutoMovieViewerInspector.ICommandText = write("cmd", ["run"], ["--hide=a\nb"]);
    assert.equal(broken.text, null);
    assert.match(String(broken.note), /line break in "--hide=a\\nb"/);
    assert.equal(write("posix", ["run"], ["a\nb"]).text, "run 'a\nb'");
  });

  /** Run a text in a shell and wait for it. */
  type Runner = (text: string) => SpawnSyncReturns<string>;
  const runners: readonly (readonly [string, AutoMovieViewerInspector.CommandShell, Runner])[] = [
    ["sh", "posix", (text: string): SpawnSyncReturns<string> => spawnSync("sh", ["-c", text], { encoding: "utf8" })],
    ["fish", "fish", (text: string): SpawnSyncReturns<string> => spawnSync("fish", ["-c", text], { encoding: "utf8" })],
    [
      "pwsh",
      "powershell",
      (text: string): SpawnSyncReturns<string> =>
        spawnSync("pwsh", ["-NoProfile", "-NonInteractive", "-Command", text], { encoding: "utf8" }),
    ],
    [
      "cmd.exe",
      "cmd",
      (text: string): SpawnSyncReturns<string> =>
        spawnSync("cmd.exe", ["/d", "/s", "/c", `"${text}"`], { encoding: "utf8", windowsVerbatimArguments: true }),
    ],
  ];
  const values: readonly string[] = ["a b", "it's", "piston & rod", "100%", 'x"y', "\\", "$HOME", "!hero", "(a|b)<c>^", "%PATH%"];
  const print: string = "process.stdout.write(JSON.stringify(process.argv.slice(1)))";
  for (const [name, shell, run] of runners) {
    const probe: SpawnSyncReturns<string> = run("exit 0");
    // A shell the machine does not have is reported as skipped.
    test.skipIf(probe.error !== undefined || probe.status !== 0)(`${name} passes each argument on as it is`, (): void => {
      const { text }: AutoMovieViewerInspector.ICommandText = write(shell, [process.execPath, "-e", print, "--"], values);
      assert.ok(text !== null);
      const result: SpawnSyncReturns<string> = run(text);
      assert.equal(result.stderr, "");
      assert.deepEqual(JSON.parse(result.stdout), values);
    });
  }
});
