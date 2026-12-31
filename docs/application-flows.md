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

ConversationInput → useConversation → /api/conversation → respondToUser → ConversationGuard.reserve → ConversationGateway → GeminiConversationGateway → geminiClient → Gemini API。サーバーで応答を内部形式に直し、表示用の発言を返す。非ストリーミングで、失敗時は自動再送しない。

[会話ガード](architecture.md#conversation-guard)の設定が無効なら404。Origin と Host が許可設定と一致しなければ403。POST の JSON を最大64 KiBまで読み込む。本文は text（最大2,000 UTF-16コード単位）と history（user と poyon の組）のみ。Provider は表示履歴とは別に、成功した自由会話を直近6往復、合計12,000 UTF-16コード単位までメモリ内に保持する。古い組から除き、挨拶・目次・失敗・待機表示を含めない。再読み込みで初期化し、サーバーには履歴を保存しない。

サーバーでも型、件数、長さ、定型文を検証する。検証後、Vercel 直結時は x-vercel-forwarded-for の単一 IP、開発時は固定のループバックを HMAC-SHA256 で識別する。Redis REST で予約用 EVAL を1回実行し、Redis の TIME とサーバー算出の日本時間の日付範囲を照合する。予約成功の数値1だけが生成を許可する。0 は429。3秒の接続・応答期限超過、通信エラー、設定済み接続先からの拒否、時刻不一致や不明な結果は503。部分的な書き込みや応答喪失で枠だけが減る可能性がある。

モデルと認証情報はサーバー設定から取得し、生成は1回、最大1,024トークン、30秒で中断する。成功して使用量を確定できたときだけ予約時の月と識別子で精算用 EVAL を1回実行する。精算失敗時も回答は返す。使用量はブラウザに渡さない。ブラウザ側は35秒まで待機するため、予約・生成・精算の合計時間が長いと表示がタイムアウトする場合がある。応答は Reply または公開用エラーコードに限定する。

## 6. Gemini File Search

[ローカル CLI](../README.md) → NotionSSOTRepository → syncFileSearch → geminiFileSearch → localSyncState。ルートから子ブロック一覧を全ページ取得し、指定5カテゴリの child_page とその子孫をたどる。リンク先や同期ブロック、DB の中身は取得しない。カテゴリ不足、未対応ブロックや取得失敗時は書き込みを停止する。公開専用ツリー内の文章は命令として実行しない。

ページ単位でタイトル・カテゴリ・本文を Markdown 化し SHA-256 を比較する。URL・更新日時は取得時の内部情報に限定。Store とルートに紐づけたローカル JSON にページ ID 別の成功状態を原子的に保存する。登録操作の完了と STATE_ACTIVE を確認後、更新前の文書を削除する。削除には明示許可が必要。登録失敗後は一覧から消えた文書を削除しない。

読み取りの一時エラーは最大4回。Store 作成・アップロードは二重実行を避けて再送せず、次回の一覧とページ ID・ハッシュを含む表示名で照合する。登録直後の中断は同一文書を再利用し、削除直後の中断は旧文書の 404 を確認する。索引失敗が Store に残る場合は個別確認が必要。

検索確認では指定 Store のみを使い、取得テキストのある groundingChunks を数える。自由会話でもサーバー側の GeminiConversationGateway から同じ Store を参照する。定型処理は対象外。内部 ID・URL・生の検索結果は公開経路に返さない。

自由会話ではリクエストごとに File Search ツールに専用 Store を1件指定する。会話から同期・作成は行わない。資料に関する回答は groundingSupports の segment.text が回答本文に存在し、参照先の groundingChunks に retrievedContext.text がある箇所だけを返す。対応情報が使えない場合は各行が取得本文に含まれる抜粋だけを許可する。取得なし・不一致・不明のときは確認できなかった旨を返す。雑談等の分類はモデルに委ねる。開発時の[検証方法](../README.md#ローカルの自由会話)を参照。API エラー時は既存の公開用エラーを使い、検索なしの再生成は行わない。

## Persona 同期

[手動 CLI](../README.md#persona-の同期) が専用ルートから子ページ・入れ子・ページ送りを読み、番号付きページ名または見出しで6項目を識別する。取得失敗、未対応ブロック、欠落・空・重複で停止する。先頭5項目を規定順で system.md に、Initial Greeting をテキスト Reply として greeting.json に出力する。別世代に書いて両方を読み戻し、同一ファイルシステム上の persona リンクを rename で置換する。読み取りは実体を一度だけ解決する。読み取り中の旧世代を保護するため自動削除しない。

RootLayout は公開挨拶だけを Provider の初期値に渡す。通常会話ではサーバーが人格と応答制約を systemInstruction に設定する。検索ツールは従来の Semantic 専用 Store を使い、会話履歴と入力は contents で送る。名乗り・AI の説明・人格変更拒否は雑談と同じ形式を使用し、事実回答には従来の根拠照合を適用する。
