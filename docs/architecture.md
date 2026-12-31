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

## Production Conversation

[運用手順](../README.md#production-conversation)に従い、Vercel のビルドで既存の [Persona 同期](application-flows.md#persona-同期)を実行する。RootLayout からブラウザへ渡すのは挨拶本文のみ。system.md はサーバーで読み、会話時に Gemini へ送る。会話用 Store は Config が process.env から解決し、Infrastructure が既存 Store を指定する。開発時のみローカル状態で補完できる。同期 CLI は引き続き管理端末で動かす。

### Conversation Guard

- App の POST で明示的な true のみ許可し、Preview は停止。Origin 欠落・不一致は拒否する。直接クライアントは偽装できるため、すべての POST に同じ制限を適用する。
- [Vercel の送信元情報](https://vercel.com/docs/headers/request-headers)を直接受ける構成で、正規化した IPv4 または IPv6 /64 をサーバー秘密鍵で HMAC 化する。生 IP・本文は保存しない。共有回線ではIP分間枠を共有し、回線変更でIP枠は回避可能。本人単位の保証には別途ログインが必要。
- [会話の制限設定](../domain/conversation/limits.ts)に入力2,000文字、履歴6往復、出力1,024トークン、30秒を集約。Application が入力検証後、Gemini 呼び出し前に Port 経由で枠を確保する。Infrastructure は全インスタンス共通の永続化された Upstash Redis 1台を使用。追い出し無効、同一環境の全デプロイでキーを共有する。
- [D25](development/decisions.md) で IP 日次枠を廃止。Redis TIME 基準の直近60秒で IP 10件・全体20件、[D26](development/decisions.md) により、サーバー設定 CONVERSATION_BUDGET_ONLY が小文字 true の場合は直近3,600秒で全体75件、日次・月次は集計のみ。その他は全体60件/時・日次50件・月次500件。どちらも金額予約は必須。切り戻し時も使用量を引き継ぐ。日月は日本時間の暦。予約 Lua が全枠と金額を一括判定し、超過は429、識別不能・未対応モデル・予約障害・結果不明は503。生成失敗でも回数を戻さず自動再送しない。
- 同一スロットの `{conversation}:`（開発は `{conversation-dev}:`）で既存の `minute:<IPのHMAC>`、`day:<日初秒>`、`month:<翌月初秒>` を継続。`global:minute` と `global:hour` を追加。時間窓は UUID 付き Sorted Set で窓長+1秒、日月キーは次の境界+60秒で失効。旧IP日次キーは自然失効させる。
- `budget:<翌月初秒>` は月次 Hash。used は未精算分込みのマイクロ円、input / output は精算済みトークン累計。UUID ごとの予約額を精算時に0にして二重返金を防ぐ。月を跨いでも元のキーだけを更新する。既存月の導入前消費は遡及できないため、月初導入または別途消費額の照合が必要。
- [料金](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite)と[モデル上限](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite)を基に gemini-3.1-flash-lite 限定。計画レート160円/USD、入力40・出力240マイクロ円/トークン。最大入力1,048,576と設定出力1,024で42.1888円を事前予約。800円を超える予約は拒否。成功時に検索ツール入力と思考出力を含む整合した使用量で精算し、使用量不明や生成失敗時は予約維持。精算通信が途絶えた場合は結果不明のまま再試行しない。
- Gemini 関連月1,000円目標のうち200円は索引・税・為替などの余裕で、監視対象外。実請求額の保証はない。モデル、単価、検索の使用量計上、出力上限を本番反映前に再照合する。
- [Redis 料金](https://upstash.com/pricing/redis)は無料枠月50万コマンド、従量制は10万コマンドあたり0.20米ドル。拒否処理も消費する。[無料枠を超えるとコマンドが失敗](https://upstash.com/docs/redis/troubleshooting/max_requests_limit)し、予約不能のため会話は503で停止する。支払い方法登録で従量制へ自動移行する場合がある。カード登録・有料移行・作成は別途承認。Vercel の実行・転送費も残る。
- [Gemini File Search](https://ai.google.dev/gemini-api/docs/file-search#pricing)の索引更新、入力（人格・履歴・検索結果を含む）、出力・モデル別の思考トークン、タイムアウト後の処理や利用者の再送で金額は変動する。文字数と回数では金額を保証できない。SDK の attempts は初回を含む1回。失敗後の再送も新しい枠を消費する。利用量監視と予算通知を併用する。
- [検証範囲と残課題](development/current-state.md)を参照。既存の文字列照合には言い換えや部分引用を防ぎ切れないリスクがある。
