// The desktop app's `mori agents`, a bundle of its own that mori-mcp-bridge or the AppImage runs
// on Electron as Node.js.

import { runAgentsCli } from './agents-cli'
import { endWithOutput } from './closed-output'

// What comes before `agents` depends on whether a script or an expression loaded this file.
const args = process.argv.slice(process.argv.indexOf('agents') + 1)
const stop = new AbortController()
endWithOutput(false)
process.once('SIGINT', () => stop.abort())
runAgentsCli(args, { signal: stop.signal }).then(
  (code) => {
    process.exitCode = code
  },
  (error: unknown) => {
    process.stderr.write(`mori agents: ${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  },
)
