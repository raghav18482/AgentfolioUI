import { Suspense, useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Navbar } from './Navbar'
import { fetchOrders, fetchPortfolio, fetchPositions } from '@/api/portfolio'
import { useCurrentUser } from '@/hooks/useSession'
import { useWebMcpTools } from '@/hooks/useWebMcpTools'
import { Footer } from './Footer'
import { ToastContainer } from '@/components/ui/Toast'
import { Spinner } from '@/components/ui/Spinner'

/**
 * Start each page at the top, as a full page load would. A URL with a hash
 * (`/learn/metrics#how-it-works`) is left alone so the page can scroll to its anchor.
 */
function useScrollToTopOnNavigate() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
}

/** Pages an agent may open; the ones after `/connect` need a signed-in user. */
const AGENT_PAGES = [
  '/', '/learn', '/learn/glossary', '/learn/calculators', '/learn/trading-lab', '/learn/metrics', '/setup', '/connect',
  '/dashboard', '/positions', '/orders', '/analytics', '/agent', '/news', '/research', '/sectors', '/trading',
]

const NO_INPUT = { type: 'object', properties: {} }

/** WebMCP tools available on every page: navigation, and the user's own portfolio once signed in. */
function useAppWebMcpTools() {
  const navigate = useNavigate()
  const signedIn = !!useCurrentUser()

  useWebMcpTools([
    {
      name: 'open_page',
      description: 'Opens a page of the Agentfolio app. Portfolio pages (dashboard onwards) need the user to be signed in.',
      inputSchema: {
        type: 'object',
        properties: { page: { type: 'string', enum: AGENT_PAGES } },
        required: ['page'],
      },
      execute({ page }) {
        if (!AGENT_PAGES.includes(page)) throw new Error(`Unknown page: ${page}`)
        navigate(page)
        return `Opened ${page}`
      },
    },
  ])

  useWebMcpTools(
    [
      {
        name: 'get_portfolio',
        description: 'The signed-in user’s holdings with analytics: values, P&L, allocation and sector split.',
        inputSchema: NO_INPUT,
        annotations: { readOnlyHint: true },
        execute: () => fetchPortfolio(),
      },
      {
        name: 'get_positions',
        description: 'The signed-in user’s open positions and their total P&L.',
        inputSchema: NO_INPUT,
        annotations: { readOnlyHint: true },
        execute: () => fetchPositions(),
      },
      {
        name: 'get_orders',
        description: 'The signed-in user’s orders for today, with their status.',
        inputSchema: NO_INPUT,
        annotations: { readOnlyHint: true },
        execute: () => fetchOrders(),
      },
    ],
    signedIn,
  )
}

export function AppLayout() {
  useScrollToTopOnNavigate()
  useAppWebMcpTools()

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Suspense fallback={<Spinner size="lg" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <ToastContainer />
    </div>
  )
}
