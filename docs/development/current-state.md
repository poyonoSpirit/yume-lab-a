# 開発状況

2026-12-30 の作業ツリーを確認。実行基盤まで承認済み。アプリ固有の実装はレビュー・着手承認待ち。

## 完了

- レイヤー別の構成、設計資料、セッション引き継ぎ手順を整備。
- Next.js の実行基盤、npm スクリプト、TypeScript、ESLint、ルート Layout と overlay スロットを確認。next.config.ts は agentRules と experimental.agentUpgrade を無効化し、AGENTS.md を手動管理する設定。
- 以前の実装計画には lint・本番ビルド成功と、開発・本番サーバーでトップ 200、Studio と専用 API 404 の記録がある。今回は静的調査のみで再実行していない。

## 実装中

進行中と確認できる機能はない。以下は現在のコードの状態。

|経路|現状|
|---|---|
|/|タイトル「Yume Lab A」のみ|
|/whats-new と対応する overlay|どちらも null を返す|
|/studio|Layout とページが notFound を呼ぶ|
|/api/conversation と /api/studio/ssot|GET・POST ともに 404|

## 未実装

星空・会話 UI、履歴保持、目次、掲示板と復帰操作、Studio の参照・認証認可、Notion 連携、公開用データ生成、Gemini 会話と検索。app 以外の各層の実装ファイルは空。

## 未解決の問題

- 調査時の main は origin/main を追跡。基盤の変更が未コミットで、package.json、ロックファイル、Next.js・TypeScript・ESLint 設定が未追跡。別のチェックアウトでは同じ状態を再現できない可能性がある。
- public の素材15点、docs/design/mockups の参考画像、公開用 JSON は未配置。添付画像の観察は[画面設計](../design/ui-design.md)に記録。
- 実行基盤の存在だけでは画面遷移の成立を確認できない。特に overlay 解除と会話保持は今後の検証対象。

## 未確定の仕様

- [画面設計](../design/ui-design.md)の寸法・レスポンシブ動作と[操作仕様](../design/interaction-design.md)の直接訪問時の復帰方法。
- [処理フロー](../application-flows.md)の公開判定、生成元情報の非公開保管と配布、会話データの扱い、検索条件。Studio の認証・認可方式も未決。

## 次の作業

[実装計画](../implementation-plan.md)に沿って設計をレビューし、承認後は実素材を確認して PC・Mobile の Scene 表示から着手する。各実装タスク完了時に確認日、完了範囲、検証結果、残課題と次の作業を更新する。
