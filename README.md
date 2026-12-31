# Yume Lab A

## A面のコンセプト

星空に浮かぶ月の上の「ぽよんツイン」と対話しながら、技術や研究を巡るポートフォリオ。会話の中で目次を呼び出し、読みたいページを開き、元の会話へ戻れる体験を目指す。

## 完成イメージ

[Mobile・PC の構図と初期範囲](docs/design/ui-design.md)を参照。会話 UI を含む完成モックは [Mobile](docs/design/mockups/home-mobile.png)・[PC](docs/design/mockups/home-pc.png) を参照。

## 技術と構成

Next.js App Router、React、TypeScript、CSS / CSS Modules を使用する。バージョンは [package.json](package.json) で確認できる。Notion は What’s New で使用。自由会話は Gemini API を使用。公開正本の検索用に Gemini File Search を使用。Vercel 向けビルドに対応。開発履歴は Git で管理する。

App が経路と依存を組み立て、Presentation が表示と操作、Application がユースケースと契約、Domain が概念と規則、Infrastructure が外部接続を担う。Config は設定、Data は派生物、Public は配信用素材を管理する。

## ローカルでの実行

Node.js 20.9 以上と npm を使用する。ホームの起動確認に環境変数は不要。What’s New は .env.example を参考に .env.local に NOTION_API_TOKEN、NOTION_API_VERSION、NOTION_WHATS_NEW_PAGE_ID を設定する。公開専用ページだけを指定する。[取得とキャッシュ](docs/application-flows.md)を参照。

```sh
npm ci
npm run dev
```

