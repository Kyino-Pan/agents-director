export default {
  'Agent column width': 'エージェント列の幅',
  'Drag or use Left and Right arrow keys to resize the agent column':
    'ドラッグまたは左右の矢印キーでエージェント列の幅を調整',
  'This pin list is full. Unpin an item and try again.':
    'このリストはいっぱいです。項目のピン留めをひとつ解除して、もう一度お試しください。',
  'Could not save this preference. Try again.':
    '設定を保存できませんでした。もう一度お試しください。',
  'Saved preferences are unavailable.': '保存済みの設定を読み込めません。',
  'Version unavailable': 'バージョン不明',
  Connecting: '接続中',
  'Find an agent, ID or workspace': 'エージェント、ID、ワークスペースを検索',
  'Find name, ID or workspace…': '名前、ID、ワークスペースを検索…',
  'Group related lanes': '関連するレーンを近くに配置',
  'Place lanes connected by messages or spawns closer together.':
    'メッセージや起動関係でつながるレーンを近くに配置します。',
  'Hide short tasks (< 3 min)': '短いタスクを隠す（3分未満）',
  'Hide reliably finished tasks with less than 3 minutes of observed execution':
    '完了を確認でき、観測した実行時間が3分未満のタスクを非表示にします',
  'Pause view': '表示を一時停止',
  'Resume live': 'ライブ表示を再開',
  'View paused': '表示を一時停止中',
  Live: 'ライブ',
  'Updating…': '更新中…',
  Disconnected: '切断',
  Window: '表示期間',
  'Loading observed history': '観測履歴を読み込み中',
  'Window duration presets': '表示期間のプリセット',
  From: '開始',
  To: '終了',
  Retry: '再試行',
  'Agent timeline': 'エージェントのタイムライン',
  'Timeline legend': 'タイムラインの凡例',
  Working: '作業中',
  Blocked: 'ブロック中',
  Waiting: '待機中',
  Done: '完了',
  Unobserved: '未観測',
  '└ Spawn': '└ 起動',
  '↗ Message': '↗ メッセージ',
  'Loading agent activity': 'エージェントの活動を読み込み中',
  'Reading observed history.': '観測履歴を読み込んでいます。',
  AGENTS: 'エージェント',
  'No activity in this view': 'この期間に活動はありません',
  'Scroll back or choose another time window or search term.':
    '過去にスクロールするか、期間や検索語を変更してください。',
  'Activity segments, spawn connections and coordination messages':
    '活動区間、起動関係、連携メッセージ',
  'Loading activity…': '活動を読み込み中…',
  Close: '閉じる',
  'Recent user inputs': '最近のユーザー入力',
  'More information': '詳細情報',
  'Data sources': 'データソース',
  'Activity actions': '活動の操作',
  'Go to terminal': 'ターミナルに移動',
  '{duration} of observed history': '観測履歴の表示期間：{duration}',
  'Set window to {duration}': '表示期間を{duration}に設定',
  '< 1 min': '1分未満',
  'No reliable state observation covers this interval. Missing or stale logs cannot confirm continued work.':
    'この区間には信頼できる状態記録がありません。ログの欠落や遅延により作業の継続を確認できません。',
  'Last retained observation: {state} through {time}.': '最後に保持された観測：{time}まで{state}。',
  'Last observed: {state} through {time}.': '最後の観測：{time}まで{state}。',
  'No earlier state observation is available in this snapshot.':
    'このスナップショットに以前の状態記録はありません。',
  'No state interval is available in this window.': 'この期間に状態区間の記録はありません。',
  'Last retained: {state}': '最終保持：{state}',
  'Last: {state}': '最終観測：{state}',
  '{state} observed through {time} in this window.':
    'この期間では{time}まで{state}を観測しました。',
  'Observed {state} at {time}.': '{time}に{state}を観測しました。',
  'History limited': '履歴に制限あり',
  'Messages only': 'メッセージのみ',
  'Coordination messages are recorded in this window. No execution state interval is available here.':
    'この期間には連携メッセージがあります。実行状態の区間記録はありません。',
  'Recorded activity in this window was omitted from the snapshot ({count} segments omitted across this lane).':
    'この時間枠で記録された活動の一部がスナップショットから省略されています（このレーンで計 {count} 区間を省略）。',
  'Some intervals in this window were omitted from the snapshot ({count} segments omitted across this lane).':
    'この期間の一部区間は省略されました（このレーン全体で{count}区間を省略）。',
  'Project unavailable': 'プロジェクト不明',
  '{shown} of {total} agent': 'エージェント {shown}/{total} 件',
  '{shown} of {total} agents': 'エージェント {shown}/{total} 件',
  '{count} coordination message': '連携メッセージ {count} 件',
  '{count} coordination messages': '連携メッセージ {count} 件',
  'Short tasks are hidden': '短いタスクは非表示です',
  'No activity observed yet': '活動はまだ観測されていません',
  '{count} finished task has less than 3 minutes of reliably observed execution. Turn off Hide short tasks (< 3 min) to show it.':
    '確実に観測できた実行時間が3分未満の完了タスクが{count}件あります。「短いタスクを隠す」を解除すると表示されます。',
  '{count} finished tasks have less than 3 minutes of reliably observed execution. Turn off Hide short tasks (< 3 min) to show them.':
    '確実に観測できた実行時間が3分未満の完了タスクが{count}件あります。「短いタスクを隠す」を解除すると表示されます。',
  'Start an Orca agent to see its activity here. Check Data sources if an existing agent is missing.':
    'Orca エージェントを起動すると、ここに活動が表示されます。既存のエージェントが見つからない場合はデータソースを確認してください。',
  '{label}: {state}. {identity}. Inspect agent':
    '{label}：{state}。{identity}。エージェントの詳細を表示',
  'Live terminal and child processes: {size} ({metric}), sampled {time}':
    '実行中のターミナルと子プロセス：{size}（{metric}）、取得時刻 {time}',
  '{label}: {state}, {start} to {end}, {duration}':
    '{label}：{state}、{start}から{end}まで、{duration}',
  'Spawn: {from} → {to}': '起動：{from} → {to}',
  '{from} to {to}, {time}: {summary}': '{from} → {to}、{time}：{summary}',
  'Open this panel in Orca with the Agents Director plugin enabled.':
    'Orca で Agents Director プラグインを有効にしてこのパネルを開いてください。',
  'The activity source returned an invalid snapshot.':
    '活動データソースが無効なスナップショットを返しました。',
  'Showing the last received activity.': '最後に受信した活動を表示しています。',
  'Could not read activity.': '活動を読み込めません。',
  'Activity is unavailable': '活動を表示できません',
  'Retry the connection, or check that the plugin worker is enabled.':
    '再接続するか、プラグインのワーカーが有効か確認してください。',
  'Agent ID': 'エージェント ID',
  Harness: '実行ツール',
  'Session ID': 'セッション ID',
  'Provider session': 'プロバイダーセッション',
  'Pane key': 'ペインキー',
  'Terminal handle': 'ターミナルハンドル',
  'Run ID': '実行 ID',
  'Dispatch ID': '割り当て ID',
  'Task ID': 'タスク ID',
  Workspace: 'ワークスペース',
  'Parent agent': '親エージェント',
  'Project ID': 'プロジェクト ID',
  Agent: 'エージェント',
  '{provider} session': '{provider} セッション',
  'Unknown harness': '実行ツール不明',
  'Copy agent ID': 'エージェント ID をコピー',
  '{id} (outside this snapshot)': '{id}（スナップショット外）',
  'Agent ID copied.': 'エージェント ID をコピーしました。',
  'Clipboard unavailable. Agent ID selected; copy it with your keyboard or context menu.':
    'クリップボードを利用できません。選択されたエージェント ID をキーボードかメニューでコピーしてください。',
  'No observed state': '状態記録なし',
  'Received by {name}': '受信者：{name}',
  'Coordination message': '連携メッセージ',
  'At retrieval ({time}) · Receiver: {state}': '取得時（{time}）· 受信側：{state}',
  'At send ({time}) · Sender: {from} · Receiver: {to}':
    '送信時（{time}）· 送信側：{from} · 受信側：{to}',
  'Delivery not confirmed': '配信未確認',
  'Execution state requires a separate recorder observation.':
    '実行状態の判定には別の観測記録が必要です。',
  'Only routing metadata is recorded.': '経路のメタデータのみ記録されています。',
  'No message body.': '本文はありません。',
  'Observed via {source}.': '観測元：{source}。',
  'an unknown source': '不明なソース',
  'The timeline connects the working observations on either side of this short interval.':
    'この短い区間の前後にある作業記録を線でつないでいます。',
  'Send attempted': '送信試行',
  'Send accepted': '送信受付済み',
  'Mailbox received': '受信箱から取得済み',
  'Mailbox input': '受信箱への入力',
  task: 'タスク',
  message: 'メッセージ',
  ask: '質問',
  reply: '返信',
  worker_done: 'ワーカー完了',
  'Time unavailable': '時刻不明',
  'Text truncated': 'テキストは一部省略されています',
  'Loading recent inputs…': '最近の入力を読み込み中…',
  'Recent user inputs unavailable.': '最近のユーザー入力を取得できません。',
  'Only inputs in the bounded source tail are available.':
    'ソース末尾の限られた範囲にある入力のみ表示できます。',
  'No recorded user inputs.': 'ユーザー入力の記録はありません。',
  'Conversation text is not available through Orca’s public plugin API.':
    'Orca の公開プラグイン API では会話本文を取得できません。',
  'Synthetic preview: conversation text is unavailable.':
    'サンプルプレビューでは会話本文を表示できません。',
  'Opening agent…': 'エージェントを開いています…',
  'Open or resume terminal': 'ターミナルを開く／再開',
  'The agent could not be opened.': 'エージェントを開けませんでした。',
  'Cannot open this agent because its original workspace is unknown.':
    '元のワークスペースが不明なため開けません。',
  'Cannot open this agent because its provider is unknown.': 'プロバイダーが不明なため開けません。',
  'This subagent has no public session ID. Open its parent conversation.':
    'この子エージェントに公開セッション ID はありません。親の会話を開いてください。',
  'Orca has not provided a public session ID for this agent.':
    'Orca はこのエージェントの公開セッション ID を提供していません。',
  'The original workspace is no longer available in Orca.':
    '元のワークスペースは Orca で利用できなくなりました。',
  'More than one terminal owns this session; choose it in Orca.':
    '複数のターミナルがこのセッションを使用しています。Orca で選択してください。',
  'Orca has not provided a terminal for this live session.':
    'Orca はこの実行中のセッションのターミナルを提供していません。',
  'Orca could not verify the complete agent inventory. Choose this session in Orca.':
    'Orca はエージェントの完全な一覧を確認できませんでした。Orca でこのセッションを選択してください。',
  'Orca cannot identify the original workspace for this history-only session. Choose it in Orca.':
    'Orca はこの履歴セッションの元のワークスペースを特定できません。Orca で選択してください。',
  'The original workspace now belongs to a different host. Open it in Orca.':
    '元のワークスペースは別のホストに属しています。Orca で開いてください。',
  'This session is running in another workspace; choose it in Orca.':
    'このセッションは別のワークスペースで実行中です。Orca で選択してください。',
  'Orca did not list this terminal in its original workspace. Open it in Orca.':
    'Orca は元のワークスペースにこのターミナルを表示していません。Orca で開いてください。',
  'The terminal has conflicting public session identities; choose it in Orca.':
    'このターミナルの公開セッション情報が矛盾しています。Orca で選択してください。',
  'This session is not available in the public history for its original workspace.':
    '元のワークスペースの公開履歴にこのセッションはありません。',
  'Orca did not return a terminal for this session.':
    'Orca からこのセッションのターミナルが返されませんでした。',
  'Open Agents Director inside Orca to navigate to a terminal.':
    'ターミナルに移動するには Orca 内で Agents Director を開いてください。',
  'Worker unavailable': 'ワーカーを利用できません',
  available: '利用可能',
  '{count} limited or unavailable': '{count}件に制限あり／利用不可',
  ok: '正常',
  limited: '制限あり',
  error: 'エラー',
  'Collecting since {time}. Only observed activity is shown; empty time is not an inferred state.':
    '{time}から収集中。実際に観測した活動のみ表示します。空白は状態を推定できない区間です。',
  'Some activity is unavailable. Right-click → Data sources for coverage details.':
    '一部の活動を取得できません。右クリックの「データソース」で記録範囲を確認できます。',
  Coverage: '記録範囲',
  Workspaces: 'ワークスペース',
  Projects: 'プロジェクト',
  'Agents · {id}': 'エージェント · {id}',
  'Session history': 'セッション履歴',
  'Recorder cache': 'レコーダーキャッシュ',
  Collector: 'コレクター',
  'Public session summaries, terminal states and verified local tool receipts. Messages without observable endpoints and past coordination are unavailable.':
    '公開セッション概要、ターミナル状態、検証済みのローカルツール応答を記録します。端点が確認できないメッセージや過去の連携は取得できません。',
  'Workspace list truncated; unlisted workspaces are unknown.':
    'ワークスペース一覧は省略されています。記載のないワークスペースの状況は不明です。',
  'Workspaces read through the public API.': '公開 API からワークスペースを取得しました。',
  'Project names read through the public API.': '公開 API からプロジェクト名を取得しました。',
  '{workspace}: current agents read through the public API.':
    '{workspace}：公開 API から現在のエージェントを取得しました。',
  'Summaries only; past execution states are unknown.': '概要のみ。過去の実行状態は不明です。',
  'Newest 200 sessions; additional sessions are unavailable. Summaries only; past execution states are unknown.':
    '最新200件のセッション概要のみ取得できます。過去の実行状態は不明です。',
  'Public observations saved for seven days; offline gaps remain unknown.':
    '公開観測記録は7日間保存されます。オフライン区間の状態は不明です。',
  'Checking empty storage again on the next refresh.': '次回更新時に空のストレージを再確認します。',
  'Public recorder history became available. Retrying restore.':
    '公開観測履歴を取得できるようになりました。復元を再試行します。',
  'Could not read a committed public recorder chunk.':
    '保存済みの公開記録ブロックを読み込めません。',
  'Public recorder storage returned inconsistent reads.':
    '公開記録ストレージの読み取り結果が一致しません。',
  'Could not read the committed public recorder head.':
    '保存済みの公開記録インデックスを読み込めません。',
  'Recorder history exceeds 32 MiB; reduce source volume':
    '観測履歴が32 MiBを超えました。ソースのデータ量を減らしてください',
  'Compressed recorder cache exceeds 1.8 MiB; reduce source volume':
    '圧縮後の記録キャッシュが1.8 MiBを超えました。ソースのデータ量を減らしてください',
  'Recorder cache exceeds the bounded reader limit': '記録キャッシュが読み取り上限を超えました',
  'Invalid workspace list': 'ワークスペース一覧が無効です',
  'Invalid agent list': 'エージェント一覧が無効です',
  'Invalid session history': 'セッション履歴が無効です',
  'Agent status events': 'エージェント状態イベント',
  'Orchestration messages': 'オーケストレーションメッセージ',
  'Remote history': 'リモート履歴',
  'Observed state changes from Orca agents.': '観測された Orca エージェントの状態変化。',
  'Messages between Orca orchestration agents. Provider conversations are excluded.':
    'Orca の連携エージェント間のメッセージ。プロバイダーとの会話は含まれません。',
  'History from disconnected hosts is unavailable.': '切断されたホストの履歴は取得できません。',
  'Synthetic preview': 'サンプルプレビュー',
  'Illustration only. Live coordination coverage depends on observable public tool receipts.':
    '表示はサンプルです。実際の連携の記録範囲は観測可能な公開ツール応答に依存します。',
  live: 'ライブ観測',
  history: '履歴概要',
  gap: '観測の空白',
  journal: 'イベントログ',
  orchestration: 'オーケストレーション',
  'status-cache': '状態キャッシュ',
  transcript: '会話記録',
  Language: '言語',
  'Follow Orca': 'Orca に合わせる',
  Pinned: '固定済み',
  'Pin project {name}': 'プロジェクト「{name}」を固定',
  'Unpin project {name}': 'プロジェクト「{name}」の固定を解除',
  'Pin terminal {name}': 'ターミナル「{name}」を固定',
  'Unpin terminal {name}': 'ターミナル「{name}」の固定を解除',
  'No activity in this window': 'この期間に活動なし',
  'This pinned terminal has no recorded activity in this window.':
    'この固定ターミナルには、この期間の活動記録がありません。',
  'Pinned terminal with less than 3 minutes of reliably observed execution.':
    'この固定ターミナルで確実に観測できたタスクの実行時間は3分未満です。'
}
