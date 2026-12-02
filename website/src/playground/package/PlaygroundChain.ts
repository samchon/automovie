import { AutoMovieEngineScheduleCut } from "@automovie/engine";
import type {
  AutoMovieHumanSex,
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "@automovie/motions";

import { MotionInventory } from "../../motions/package/MotionInventory";
import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";
import { playgroundActionParams } from "../data/playgroundActionParams";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundObjects } from "./PlaygroundObjects";

/** Bind the playground's saved action names to the templates played by the SDK. */
export namespace PlaygroundChain {
  export class MissingAction extends Error {
    public constructor(public readonly action: string, need: string) {
      super(`The composition needs ${need}`);
    }
  }

  export function build(data: IPlaygroundComposition): IAutoMovieComposition {
    const objects: readonly IPlaygroundComposition.IObject[] = data.objects ?? [];

    function append(
      chain: AutoMovieMotionHumanChain,
      action: IPlaygroundComposition.IAction,
      sex: AutoMovieHumanSex | undefined,
    ): AutoMovieMotionHumanChain {
      const params = PlaygroundObjects.resolve(
        playgroundActionParams(action, sex),
        objects,
      );
      let next: AutoMovieMotionHumanChain = chain.play(
        playing(action.name, params, action.anchor),
      );
      if (action.until !== undefined)
        next = next.until(AutoMovieEngineScheduleCut.normalize(action.until));
      const over = action.over;
      if (over !== undefined && over.length !== 0)
        next = next.over((overlay) =>
          over.reduce((part, other) => append(part, other, sex), overlay),
        );
      if (action.sync !== undefined) next = next.sync(action.sync);
      return next;
    }

    const chains: AutoMovieMotionHumanChain[] = data.performers
      .filter((performer) => performer.actions.length !== 0)
      .map((performer) => {
        const sex: AutoMovieHumanSex | undefined =
          PLAYGROUND_BODIES[performer.body]?.parameters?.body.anatomy.sex;
        return performer.actions.reduce(
          (chain, action) => append(chain, action, sex),
          AutoMovieMotionHumanChain.subject(performer.subject),
        );
      });

    const joined: IAutoMovieChain[] = data.mutuals.map((mutual) => {
      const roles: readonly IPart[] = parts(mutual, objects);
      return AutoMovieMotionHumanChain.together(
        roles.map(({ subject, act }) => ({
          chain: AutoMovieMotionHumanChain.subject(subject),
          playing: playing(act.name, act.params),
        })),
      );
    });
    const people: IAutoMovieChain | undefined =
      chains.length <= 1 ? chains[0] : chains[0]!.with(...chains.slice(1));
    const head: IAutoMovieChain | undefined = people ?? joined[0];
    if (head === undefined)
      throw new Error("The composition has no action; add one to a performer");
    const rest: IAutoMovieChain[] = people === undefined ? joined.slice(1) : joined;
    return (rest.length === 0 ? head : head.next(...rest)).node;
  }

  export interface IPart {
    subject: string;
    act: IAutoMovieMotionHumanMutual.IAct;
  }

  /** Select each mutual role's act before handing its template to together. */
  export function parts(
    mutual: IPlaygroundComposition.IMutual,
    objects: readonly IPlaygroundComposition.IObject[],
  ): IPart[] {
    const binding: MotionInventory.IMutualBinding | undefined =
      MotionInventory.mutual(mutual.name);
    if (binding === undefined)
      throw new MissingAction(mutual.name, `the mutual action "${mutual.name}" in @automovie/motions`);
    const uncast: string[] = binding.record.roles.filter(
      (role) => (mutual.cast[role] ?? "") === "",
    );
    if (uncast.length !== 0)
      throw new Error(
        `The mutual action ${mutual.name} has no performer cast as ${uncast.join(", ")}; choose one for each role`,
      );
    const params = PlaygroundObjects.resolve(mutual.params, objects);
    return binding.record.roles.map((role) => ({
      subject: mutual.cast[role]!,
      act: binding.record.act(role, params, mutual.cast),
    }));
  }

  function playing(
    name: string,
    params: object,
    anchor?: string,
  ): IAutoMovieMotionHumanPlaying {
    const binding: MotionInventory.IBinding | undefined =
      MotionInventory.templates.get(name);
    if (binding === undefined)
      throw new MissingAction(name, MotionInventory.missingAction(name));
    return binding.bind(params, anchor);
  }
}
