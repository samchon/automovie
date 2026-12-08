/**
 * A previously seen sample of one finding, kept only to deduplicate reporting:
 * a range of output frames, or a film second when the sample had no frame.
 */
export type IInspectorDiagnosticSeen =
  | {
      /** The finding's identity. */
      key: string;
      kind: "frames";
      /** The range's first output frame. */
      first: number;
      /** The range's last output frame. */
      last: number;
    }
  | {
      /** The finding's identity. */
      key: string;
      kind: "second";
      /** The film second seen. */
      seconds: number;
    };
