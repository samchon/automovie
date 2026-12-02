import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { MotionInventory } from "../../motions/package/MotionInventory";
import { PLAYGROUND_BODIES } from "../../playground/data/PLAYGROUND_BODIES";
import { PlaygroundChain } from "../../playground/package/PlaygroundChain";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { ISceneChainNames } from "../structures/ISceneChainNames";

/** Read the template names and cast for the scene's displayed program. */
export namespace SceneChainNames {
  export function read(composition: IPlaygroundComposition): ISceneChainNames {
    const rows: ISceneChainNames["rows"] = Object.create(null);
    function add(name: string): void {
      const source: MotionInventory.ISource | undefined =
        MotionInventory.templates.get(name)?.source;
      if (source !== undefined) rows[name] = source;
    }
    function visit(action: IPlaygroundComposition.IAction): void {
      add(action.name);
      action.over?.forEach(visit);
    }
    for (const performer of composition.performers)
      performer.actions.forEach(visit);

    const mutuals = composition.mutuals.map((mutual) => {
      const binding = MotionInventory.mutual(mutual.name);
      if (
        binding === undefined ||
        binding.actions.some((name) => !MotionInventory.templates.has(name))
      )
        return null;
      const parts = PlaygroundChain.parts(mutual, composition.objects ?? []);
      for (const { act } of parts) add(act.name);
      return parts;
    });

    const frames: string[] = [];
    const formats: string[] = [];
    for (const name of ArchetypeRegistry.rootIds()) {
      const producer: ArchetypeRegistry.IFactory | undefined = ArchetypeRegistry.get(name);
      if (producer?.variant.key === "frame") frames.push(name);
      else if (producer?.variant.key === "format") formats.push(name);
    }
    const bodySex: ISceneChainNames["bodySex"] = Object.fromEntries(
      Object.entries(PLAYGROUND_BODIES).map(([id, body]) => [
        id,
        body.parameters.body.anatomy.sex,
      ]),
    );
    return { bodySex, rows: { ...rows }, mutuals, frames, formats };
  }
}
