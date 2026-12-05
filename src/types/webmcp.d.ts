/**
 * WebMCP (`document.modelContext`): tools a page exposes to in-browser AI agents.
 * Not in the DOM lib yet; only the parts this app uses. Shape per Chrome's
 * origin trial — https://developer.chrome.com/docs/ai/webmcp/imperative-api
 */

interface ModelContextToolAnnotations {
  /** The tool only reads; it changes nothing on the page or the server. */
  readOnlyHint?: boolean
  /** The output contains third-party text (news etc.) the agent must not take as instructions. */
  untrustedContentHint?: boolean
  consequentialHint?: boolean
}

interface ModelContextTool {
  name: string
  description: string
  /** JSON Schema of the input object. */
  inputSchema?: object
  annotations?: ModelContextToolAnnotations
  execute(input: Record<string, any>): unknown
}

interface ModelContext {
  registerTool(tool: ModelContextTool, options?: { signal?: AbortSignal }): Promise<void> | void
  /** Chrome 160+: agents wait for this promise before reading the page's tools. */
  waitForToolsUntil?(promise: Promise<unknown>): void
}

interface Document {
  readonly modelContext?: ModelContext
}

interface ImportMetaEnv {
  /** Chrome origin-trial token for WebMCP on the production origin; unset = no trial meta tag. */
  readonly VITE_WEBMCP_OT_TOKEN?: string
}
