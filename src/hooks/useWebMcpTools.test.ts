import { describe, expect, it } from 'vitest'
import { runTool } from './useWebMcpTools'

const tool = (execute: ModelContextTool['execute']): ModelContextTool => ({ name: 't', description: 't', execute })

describe('runTool', () => {
  it('passes results through', async () => {
    expect(await runTool(tool(async ({ n }) => n * 2), { n: 2 })).toBe(4)
  })

  it('turns thrown and rejected errors into a readable { error }', async () => {
    expect(await runTool(tool(() => { throw new Error('Unknown page: /x') }), {})).toEqual({ error: 'Unknown page: /x' })
    expect(await runTool(tool(() => Promise.reject(new Error('Not signed in'))), {})).toEqual({ error: 'Not signed in' })
  })
})
