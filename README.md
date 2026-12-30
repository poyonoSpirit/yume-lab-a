# Yume Lab A

## A面のコンセプト

星空に浮かぶ月の上の「ぽよんツイン」と対話しながら、技術や研究を巡るポートフォリオ。会話の中で目次を呼び出し、読みたいページを開き、元の会話へ戻れる体験を目指す。

## 完成イメージ

[Mobile・PC の構図と初期範囲](docs/design/ui-design.md)を参照。会話 UI を含む完成モックは [Mobile](docs/design/mockups/home-mobile.png)・[PC](docs/design/mockups/home-pc.png) を参照。

## 技術と構成

Next.js App Router、React、TypeScript、CSS / CSS Modules を使用する。バージョンは [package.json](package.json) で確認できる。Notion は What’s New で使用。ローカルの自由会話は Gemini API を使用。Gemini File Search、Vercel は採用予定。開発履歴は Git で管理する。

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

### ローカルの自由会話

.env.local に GEMINI_API_KEY と GEMINI_MODEL を設定する（モデル例は .env.example）。起動中に依存を追加した場合は開発サーバーを再起動し、npm run dev が案内する localhost の URL で開く。自由入力と[直近の会話](docs/application-flows.md#5-ユーザー入力--gemini--会話応答)が Google に送信され、契約に応じて課金される。秘密情報を入力しない。定型目次は設定不要。本番ビルドでは自由入力と会話 API を無効化する。開発サーバーを外部公開しない。

## 開発資料の案内

各項目の詳細はリンク先で管理する。公開コンテンツ本文の正本は Notion に置き、開発設計と進捗はこのプロジェクト内で管理する。

|知りたいこと|参照先|
|---|---|
|引き継ぎ|[開発状況](docs/development/current-state.md)・[判断と理由](docs/development/decisions.md)・[AI 作業規約](AGENTS.md)|
|構成|[全体設計](docs/architecture.md)・[ファイル別の責務](docs/directory-tree.md)・[依存と安全境界](docs/dependency-rules.md)|
|体験|[画面設計](docs/design/ui-design.md)・[操作仕様](docs/design/interaction-design.md)・[素材台帳](docs/asset-manifest.md)|
|実装|[内部処理フロー](docs/application-flows.md)・[工程と確認項目](docs/implementation-plan.md)|
