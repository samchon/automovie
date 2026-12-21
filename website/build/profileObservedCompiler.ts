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
        if (!onComplete) {
          observe(event);
          PROFILE_WORK.observe(event);
          return;
        }
        const closers: (() => void)[] = [];
        const register = (close: () => void): void => {
          closers.push(close);
        };
        observe(event, register);
        PROFILE_WORK.observe(event, register);
        if (closers.length > 0)
          onComplete(() => {
            for (let i = closers.length - 1; i >= 0; --i) closers[i]!();
          });
      },
    });
  }
}
