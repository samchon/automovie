/**
 * Host-provided binary transport for transferring raw top-down RGBA frame
 * buffers from the draw page to the Node host over loopback HTTP without
 * Base64 or CDP JSON serialization.
 */
export interface IAutoMovieRenderDrawFrameTransport {
  /**
   * Build the loopback endpoint URL that accepts one raw RGBA binary `POST`
   * body under the unique transfer identifier `id`.
   */
  url(id: string): string;

  /**
   * Take and remove the raw RGBA bytes uploaded under `id`, or return
   * `undefined` when no binary upload arrived for `id`.
   */
  take(id: string): Uint8Array | undefined;

  /**
   * Release any unclaimed binary buffer stored under `id` after an error or
   * timeout.
   */
  discard(id: string): void;
}
