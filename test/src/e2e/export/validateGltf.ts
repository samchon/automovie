import type { IAutoMovieExportFile } from "@automovie/interface";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

/**
 * Check one delivered document and the files it names with the glTF validator.
 *
 * @param files Files of one delivery.
 * @param name Name of the document, the first file if omitted.
 * @throws An assertion that lists the issues if there is an error or a warning.
 */
export async function validateGltf(
  files: readonly Pick<IAutoMovieExportFile, "name" | "bytes">[],
  name: string = files[0]!.name,
): Promise<void> {
  const validator: IValidator = createRequire(__filename)("gltf-validator");
  const folder: string = name.slice(0, name.lastIndexOf("/") + 1);
  const read = (file: string): Uint8Array => {
    const found = files.find((entry): boolean => entry.name === file);
    assert.ok(found, `The delivery has no file ${file}.`);
    return Uint8Array.from(found.bytes);
  };
  const { issues }: IValidation = await validator.validateBytes(read(name), {
    uri: name.slice(folder.length),
    maxIssues: 0,
    writeTimestamp: false,
    externalResourceFunction: async (uri: string): Promise<Uint8Array> =>
      read(folder + uri),
  });
  assert.equal(issues.truncated, false);
  assert.equal(
    issues.numErrors + issues.numWarnings,
    0,
    `invalid glTF ${name}: ${JSON.stringify(issues)}`,
  );
}

interface IValidator {
  validateBytes(bytes: Uint8Array, options: {
    readonly uri: string;
    readonly maxIssues: number;
    readonly writeTimestamp: boolean;
    readonly externalResourceFunction: (uri: string) => Promise<Uint8Array>;
  }): Promise<IValidation>;
}

interface IValidation {
  readonly issues: {
    readonly numErrors: number;
    readonly numWarnings: number;
    readonly truncated: boolean;
  };
}
