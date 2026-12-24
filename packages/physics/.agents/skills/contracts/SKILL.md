---
name: contracts
description: Defines what a physics service must prove beyond the contract all engine services share.
---

# Physics contracts

Prove each service and public function under the [shared contract](../../../../../.agents/skills/contracts/SKILL.md). In the statement, also show what each clause means in this package:

- [No subject knowledge](../../../../../.agents/skills/contracts/clauses.md#no-subject-knowledge): the law is stated over shapes, masses, joints, materials, contacts and loads that the caller supplies. No parameter, branch or table is named after an action, a body part, a species or a garment piece.
- [Promise on unrelated rigs](../../../../../.agents/skills/contracts/clauses.md#promise-on-unrelated-rigs): the tests make the [independent checks](../verification/SKILL.md#independent-correctness) that apply to the law, such as rescaled units.
