import { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type {
  IAutoMovieCaptureFolderOpenProps,
  IAutoMovieCaptureRecord,
} from "@automovie/interface";

import { CAPTURE_RECORD_FILE } from "./CAPTURE_RECORD_FILE";
import { CAPTURE_ROUNDS_FOLDER } from "./CAPTURE_ROUNDS_FOLDER";
import type { ICaptureFolder } from "./ICaptureFolder";
import { readCaptureRecordFile } from "./readCaptureRecordFile";

/**
 * Open the folder of a capture: confirm the compared round, refuse a folder
 * holding files the previous capture did not write, and delete the previous
 * capture's files, or with `resume` keep them for the first claim to sort.
 *
 * A capture without a round writes into its root; one with a round writes into
 * `<root>/rounds/<round>`. It rejects, before deleting anything: an empty root;
 * a round compared against itself; a compared round whose record is missing,
 * unreadable or unfinished; output that shares the compared round's real
 * folder, or a round name that resolves to another round; a previous record
 * that is unreadable; and a folder entry no record owns, naming every such
 * entry.
 */
export async function openCaptureFolder(
  props: IAutoMovieCaptureFolderOpenProps,
): Promise<ICaptureFolder> {
  const { storage } = props;
  const root: string = props.root.replace(/\/+$/u, "");
  if (root === "") throw new Error("A capture root cannot be empty");
  const directory: string =
    props.round === null
      ? root
      : `${root}/${CAPTURE_ROUNDS_FOLDER}/${props.round}`;

  const reference: string | null =
    props.compare === null
      ? null
      : `${root}/${CAPTURE_ROUNDS_FOLDER}/${props.compare}`;
  if (directory === reference)
    throw new Error(
      `Capture round "${props.round}" cannot be compared against itself`,
    );

  // 1. The compared round, before anything changes.
  let earlier: IAutoMovieCaptureRecord.IComparison | null = null;
  if (reference !== null) {
    earlier = AutoMovieGeometryCaptureRecord.comparison(
      await readCaptureRecordFile(
        storage,
        `${reference}/${CAPTURE_RECORD_FILE}`,
      ).catch((): null => null),
    );
    if (earlier === null)
      throw new Error(
        `No finished round "${props.compare}" at ${reference}: its ${CAPTURE_RECORD_FILE} is missing, unreadable or still running`,
      );
  }

  // 2. The folder holds only what its previous record owns.
  await storage.mkdir(directory, { recursive: true });
  if (
    storage.realpath !== undefined &&
    (props.round !== null || reference !== null)
  ) {
    const actual: string = await storage.realpath(directory);
    if (reference !== null && actual === (await storage.realpath(reference)))
      throw new Error(
        `Capture output and compared round "${props.compare}" share the same folder: ${actual}`,
      );
    const name: string = actual.split(/[\\/]/u).at(-1)!;
    if (props.round !== null && name !== props.round)
      throw new Error(
        `Capture round "${props.round}" refers to existing round "${name}" at ${actual}`,
      );
  }
  const entries: string[] = await storage.readdir(directory);
  let previous: readonly string[] = [];
  if (entries.includes(CAPTURE_RECORD_FILE)) {
    const recordPath: string = `${directory}/${CAPTURE_RECORD_FILE}`;
    const files: readonly string[] | null =
      AutoMovieGeometryCaptureRecord.ownedFiles(
        await readCaptureRecordFile(storage, recordPath),
      );
    if (files === null)
      throw new Error(`${recordPath} is not a capture record`);
    previous = files;
  }
  const owned: Set<string> = new Set([CAPTURE_RECORD_FILE, ...previous]);
  if (props.round === null) owned.add(CAPTURE_ROUNDS_FOLDER);
  const foreign: string[] = entries.filter(
    (entry: string): boolean => !owned.has(entry),
  );
  if (foreign.length !== 0)
    throw new Error(
      `Capture folder ${directory} holds files no capture wrote, so it is left alone: ${foreign.join(", ")}`,
    );

  // 3. Delete the previous capture's files; its record stays until the next claim replaces it.
  const files: string[] = previous.filter(
    (file: string): boolean =>
      file !== CAPTURE_RECORD_FILE &&
      !(props.round === null && file === CAPTURE_ROUNDS_FOLDER),
  );
  if (props.resume !== true)
    for (const file of files)
      await storage.rm(`${directory}/${file}`, { force: true });
  return {
    storage,
    directory,
    round: props.round,
    compare: props.compare,
    reference,
    earlier,
    claimed: new Set(),
    written: new Set(),
    kept: props.resume === true ? files : null,
  };
}
