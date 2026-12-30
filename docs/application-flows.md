# 処理フロー案

実装範囲は[開発状況](development/current-state.md)を参照。未確定事項は各節に記す。

## 1. 定型バブル → 目次

[操作仕様](design/interaction-design.md)に対応する内部経路を示す。useConversation が定型IDを respondToPreset に渡す。getTableOfContents が content.config の公開登録情報から目次を構成し、TableOfContents で描画する。自由入力の前後空白を除いた文が登録ラベルと完全一致する場合もこの経路を使う。

## 2. What’s New → Page Overlay

内部遷移は @overlay/(.)whats-new が捕捉して PageOverlay に、直接アクセスと再読み込みは app/whats-new/page.tsx に振り分ける。両方で WhatsNewBoard を共用し、loadWhatsNew がサーバーで設定を検証し、getWhatsNew に ContentRepository の実装を渡す。NotionContentRepository は公開専用ページだけを読み、notionMapper が対応する本文と装飾を抽出する。子ページや未対応Blockは辿らない。本文のない状態と取得失敗を区別する。

成功結果はサーバーのモジュール内に300秒保持し、期限後のアクセスで再取得する。同時取得はまとめる。設定不備や認証・権限エラー、ページ消失時は表示を停止する。一時障害時は前回成功分があれば使い、10秒後から再試行する。別インスタンスや再起動後には引き継がない。公開停止時は既存キャッシュの有効期間にも注意する。

## 3. Studio → Notion SSOT

開発環境で StudioPanel から許可対象の識別子を専用 API に送る。サーバーが環境と対象を検証し、getSSOTDocument → SSOTRepository → NotionSSOTRepository → notionClient の順に取得する。notionMapper で内部形式に直し、確認に必要な項目を SSOTViewer に返す。識別子体系と Notion の項目対応は未確定。

## 4. 正本 → 公開用データ

ローカルの生成操作から generateContentData が正本を取得し、公開許可を確認する。許可不明なら出力しない。表示項目のみを抽出・検証し、GeneratedDataWriter を通じ LocalGeneratedDataWriter が data/generated/content/whats-new.json を生成する。生成元と出力の対応は非公開で記録する。公開側は読み取り専用。訂正は Notion で行い再生成する。公開承認の判定方法、JSON形式、由来の保存先、配布方法は未確定。

## 5. ユーザー入力 → Gemini → 会話応答

ConversationInput → useConversation → /api/conversation → respondToUser → ConversationGateway → GeminiConversationGateway → geminiClient → Gemini API。サーバーで応答を内部形式に直し、表示用の発言を返す。非ストリーミングで、失敗時は自動再送しない。

開発時にループバックの Origin と Host を確認し、POST の JSON を最大64 KiBまで読み込む。本文は text（最大2,000 UTF-16コード単位）と history（user と poyon の組）のみ。Provider は表示履歴とは別に、成功した自由会話を直近6往復、合計12,000 UTF-16コード単位までメモリ内に保持する。古い組から除き、挨拶・目次・失敗・待機表示を含めない。再読み込みで初期化し、サーバーには履歴を保存しない。

サーバーでも型、件数、長さ、定型文を検証する。モデルと認証情報はサーバー設定から取得し、生成は1回、最大1,024トークン、30秒で中断する。ブラウザ側は35秒まで待機する。応答は Reply または公開用エラーコードに限定する。

## 6. Gemini File Search（将来案）

検索利用を許可した資料を選別し、サーバーの geminiFileSearch で Store を管理する。検索が必要な自由会話では Gateway の内部で検索を利用し、回答と公開可能な出典だけを返す案。定型処理は対象外。登録・更新・削除の同期方法、検索条件、出典表示、専用 Port の要否は未確定。現段階では登録も検索も行わない。
