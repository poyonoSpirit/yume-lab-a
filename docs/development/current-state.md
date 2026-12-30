# 開発状況

2026-12-30 の作業ツリーを確認。Phase 2 の会話基盤と定型目次まで承認・実装済み。

## 完了

- レイヤー別の構成、設計資料、セッション引き継ぎ手順を整備。
- Next.js の実行基盤、npm スクリプト、TypeScript、ESLint、ルート Layout と overlay スロットを確認。next.config.ts は agentRules と experimental.agentUpgrade を無効化し、AGENTS.md を手動管理する設定。
- [素材15点](../asset-manifest.md)と完成モック2点、実行基盤は Git 管理済み。開始時の main は origin/main を追跡し、作業ツリーはクリーン。
- 星空・雲・月に乗ったぽよんを独立して配置。[画面設計](../design/ui-design.md)に暫定値を記録。
- [会話 UI](../design/ui-design.md)、メモリ内の履歴、定型目次を実装。Scene と素材は変更なし。SVG 10点を確認し、画像参照は埋め込み PNG。外部参照やスクリプトは検出されなかった。

## Phase 2 の検証（2026-12-30）

- npm run lint・npm run build 成功。既存テストスクリプト・テストファイルなし。
- 本番ビルドを Chrome で 1440×810、390×844、844×390、768×1024 で検証。初期表示、目次回答、21回押下後の43件を撮影。過去ログ閲覧中の位置保持、末尾追従の再開、再読み込み時の初期化、入力無効、横溢れなし、外部通信なしを確認。実機は未確認。

## Phase 1 の検証（2026-12-30）

- npm run lint・npm run build 成功。トップは静的生成。
- 本番サーバーで / は 200、/studio は 404、下記両 API は GET・POST とも 404。
- Chrome で 1440×810、844×390、390×844、768×1024 を撮影し、星空の切替と構図を確認。横長は月を拡大後に再確認。実機は未確認。

## 経路の現状

|経路|現状|
|---|---|
|/|星空・月とぽよん・雲、会話履歴と定型目次|
|/whats-new と対応する overlay|どちらも null を返す|
|/studio|Layout とページが notFound を呼ぶ|
|/api/conversation と /api/studio/ssot|GET・POST ともに 404|

## 未実装

自由入力、履歴永続化、目次からの遷移、掲示板と復帰操作、Studio の参照・認証認可、Notion 連携、公開用データ生成、Gemini 会話と検索。

## 未解決の問題

- 実行基盤の存在だけでは画面遷移の成立を確認できない。特に overlay 解除と会話保持は今後の検証対象。

## 未確定の仕様

- [画面設計](../design/ui-design.md)の寸法・レスポンシブ動作と[操作仕様](../design/interaction-design.md)の直接訪問時の復帰方法。
- [処理フロー](../application-flows.md)の公開判定、生成元情報の非公開保管と配布、会話データの扱い、検索条件。Studio の認証・認可方式も未決。

## 次の作業

[実装計画](../implementation-plan.md)に沿って、次工程の承認後に掲示板と復帰操作を実装し、履歴とスクロール位置の保持を検証する。
