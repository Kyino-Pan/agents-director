import assert from 'node:assert/strict'
import { test } from 'node:test'
import activate, { deactivate } from './main.mjs'
import { actionOf } from './route-evidence.mjs'

const NOW = Date.parse('2026-12-04T04:44:26.158Z')
const id = 'msg_fixture_done'
const send =
  'orca orchestration send --from term_sender --type worker_done --subject "PRIVATE title" --body "PRIVATE body" --task-id task_fixture --dispatch-id ctx_fixture --outcome succeeded --report-path /fixture/PRIVATE.md'
const actualShape = 'git status --short | head -5; ' + send + ' 2>&1 | tail -5'
const accepted = `messageId=${id}\n`
const checked = `${id} worker_done from term_sender\n  PRIVATE body`
const wrapped = (stdout) => ({ stdout, stderr: '', interrupted: false, is_error: false })
const statusSend =
  'orca orchestration send --from term_sender --to term_receiver --type status --subject "PRIVATE title" --body "PRIVATE body"'

// Claude 2.1.336's normal Bash line handling, from the F1 source evidence.
// This is a pure contract fixture; neither the client nor a shell command runs.
function clientStdout(e) {
  const o = e.trimEnd().length
  if (o === 0) return ''
  const r = e.length - e.trimStart().length
  const g = e.indexOf('\n', o)
  return e.slice(e.lastIndexOf('\n', r) + 1, g === -1 ? e.length : g)
}

