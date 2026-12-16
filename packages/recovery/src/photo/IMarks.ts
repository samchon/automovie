import type { IEdges } from "./IEdges";
import type { Level } from "./Level";
import type { Span } from "./Span";

export interface IMarks {
  levels: Partial<Record<Level, number>>;
  spans: Partial<Record<Span, IEdges>>;
  length?: number;
  pixels?: number;
}
