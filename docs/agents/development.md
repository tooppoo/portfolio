# サイト開発・運用

## 技術と構造

Astro + Cloudflare Workers + TypeScript + pnpm。現行構成は SSG を基本とする。package.json、astro.config.mjs、wrangler.jsonc、既存実装を確認してから変更する。要件に必要な最小構成を優先し、既存の構成を根拠なく複雑化しない。

| コマンド | 用途 |
| --- | --- |
| pnpm dev | 開発サーバー（localhost:4321） |
| pnpm build | 本番ビルド |
| pnpm preview | ビルドとwrangler devによるプレビュー |
| pnpm deploy | Cloudflareへデプロイ（許可時のみ） |
| pnpm cf-typegen | Workers型定義生成 |
| pnpm md:lint | Markdown lint（自動修正の影響に注意） |

## 実装

- Astroコンポーネントは .astro を基本とし、既存のSolid等の構成も尊重する。TypeScriptの型安全性、エラー処理、保守性を重視する。
- Astro標準CSSや既存スタイルを使い、モバイルファースト、レスポンシブ、セマンティックHTML、適切な見出し・alt、キーボード操作、フォーカス、コントラストを考慮する。
- 新ページは src/pages に配置し、適切なレイアウト、title、description、OG画像、必要なJSON-LDを設定する。
- Core Web Vitals、読み込み速度、バンドルサイズ、サイトマップ、robots.txt、クローラー制御を検討する。SEOのために記事の正確性や公開方針を損なわない。
- WorkersのEdge RuntimeではNode.js APIに制約があるため、互換性とwrangler.jsoncの設定を確認する。
- セキュリティ、プライバシー、ライセンス、AI利用に関する公開意思を維持する。設定変更に伴う配信・キャッシュ・公開範囲への影響を検査する。記事管理は [content-management.md](content-management.md) を参照する。

## 検証と運用

変更内容に応じてビルド、型、動作、SEOメタデータ、パフォーマンス・アクセシビリティ、セキュリティを確認する。デプロイ前には必ず pnpm build を実行する。実測していないスコアや本番動作を保証しない。公開・デプロイは共通の変更権限に従う。
