// A bounded literal shell subset, used only for Claude Bash send wrappers.
// No execution, expansion, script search or output-based command discovery.
const word = /(?:[\w./:@%+=,-]+|'[^']*'|"[^"\\$`]*")+/y
const launcher =
  /^"\$(?:ORCA_CLI_BIN_DIR\/orca|ORCA_CLI_COMMAND|\{ORCA_CLI_COMMAND:-orca\})"(?=[ \t])/

function tokensOf(input) {
  const tokens = []
  for (let i = 0; i < input.length;) {
    if (/[ \t]/.test(input[i])) {
      i++
      continue
    }
    const rest = input.slice(i)
    const op = /^(?:&&|;|\|)/.exec(rest)?.[0]
    // This fd duplication is a whole token, never the end of an option value.
    const fd = (i === 0 || /[ \t]/.test(input[i - 1])) && /^2>&1(?=[ \t|;]|$)/.exec(rest)?.[0]
    word.lastIndex = i
    const raw = op || fd || launcher.exec(rest)?.[0] || word.exec(input)?.[0]
    if (!raw || tokens.length === 1024) return
    tokens.push({
      op: op || fd,
      start: i,
      end: i + raw.length,
      value: raw.replace(/'([^']*)'|"([^"]*)"/g, (_, a, b) => a ?? b)
    })
    i += raw.length
  }
  return tokens
}

function displayCount(words, name) {
  const values = words.map((w) => w.value)
  if (values[0] !== name) return
  const count =
    values.length === 2
      ? /^-([1-9]\d{0,3})$/.exec(values[1])?.[1]
      : values.length === 3 && values[1] === '-n' && /^[1-9]\d{0,3}$/.test(values[2])
        ? values[2]
        : undefined
  return count && Number(count)
}

export function compoundSend(input) {
  const tokens = tokensOf(input)
  if (!tokens?.length) return
  const pipelines = [[[]]]
  for (const token of tokens) {
    const pipeline = pipelines.at(-1)
    const words = pipeline.at(-1)
    if (['&&', ';', '|'].includes(token.op)) {
      if (!words.length) return
      if (token.op === '|') pipeline.push([])
      else pipelines.push([[]])
    } else {
      words.push(token)
      if (words.length > 128) return
    }
  }
  let statusOutput = false
  for (const pipeline of pipelines.slice(0, -1)) {
    const words = pipeline[0]
    if (words.some((w) => w.op) || !words.length) return
    const values = words.map((w) => w.value)
    // These prefixes either emit no stdout or Git's framed short-status rows.
    // Arbitrary producers (cat, printf, npm, scripts, etc.) could print an old
    // receipt even when an && send never ran. Do not attribute their output.
    const quiet =
      pipeline.length === 1 &&
      ((values.length === 1 && ['true', 'false'].includes(values[0])) ||
        (values.length === 2 && values[0] === 'cd' && values[1].startsWith('/')))
    const status =
      values.length === 3 &&
      values[0] === 'git' &&
      values[1] === 'status' &&
      values[2] === '--short' &&
      (pipeline.length === 1 || (pipeline.length === 2 && displayCount(pipeline[1], 'head')))
    if (!quiet && !status) return
    statusOutput ||= Boolean(status)
  }
  const last = pipelines.at(-1)
  const words = last[0]
  if (!words.length || last.length > 2 || (last.length === 2 && !displayCount(last[1], 'tail')))
    return
  if (words.at(-1).op === '2>&1') words.pop()
  if (!words.length || words.some((w) => w.op)) return
  // The existing Orca argument/identity parser verifies this exact simple command.
  return {
    command: input.slice(words[0].start, words.at(-1).end),
    statusOutput
  }
}

export function compoundOutput(output, statusOutput) {
  if (statusOutput) {
    // Git quotes unusual filenames; each short-status record retains two status
    // columns and a space. A receipt-looking filename is still a status record.
    output = output.replace(/^(?:(?:[ MTARCUD][ MTARCUD]|\?\?|!!) [^\r\n]*\r?\n)*/, '')
  }
  // Claude normally removes a final newline, including for a one-line receipt.
  // A bare EOF id could also be a cut ID prefix: only a same-ID consuming check
  // may confirm it. Keep the existing multiline and complete JSON paths.
  const needsCheck = /^messageId=\S+$/.test(output)
  if (!needsCheck && !output.startsWith('{') && !/^messageId=[^\r\n]+\r?\n/.test(output)) return
  if ((output.match(/^messageId=/gm)?.length ?? 0) > 1) return
  return { output, needsCheck }
}
