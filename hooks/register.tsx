import type { Register, ThemeSetArgs } from 'claude-code'

import { BODY_COLUMNS, COLUMNS, ROWS } from './robot'
import type { Scene } from './robot'

const LOOK: ThemeSetArgs = {
  style: {
    Text: { fontFamily: ['mono'] },
    Heading: { fontFamily: ['mono'] },
    // A raised key: a darker lip below, a lit top edge, and a shadow under it all.
    UserMessage: {
      backgroundColor: '#d97757',
      color: '#1a1a1a',
      padding: 14,
      paddingBottom: 20,
      shadow: { y: 8, blur: 18, color: '#000000b3' },
      fill: {
        vector: {
          viewBox: 96,
          slice: [18, 18, 24, 18],
          paths: [
            { d: 'M14 0H82A14 14 0 0 1 96 14V82A14 14 0 0 1 82 96H14A14 14 0 0 1 0 82V14A14 14 0 0 1 14 0Z', color: '#b05a3a' },
            { d: 'M14 0H82A14 14 0 0 1 96 14V75A14 14 0 0 1 82 89H14A14 14 0 0 1 0 75V14A14 14 0 0 1 14 0Z', color: '#f2ab90' },
            { d: 'M14 2H82A14 14 0 0 1 96 16V75A14 14 0 0 1 82 89H14A14 14 0 0 1 0 75V16A14 14 0 0 1 14 2Z', color: '#d97757' },
          ],
        },
      },
    },
    // An orange bar down the left edge of each reply.
    AssistantMessage: {
      paddingLeft: 16,
      fill: { vector: { viewBox: 96, slice: [0, 0, 0, 4], paths: [{ d: 'M0 0H3V96H0Z', color: '#c25a37' }] } },
    },
    ToolUse: {
      fontFamily: ['mono'],
      color: '#e9a089',
      backgroundColor: '#191919',
      borderColor: '#7a4431',
      borderWidth: 1,
      radius: 8,
      paddingX: 8,
    },
  },
}

const TOOL_SCENES: Record<string, Scene> = {
  Edit: 'build',
  Write: 'build',
  NotebookEdit: 'build',
  Grep: 'search',
  Glob: 'search',
  WebSearch: 'search',
  ToolSearch: 'search',
  Read: 'read',
  WebFetch: 'read',
  Bash: 'run',
  PowerShell: 'run',
}

// Most tools finish in a blink, so a scene stays this long after its tool ends.
const HOLD_MS = 3000

export const register: Register = on => {
  let scene: Scene = 'idle'
  let running = 0
  let hold: { cancel: () => void } | undefined

  on('session.start', async ($, e, next) => {
    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    return next(e)
  })

  // Subagents have turns of their own: only the main one moves the robot.
  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) {
      hold?.cancel()
      scene = 'think'
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      hold?.cancel()
      scene = 'idle'
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const toolScene = TOOL_SCENES[e.tool]
    if (toolScene === undefined || e.agentId !== undefined) {
      return next(e)
    }
    hold?.cancel()
    running += 1
    scene = toolScene
    $.ui.invalidate('ui.render')
    try {
      return await next(e)
    } finally {
      running -= 1
      // An interrupted turn may end before its tool does: then the robot already rests.
      if (running === 0 && scene !== 'idle') {
        hold = $.clock.after(HOLD_MS, () => {
          scene = 'think'
          $.ui.invalidate('ui.render')
        })
      }
    }
  })

  // Floats just right of the chat column, above the message box and whatever is stacked on it.
  on('ui.render', { component: 'BesidePrompt' }, ($, e, next) => {
    if (e.surface !== 'desktop') {
      return next(e)
    }
    const { Box, Client } = $.ui.resolve(e)
    const room = e.props.maxColumns
    // With little room beside the chat only the robot stands there, and what it works on reaches over the chat's edge.
    const facesLeft = room < COLUMNS + 1
    const left = facesLeft ? Math.min(1, room - BODY_COLUMNS) - (COLUMNS - BODY_COLUMNS) : 1
    return (
      <Box width={0} height={1}>
        <Box position="absolute" anchor="above" bottom={0.5} left={left}>
          <Client key="robot" module="./mascot.tsx" props={{ scene, facesLeft }} width={COLUMNS} height={ROWS} />
        </Box>
      </Box>
    )
  })
}
