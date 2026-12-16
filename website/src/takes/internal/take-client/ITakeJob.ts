import type { ITakeRequest, ITakeResponse } from "@automovie/gallery";

/** A queued request shared until it completes or its last waiter leaves. */
export interface ITakeJob {
  request: ITakeRequest;
  waiting: number;
  answer(response: ITakeResponse): void;
  fail(error: unknown): void;
}
