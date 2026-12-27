import { expect, mock, test } from 'claude-code/testing'

import { robotAt } from '../hooks/robot'

const BESIDE = {
  plugin: 'terminal-glass',
  component: 'BesidePrompt',
  requestId: 'robot',
  surface: 'desktop',
  props: { maxColumns: 10, floatRows: 20, floatColumns: 100, isWorking: false, view: {} as never },
} as const

test('the robot follows what Claude does and rests when it stops', async ($, on) => {
  const clock = mock.clock(on as never) as unknown as { advance: (ms: number) => Promise<void> }
  on('tool.call', () => ({ result: {} }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  const doing = async () => {
    const ui = await $.ui.mount(BESIDE)
    const client = (await ui.find({ type: 'Client' })) as unknown as { props: { props: { scene: string } } }
    await ui.unmount()
    return client.props.props.scene
  }

  expect(await doing()).toBe('idle')
  await $.turn.start({ text: 'hi', turnId: 't1' })
  expect(await doing()).toBe('think')
  await $.tool.call({ tool: 'Grep', pattern: 'x' })
  expect(await doing()).toBe('search')
  await $.tool.call({ tool: 'Edit', file_path: 'a', old_string: 'a', new_string: 'b' })
  expect(await doing()).toBe('build')
  await clock.advance(3000)
  expect(await doing()).toBe('think')
  await $.turn.complete({ turnId: 'sub', agentId: 'a1', text: '', reason: 'answer' } as never)
  expect(await doing()).toBe('think')
  await $.tool.call({ tool: 'Read', file_path: 'a' })
  await $.turn.complete({ turnId: 't1', text: 'done', reason: 'answer' } as never)
  expect(await doing()).toBe('idle')
  await clock.advance(3000)
  expect(await doing()).toBe('idle')
})

test('the robot moves only while Claude works', async ($, on) => {
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', () => ({ text: '' }))
  const ui = await $.ui.mount(BESIDE)
  const picture = async () => JSON.stringify(await ui.drawn({ in: 'robot' }))

  const resting = await picture()
  await $.turn.start({ text: 'hi', turnId: 't1' })
  const start = await picture()
  expect(start === resting).toBe(false)
  await ui.advance(1000)
  expect((await picture()) === start).toBe(false)

  await $.turn.complete({ turnId: 't1', text: 'done', reason: 'answer' } as never)
  await ui.advance(3000)
  expect(await picture()).toBe(resting)
  await ui.unmount()
})

test('every picture stays inside its 38 by 14 box, both ways round', () => {
  for (const scene of ['idle', 'think', 'search', 'read', 'build', 'run'] as const) {
    for (const facesLeft of [false, true]) {
      for (let tick = 0; tick < 120; tick += 1) {
        const outside = robotAt(scene, tick, facesLeft).filter(r => r.x < 0 || r.y < 0 || r.x + r.width > 38 || r.y + r.height > 14)
        expect(outside).toEqual([])
      }
    }
  }
})
