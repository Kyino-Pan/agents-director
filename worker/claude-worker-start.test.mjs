import assert from 'node:assert/strict'
import { test } from 'node:test'
import activate, { deactivate } from './main.mjs'
import { actionOf } from './route-evidence.mjs'

const NOW = Date.parse('2026-12-02T05:20:46Z')
const command =
  'orca orchestration worker-start --environment local --spec-file /fixture/PRIVATE.md --task-title "PRIVATE task" --worktree path:/fixture/child --agent devin --json'
const suffix = ' 2>&1 | tail -40'
const ready = {
  ok: true,
  result: {
    dispatchId: 'ctx_fixture',
    taskId: 'task_fixture',
    state: 'ready',
    mode: 'terminal',
    terminal: 'term_child'
  }
}
const wrapped = (response = ready) => ({
  stdout: JSON.stringify(response),
  stderr: '',
  interrupted: false,
  isImage: false,
  noOutputExpected: false
})

// Synthetic public host and Claude Bash tool_response shape, not incident raw hooks.
async function fixture(t) {
  const f = { now: NOW, child: false, global: false, calls: [] }
  const clock = t.mock.method(Date, 'now', () => f.now)
  const workspaces = ['parent', 'child', 'other'].map((id) => ({
    id,
    name: 'Same workspace label',
    hostId: 'local',
    projectId: 'p'
  }))
  const parent = {
    agent: 'claude',
    terminalId: 'term_parent',
    sessionId: 'parent-session',
    title: 'Same task label',
    state: 'working'
  }
  f.summary = {
    agent: 'devin',
    sessionId: 'child-session',
    workspaceId: 'child',
    createdAt: NOW + 1000,
    updatedAt: NOW + 3000
  }
  const hooks = new Map()
  const handlers = new Map()
  const storage = new Map()
  const api = {
    host: {
      async call(method, params) {
        f.calls.push({ method, params })
        if (method === 'workspace.list') return { workspaces, truncated: false }
        if (method === 'project.list') return { projects: [], truncated: false }
        if (method === 'agents.list') {
          if (params.workspaceId === 'parent') return { agents: [parent] }
          return {
            agents:
              f.child && ['child', 'other'].includes(params.workspaceId)
                ? [
                    {
                      agent: 'devin',
                      terminalId: params.workspaceId === 'child' ? 'term_child' : 'term_other',
                      sessionId: 'child-session',
                      title: 'Same task label',
                      state: 'working'
                    }
                  ]
                : []
          }
        }
        if (method === 'agent.listSessions')
          return {
            sessions: params.workspaceId === 'child' || f.global ? [f.summary] : [],
            truncated: false
          }
        throw new Error('Unexpected host call: ' + method)
      }
    },
    hooks: {
      on(name, handler) {
        hooks.set(name, handler)
        return { dispose() {} }
      }
    },
    events: { on: () => ({ dispose() {} }) },
    panels: { handle: (name, handler) => handlers.set(name, handler), post() {} },
    commands: { register: (name, handler) => handlers.set(name, handler) },
    storage: {
      keys: async () => [...storage.keys()],
      get: async (key) => storage.get(key),
      set: async (key, value) => storage.set(key, value),
      delete: async (key) => storage.delete(key)
    }
  }
  f.snapshot = () => handlers.get('activity.snapshot')({ hideShortTasks: false })
  f.refresh = () => handlers.get('refresh')()
  f.advance = (ms = 1000) => (f.now += ms)
  f.start = (input = command + suffix, output = wrapped()) => {
    const event = Object.freeze({
      agent: 'claude',
      workspaceId: 'parent',
      terminalId: 'term_parent',
      tool: 'Bash',
      callId: 'fixture-call',
      input: Object.freeze({ command: input })
    })
    const after = Object.freeze({ ...event, output: Object.freeze(output) })
    const original = JSON.stringify([event, after])
    assert.equal(hooks.get('agent.tool.before')(event), undefined)
    f.advance()
    assert.equal(hooks.get('agent.tool.after')(after), undefined)
    assert.equal(JSON.stringify([event, after]), original)
  }
  f.scopes = () =>
    f.calls.filter(({ method, params }) => method === 'agent.listSessions' && params.workspaceId)
  f.close = async () => {
    await deactivate()
    clock.mock.restore()
  }
  activate(api)
  await f.snapshot()
  f.advance()
  return f
}

