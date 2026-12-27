import type { ClientModule } from 'claude-code'

import { COLUMNS, PIXEL_COLUMNS, PIXEL_ROWS, ROWS, TICK_MS, robotAt } from './robot'
import type { Scene } from './robot'

type Props = { scene: Scene; facesLeft: boolean }
type State = { tick: number; stop?: () => void }

const Mascot: ClientModule<Props, State> = ({ scene, facesLeft }, surface) => {
  const { Box } = surface.elements
  const { tick, stop } = surface.state ?? { tick: 0 }
  const moves = scene !== 'idle' && !surface.isMotionReduced

  // The timer runs only while there is something to animate.
  if (moves && !stop) {
    const cancel = surface.every(TICK_MS, () => {
      surface.setState({ tick: (surface.state?.tick ?? 0) + 1, stop: cancel })
    })
    surface.setState({ tick: 0, stop: cancel })
  } else if (!moves && stop) {
    stop()
    surface.setState({ tick: 0 })
  }

  return (
    <Box width={COLUMNS} height={ROWS}>
      {robotAt(scene, moves ? tick : 0, facesLeft).map(run => (
        <Box
          position="absolute"
          left={run.x * PIXEL_COLUMNS}
          top={run.y * PIXEL_ROWS}
          width={run.width * PIXEL_COLUMNS}
          height={run.height * PIXEL_ROWS}
          backgroundColor={run.color as `#${string}`}
        />
      ))}
    </Box>
  )
}

export default Mascot
