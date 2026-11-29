# サイト開発

ページは [src/pages](../../src/pages/) に追加し、既存のレイアウトを適用する。再利用するUIは [src/components](../../src/components/) の Astro コンポーネントと TypeScript を基本とする。既存のスタイルとAstroの標準CSS機能を活用し、モバイル幅からレイアウトを確認する。

各ページに title、description、OG画像を設定し、内容に応じてJSON-LDを追加する。サイトマップの自動生成と robots.txt の設定を確認する。見出しの階層、セマンティックHTML、画像の代替テキストを点検し、表示変更ではアクセシビリティと Core Web Vitals への影響を確認する。

本番は Cloudflare Workers で動く。Node.js API の互換性、バンドルサイズ、セキュリティへの影響を [Wrangler設定](../../wrangler.jsonc) と実装に照らして確認する。型エラーを確認し、デプロイ前に `pnpm build` を実行する。開発・プレビュー・Markdown lint のコマンドは[開発手順](../../README.md#開発)、型生成を含む全スクリプトは[package.json](../../package.json)を参照する。
