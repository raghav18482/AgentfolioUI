import { useEffect, useRef } from 'react'

/**
 * Runs a tool, turning a failure into `{ error }`: Chrome reports a thrown error
 * to the agent only as "Tool execution failed", hiding the reason.
 */
export async function runTool(tool: ModelContextTool, input: Record<string, any>) {
  try {
    return await tool.execute(input)
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
}

/**
 * Exposes `tools` to in-browser AI agents (WebMCP) while the calling component
 * is mounted and `enabled`; a no-op in browsers without `document.modelContext`.
 *
 * Names and schemas are fixed when registered, but each call runs the latest
 * render's `execute`, so callers can pass a fresh array every render.
 */
export function useWebMcpTools(tools: ModelContextTool[], enabled = true) {
  const latest = useRef(tools)
  useEffect(() => {
    latest.current = tools
  })

  useEffect(() => {
    const modelContext = document.modelContext
    if (!enabled || !modelContext) return
    const controller = new AbortController()
    const registered = Promise.allSettled(
      latest.current.map(async (tool) =>
        modelContext.registerTool(
          { ...tool, execute: (input) => runTool(latest.current.find((t) => t.name === tool.name)!, input) },
          { signal: controller.signal },
        ),
      ),
    )
    modelContext.waitForToolsUntil?.(registered)
    // Aborting unregisters every tool registered with this signal.
    return () => controller.abort()
  }, [enabled])
}
