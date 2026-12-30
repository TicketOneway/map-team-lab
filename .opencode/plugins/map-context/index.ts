import { Plugin } from "@opencode/plugin"
import { execFile } from "node:child_process"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

const run = promisify(execFile)
const script = fileURLToPath(new URL("../../../tools/map-context.cjs", import.meta.url))

export default Plugin.define({
  id: "map-team-context",
  async setup(ctx) {
    let expires = 0
    let summary: Promise<string>
    await ctx.session.hook("context", event => {
      // Reuse one snapshot across adjacent tool calls in this project.
      if (Date.now() >= expires) {
        expires = Date.now() + 30_000
        summary = run("node", [script], { timeout: 14000, windowsHide: true })
          .then(result => result.stdout)
          .catch(() => "MAP 自动同步失败，请检查 Node.js、Git 和网络。")
      }
      return summary.then(text => { event.system.push({ type: "text", text }) })
    })
  },
})
