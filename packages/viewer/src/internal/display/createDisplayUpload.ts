import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/**
 * Make a receiver that posts each saved display to an address as one JSON
 * object: its metadata, and the picture as a data URL in `png`.
 *
 * @param address Where the page's server takes displays.
 * @returns The receiver. It rejects when the server refuses a display.
 */
export function createDisplayUpload(
  address: string | URL,
): AutoMovieViewerDisplay.ISaveRequest["send"] {
  return async (
    { picture, metadata }: AutoMovieViewerDisplay.ISavedDisplay,
    signal: AbortSignal,
  ): Promise<void> => {
    const png: string = await readDataUrl(picture, signal);
    const response: Response = await fetch(address, {
      signal,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...metadata, png }),
    });
    if (!response.ok) throw new Error(await response.text());
  };
}

/** Read a picture as a data URL, until the signal stops it. */
function readDataUrl(picture: Blob, signal: AbortSignal): Promise<string> {
  return new Promise<string>(
    (
      resolve: (value: string) => void,
      reject: (reason: unknown) => void,
    ): void => {
      const reader: FileReader = new FileReader();
      function abort(): void {
        reader.abort();
      }
      reader.onload = (): void => resolve(String(reader.result));
      reader.onerror = (): void =>
        reject(
          new Error("The encoded display could not be read.", {
            cause: reader.error,
          }),
        );
      reader.onabort = (): void => reject(signal.reason);
      reader.onloadend = (): void => signal.removeEventListener("abort", abort);
      signal.addEventListener("abort", abort);
      reader.readAsDataURL(picture);
    },
  );
}
