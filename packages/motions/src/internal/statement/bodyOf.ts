import type { IAutoMovieCoordinateReference } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";

/** What a body and its parts are called in the staging. */
export namespace bodyOf {
  /** Its id. */
  export function id(body: IAutoMovieMotionBody): string {
    return typeof body === "string" ? body : body.id;
  }

  /** The name that its rig has for a part. */
  export function part(body: IAutoMovieMotionBody, name: string): string {
    return typeof body === "string"
      ? name
      : ((body.names as Readonly<Record<string, string | undefined>>)[name] ?? name);
  }

  /** A coordinate of one of its joints. */
  export function joint(
    body: IAutoMovieMotionBody,
    name: string,
    axis: string,
  ): IAutoMovieCoordinateReference {
    return { body: id(body), of: part(body, name), axis };
  }
}
