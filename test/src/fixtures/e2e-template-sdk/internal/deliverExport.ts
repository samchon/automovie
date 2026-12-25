import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportPrepared,
} from "@automovie/interface";

/**
 * Admit, prepare and write one export.
 *
 * The admission captures its source before the first wait, so an edit of the
 * source right after the call must not reach the files.
 *
 * @throws An error that lists the findings of the step that refused.
 */
export async function deliverExport(
  props: AutoMovieExport.IProps,
): Promise<IAutoMovieExportDelivery> {
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit(
    props,
  );
  if (!admitted.success) throw new Error(JSON.stringify(admitted.errors));
  const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admitted.value.prepare();
  if (!prepared.success) throw new Error(JSON.stringify(prepared.errors));
  const planned: number = prepared.value.bytes;
  const written: ReturnType<IAutoMovieExportPrepared["write"]> = prepared.value.write();
  if (!written.success) throw new Error(JSON.stringify(written.errors));
  const { files, cleanupError }: IAutoMovieExportDelivery = written.value;
  if (cleanupError) throw new Error(JSON.stringify(cleanupError));
  const bytes: number = files.reduce(
    (sum: number, file): number => sum + file.bytes.byteLength,
    0,
  );
  if (bytes !== planned)
    throw new Error(`The plan announced ${planned} bytes and the files hold ${bytes}.`);
  return written.value;
}
