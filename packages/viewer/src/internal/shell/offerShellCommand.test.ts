import assert from "node:assert/strict";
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

  /**
   * The words that each shell passes on, read by the published quoting rules for
   * the text that needs no expansion. Anything a shell would expand, redirect or
   * end the command at throws.
   */
  const readers: readonly (readonly [AutoMovieViewerInspector.CommandShell, (text: string) => string[]])[] = [
    ["posix", readPosix],
    ["fish", readFish],
    ["powershell", readPowerShell],
    ["cmd", (text: string): string[] => readRuntime(readCmd(text))],
  ];
  const values: readonly string[] = ["a b", "it's", "piston & rod", "100%", 'x"y', "\\", "$HOME", "!hero", "(a|b)<c>^", "%PATH%"];
  test.each(readers)("%s passes each argument on as it is", (shell, read): void => {
    const { text }: AutoMovieViewerInspector.ICommandText = write(shell, ["run"], [...values, ...values.map((value: string): string => `${value}\\"${value}\\`)]);
    assert.deepEqual(read(text!), ["run", ...values, ...values.map((value: string): string => `${value}\\"${value}\\`)]);
  });
});

/** POSIX.1-2017, Shell Command Language, 2.2: single quotes hold everything, `\` holds the next character. */
function readPosix(text: string): string[] {
  return readWords(text, /'([^']*)'|\\([^\n])|([^\s|&;<>()$`\\"'*?[#~{}!]+)/uy);
}

/** fish, "The fish language", Quotes: in single quotes `\'` and `\\` are the only escapes. */
function readFish(text: string): string[] {
  return readWords(
    text,
    /'((?:[^'\\]|\\[\s\S])*)'|\\([^\n])|([^\s|&;<>()$\\"'*?[#~{}%]+)/uy,
    (quoted: string): string => quoted.replace(/\\([\\'])/gu, "$1"),
  );
}

/** PowerShell, about_Quoting_Rules: in single quotes two quote marks stand for one, of any form. */
function readPowerShell(text: string): string[] {
  return readWords(
    text,
    /['\u2018-\u201b]((?:[^'\u2018-\u201b]|['\u2018-\u201b]{2})*)['\u2018-\u201b]|`([^\n])|([^\s|&;<>()$`"'\u2018-\u201b,@#{}]+)/uy,
    (quoted: string): string => quoted.replace(/(['\u2018-\u201b])['\u2018-\u201b]/gu, "$1"),
  );
}

/** Read words whose parts match one of a quoted text, an escaped character and plain text. */
function readWords(
  text: string,
  part: RegExp,
  unquote: (quoted: string) => string = (quoted: string): string => quoted,
): string[] {
  const words: string[] = [];
  let word: string | null = null;
  for (let at: number = 0; at < text.length; ) {
    if (text[at] === " ") {
      if (word !== null) words.push(word);
      word = null;
      ++at;
      continue;
    }
    part.lastIndex = at;
    const found: RegExpExecArray | null = part.exec(text);
    if (found === null) throw new Error(`The shell gives ${JSON.stringify(text.slice(at))} a meaning.`);
    word = (word ?? "") + (found[1] === undefined ? found[2] ?? found[3]! : unquote(found[1]));
    at = part.lastIndex;
  }
  return word === null ? words : [...words, word];
}

/** What `cmd.exe` hands to a program: outside of quotes `^` holds the next character. */
function readCmd(text: string): string {
  let line: string = "";
  for (let at: number = 0; at < text.length; ++at) {
    if (text[at] === "^") line += text[++at];
    else if (/[!"%&()<>|]/u.test(text[at]!))
      throw new Error(`cmd.exe gives ${JSON.stringify(text.slice(at))} a meaning.`);
    else line += text[at];
  }
  return line;
}

/**
 * Microsoft C++, "Parsing C command-line arguments": 2n backslashes before a
 * quote are n and end the quoted part, 2n + 1 are n and a quote, and others stay.
 */
function readRuntime(line: string): string[] {
  const words: string[] = [];
  let word: string | null = null;
  let quoted: boolean = false;
  for (let at: number = 0; at < line.length; ++at) {
    if (line[at] === " " && !quoted) {
      if (word !== null) words.push(word);
      word = null;
      continue;
    }
    let slashes: number = 0;
    while (line[at] === "\\") {
      ++slashes;
      ++at;
    }
    word ??= "";
    if (line[at] === '"') {
      word += "\\".repeat(slashes >> 1);
      if (slashes % 2 === 1) word += '"';
      else quoted = !quoted;
    } else {
      word += "\\".repeat(slashes);
      if (at < line.length) {
        if (slashes > 0) --at;
        else word += line[at];
      }
    }
  }
  if (quoted) throw new Error("The last quoted part has no end.");
  return word === null ? words : [...words, word];
}
