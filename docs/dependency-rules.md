# 依存規則

表はプロジェクト内のコード依存を示す。実行時のHTTP通信と区別する。

|参照元|許可する参照先|禁止事項|
|---|---|---|
|App|Presentation、Application、組み立て時の Infrastructure、必要な Config|業務判断やSDK固有処理の直書き|
|Presentation|Application の公開インターフェース、Domain|Infrastructure、外部API直接呼び出し、正本管理|
|Application|Domain、自層のPortとユースケース|具体アダプター、React、Next.js、SDK|
|Domain|独立したドメイン型と規則|他層、フレームワーク、SDK|
|Infrastructure|Application の Port、Domain、担当する外部技術|UIやルート、ユースケースへの逆参照|

たとえば respondToUser は ConversationGateway を受け取る。App のサーバー側で GeminiConversationGateway を渡す。Port は SDK 型を公開しない。相互 import や再エクスポートによる循環も禁止する。

## Client / Server Boundary

- Client Component には操作、表示、公開型、サーバー依存のない定型処理のみを渡す。自由入力は /api/conversation、開発者操作は /api/studio/ssot を経由する。
- env.server.ts、外部クライアント、生成データの入出力はサーバー専用とし、実装時は server-only 等で間接 import も防ぐ。公開設定とサーバー設定を一括 export しない。
- Notion と Gemini のキーはサーバーで検証する。公開用の環境変数、リポジトリ、HTML、クライアントへ渡す値、例外応答、ログに含めない。入力の型と長さを検証し、外部応答は信頼せず表示可能な内容に絞る。
- 認証・認可が揃うまで公開環境（プレビュー含む）では Studio 画面と API の双方を拒否する。環境不明時も拒否する。画面の非表示だけに頼らず、各サーバー入口で確認する。導入後も操作と対象文書ごとに権限を確認する。
- public は全件公開を前提とする。data からは公開を許可された生成物だけを読ませる。Notion の生レスポンスや内部識別子は公開経路に渡さない。
