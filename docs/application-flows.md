# 処理フロー案

以下は実装前の設計。未確定事項は各節に記す。

## 1. 定型バブル → 目次

入力欄上部に「目次を表示して」を常設する。クリックすると useConversation が定型IDを respondToPreset に渡す。getTableOfContents が content.config の公開登録情報から What’s New だけを返す。履歴末尾に目次を追加し TableOfContents でリンクを描画する。Gemini 通信は発生しない。自由入力で同じ文を送った場合の扱いは未確定。

## 2. What’s New → Page Overlay

会話から /whats-new へ内部遷移すると @overlay/(.)whats-new が通常画面の上に PageOverlay を開く。星空をぼかし、中央に WhatsNewBoard を表示する。getWhatsNew は ContentRepository 経由で生成済みデータを読む。戻る操作と閉じるボタンで直前の会話に復帰し、履歴とスクロール位置の保持を目指す。

直接アクセス・再読み込みは app/whats-new/page.tsx で同じ掲示板と星空を描画する。直前の会話が保証できないため閉じるボタンは / へ遷移する案。ブラウザの戻る操作は履歴に従う。再読み込み後の会話復元と生成物欠落時の表示は未確定。

## 3. Studio → Notion SSOT

開発環境で StudioPanel から許可対象の識別子を専用 API に送る。サーバーが環境と対象を検証し、getSSOTDocument → SSOTRepository → NotionSSOTRepository → notionClient の順に取得する。notionMapper で内部形式に直し、確認に必要な項目を SSOTViewer に返す。識別子体系と Notion の項目対応は未確定。

## 4. 正本 → 公開用データ

ローカルの生成操作から generateContentData が正本を取得し、公開許可を確認する。許可不明なら出力しない。表示項目のみを抽出・検証し、GeneratedDataWriter を通じ LocalGeneratedDataWriter が data/generated/content/whats-new.json を生成する。生成元と出力の対応は非公開で記録する。公開側は読み取り専用。訂正は Notion で行い再生成する。公開承認の判定方法、JSON形式、由来の保存先、配布方法は未確定。

## 5. ユーザー入力 → Gemini → 会話応答

ConversationInput → useConversation → /api/conversation → respondToUser → ConversationGateway → GeminiConversationGateway → geminiClient → Gemini API。サーバーで応答を内部形式に直し、表示用の発言を返す。履歴は縦に伸ばし、過去ログを読む間は位置を保持する。モデル、履歴の送信範囲と保存期間、ストリーミング、利用制限、失敗時の再送方法は未確定。

## 6. Gemini File Search（将来案）

検索利用を許可した資料を選別し、サーバーの geminiFileSearch で Store を管理する。検索が必要な自由会話では Gateway の内部で検索を利用し、回答と公開可能な出典だけを返す案。定型処理は対象外。登録・更新・削除の同期方法、検索条件、出典表示、専用 Port の要否は未確定。現段階では登録も検索も行わない。
