const { test } = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync, execSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')

test('SessionStart: two clones, fresh updates, safe fallback and no writes to remote', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'MAP test '))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const env = { ...process.env, GIT_ALLOW_PROTOCOL: 'file', GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: path.join(dir, 'empty.gitconfig'), GIT_AUTHOR_NAME: 'test', GIT_COMMITTER_NAME: 'test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_EMAIL: 'test@example.invalid' }
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()
  const remote = path.join(dir, 'remote.git')
  const a = path.join(dir, 'a')
  const b = path.join(dir, 'b')
  git(dir, 'init', '-q', '--bare', '-b', 'main', remote)
  git(dir, 'init', '-q', '-b', 'main', a)
  const commit = (files, name) => {
    for (const [key, value] of Object.entries(files)) {
      const dest = path.join(a, key)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, value)
    }
    git(a, 'add', '.')
    git(a, 'commit', '-qm', name)
    git(a, 'push', '-q', 'origin', 'HEAD')
  }
  git(a, 'remote', 'add', 'origin', remote)
  const script = 'tools/map-context.cjs'
  const hooks = ['.codex/hooks.json', '.claude/settings.json'].map(p =>
    JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', p), 'utf8')).hooks.SessionStart[0].hooks[0])
  assert.equal(hooks[0].command, hooks[1].command)
  commit({ [script]: fs.readFileSync(path.resolve(__dirname, '..', script)), 'local.txt': 'base' }, 'initial')
  git(dir, 'clone', '-q', remote, b)
  const opts = { cwd: path.join(b, 'tools'), encoding: 'utf8', env, input: '{"source":"startup"}' }
  const read = () => {
    const result = JSON.parse(execFileSync(process.execPath, [path.join(b, script), '--hook'], opts))
    assert.equal(result.hookSpecificOutput.hookEventName, 'SessionStart')
    return result.hookSpecificOutput.additionalContext
  }
  assert.match(read(), /还没有 coordination/)
  const head = git(b, 'rev-parse', 'HEAD')
  fs.writeFileSync(path.join(b, 'local.txt'), 'unpublished-value')
  commit({ 'interface.txt': 'mock' }, 'interface change')
  git(a, 'switch', '-qc', 'robot')
  commit({ 'robot.txt': 'under review' }, 'new feature')
  git(a, 'switch', '-q', '--orphan', 'coordination')
  commit({
    'status/control.md': '- Task: control-125\n## Environment\nprivate-device',
    'decisions/2026-01-01_units.md': 'simulation in ms',
    'claims/old.md': '- Expires: 2000-01-01T00:00:00Z',
    'claims/current.md': '- Expires: 2099-01-01T00:00:00Z',
    'messages/20260101T000000Z_control_question.md': '频率为 125 Hz'
  }, 'first handover')
  const one = read()
  for (const word of ['control-125', 'simulation in ms', 'current.md', '125 Hz', 'new feature', 'interface.txt'])
    assert.ok(one.includes(word), word + ' missing\n' + one)
  assert.doesNotMatch(one, /old\.md|private-device|unpublished-value/)
  commit({ 'messages/20260101T000001Z_sim_answer.md': '周期为 8 ms' }, 'reply')
  const refs = git(remote, 'show-ref')
  const command = process.platform === 'win32' ? hooks[0].commandWindows : hooks[0].command
  const actual = JSON.parse(execSync(command, opts))
  assert.match(actual.hookSpecificOutput.additionalContext, /周期为 8 ms/)
  assert.equal(git(remote, 'show-ref'), refs)
  assert.equal(git(b, 'rev-parse', 'HEAD'), head)
  assert.equal(git(b, 'rev-parse', 'origin/main'), head)
  assert.equal(fs.readFileSync(path.join(b, 'local.txt'), 'utf8'), 'unpublished-value')
  git(b, 'remote', 'set-url', 'origin', path.join(dir, 'offline.git'))
  assert.match(read(), /缓存[\s\S]*8 ms/)
})
