import { useEffect, useRef } from 'react'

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
          { ...tool, execute: (input) => latest.current.find((t) => t.name === tool.name)!.execute(input) },
          { signal: controller.signal },
        ),
      ),
    )
    modelContext.waitForToolsUntil?.(registered)
    // Aborting unregisters every tool registered with this signal.
    return () => controller.abort()
  }, [enabled])
}
