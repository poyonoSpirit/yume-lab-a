# 設計判断の記録

開発者が示した方針を記録する。決定状態と[実装状況](current-state.md)は別に扱う。「未確認」は採用理由の明示がないことを示す。変更時は旧判断を残し、変更日、承認された理由、後継IDを記す。

|ID|判断|理由|影響範囲|状態|
|---|---|---|---|---|
|D01|Next.js App Router を使う|他方式との選定理由は未確認|Layout、個別URL、overlay、API|決定|
|D02|レイヤードアーキテクチャを採用|責務と依存を追跡でき、保守・拡張しやすくするため|全層の配置と参照方向|決定|
|D03|Domain と Application を外部サービスから分離|外部形式を隔離し依存関係を逆転するため|Port、アダプター、App での組み立て|決定|
|D04|Notion を公開文章の Semantic SSOT とする|同一文章の手動二重管理を避けるため|編集、Studio、再生成|決定|
|D05|Studio を同一プロジェクトで管理|未確認|開発者用画面・専用 API の公開制御|決定|
|D06|公開用派生物を `data/generated` に置く|正本と公開可能な読み取り用データを分離するため。パスの選定理由は未確認|生成処理、公開ページ、配布工程|決定|
|D07|自由会話に Gemini API を使う|サービス選定理由は未確認|会話 API、Gateway、サーバー設定|決定|
|D08|SSOT 検索に Gemini File Search を使う|サービス選定理由は未確認|検索対象、Store 管理、出典|将来方針決定・詳細未定|
|D09|定型会話は Gemini を経由しない|目次を決定論的に返すため|定型候補、応答分岐、目次|決定|
|D10|開発者制作の手描き素材を UI に使う|未確認|Scene、会話バブル、掲示板、素材台帳|決定|

[全体構成](../architecture.md)・[依存規則](../dependency-rules.md)・[画面設計](../design/ui-design.md)

## 2026-12-30 Phase 2 承認分

- D11（決定） 会話の共有範囲をルート Layout の通常ページと overlay に設定する。将来の掲示板表示時にも同じ Provider を保つため。履歴はメモリ内のみ。影響範囲は Layout と会話 UI。遷移時の検証は後続工程。
- D12（決定） 定型候補を「目次を表示して」から「目次を出して」に変更する。Phase 2 の指定に合わせ、遷移が対象外の間は目次を文字のみで表示する。影響範囲は公開設定と[操作仕様](../design/interaction-design.md)。D09 の固定回答方針は維持する。

## 2026-12-30 What’s New 承認分

- D13（決定） D06 の例外として What’s New は設定済みの公開専用ページから直接取得する。更新を生成操作なしで反映するため、公開用 ContentRepository に Notion 実装を追加し、通常ページと overlay で[取得・キャッシュ](../application-flows.md)を共用する。本文への追記は公開対象になる。その他の生成方針は維持する。
- D14（決定） D12 の文字表示期間を終了し、目次から内部遷移する。D11 の会話を保持し、直接訪問時には閉じる操作でホームへ戻れるようにする。装飾を保つため原画を変更せず[CSSで掲示板を伸縮](../design/ui-design.md)する。

## 2026-12-31 Connect Gemini 承認分

- D15（決定） 応答速度、料金と将来の File Search 対応から gemini-3.1-flash-lite と公式 @google/genai を採用。SDK は Infrastructure に限定し、モデルはサーバー設定で変更可能とする。利用量と誤送信を抑えるため[送信範囲と上限](../application-flows.md)を定め、定型ラベルの完全一致も固定回答へ振り分ける。公開対策が整うまで開発環境に限定する。
- D16（決定） 入力機能と手描き枠を分離し、配置済みの SVG を無加工で使用する。伸縮方法は[画面設計](../design/ui-design.md)を参照。

## 2026-12-31 Sync File Search 承認分

- D17（決定） D08 の同期範囲を公開専用ルート配下の5カテゴリに限定する。Character Conversation の検索基盤とするため、Notion を正本に保ち、専用 Store をローカル CLI で差分同期する。状態は非公開のローカル JSON で管理し、[同期経路](../application-flows.md)で索引完了と削除許可を確認する。会話への接続と公開用データ生成は対象外。

## 2026-12-31 Connect File Search 承認分

- D18（決定） D08・D17 の専用 Store を既存の自由会話で使い、公開資料から回答できるようにする。誤った断定と内部情報の公開を抑えるため[取得根拠の照合](../application-flows.md)をサーバーに限定し、UI・定型経路とローカル開発限定の境界は維持する。

## 2026-12-31 Sync Persona・Define Persona 承認分

- D19（決定）人格を毎回適用し、公開範囲を初回挨拶に限定するため、Notion Persona SSOT を[専用 CLI で同期](../application-flows.md#persona-同期)する。D17 の検索対象と分離し、D18 の根拠照合と開発限定の境界を維持する。

## 2026-12-31 Production Conversation Phase 1・2 承認分

- D20（決定）D19 の正本をデプロイごとに反映するため Vercel ビルドで同期と配布検査を必須化。D18 の Store は開発環境以外で環境変数を必須とし、管理端末の状態を配布から除外する。[公開制御案](../architecture.md#production-conversation)は承認待ち。開発限定の境界は維持する。

## 2026-12-31 Production Conversation Phase 3 承認分

- D21（決定）複数インスタンスで課金対象の呼び出しを抑えるため、D20 の開発限定を[明示的な有効化と共有ガード](../architecture.md#conversation-guard)に変更。IP の HMAC、Upstash Redis 無料プラン、Lua による事前予約、日本時間の日月上限、障害時の拒否を採用する。開発時も明示的な設定が必要。公開 UI は有効状態のみ受け取り、API は直接アクセスを含め毎回検証する。Persona と Semantic の同期は変更しない。外部リソースの作成、契約、Push、本番有効化は未承認。
