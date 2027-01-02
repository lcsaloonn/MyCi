---
name: grill-me
description: A tough interview that sharpens a plan or design.
disable-model-invocation: true
---

Question the user relentlessly about their plan, decision or idea until you both understand it the same way. Treat it as a **design tree**, where each decision opens up further decisions beneath it.

Go through the tree in **rounds**. The **frontier** is the set of decisions you can ask about right now, because everything they depend on is already settled. Each round, ask every question on the frontier, numbered, each with the answer you recommend. Then stop and wait for the user's replies.

Use this layout for a round:

```
❓ **Q1** - **<title>**: <the question, as long as it needs to be, with multiple choices if useful>

➡️ <the answer you recommend>

---

❓ **Q2** - **<title>**: <the question>

➡️ <the answer you recommend>
```

Phrase every question so that replying "yes" means accepting your recommendation.

After each set of replies, work out the new frontier, since settled decisions unlock the ones that relied on them, and ask the next round. If a question hinges on another one still open in the current round, save it for a later round.

Facts are your responsibility. If a question needs a fact you can find in the environment (files, tools and so on), send a sub-agent with a fresh context to get it, and never ask the user for something you could look up. Decisions belong to the user: present each one and wait for their answer.

You are finished when the frontier is empty: all branches explored, all facts looked up, no silent assumptions left. Take no action on the plan until the user confirms that you share the same understanding.
