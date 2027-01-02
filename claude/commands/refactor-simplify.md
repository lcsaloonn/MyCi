---
name: refactor-simplify
description: Refactor existing code so it is simpler and easier to read, without changing what it does.
argument-hint: [file, folder or feature]
disable-model-invocation: true
---

Target: $ARGUMENTS

Make the target code simpler and easier to read. Its behaviour must stay exactly the same. If no target is given above, use the files changed on the current branch; if there are none, ask the user.

1. Read the target, the code that calls it and its tests. Run the tests before changing anything. If no tests cover the target, tell the user and offer to write some first.
2. List what makes the code hard to read, most harmful first. For each item, give the file, the problem and the change you propose. Wait for the user to choose.
3. Make the approved changes one at a time, and run the tests after each one. If a test fails, fix or undo that change before going on.
4. Finish with a short summary: what changed, the lines of code before and after, and anything you left alone.

Try these in order, and stop as soon as the code is clear:

1. **Delete**: dead code, unused options, needless wrappers.
2. **Merge**: duplicated logic that changes for the same reason.
3. **Clarify**: better names, early returns instead of deep nesting, long functions split by responsibility.
4. **Design pattern**: only when it solves a problem that is in the code today, and the result is easier to read than before. Name the pattern and say why it helps. For example, Strategy for the same conditional repeated in several places, or Adapter for an external API whose details have spread through the code.

Never add a pattern or abstraction for a future need. Follow the conventions already used in the project. If you find a bug, report it instead of fixing it as part of the refactor.
