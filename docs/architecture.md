# 全体設計

Next.js App Router と TypeScript を想定する。React と CSS Modules で星空、キャラクター、雲、会話を独立して描画する。参考画像の目次のうち Phase 1 で登録するのは What’s New のみ。将来の技術紹介や YumeFlow は公開登録情報と対応ページを追加して拡張する。

## 構成図

矢印は利用関係を示す。破線は実行時の通信またはデータの流れを示す。

```mermaid
flowchart TD
  A[App / Routing] --> P[Presentation]
  CLI[App / ローカル同期] --> U
  CLI -->|組み立て| I
  A --> U[Application / Use Cases]
  A -->|サーバーで組み立て| I[Infrastructure]
  P -->|公開契約| U
  P --> D[Domain]
  U --> D
  U --> B[Application / Ports]
  I --> B
  I --> D
  C[公開 Config] -.-> A
  E[env.server] -.-> A
  P -.->|自由入力・Studio操作| H[App / Route Handlers]
  H --> U
  H -->|注入| I
  S[Public / 画像] -.-> P
  I -.-> N[Notion]
  I -.-> G[Gemini / File Search]
  I -.->|開発時に生成| F[Data / 公開用派生物]
  F -.->|公開時に読み取り| I
```

## 責務の分け方

App が経路、レイアウト、HTTP 境界と具体実装の選択を担う。Presentation は操作・表示・スクロール状態を扱う。Application が手順と必要な外部機能の契約を定め、Domain は会話、発言、公開内容、正本、由来を単純な型と規則で表す。Infrastructure が契約を実装し、SDK固有の形式を境界で変換する。

公開設定は App から必要な値だけ渡す。定型応答はブラウザでも完結できるようにし、自由会話はサーバーで処理する。会話状態を保持する Provider は通常ページと overlay の切替で再生成されない位置に置く案とする。

## 正本と配信

Studio は同一プロジェクト内の開発者向け機能。Notion で文章を更新し、開発環境で公開承認済みの項目だけを抽出する。What’s New は[公開専用ページの直接取得](application-flows.md)を使用する。その他の公開ページは生成済みデータを使用する計画。生成元ID、版、生成日時と出力の対応は非公開で管理する案。保存先は未決。Vercel の実行時にローカルファイルの永続化を求めない。

[ファイル別の担当](directory-tree.md)・[依存規則](dependency-rules.md)・[操作別の流れ](application-flows.md)
