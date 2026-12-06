import { comparePrepayment, compareSipLumpSum, planGoal, projectInflation, type CalcResult } from '@/lib/academy/calculators'
import { searchTerms } from '@/lib/academy/glossarySearch'
import { TERM_CATEGORIES, TERMS } from './content'

const RATE = 'Annual percentage, e.g. 8 for 8%'

/** Whole rupees for agents, as the page shows them; `…Pct` fields keep 2 decimals. */
function rounded(result: object) {
  return Object.fromEntries(
    Object.entries(result).map(([key, value]) => {
      const round = (n: number) => (key.endsWith('Pct') ? Math.round(n * 100) / 100 : Math.round(n))
      return [key, Array.isArray(value) ? value.map(round) : typeof value === 'number' ? round(value) : value]
    }),
  )
}

/**
 * A WebMCP tool over one of the Academy calculators. Agents send numbers; the
 * calculators take the strings a form would, and validate them the same way.
 */
function calculatorTool<K extends string, R extends object>(
  name: string,
  description: string,
  fields: Record<K, string>,
  run: (inputs: Record<K, string>) => CalcResult<K, R>,
  extraProperties: Record<string, object> = {},
): ModelContextTool {
  const keys = [...Object.keys(fields), ...Object.keys(extraProperties)]
  return {
    name,
    description: `${description} Hypothetical projection from the given assumptions, not a forecast or advice. Amounts in rupees.`,
    inputSchema: {
      type: 'object',
      properties: {
        ...Object.fromEntries(Object.entries(fields).map(([k, d]) => [k, { type: 'number', description: d }])),
        ...extraProperties,
      },
      required: Object.keys(fields),
    },
    annotations: { readOnlyHint: true },
    execute(input) {
      const strings = Object.fromEntries(keys.map((k) => [k, input?.[k] == null ? '' : String(input[k])]))
      const out = run(strings as Record<K, string>)
      return out.ok ? rounded(out.result) : { errors: out.errors }
    },
  }
}

export const CALCULATOR_TOOLS: ModelContextTool[] = [
  calculatorTool(
    'plan_goal',
    'Monthly SIP needed to reach a future goal (education, house) whose cost grows with inflation.',
    {
      costToday: 'Cost of the goal in today’s money',
      years: 'Whole years until the goal',
      inflationPct: `Inflation of the goal’s cost. ${RATE}`,
      savedSoFar: 'Amount already saved towards it (0 if none)',
      returnPct: `Expected investment return. ${RATE}`,
    },
    planGoal,
  ),
  calculatorTool(
    'compare_sip_vs_lump_sum',
    'Compares investing a total amount at once versus spread as equal monthly SIP instalments.',
    {
      total: 'Total amount to invest',
      years: 'Whole years of the horizon',
      returnPct: `Expected investment return. ${RATE}`,
    },
    compareSipLumpSum,
  ),
  calculatorTool(
    'project_inflation',
    'What an amount will cost in the future after inflation, and what it grows to if invested.',
    {
      amount: 'Amount in today’s money',
      years: 'Whole years ahead',
      inflationPct: `Inflation. ${RATE}`,
      returnPct: `Expected investment return. ${RATE}`,
    },
    projectInflation,
  ),
  calculatorTool(
    'compare_loan_prepay_vs_invest',
    'Compares prepaying part of a loan against investing the same amount instead.',
    {
      outstanding: 'Outstanding loan principal',
      ratePct: `Loan interest rate. ${RATE}`,
      months: 'Remaining tenure in months',
      prepayment: 'One-time prepayment amount',
      returnPct: `Expected investment return if invested instead. ${RATE}`,
    },
    (i) => comparePrepayment({ ...i, mode: (i as Record<string, string>).mode === 'emi' ? 'emi' : 'tenure' }),
    {
      mode: {
        type: 'string',
        enum: ['tenure', 'emi'],
        description: 'After prepaying, shorten the tenure (default) or lower the EMI',
      },
    },
  ),
]

export const GLOSSARY_TOOL: ModelContextTool = {
  name: 'search_glossary',
  description: 'Searches the Agentfolio financial glossary (Indian personal finance and investing terms) and returns matching definitions.',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Term or words to look for, e.g. "XIRR" or "expense ratio"' },
      category: { type: 'string', enum: TERM_CATEGORIES, description: 'Optional: only terms in this category' },
    },
    required: ['query'],
  },
  annotations: { readOnlyHint: true },
  execute({ query, category }) {
    return searchTerms(TERMS, String(query ?? ''), TERM_CATEGORIES.find((c) => c === category) ?? null)
      .slice(0, 10)
      .map((t) => ({ term: t.term, aka: t.aka, category: t.category, definition: t.definition, url: `/learn/glossary#${t.id}` }))
  },
}
