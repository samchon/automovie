import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

/**
 * Find the programs that read the files and ask each for its version.
 *
 * `readers.json` names the programs, and the workflow installs what it names. The
 * name of the recipient in a report comes from the answer of the program itself.
 *
 * @throws An assertion if a program is missing or is of another version.
 */
export async function openReaders(): Promise<IReaders> {
  const readers: readonly IReader[] = JSON.parse(await readFile(path.join(__dirname, "readers.json"), "utf8"));
  const opened: ReadonlyMap<string, IOpened> = new Map(await Promise.all(
    readers.map(async (reader: IReader): Promise<[string, IOpened]> => [reader.name, await openReader(reader)]),
  ));
  const [blender, godot] = [opened.get("Blender"), opened.get("Godot")];
  assert.ok(blender && godot);
  return {
    blender: blender.executable,
    godot: godot.executable,
    recipient: [...opened.values()].map(({ title }: IOpened): string => title).join(" and "),
  };
}

/** The started programs. */
export interface IReaders {
  /** Path of the authoring program. */
  readonly blender: string;

  /** Path of the runtime engine. */
  readonly godot: string;

  /** Names and versions as the programs gave them. */
  readonly recipient: string;
}

interface IReader {
  readonly name: string;
  readonly version: string;
  readonly variable: string;
  readonly versionArguments: readonly string[];
}

interface IOpened {
  readonly executable: string;
  readonly title: string;
}

async function openReader({ name, version, variable, versionArguments }: IReader): Promise<IOpened> {
  const executable: string | undefined = process.env[variable];
  assert.ok(executable, `${variable} must name ${name} ${version}.`);
  const { stdout }: { stdout: string } = await promisify(execFile)(executable, [...versionArguments], {
    encoding: "utf8", timeout: 30000, killSignal: "SIGKILL",
  });
  const answer: string | undefined = /\d+(?:\.\w+)+/u.exec(stdout)?.[0];
  const parts: number = version.split(".").length;
  const started: string | undefined = answer?.split(".").slice(0, parts).join(".");
  assert.equal(started, version, `${name} answers ${stdout.trim()}`);
  return { executable, title: `${name} ${started}` };
}
