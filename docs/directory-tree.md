# 構成と予定責務

実行基盤導入後の構成。実装範囲は[開発状況](development/current-state.md)を参照。右側には将来の責務も含む。自動生成される node_modules/、.next/、next-env.d.ts は省略する。

```text
yume-lab-a/
├── vercel.json  Persona 同期・ビルド・配布検査の順序
├── app/
│   ├── _ssot/  非公開の同期・登録確認 CLI・配布検査・テスト
│   ├── layout.tsx  ルートで通常ページとoverlayスロットを合成し、会話状態の共有範囲を定める
│   ├── page.tsx  星空と会話パネルを組み立てる
│   ├── globals.css  全画面の基準寸法と共通スタイル
│   ├── @overlay/
│   │   ├── default.tsx  一致しないスロットの初期表示を空にする
│   │   └── (.)whats-new/
│   │       └── page.tsx  会話からの遷移を捕捉し掲示板を重ねる
│   ├── whats-new/
│   │   ├── loadWhatsNew.ts  サーバーでの依存の組み立てとキャッシュ
│   │   └── page.tsx  直接アクセス・再読み込み時の星空と掲示板を構成
│   ├── studio/
│   │   ├── layout.tsx  開発者画面の公開可否を確認し共通枠を構成
│   │   └── page.tsx  利用権限を確認してStudioを構成
│   └── api/
│       ├── conversation/
│       │   └── route.ts  自由入力を検証しサーバーでGatewayを注入、応答を返す
│       └── studio/
│           └── ssot/
│               └── route.ts  Studio専用のアクセス制御とSSOT操作の振り分け
├── domain/
│   ├── conversation/
│   │   ├── limits.ts  会話の入力・履歴・生成・利用上限の設定
│   │   ├── Conversation.ts  会話単位と発言の順序
│   │   └── Message.ts  発話者とメッセージ内容の表現
│   ├── content/
│   │   └── Content.ts  公開コンテンツの識別子と表示項目
│   └── ssot/
│       ├── FileSearch.ts  正本ページ・同期状態・差分型
│       ├── SSOTDocument.ts  技術非依存の正本文書
│       └── Provenance.ts  生成元と生成結果の対応関係
├── application/
│   ├── conversation/
│   │   ├── use-cases/
│   │   │   ├── respondToPreset.ts  定型IDから決定論的に応答を選ぶ
│   │   │   └── respondToUser.ts  自由会話の文脈を整理して応答を依頼
│   │   └── ports/
│   │       ├── ConversationGuard.ts  利用枠の予約契約
│   │       └── ConversationGateway.ts  自由会話の要求・応答契約
│   ├── navigation/
│   │   └── use-cases/
│   │       └── getTableOfContents.ts  公開登録情報から目次を構成
│   ├── content/
│   │   ├── use-cases/
│   │   │   └── getWhatsNew.ts  公開済みのお知らせを取得
│   │   └── ports/
│   │       └── ContentRepository.ts  公開データの読み取り契約
│   └── ssot/
│       ├── use-cases/
│       │   ├── inspectFileSearch.ts  登録文書の照合とカテゴリ集計
│       │   ├── markdown.ts  Notion ブロックの共通変換
│       │   ├── generatePersona.ts  人格項目の分離・検証・生成
│       │   ├── syncFileSearch.ts  同期計画・実行
│       │   ├── getSSOTDocument.ts  識別子で正本を取得
│       │   └── generateContentData.ts  公開可否の確認、公開項目への変換、由来の記録と出力を統括
│       └── ports/
│           ├── FileSearch.ts  検索索引と状態保存の契約
│           ├── SSOTRepository.ts  正本取得の契約
│           └── GeneratedDataWriter.ts  派生データ出力の契約
├── infrastructure/
│   ├── notion/
│   │   ├── notionClient.ts  サーバーからNotionに接続
│   │   ├── NotionSSOTRepository.ts  公開ルートのページを再帰取得
│   │   ├── NotionContentRepository.ts  公開専用ページの読み取り契約を実装
│   │   └── notionMapper.ts  本文BlockをContentへ変換
│   ├── gemini/
│   │   ├── conversationSearch.ts  会話用の検索設定・取得本文との照合
│   │   ├── geminiClient.ts  サーバーからGeminiに接続
│   │   ├── GeminiConversationGateway.ts  ConversationGatewayを実装し入出力を相互変換
│   │   └── geminiFileSearch.ts  Store管理・登録・索引確認・削除・検索検証
│   └── persistence/
│       ├── conversationGuard.ts  HMAC識別とRedisでの原子的な予約
│       ├── persona.ts  人格ファイルの保存・切り替え・読み込み
│       ├── localSyncState.ts  .ssot/ の状態保存と排他
│       ├── syncRequest.ts  外部通信の再試行とエラー制限
│       ├── GeneratedContentRepository.ts  ContentRepositoryを実装し公開用生成物を読む
│       └── LocalGeneratedDataWriter.ts  GeneratedDataWriterを実装しローカル開発時のみ出力
├── presentation/
│   ├── scene/
│   │   ├── Scene.tsx  背景・キャラクター・雲の重なりを調整
│   │   ├── SkyBackground.tsx  PCとモバイルの星空を切り替える
│   │   ├── PoyonTwin.tsx  月に乗るぽよんツインを表示
│   │   ├── FloatingCloud.tsx  雲を独立して動かす
│   │   └── Scene.module.css  画面幅別の配置とアニメーション
│   ├── conversation/
│   │   ├── ConversationPanel.tsx  履歴・候補・入力欄の配置
│   │   ├── ConversationHistory.tsx  古い順に縦に並べ末尾に発言を追加
│   │   ├── ConversationBubble.tsx  発言内容をSVG素材と組み合わせる
│   │   ├── ConversationInput.tsx  自由入力と送信操作
│   │   ├── PresetMenu.tsx  入力欄上部に常設の目次候補などを表示
│   │   ├── ConversationProvider.tsx  画面遷移をまたいで共有する会話状態を保持
│   │   ├── useConversation.ts  会話状態の参照と定型・自由入力の振り分け
│   │   ├── useConversationScroll.ts  末尾閲覧時のみ新着に追従
│   │   └── Conversation.module.css  バブル・履歴・入力領域の表示調整
│   ├── navigation/
│   │   └── TableOfContents.tsx  目次項目とリンクを描画
│   ├── content/
│   │   ├── PageOverlay.tsx  背景のぼかし、中央表示、閉じる操作とフォーカス管理
│   │   ├── PageOverlay.module.css  背景と前面の重なり、表示サイズ
│   │   └── whats-new/
│   │       ├── WhatsNewBoard.tsx  専用掲示板に公開データを表示
│   │       └── WhatsNewBoard.module.css  掲示板画像と文章の配置
│   └── studio/
│       ├── StudioPanel.tsx  開発者の参照・生成操作を受け付ける
│       └── SSOTViewer.tsx  許可された正本の確認表示
├── config/
│   ├── site.config.ts  公開サイトの基本情報
│   ├── scene.config.ts  背景素材と配置の設定
│   ├── content.config.ts  公開目次の項目とURLの登録元
│   ├── conversation.config.ts  定型IDと表示文言
│   └── env.server.ts  サーバー環境変数の読み取りと検証
├── data/
│   └── generated/
│       ├── persona/  現行の非公開生成物へのリンク
│       └── content/
├── public/
│   ├── scenes/
│   │   ├── desktop/
│   │   ├── mobile/
│   │   └── shared/
│   ├── ui/conversation/input-frame.svg  入力欄の手描き枠
│   ├── bubbles/
│   └── contents/
│       └── whats-new/
├── docs/
│   ├── design/
│   │   ├── ui-design.md  構図と初期範囲
│   │   ├── interaction-design.md  操作と期待結果
│   │   └── mockups/  開発者提供の参考画像
│   ├── development/
│   │   ├── current-state.md  進捗と次の作業
│   │   └── decisions.md  設計判断と理由
│   ├── architecture.md  全体構成と設計意図
│   ├── directory-tree.md  現在の構成と担当一覧
│   ├── dependency-rules.md  依存方向と実行境界
│   ├── application-flows.md  操作から結果までの経路
│   ├── asset-manifest.md  素材の配置台帳
│   └── implementation-plan.md  レビュー後の作業順と確認項目
├── package.json  依存関係と npm スクリプト
├── package-lock.json  インストールするバージョンの固定
├── next.config.ts  Next.js の設定
├── tsconfig.json  TypeScript とパスエイリアスの設定
├── eslint.config.mjs  Next.js と TypeScript の静的解析
├── AGENTS.md  AIエージェントの作業規約
├── README.md  開発者向け入口
├── .env.example  環境変数の記入ひな形
└── .gitignore  バージョン管理からの除外設定
```

生成予定の `data/generated/content/whats-new.json` は初回生成まで置かない。画像は[素材台帳](asset-manifest.md)に従い手動配置する。空ディレクトリはGitで追跡されないため、別環境では配置・生成前に必要な親ディレクトリを確認する。
