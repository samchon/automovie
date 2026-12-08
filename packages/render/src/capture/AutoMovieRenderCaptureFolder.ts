import type {
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFolder,
  IAutoMovieCaptureFolderOpenProps,
  IAutoMovieCaptureRecord,
} from "@automovie/interface";

import type { ICaptureFolder } from "../internal/capture-evidence/ICaptureFolder";
import { claimCaptureFolder } from "../internal/capture-evidence/claimCaptureFolder";
import { closeCaptureFolder } from "../internal/capture-evidence/closeCaptureFolder";
import { openCaptureFolder } from "../internal/capture-evidence/openCaptureFolder";
import { readCaptureFolderFile } from "../internal/capture-evidence/readCaptureFolderFile";
import { removeCaptureFolderFile } from "../internal/capture-evidence/removeCaptureFolderFile";
import { writeCaptureFolder } from "../internal/capture-evidence/writeCaptureFolder";

/**
 * The folder one capture writes, and the rules of which files it owns and in
 * what order it touches them.
 *
 * A capture without a round writes into its root and replaces the previous
 * unnamed capture; a capture with a round writes into `<root>/rounds/<round>`,
 * which later captures of other rounds leave alone. A folder may hold only the
 * files its last record lists, its record, and at the root the `rounds` folder;
 * any other entry is a file the capture did not write, and the folder is
 * refused rather than touched.
 *
 * The steps run in this order, each before the next:
 *
 * 1. Read the compared round's record, refusing a round that is missing or
 *    unfinished.
 * 2. Create the folder, list it, read its previous record, and refuse an entry
 *    that record does not own.
 * 3. Delete the previous capture's files, leaving its record. A folder opened with
 *    `resume` keeps them until its first claim.
 * 4. On `claim`, write a `running` record listing every file about to be written,
 *    replacing the previous record. A resumed folder's first claim first
 *    deletes the kept files it does not name.
 * 5. Write the claimed files; a name not claimed is refused.
 * 6. On `close`, write the `complete` record listing the files written.
 *
 * A folder interrupted after any step still has a record that owns every file
 * in it, so the next capture replaces them instead of refusing the folder.
 * Paths are the root and names joined by `/`, and no name leaves the folder.
 *
 * ```ts
 * const folder = await AutoMovieRenderCaptureFolder.open({
 *   storage,
 *   root,
 *   round: null,
 *   compare: null,
 * });
 * await folder.claim(["t000.000-film-beauty.png"]);
 * await folder.write("t000.000-film-beauty.png", bytes);
 * await folder.close(record);
 * ```
 */
export class AutoMovieRenderCaptureFolder implements IAutoMovieCaptureFolder {
  /** Path of the folder, the root or a round beneath it, without a trailing `/`. */
  public readonly directory: string;

  /** Round the folder keeps, or null for the root. */
  public readonly round: string | null;

  /** Round compared against, or null. */
  public readonly compare: string | null;

  /** The compared round's admitted observations, or null without a comparison. */
  public readonly earlier: IAutoMovieCaptureRecord.IComparison | null;

  /** Path of the compared round's folder, or null without a comparison. */
  public readonly reference: string | null;

  /** The opened folder, with its claimed and written names. */
  private readonly folder_: ICaptureFolder;

  /**
   * Hold an opened folder; `open` prepares it.
   */
  private constructor(folder: ICaptureFolder) {
    this.folder_ = folder;
    this.directory = folder.directory;
    this.round = folder.round;
    this.compare = folder.compare;
    this.reference = folder.reference;
    this.earlier = folder.earlier;
  }

  /**
   * Open the folder of a capture: confirm the compared round, refuse a folder
   * holding files the previous capture did not write, and delete the previous
   * capture's files, or with `resume` keep them for the first claim to sort.
   *
   * It rejects, before deleting anything: a compared round whose record is
   * missing, unreadable or unfinished; a previous record that is unreadable;
   * and a folder entry no record owns, naming every such entry.
   */
  public static async open(
    props: IAutoMovieCaptureFolderOpenProps,
  ): Promise<AutoMovieRenderCaptureFolder> {
    return new AutoMovieRenderCaptureFolder(await openCaptureFolder(props));
  }

  /**
   * Own the given file names before writing them, by writing a `running` record
   * that lists every name claimed so far. In a resumed folder, the first claim
   * first deletes every kept file it does not name.
   *
   * It rejects a name that is not one plain file name, or the record's own
   * name.
   */
  public async claim(names: readonly string[]): Promise<void> {
    await claimCaptureFolder(this.folder_, names);
  }

  /**
   * Write a claimed file of the folder.
   *
   * It rejects a name that was not claimed.
   */
  public async write(name: string, data: Uint8Array | string): Promise<void> {
    await writeCaptureFolder(this.folder_, name, data);
  }

  /**
   * Delete a claimed file of this folder, such as a still another program wrote
   * and the capture has read and rewritten under its cell's name; a file that
   * does not exist is not an error.
   */
  public async remove(name: string): Promise<void> {
    await removeCaptureFolderFile(this.folder_, name);
  }

  /**
   * Read a file of this folder, or with `earlier` of the compared round's
   * folder.
   */
  public async read(
    name: string,
    earlier: boolean = false,
  ): Promise<Uint8Array> {
    return readCaptureFolderFile(this.folder_, name, earlier);
  }

  /**
   * Write the `complete` record, listing every file written and the record
   * itself.
   */
  public async close(
    record: Omit<IAutoMovieCaptureCompleteRecord, "files" | "state">,
  ): Promise<IAutoMovieCaptureCompleteRecord> {
    return closeCaptureFolder(this.folder_, record);
  }
}
