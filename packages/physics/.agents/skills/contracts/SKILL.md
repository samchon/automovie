---
name: contracts
description: Defines what every physics service and public physics module must prove about its source.
---

# Physics contracts

Answer the [clauses](clauses.md) before writing a physics service or public calculation module, and again after changing anything it reaches.

## Services and public modules

A physics service is a stateless public calculation, check, preparation or simulation exported from its own file in `src/services/`, with every physical input explicit. Public solver and preparation modules exported under `src/fluid/` and `src/physics/` follow the same contract until consolidated into `src/services/`. `@automovie/physics` installs no queries of its own; `@automovie/compiler` wires its contracts.

## Statements

Write each covered function's statement below `predicate/` with one `##` section for each clause in [clauses](clauses.md). End a section with `- satisfied: true` only when the source it reaches, including called packages, keeps the whole clause. Otherwise name the broken or unproven part, its file and line, and the required repair, and end with `- satisfied: false`.

Repair the source, never the wording. `pnpm evidence` lists every open section, but cannot detect a `true` that the source contradicts.
