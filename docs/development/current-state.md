# 開発状況

2026-12-30 の作業ツリーを確認。今回の承認範囲は静的トップの Scene 表示まで。

## 完了

- レイヤー別の構成、設計資料、セッション引き継ぎ手順を整備。
- Next.js の実行基盤、npm スクリプト、TypeScript、ESLint、ルート Layout と overlay スロットを確認。next.config.ts は agentRules と experimental.agentUpgrade を無効化し、AGENTS.md を手動管理する設定。
- [素材15点](../asset-manifest.md)と完成モック2点、実行基盤は Git 管理済み。開始時の main は origin/main を追跡し、作業ツリーはクリーン。
- 星空・雲・月に乗ったぽよんを独立して配置。[画面設計](../design/ui-design.md)に暫定値を記録。

## 検証（2026-12-30）

- npm run lint・npm run build 成功。トップは静的生成。
- 本番サーバーで / は 200、/studio は 404、下記両 API は GET・POST とも 404。
- Chrome で 1440×810、844×390、390×844、768×1024 を撮影し、星空の切替と構図を確認。横長は月を拡大後に再確認。実機は未確認。

## 経路の現状

|経路|現状|
|---|---|
|/|静的な星空・月とぽよん・雲|
|/whats-new と対応する overlay|どちらも null を返す|
|/studio|Layout とページが notFound を呼ぶ|
|/api/conversation と /api/studio/ssot|GET・POST ともに 404|

## 未実装

会話 UI、履歴保持、目次、掲示板と復帰操作、Studio の参照・認証認可、Notion 連携、公開用データ生成、Gemini 会話と検索。

## 未解決の問題

- 実行基盤の存在だけでは画面遷移の成立を確認できない。特に overlay 解除と会話保持は今後の検証対象。

## 未確定の仕様

- [画面設計](../design/ui-design.md)の寸法・レスポンシブ動作と[操作仕様](../design/interaction-design.md)の直接訪問時の復帰方法。
- [処理フロー](../application-flows.md)の公開判定、生成元情報の非公開保管と配布、会話データの扱い、検索条件。Studio の認証・認可方式も未決。

## 次の作業

[実装計画](../implementation-plan.md)に沿って、承認後に会話 UI と定型目次（What’s New のみ）に着手する。バブル SVG の外部参照・スクリプトと、会話追加後の月・雲との重なりを確認する。
