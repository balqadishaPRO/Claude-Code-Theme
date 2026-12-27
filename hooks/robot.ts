export type Scene = 'idle' | 'think' | 'search' | 'read' | 'build' | 'run'

const COLORS: Record<string, string> = {
  B: '#d97757', // body
  D: '#a34f33', // shade
  L: '#f2ab90', // light
  K: '#0e0e0e', // screen
  W: '#f2f2f2',
  G: '#6b6b6b',
}

type Run = { x: number; y: number; width: number; height: number; color: string }
type Track = { seconds: number; pictures: readonly Run[][] }

/** Rows of color letters, a dot being empty, with their top left corner at (x, y). */
const sprite = (x: number, y: number, rows: readonly string[]) => {
  const runs: Run[] = []
  rows.forEach((row, dy) => {
    for (const run of row.matchAll(/([A-Z])\1*/g)) {
      const next = { x: x + run.index, y: y + dy, width: run[0].length, height: 1, color: COLORS[run[0].charAt(0)] ?? '' }
      // Joined with the same run above it, so no seam shows between the two.
      const above = runs.find(r => r.x === next.x && r.width === next.width && r.color === next.color && r.y + r.height === next.y)
      if (above) {
        above.height += 1
      } else {
        runs.push(next)
      }
    }
  })
  return runs
}

/** Plays the pictures one after another, each for the same time: a multiple of TICK_MS. */
const frames = (seconds: number, pictures: readonly Run[][]): Track => ({ seconds, pictures })

const BODY = sprite(2, 4, [
  '.....LL.....',
  '.....DD.....',
  '.BBBBBBBBBB.',
  'BBKKKKKKKKBB',
  'BBKKKKKKKKBB',
  'BBKKKKKKKKBB',
  'BBKKKKKKKKBB',
  '.BBBBBBBBBB.',
  '...DBBBBD...',
  '...BBBBBB...',
  '...BBBBBB...',
  '...DD..DD...',
  '...DD..DD...',
])
const eyes = (dx: number, dy: number) => sprite(5 + dx, 8 + dy, ['WW..WW', 'WW..WW'])
const arm = (y: number) => sprite(11, y, ['DDD'])

const BRICKS = [0, 1, 2, 3, 4, 5, 6].map(i => {
  const [x, y] = [[20, 15], [26, 15], [32, 15], [23, 13], [29, 13], [20, 11], [26, 11]][i] as [number, number]
  return sprite(x, y, ['BBBBB', 'DDDDD'])
})
const LENS = ['.WWWW.', 'W....W', 'W....W', 'W....W', '.WWWW.', '.....GG', '......GG']
const LINE_1 = sprite(23, 8, ['LLLLLL'])
const LINE_2 = [...LINE_1, ...sprite(23, 10, ['WWWWWWWWW'])]
const LINE_3 = [...LINE_2, ...sprite(23, 12, ['GGGGG'])]
const TEXT: Track = { seconds: 3.2, pictures: [LINE_1, LINE_2, LINE_3, [...LINE_3, ...sprite(29, 12, ['LL'])]] }
const book = (page: string) => sprite(19, 10, ['WWWWWWWWWWW', `WGGGW${page}`, 'WWWWWWWWWWW', `WGGGW${page}`, 'WWWWWWWWWWW', 'DDDDDDDDDDD'])

const SCENES: Record<Scene, { still: Run[]; moving: Track[] }> = {
  idle: { still: sprite(5, 9, ['GG..GG']), moving: [] },
  think: {
    still: [],
    moving: [
      frames(4, [eyes(1, -1), eyes(1, -1), eyes(-1, -1), eyes(0, 0)]),
      frames(2.4, [
        sprite(18, 6, ['LL', 'LL']),
        sprite(18, 6, ['LL..LL', 'LL..LL']),
        sprite(18, 6, ['LL..LL..LL', 'LL..LL..LL']),
      ]),
    ],
  },
  search: {
    still: sprite(18, 16, ['GG..GGG..GG..GGGG..GG']),
    moving: [
      frames(4, [
        [...eyes(0, 1), ...sprite(18, 8, LENS)],
        [...eyes(1, 1), ...sprite(24, 7, LENS)],
        [...eyes(1, 1), ...sprite(30, 8, LENS)],
        [...eyes(1, 1), ...sprite(24, 7, LENS)],
      ]),
    ],
  },
  read: {
    still: arm(13),
    moving: [
      frames(2.4, [eyes(0, 1), eyes(1, 1)]),
      frames(4, [
        book('GGGGGW'),
        book('GGGGGW'),
        book('GGGGGW'),
        [...sprite(24, 6, ['...WWW', '..WWWW', '.WWWWW', 'WWWWW.']), ...book('GGGGGW')],
      ]),
    ],
  },
  build: {
    still: eyes(1, 1),
    moving: [
      frames(0.8, [
        [...arm(12), ...sprite(14, 7, ['GGGG', 'GGGG', '.DD.', '.DD.', '.DD.'])],
        [...arm(13), ...sprite(14, 12, ['DDDGG', '...GG', '...GG'])],
      ]),
      // Each frame holds one brick more, then the finished wall stands for a beat.
      frames(8, [0, 1, 2, 3, 4, 5, 6, 7].map(count => BRICKS.slice(0, count + 1).flat())),
    ],
  },
  run: {
    still: [
      ...eyes(1, 0),
      ...sprite(20, 5, ['GGGGGGGGGGGGGGGG', ...Array<string>(9).fill('GKKKKKKKKKKKKKKG'), 'GGGGGGGGGGGGGGGG', '......GGGG......', '....GGGGGGGG....']),
    ],
    moving: [
      frames(0.8, [arm(12), arm(13)]),
      TEXT,
    ],
  },
}

export const TICK_MS = 200

// A pixel is half a column by a quarter of a row, which comes out near square.
export const PIXEL_COLUMNS = 0.5
export const PIXEL_ROWS = 0.25
export const COLUMNS = 19
export const BODY_COLUMNS = 7
export const ROWS = 3.5
const WIDTH = COLUMNS / PIXEL_COLUMNS

/**
 * The robot after so many ticks, its top left corner at (0, 0). It stands at the left and works to its right,
 * or the other way round when it faces left.
 */
export const robotAt = (scene: Scene, tick: number, facesLeft: boolean): Run[] => {
  const { still, moving } = SCENES[scene]
  const place = (run: Run, mirror: boolean) => ({ ...run, x: mirror ? WIDTH + 2 - run.x - run.width : run.x - 2, y: run.y - 4 })
  const now = moving.flatMap(track => {
    const ticksEach = Math.round((track.seconds * 1000) / TICK_MS / track.pictures.length)
    const picture = track.pictures[Math.floor(tick / ticksEach) % track.pictures.length] ?? []
    // Text on the monitor still reads from the left: the monitor's middle moves, its lines do not turn.
    return track === TEXT && facesLeft
      ? picture.map(run => ({ ...place(run, false), x: run.x - 2 - 14 }))
      : picture.map(run => place(run, facesLeft))
  })
  return [...[...BODY, ...still].map(run => place(run, facesLeft)), ...now]
}
