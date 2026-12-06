import { describe, expect, it } from 'vitest'
import { CALCULATOR_TOOLS, GLOSSARY_TOOL } from './webmcpTools'

const tool = (name: string) => CALCULATOR_TOOLS.find((t) => t.name === name)!

describe('WebMCP academy tools', () => {
  it('runs a calculator from numeric agent input', () => {
    const out = tool('plan_goal').execute({ costToday: 2000000, years: 12, inflationPct: 8, savedSoFar: 300000, returnPct: 10 }) as {
      monthlyNeeded: number
    }
    expect(out.monthlyNeeded).toBe(15149)
  })

  it('rounds amounts to whole rupees but keeps decimals on percentages', () => {
    const out = tool('project_inflation').execute({ amount: 100000, years: 10, inflationPct: 6, returnPct: 9 }) as {
      futureCost: number
      realReturnPct: number
      nominalByYear: number[]
    }
    expect(Number.isInteger(out.futureCost)).toBe(true)
    expect(out.nominalByYear.every(Number.isInteger)).toBe(true)
    expect(out.realReturnPct).toBe(2.83) // 1.09 / 1.06 − 1
  })

  it('returns field errors instead of throwing on bad or missing input', () => {
    const out = tool('plan_goal').execute({ costToday: 2000000, years: 0 }) as { errors: Record<string, string> }
    expect(Object.keys(out.errors)).toEqual(expect.arrayContaining(['years', 'inflationPct', 'savedSoFar', 'returnPct']))
  })

  it('passes the prepayment mode through', () => {
    const base = { outstanding: 3000000, ratePct: 8.5, months: 240, prepayment: 500000, returnPct: 10 }
    expect(tool('compare_loan_prepay_vs_invest').execute({ ...base, mode: 'emi' })).not.toHaveProperty('errors')
    expect(tool('compare_loan_prepay_vs_invest').execute(base)).not.toHaveProperty('errors')
  })

  it('searches the glossary', () => {
    const out = GLOSSARY_TOOL.execute({ query: 'CTC' }) as { url: string }[]
    expect(out[0].url).toBe('/learn/glossary#ctc-vs-take-home')
  })
})
