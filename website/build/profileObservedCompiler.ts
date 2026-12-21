import { AutoMovieCompiler as Compiler } from "@automovie/compiler";

import { PROFILE_WORK } from "./profileWork";

export * from "@automovie/compiler";

/** Only the diagnostic bundle resolves public compiler imports through this observer. */
export class AutoMovieCompiler extends Compiler {
  public constructor(props: Compiler.IProps = {}) {
    const { observe } = props;
    super({
      ...props,
      observe: !observe || observe === PROFILE_WORK.observe ? PROFILE_WORK.observe : (event, onComplete) => {
        observe(event);
        PROFILE_WORK.observe(event, onComplete);
      },
    });
  }
}
