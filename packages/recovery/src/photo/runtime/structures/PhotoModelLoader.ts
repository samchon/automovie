/** Read the original gzip bytes from a host that supplies its own storage. */
export type PhotoModelLoader = (name: "body-v1.json.gz" | "face-v1.json.gz") => Promise<ArrayBuffer>;