test('Claude Bash worker-start display output links only the verified child across workspaces through registered hooks', async (t) => {
  for (const tail of ['', ' 2>&1', suffix]) {
    const f = await fixture(t)
    try {
      f.start(command + tail)
      const acceptedAt = f.now
      f.child = true
      f.advance()
      await f.refresh()
      const snapshot = await f.snapshot()
      const parent = snapshot.agents.find((row) => row.provider === 'claude')
      const child = snapshot.agents.find((row) => row.terminalHandle === 'term_child')
      const other = snapshot.agents.find((row) => row.terminalHandle === 'term_other')
      assert.equal(child.parentId, parent.id, tail)
      assert.equal(child.spawnedAt, acceptedAt)
      assert.notEqual(child.workspace, parent.workspace)
      assert.equal(other.parentId, undefined)
      assert.equal(other.createdAt, undefined)
      assert.deepEqual(
        f.scopes().map(({ params }) => params),
        [{ workspaceId: 'child', limit: 200 }]
      )
      assert.doesNotMatch(JSON.stringify(snapshot), /PRIVATE|--spec-file|fixture-call|stdout/)
    } finally {
      await f.close()
    }
  }
})

test('display output still needs a complete successful new-terminal receipt, never a pipeline exit status', async (t) => {
  for (const output of [
    { ...wrapped(), stdout: JSON.stringify(ready).slice(12) },
    wrapped({ ...ready, ok: false }),
    wrapped({ ...ready, result: { ...ready.result, state: 'starting' } }),
    wrapped({ ...ready, result: { ...ready.result, mode: 'chat' } }),
    wrapped({ ...ready, result: { ...ready.result, mode: undefined } }),
    wrapped({ ...ready, result: { ...ready.result, taskId: undefined } }),
    wrapped({ ...ready, result: { ...ready.result, reused: true } }),
    wrapped({ ...ready, result: { ...ready.result, replayed: true } }),
    { ...wrapped(), interrupted: true },
    { ...wrapped(), is_error: true }
  ]) {
    const f = await fixture(t)
    try {
      f.start(command + suffix, output)
      f.child = true
      f.advance()
      await f.refresh()
      assert.equal(
        (await f.snapshot()).agents.some((row) => row.parentId),
        false
      )
      assert.deepEqual(f.scopes(), [])
    } finally {
      await f.close()
    }
  }
})

test('display output preserves scoped null creation retries and the independent late-history limit', async (t) => {
  for (const late of [false, true]) {
    const f = await fixture(t)
    try {
      f.summary.createdAt = null
      f.start()
      f.child = true
      f.advance()
      await f.refresh()
      assert.equal(
        (await f.snapshot()).agents.some((row) => row.parentId),
        false
      )
      assert.equal(f.scopes().length, 1)
      for (let index = 0; index < (late ? 25 : 6); index++) {
        f.advance(5000)
        await f.refresh()
        assert.equal(
          (await f.snapshot()).agents.some((row) => row.parentId),
          false
        )
      }
      const before = f.scopes().length
      assert.ok(before >= 2)
      f.summary.createdAt = NOW + 1000
      f.global = late
      for (let index = 0; index < 6; index++) {
        f.advance(5000)
        await f.refresh()
      }
      const child = (await f.snapshot()).agents.find((row) => row.terminalHandle === 'term_child')
      assert.equal(child.createdAt, NOW + 1000)
      assert.equal(Boolean(child.parentId), !late)
      assert.equal(child.spawnedAt, late ? undefined : NOW + 2000)
      assert.equal(f.scopes().length, late ? before : before + 1)
    } finally {
      await f.close()
    }
  }
})

test('the display suffix is limited to the observed Claude Bash JSON worker-start form', () => {
  for (const input of [
    command + ' 2>&1 | tail -20',
    command + ' 2>&1 | cat',
    command + suffix + ' | cat',
    command + suffix + '\n',
    command.replace('--json', '') + suffix,
    command.replace('worker-start', 'send') + suffix
  ])
    assert.equal(actionOf({ agent: 'claude', tool: 'Bash', input: { command: input } }), undefined)
  assert.equal(
    actionOf({ agent: 'devin', tool: 'exec', input: { command: command + suffix } }),
    undefined
  )
})