[トップページ](http://localhost:3000/) を開く。開発サーバーを Ctrl+C で停止してから、以下を順に実行すると静的解析、本番ビルド、本番サーバーの起動を確認できる。

```sh
npm run lint
npm run build
npm start
```

### Persona の同期

Node.js 24 以上を推奨。Notion 連携に Persona SSOT と子ページの読み取りを許可し、.env.local に NOTION_API_TOKEN、NOTION_API_VERSION、NOTION_PERSONA_SSOT_PAGE_ID を設定する。Initial Greeting 配下は全文が公開されるため、公開可否と AI 応答・誤りの可能性の説明を確認する。

```sh
npm run persona:sync
```

更新時は Notion のみを編集して再実行し、ホームを再読み込みする。初回未同期時は設定不足を表示し自由会話を停止する。生成物は Git 管理外。公開用にはシンボリックリンクを扱える非公開ビルド環境で上記変数を設定し、同じ作業ディレクトリで `npm run persona:sync && npm run build` を実行して再デプロイする。ホームの挨拶は静的生成される。サーバー配布時は Next.js のトレースに含まれるリンクと実体を保持する。[同期経路](docs/application-flows.md#persona-同期)を参照。

### ローカルの自由会話

先に [Persona の同期](#persona-の同期)を実行する。ローカルでも[ガードの設定](#production-conversation)が必要。開発用の Redis 接続先と秘密鍵を使い、CONVERSATION_ALLOWED_ORIGIN に起動時の Origin（例 `http://localhost:3000`）、CONVERSATION_ENABLED に true を設定する。開発時はループバックで利用枠を共有し、本番とはキーを分離する。

.env.local に GEMINI_API_KEY と GEMINI_MODEL を設定する（[会話予算](docs/architecture.md#conversation-guard)の単価に対応する .env.example のモデルに限定）。会話の File Search には GEMINI_FILE_SEARCH_STORE_NAME を指定する。未指定時は NOTION_SEMANTIC_SSOT_PAGE_ID と一致する .ssot/state.json の Store を使う。Store を解決できない場合は自由会話を停止する。起動中に依存を追加した場合は開発サーバーを再起動し、npm run dev が案内する localhost の URL で開く。自由入力と[直近の会話](docs/application-flows.md#5-ユーザー入力--gemini--会話応答)が Google に送信され、契約に応じて課金される。秘密情報を入力しない。定型目次は設定不要。ローカルの npm start では自由入力と会話 API を無効化する。開発サーバーを外部公開しない。

開発サーバーの `[conversation:file-search]` ログで検索を検証できる。`chunks` は取得本文の件数、`supports` は回答と根拠の対応情報の件数。`outcome` が `grounded` の場合は取得本文に対応付けられた回答部分または原文抜粋、`unknown` は確認不可、`chat` は雑談などの応答を示す。モデルが検索しなかった場合も chunks は 0 になる。

### Semantic SSOT の手動同期

Node.js 22.18 以降の型除去対応版（検証は 25.8.1）でプロジェクト直下から実行する。設定は [.env.example](.env.example) を参照し、サーバー専用の .env.local に置く。

- NOTION_API_TOKEN、NOTION_API_VERSION（2026-12-01）、GEMINI_API_KEY を共用。検索確認では GEMINI_MODEL も使用する。
- NOTION_SEMANTIC_SSOT_PAGE_ID は公開専用ルートの UUID。直下の Profile、Works、Philosophy、Site Guide、FAQ と全子ページの文章・リンクが登録対象になる。全件の公開許可と Integration の閲覧権限を確認する。
- GEMINI_FILE_SEARCH_STORE_NAME は既存 Store のリソース名（fileSearchStores/…）。初回は空でよい。作成結果は Git 対象外の .ssot/state.json に自動保存する。別環境に移す場合は状態も安全に引き継ぎ、同じ Store を複数環境から更新しない。

1. `npm run ssot:sync:dry-run` で件数・対象と警告を確認する。Store 未設定でも実行可能。
2. 初回のみ `npm run ssot:store:init` で yume-lab-a-semantic-ssot を作成する。設定済みなら照合のみ。同名が存在したらリソース名を指定する。
3. `npm run ssot:sync` で新規登録する。UPDATE または DELETE があれば、直前の計画と権限を確認して `npm run ssot:sync -- --allow-delete` を使う。実行時に再取得するため、確認中は編集しない。閲覧権限の変更で一覧から消えたページと削除の区別はできない。
4. `npm run ssot:verify` で検索根拠の件数を確認する。質問は `-- "質問文"` で指定可能。索引作成とモデル利用は課金対象になり得る。
5. `npm run ssot:test` は外部通信不要。

#### 登録状態の確認

`npm run ssot:status` は Store と全文書を読み取り、表示名・リソース名・バイト数・索引状態・更新日時を一覧表示する。カテゴリは Gemini の `category` メタデータを優先し、なければ公開 Notion の現時点の分類をページ ID で参照する。判別できなければ「不明」とする。

未登録はローカルに記録されたリソースが Store にない場合、孤立はその逆。重複は同じページ ID の複数登録を検出し、ID がない場合は同名文書を候補とする。Notion の新規ページ確認には dry-run を使う。終了コードは正常時 0、取得・設定エラー時 1、不整合または索引未完了時 2。ロックを取得しないため同期終了後に実行する。

失敗時は[同期経路](docs/application-flows.md)を参照し、原因解消後に dry-run から再開する。強制終了時に .ssot/lock が残った場合は記録された PID と他の実行がないことを確認してロックだけを解除する。状態の破損・管理外文書・索引失敗時はバックアップと Store を照合し、無断で状態を消したり外部文書を削除したりしない。

## 開発資料の案内

各項目の詳細はリンク先で管理する。公開コンテンツ本文の正本は Notion に置き、開発設計と進捗はこのプロジェクト内で管理する。

|知りたいこと|参照先|
|---|---|
|引き継ぎ|[開発状況](docs/development/current-state.md)・[判断と理由](docs/development/decisions.md)・[AI 作業規約](AGENTS.md)|
|構成|[全体設計](docs/architecture.md)・[ファイル別の責務](docs/directory-tree.md)・[依存と安全境界](docs/dependency-rules.md)|
|体験|[画面設計](docs/design/ui-design.md)・[操作仕様](docs/design/interaction-design.md)・[素材台帳](docs/asset-manifest.md)|
|実装|[内部処理フロー](docs/application-flows.md)・[工程と確認項目](docs/implementation-plan.md)|

## Production Conversation

初期状態では自由入力と会話 API を停止。Preview は常時停止。[構成・利用制限と課金リスク](docs/architecture.md#production-conversation)を参照。

- Vercel は Node.js 24 系を想定。[ビルド設定](vercel.json)で Persona 同期、Next.js ビルド、サーバー配布対象の検査を順に実行する。失敗時は公開しない。Preview にも適用されるため、信頼できないブランチには秘密を渡さず、変数がない場合はビルド失敗を許容する。
- サーバー専用設定は同期用の NOTION_API_TOKEN、NOTION_API_VERSION、NOTION_PERSONA_SSOT_PAGE_ID と What’s New 用の NOTION_WHATS_NEW_PAGE_ID。Persona 更新時は [公開挨拶を確認](#persona-の同期)し、Notion 更新後に再ビルド・再デプロイする。実配布先でも挨拶と関数内のリンク解決を確認する。
- 会話用は GEMINI_API_KEY、GEMINI_MODEL、GEMINI_FILE_SEARCH_STORE_NAME。既存の専用 Store の完全なリソース名を指定する。更新は管理端末で同じ Store とローカル状態を照合し、公開対象の変更を ssot:sync:dry-run で確認してから ssot:sync、ssot:status の順で実施する。初期化・一括再登録は不要。Store が同じなら再デプロイ不要。

### 会話ガードの運用

[会話ガード](docs/architecture.md#conversation-guard)の `CONVERSATION_BUDGET_ONLY=true` は日月の回数判定を解除する。既定は false。実モデルの精算・当月の既消費額・Redis の処理枠を確認後に切り替える。false に戻すと累積回数から再判定する。

1. 既定は `CONVERSATION_ENABLED=false`。永続化と追い出し無効を確認した単一の Upstash Redis を全 Production インスタンスで共有する。書き込み可能な UPSTASH_REDIS_REST_URL（HTTPS の *.upstash.io、末尾スラッシュなし）と UPSTASH_REDIS_REST_TOKEN をサーバー専用に設定する。無料プランと支払い方法の状態を確認する。
2. CONVERSATION_IP_HASH_SECRET に暗号学的乱数32バイト以上を16進表記で設定する。ログ・Git・公開変数には出さない。鍵変更で利用者枠がリセットされる。Redis の消去・切替では全枠を失うため、障害時は会話を止めて状態を確認する。
3. CONVERSATION_ALLOWED_ORIGIN に本番 HTTPS Origin 1件を指定する（パス・末尾スラッシュなし）。Vercel のシステム変数 VERCEL=1 と VERCEL_ENV=production が必要。Origin と Host は完全一致で検査する。プロキシを追加する場合は送信元情報の信頼性を再検証する。
4. [検証状況](docs/development/current-state.md)の未確認項目を解消し、安全確認後に利用者自身が Production の CONVERSATION_ENABLED を小文字の true にして再デプロイする。静的な入力欄の表示にもビルド時の設定が必要。API は毎回独立に検査する。
5. 停止時は false にして再デプロイし、直接 POST が404になることを確認する。反映までと旧デプロイのアクセスに注意し、緊急時は配信側でも API を遮断する。定型目次は引き続き利用できる。

テストは `npm run ssot:test`。Redis 競合試験を含める場合は redis-server と redis-cli のあるディレクトリを REDIS_BIN に指定する。専用の一時 Unix ソケットを使い、外部 DB に接続しない。

### Vercel での検証順序

1. Production スコープで上記の Notion・Gemini・ガード設定を照合し、[システム環境変数](https://vercel.com/docs/environment-variables/system-environment-variables)が利用可能か確認する。秘密はサーバー専用とし、値をログに出さない。正規 URL は `https://www.poyon-space.com`。別ホストからのアクセスは正規 URL に統一する。
2. デプロイ承認後も false を維持する。ビルドで同期6項目・トレース検査の成功、ホームで挨拶・定型目次・入力停止を確認する。会話 API の直接 POST と system.md の直接 GET は404、配信対象に秘密情報や非公開本文がないことを確認する。
3. Preview も常時404。許可経路の実地検証には別途承認された隔離環境が必要。Vercel 直結で [x-vercel-forwarded-for](https://vercel.com/docs/headers/request-headers) が単一の送信元になることを値の記録なしで確認する。試験キーと生成モックで複数インスタンスの競合、Origin 不一致403、予約超過429、障害503を確認する。通常の有効な POST は本番カウンターを消費するため試験に使わない。
4. 実 Gemini 試験は回数・費用見積もりの事前承認後に限定する。実行環境での Persona 読み取り、既存 Store の検索、非公開情報の返却防止を確認し、試験キー残数0を確認する。

### 隔離環境での最終検証

- 公開ホームの挨拶だけではビルド履歴は確定しない。Vercel の対象ドメイン、デプロイ SHA、Build Logs の `Persona synced (6/6)` と `Conversation server trace and Persona verified` を照合する。秘密を表示せず設定の有無・適用スコープを確認する。
- Preview は常時停止のため、別途承認後に独立したテストプロジェクトの Production スコープを使う。独自ドメインは割り当てず、全 URL に [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication) を適用できる契約であることを確認。未認証でホームと API に到達できる場合は試験を中止する。共有リンクや保護バイパスは使用しない。
- 許可 Origin は保護対象の固定 URL だけとし、専用 Redis、専用 HMAC 鍵、必要最小限の読み取り権限を用意する。別プロジェクトでも同じ Redis を使うと本番キーに衝突する。接続先の分離を確認するまで有効化しない。初回は生成 Gateway をモックに置き換え、実 Gemini キーは渡さない。関数内で Persona 両ファイルの読取と一致を真偽値で検査する。
- 同じ出口で送信元識別の一致と異なる出口での相違を確認する。生 IP や識別子を記録しない。一時的なインスタンス識別子で異なる実行環境の処理を確認し、残り1枠に12並列で成功1件、429が11件、生成1件を検査する。別インスタンスが観測できなければ判定保留。通信遮断・期限切れ・不正応答では503かつ生成0件を確認する。
- 実生成は別途承認された固定ケースだけを順次実施し、異常時は即中止する。終了時はテスト環境を false にして再デプロイし、認証後も API が404になることを確認。旧デプロイを停止・アクセス遮断し、試験用認証情報を失効させ、試験キーだけを削除して残数を確認する。公開プロジェクトの設定は維持する。