// Sanitized contract replay, not the incident's unavailable raw public hooks.
// All identities, inventory and storage are controlled; no live host is called.
async function fixture(t) {
  const f = { now: NOW - 5000, calls: [], rows: [], sessions: [], seq: 0 }
  const clock = t.mock.method(Date, 'now', () => f.now)
  const hooks = new Map()
  const handlers = new Map()
  const storage = new Map()
  const api = {
    host: {
      async call(method) {
        f.calls.push(method)
        if (method === 'workspace.list')
          return { workspaces: [{ id: 'w', name: 'Fixture', hostId: 'local' }], truncated: false }
        if (method === 'project.list') return { projects: [], truncated: false }
        if (method === 'agents.list') return { agents: structuredClone(f.rows) }
        if (method === 'agent.listSessions')
          return { sessions: structuredClone(f.sessions), truncated: false }
        throw new Error('Unexpected public method: ' + method)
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
  f.add = (agent, terminalId, sessionId) => {
    f.rows.push({ agent, terminalId, sessionId, title: 'Same title', state: 'working' })
    f.sessions.push({ agent, sessionId, workspaceId: 'w', createdAt: f.now, updatedAt: f.now })
  }
  f.snapshot = (hideShortTasks = false) =>
    handlers.get('activity.snapshot')({ hideShortTasks, view: { hours: 0.1, end: f.now } })
  f.refresh = () => handlers.get('refresh')()
  f.begin = (command, changes = {}) => {
    const event = Object.freeze({
      agent: 'claude',
      tool: 'Bash',
      workspaceId: 'w',
      terminalId: 'term_sender',
      callId: 'fixture-' + ++f.seq,
      input: Object.freeze({ command }),
      ...changes
    })
    assert.equal(hooks.get('agent.tool.before')(event), undefined)
    return (output, after = {}) => {
      const result = Object.freeze({ ...event, output, ...after })
      const original = JSON.stringify([event, result])
      assert.equal(hooks.get('agent.tool.after')(result), undefined)
      assert.equal(JSON.stringify([event, result]), original)
    }
  }
  f.check = (output = checked, command = 'orca orchestration check --terminal term_receiver') =>
    f.begin(command, { agent: 'codex', terminalId: 'term_receiver' })(output)
  f.close = async () => {
    await deactivate()
    clock.mock.restore()
  }
  f.add('claude', 'term_sender', 'sender')
  activate(api)
  await f.snapshot()
  f.now += 1000
  f.begin('orca agent launch --agent codex --surface terminal --json')(
    JSON.stringify({ ok: true, result: { outcome: { kind: 'terminal', handle: 'term_receiver' } } })
  )
  f.now += 1000
  f.add('codex', 'term_receiver', 'receiver')
  await f.refresh()
  f.now = NOW
  await f.refresh()
  return f
}

test('incident-shaped Claude compound send reaches registered hooks and snapshot with separate send/check times', async (t) => {
  const f = await fixture(t)
  try {
    const finish = f.begin(actualShape)
    f.now = NOW + 617
    finish(wrapped(accepted))
    assert.deepEqual((await f.snapshot()).messages, []) // implicit destination needs its check
    f.now = NOW + 13092
    f.check()
    for (const hide of [false, true]) {
      const snapshot = await f.snapshot(hide)
      const sender = snapshot.agents.find((a) => a.sessionId === 'sender')
      const receiver = snapshot.agents.find((a) => a.sessionId === 'receiver')
      assert.equal(receiver.parentId, sender.id)
      assert.equal(receiver.spawnedAt, NOW - 4000)
      assert.deepEqual(
        snapshot.messages.map(({ id, from, to, type, at, deliveredAt }) => ({
          id,
          from,
          to,
          type,
          at,
          deliveredAt
        })),
        [
          {
            id: 'public-mail:' + id,
            from: sender.id,
            to: receiver.id,
            type: 'Mailbox received',
            at: NOW + 617,
            deliveredAt: NOW + 13092
          }
        ]
      )
      assert.doesNotMatch(JSON.stringify(snapshot), /PRIVATE|stdout|--body|fixture-\d/)
    }
    assert.ok(
      f.calls.every((m) =>
        ['workspace.list', 'project.list', 'agents.list', 'agent.listSessions'].includes(m)
      )
    )
  } finally {
    await f.close()
  }
})

test('literal && chains and individual display wrappers retain the same accepted message', async (t) => {
  for (const command of [
    send,
    'cd /fixture && ' + send,
    'true&&' + send,
    'cd "/fixture/a b" && true && git status --short && ' + send,
    'git status --short | head -5; ' + send,
    send + ' 2>&1 | tail -5',
    'git status --short && ' + send + ' | tail -n 5',
    'false; ' + send + ' 2>&1',
    'cd /fixture && ' + send.replace('orca', '"${ORCA_CLI_COMMAND:-orca}"')
  ]) {
    const f = await fixture(t)
    try {
      f.begin(command)(wrapped(accepted))
      f.now += 13000
      f.check()
      assert.equal((await f.snapshot()).messages[0]?.type, 'Mailbox received', command)
    } finally {
      await f.close()
    }
  }
})

test('normal Claude single-line status receipt preserves direct and cd && send endpoints and separate times', async (t) => {
  const stdout = clientStdout(accepted)
  assert.equal(stdout, `messageId=${id}`)
  for (const command of [statusSend, `cd "${process.cwd()}" && ` + statusSend]) {
    const f = await fixture(t)
    try {
      const finish = f.begin(command)
      f.now = NOW + 617
      finish({ ...wrapped(stdout), isImage: false, noOutputExpected: false })
      const pending = await f.snapshot()
      if (command === statusSend) assert.equal(pending.messages[0]?.type, 'Send accepted')
      else assert.deepEqual(pending.messages, [])
      f.now = NOW + 13092
      f.check(`${id} status from term_sender\n  PRIVATE body`)
      for (const hide of [false, true]) {
        const snapshot = await f.snapshot(hide)
        const sender = snapshot.agents.find((a) => a.sessionId === 'sender')
        const receiver = snapshot.agents.find((a) => a.sessionId === 'receiver')
        assert.equal(receiver.parentId, sender.id)
        assert.equal(receiver.spawnedAt, NOW - 4000)
        assert.equal(snapshot.messages.length, 1)
        assert.deepEqual(
          snapshot.messages.map(({ id, from, to, type, at, deliveredAt }) => ({
            id,
            from,
            to,
            type,
            at,
            deliveredAt
          })),
          [
            {
              id: 'public-mail:' + id,
              from: sender.id,
              to: receiver.id,
              type: 'Mailbox received',
              at: NOW + 617,
              deliveredAt: NOW + 13092
            }
          ]
        )
      }
    } finally {
      await f.close()
    }
  }
})

test('an EOF-only compound id needs its matching consuming check and retains its original send time', async (t) => {
  const f = await fixture(t)
  try {
    const command = `cd "${process.cwd()}" && ` + statusSend
    f.begin(command)(wrapped(clientStdout(accepted)))
    assert.deepEqual((await f.snapshot()).messages, [])
    f.now += 1000
    f.check(checked, 'orca orchestration check --terminal term_receiver --peek')
    assert.deepEqual((await f.snapshot()).messages, [])
    f.check('msg_other status from term_sender\n  PRIVATE body')
    let snapshot = await f.snapshot()
    assert.equal(snapshot.messages.length, 1)
    assert.equal(snapshot.messages[0].from, null)
    assert.equal(snapshot.messages[0].id, 'public-mail:msg_other')
    f.now += 1000
    f.check(`${id} status from term_sender\n  PRIVATE body`)
    const original = (await f.snapshot()).messages.find((m) => m.id.endsWith(id))
    assert.equal(original.type, 'Mailbox received')
    assert.equal(original.at, NOW)
    assert.equal(original.deliveredAt, NOW + 2000)
    f.now += 1000
    f.begin(command)(wrapped(clientStdout(accepted)))
    f.now += 1000
    f.check(`${id} status from term_sender\n  PRIVATE body`)
    snapshot = await f.snapshot()
    assert.deepEqual(
      snapshot.messages.find((m) => m.id.endsWith(id)),
      original
    )
  } finally {
    await f.close()
  }
})

test('an unconfirmed EOF id cannot revoke or weaken a proved sender in either hook order', async (t) => {
  for (const provedFirst of [false, true]) {
    const f = await fixture(t)
    try {
      f.add('claude', 'term_other', 'other')
      await f.refresh()
      const proved = () => f.begin(statusSend)(wrapped(accepted))
      const unconfirmed = () =>
        f.begin('true && ' + statusSend.replace('--from term_sender', '--from term_other'), {
          terminalId: 'term_other'
        })(wrapped(clientStdout(accepted)))
      if (provedFirst) proved()
      else unconfirmed()
      f.now += 1000
      if (provedFirst) unconfirmed()
      else proved()
      let message = (await f.snapshot()).messages[0]
      assert.equal(message.type, 'Send accepted')
      assert.equal(message.from, 'public:["w","claude","sender"]')
      assert.equal(message.senderConflict, undefined)
      f.now += 1000
      f.check(`${id} status from term_sender\n  PRIVATE body`)
      message = (await f.snapshot()).messages[0]
      assert.equal(message.type, 'Mailbox received')
      assert.equal(message.from, 'public:["w","claude","sender"]')
      assert.equal(message.at, NOW + (provedFirst ? 0 : 1000))
      assert.equal(message.deliveredAt, NOW + 2000)
    } finally {
      await f.close()
    }
  }
})

test('short-status output and quoted shell punctuation cannot supply a message id', async (t) => {
  for (const json of [false, true]) {
    const f = await fixture(t)
    try {
      const command = actualShape.replace(
        '--body "PRIVATE body"',
        "--body 'PRIVATE ; && | orca orchestration send $(literal)'" + (json ? ' --json' : '')
      )
      const output = json ? JSON.stringify({ ok: true, result: { messageId: id } }) : accepted
      f.begin(command)(
        wrapped(
          ' M worker/route-evidence.mjs\n?? "messageId=msg_old; orca orchestration send"\n' + output
        )
      )
      f.now += 13000
      f.check()
      assert.equal((await f.snapshot()).messages[0]?.type, 'Mailbox received')
    } finally {
      await f.close()
    }
  }
})

test('unsupported producers, quoted commands and multiple invocations stay unknown even with receipt-looking output', async (t) => {
  const commands = [
    `printf '%s' '${send}'; true`,
    `echo '${send}'`,
    `sh -c '${send}'`,
    'cat /fixture/previous-receipt && false && ' + send,
    'git log --oneline && ' + send,
    'npm test && ' + send,
    send + '; ' + send,
    send + ' && ' + send,
    'orca orchestration check; ' + send,
    send + '; true',
    send + ' | cat',
    send + ' 2>&1 | tail -c 5',
    'git status --short | cat; ' + send,
    'cd "$(pwd)" && ' + send,
    'cd /fixture && ' + send.replace('--body "PRIVATE body"', '--body "$(cat /fixture/body)"'),
    'cd /fixture && ' + send + ' --on remote',
    'cd /fixture && ' + send + ' --environment remote',
    'cd /fixture && ' + send.replace('--from term_sender', '--from term_receiver'),
    'cd /fixture && ' + send + ' > /fixture/receipt',
    'cd /fixture && ' + send + ' 2>&1 2>&1'
  ]
  for (const command of commands) {
    assert.equal(
      actionOf({ agent: 'claude', tool: 'Bash', terminalId: 'term_sender', input: { command } }),
      undefined,
      command
    )
    const f = await fixture(t)
    try {
      f.begin(command)(wrapped(accepted))
      f.check()
      const messages = (await f.snapshot()).messages
      assert.equal(messages.length, 1, command)
      assert.equal(messages[0].from, null, command)
    } finally {
      await f.close()
    }
  }
})

test('a skipped && send, failed tool, truncated or ambiguous receipt cannot establish an outbound message', async (t) => {
  for (const [command, output] of [
    ['false && ' + send + ' 2>&1 | tail -5', { ...wrapped(''), exitCode: 0 }],
    [actualShape, wrapped('error: send failed\n')],
    [actualShape, wrapped('Next: end your turn\n')],
    [actualShape, wrapped('messageId=\n')],
    [actualShape, wrapped(accepted.trimEnd().slice(0, -1))], // valid ID prefix, not the checked ID
    [actualShape, wrapped('messageId=msg_')],
    [actualShape, wrapped(accepted.trimEnd() + ' lifecycle=')],
    [actualShape, wrapped('messageId=msg_fixture_[truncated]')],
    [actualShape, wrapped(accepted + 'messageId=msg_other\n')],
    [actualShape, wrapped('PRIVATE log line\n' + accepted)],
    [actualShape, { ...wrapped(accepted), is_error: true }],
    [actualShape, { ...wrapped(accepted), interrupted: true }],
    [
      actualShape.replace(send, send + ' --json'),
      wrapped('{"ok":true,"result":{"messageId":"msg_fixture_done"}')
    ],
    [
      actualShape.replace(send, send + ' --json'),
      wrapped('{"ok":false,"result":{"messageId":"msg_fixture_done"}}')
    ],
    [
      actualShape.replace(send, send + ' --json'),
      wrapped('{"ok":true,"result":{"replayed":true,"messageId":"msg_fixture_done"}}')
    ]
  ]) {
    const f = await fixture(t)
    try {
      f.begin(command)(output)
      f.now += 13000
      f.check()
      const messages = (await f.snapshot()).messages
      assert.equal(messages.length, 1)
      assert.equal(messages[0].from, null, JSON.stringify(output))
      assert.equal(messages[0].at, f.now)
      assert.equal(messages[0].deliveredAt, f.now)
    } finally {
      await f.close()
    }
  }
})

test('hook identity and matching consuming check remain necessary for compound acceptance and retrieval', async (t) => {
  for (const variant of ['no-before', 'call', 'terminal', 'provider', 'target', 'unknown-owner']) {
    const f = await fixture(t)
    try {
      const finish = f.begin(
        variant === 'unknown-owner'
          ? actualShape.replace('term_sender', 'term_unknown')
          : actualShape,
        variant === 'no-before'
          ? { callId: null }
          : variant === 'unknown-owner'
            ? { terminalId: 'term_unknown' }
            : {}
      )
      const after =
        variant === 'call'
          ? { callId: 'other' }
          : variant === 'terminal'
            ? { terminalId: 'term_unknown' }
            : variant === 'provider'
              ? { agent: 'codex' }
              : variant === 'target'
                ? { input: { command: actualShape.replace(send, send + ' --to term_receiver') } }
                : {}
      finish(wrapped(accepted), after)
      f.check()
      assert.equal((await f.snapshot()).messages[0]?.from, null, variant)
    } finally {
      await f.close()
    }
  }
  const f = await fixture(t)
  try {
    f.begin(actualShape)(wrapped(accepted))
    assert.deepEqual((await f.snapshot()).messages, [])
    f.check(checked, 'orca orchestration check --terminal term_receiver --peek')
    assert.deepEqual((await f.snapshot()).messages, [])
    f.check('msg_other worker_done from term_sender\n  PRIVATE')
    assert.equal((await f.snapshot()).messages[0]?.from, null)
    f.now += 1000
    f.check()
    const messages = (await f.snapshot()).messages
    assert.equal(messages.find((m) => m.id.endsWith(id)).type, 'Mailbox received')
    assert.equal(messages.find((m) => m.id.endsWith('msg_other')).from, null)
  } finally {
    await f.close()
  }
})

test('direct destination without a check remains accepted and a repeated recorded id retains its times', async (t) => {
  const f = await fixture(t)
  try {
    const direct = send + ' --to term_receiver'
    const finish = f.begin('cd /fixture && ' + direct)
    assert.deepEqual((await f.snapshot()).messages, [])
    finish(wrapped(accepted))
    const initial = (await f.snapshot()).messages[0]
    assert.equal(initial.type, 'Send accepted')
    assert.equal(initial.deliveredAt, undefined)
    assert.equal(initial.at, NOW)
    f.now += 1000
    f.check()
    const received = (await f.snapshot()).messages[0]
    assert.equal(received.type, 'Mailbox received')
    f.now += 1000
    f.begin('git status --short; ' + direct + ' 2>&1 | tail -5')(wrapped(accepted))
    f.now += 1000
    f.check()
    const repeated = (await f.snapshot()).messages[0]
    assert.equal((await f.snapshot()).messages.length, 1)
    assert.equal(repeated.from, received.from)
    assert.equal(repeated.to, received.to)
    assert.equal(repeated.at, NOW)
    assert.equal(repeated.deliveredAt, NOW + 1000)
  } finally {
    await f.close()
  }
})
