---
name: new-feature
description: Write the user stories for a feature and keep them in a markdown file.
argument-hint: <describe the feature>
disable-model-invocation: true
---

Feature: $ARGUMENTS

Write the user stories for this feature in `docs/features/<feature-name>.md`. Do not write any code.

1. If no feature is given above, ask the user for one.
2. Look in `docs/features/` first. If a file already covers this feature, update it instead of creating a new one.
3. Look up in the codebase whatever you can. Ask the user about anything else that is unclear: who it is for, what they want to do, why, and what is out of scope. Never invent an answer.
4. Show the user the stories and wait for their approval before saving the file.

Keep one file per feature, even when it covers several views. Write every story from the user's point of view. Put backend behaviour the user depends on (permissions, limits, validation, errors) in the acceptance criteria, not in separate stories.

Use this format:

```md
# <Feature name>

<One or two sentences: what it is and why it exists.>

Views: <views or routes involved, or "none">

## Stories

### 1. <Short title>

As a <type of user>, I want <action>, so that <benefit>.

- [ ] <Acceptance criterion that can be tested>
- [ ] <Acceptance criterion that can be tested>

## Out of scope

- <What this feature does not do>
```

Leave the boxes unticked. They get ticked when the criterion is built and checked.
