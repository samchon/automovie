/**
 * Read the original gzip bytes from a host that supplies its own storage.
 *
 * The name is the one of the coefficient file asked for: the packaged
 * `face-v2.json.gz` and `body-v1.json.gz`, or a caller's own document.
 */
export type PhotoModelLoader = (name: string) => Promise<ArrayBuffer>;
