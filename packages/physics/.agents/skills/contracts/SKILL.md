---
name: contracts
description: Defines what every public physics calculation must prove about its source.
---

# Physics contracts

Answer the [clauses](clauses.md) before writing a public calculation, check, preparation or simulation, wherever its file lies under `src/`, and again after changing anything it reaches. Write its [statement](../../../../compiler/.agents/skills/contracts/SKILL.md#statements) below `predicate/`. Judge in it the packages the function calls too, and give the file and line of a broken part.

Export each service from its own file in `src/services/`. Keep it stateless, with every physical input explicit, and install no queries.

Cover all public functions. Trace callable bundles, preparations and the readers that depend on them in the [package work](../../../../compiler/.agents/skills/contracts/SKILL.md#package-work).
