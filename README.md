# terminal-glass

A mod for the Claude Code desktop app. A small pixel robot stands beside the message box and acts out what Claude is doing. Messages get orange, terminal-style looks. The app's own background stays as it is.

![The robot's six scenes: resting, thinking, searching, reading, editing and running a command](docs/robot.png)

## What it does

| Claude is | The robot |
| --- | --- |
| waiting for you | rests |
| thinking | looks around, dots appear |
| searching (`Grep`, `Glob`, `WebSearch`, `ToolSearch`) | moves a magnifier over text |
| reading (`Read`, `WebFetch`) | turns the pages of a book |
| editing (`Edit`, `Write`, `NotebookEdit`) | lays bricks |
| running a command (`Bash`, `PowerShell`) | watches a monitor |

- It moves only while Claude works and the window has focus, and holds still if you asked for reduced motion.
- It stands in the free space to the right of the message box, so it covers no text. In a narrow window you see the robot without its props, or no robot at all.
- Your messages are orange cards, replies have an orange bar on the left, and message text is monospaced.

The message colors are made for dark mode.

## Install

From a shell:

```
claude plugin install terminal-glass --marketplace balqadishaPRO/Calude-Code-Theme
```

At the prompt of a terminal session:

```
/plugin install terminal-glass --marketplace balqadishaPRO/Calude-Code-Theme
```

In the desktop app: click **+** next to the message box, then **Plugins**, **Add marketplace** with `balqadishaPRO/Calude-Code-Theme`, then **Add plugin**.

Then open a new session in the desktop app. The terminal, VS Code and mobile apps don't show the robot.

## Change it

| File | What is in it |
| --- | --- |
| `hooks/register.tsx` | message styles, and which tool plays which scene |
| `hooks/robot.ts` | the pixel art and its frames |
| `hooks/mascot.tsx` | drawing and animation |
| `tests/look.test.ts` | tests |

Check your changes from the repository folder:

```
claude plugin validate .
claude plugin test .
```

Built and tested on Claude Code 2.1.358.
