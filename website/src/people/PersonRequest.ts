import type { IFigureWork } from "./FigureWork";
import type { IFigure } from "./IPerson";

/** One selected asset or one local build, through the first canvas copy. */
export class PersonRequest {
  private state: "pending" | "ready" | "failed" | "cancelled" = "pending";
  private work?: IFigureWork;
  private received?: number;

  public constructor(
    public readonly id: number,
    public readonly source: string | IFigure,
    private readonly started?: number,
  ) {}

  public select(canvas: HTMLCanvasElement, source: string | IFigure, time: number): PersonRequest {
    if (typeof source === "string" && source === this.source && (this.state === "ready" || this.state === "pending")) {
      this.report(canvas, this.state === "ready" ? "unchanged" : "shared", time);
      return this;
    }
    if (this.state === "pending") {
      this.state = "cancelled";
      this.report(canvas, "cancelled");
    }
    const next = new PersonRequest(this.id + 1, source, time);
    next.report(canvas, "pending");
    return next;
  }

  /** Keep the construction completion time, before display preparation. */
  public receive(work: IFigureWork, received: number): void {
    if (this.state !== "pending") return;
    this.work = work;
    this.received = received;
  }

  /** Publish once. Only the callback after drawImage can reveal a completed frame. */
  public finish(canvas: HTMLCanvasElement, result: { copied: number } | "failed", publish: () => void): void {
    if (this.state !== "pending") return;
    this.state = result === "failed" ? "failed" : "ready";
    if (result !== "failed") canvas.dataset.frame = String(this.id);
    publish();
    this.report(canvas, this.state, this.started, result === "failed" ? undefined : result.copied);
  }

  /** The event follows publication. Frame and display intervals both end at the earlier copy. */
  private report(canvas: HTMLCanvasElement, state: string, started = this.started, copied?: number): void {
    const now = performance.now();
    canvas.dispatchEvent(new CustomEvent("automovie:person", {
      bubbles: true,
      detail: {
        request: this.id, state, started, now,
        source: typeof this.source === "string" ? this.source : { ...this.source },
        work: this.work,
        ...(this.received !== undefined && { received: this.received }),
        ...(copied !== undefined && {
          copied,
          ...(started !== undefined && { frameMs: copied - started }),
          ...(this.received !== undefined && { displayMs: copied - this.received }),
        }),
      },
    }));
  }
}
