# Philomagi.dev

個人サイト兼ポートフォリオ。ゲーム（アーマードコア）、技術、哲学の文章を掲載するAstro製の静的サイト。

## サイト構成

- `/`: トップページ（自己紹介と外部リンク）
- `/articles`: 記事一覧（カテゴリ横断）
- `/articles/{slug}`: 記事本文

## コンテンツ

- 収録カテゴリ: `armoredcore`, `tech`, `philosophy`
- 記事ファイル: `src/content/<category>/YYYY-MM-DD_タイトル.mdx`
- Frontmatter: `title`, `description`, `publishDate`, `category`, `tags`, `draft`
- `draft: true` は production ビルドで非表示

## 主要ディレクトリ

- `src/content`: MDX記事
- `src/pages`: ルーティング
- `src/layouts`: 共通レイアウト
- `src/components`: UI/検索コンポーネント
- `public`: 静的アセット

## 開発

| Command | Action |
| :-- | :-- |
| `pnpm install` | 依存関係のインストール |
| `pnpm dev` | 開発サーバー起動（`http://localhost:4321`） |
| `pnpm build` | 本番ビルドを `dist/` に出力 |
| `pnpm preview` | `dist/` を `wrangler dev` で確認 |
| `pnpm deploy` | Cloudflare Workers へデプロイ |
| `pnpm md:lint` | Markdown lint |

## デプロイ

- `pnpm deploy` は `astro build` 後に `wrangler deploy` を実行
- 本番アセットは `dist/` を Cloudflare Workers の static assets として配信

## Markdown for Agents

Cloudflare の Free プランで利用できるよう、Astro のビルド時に公開 HTML の main 要素から Markdown を生成する。Cloudflare の有料 Markdown for Agents 機能や Workers AI は使用しない。

- 生成先: dist/_markdown/（HTML と同じディレクトリ構造）
- Worker がトップ・記事一覧・記事詳細の GET / HEAD を Content Negotiation する。
- HTML が既定。明示的に優先された Accept: text/markdown の場合のみ Markdown を返す。
- 両形式に Vary: Accept を付与する。Markdown レスポンスは no-store とする。
- Content-Signal は public/_headers と public/robots.txt で一致させる。
- Markdown 変換は公開済みのビルド成果物のみを対象とし、MDX ソースや frontmatter は追加公開しない。

画像・CSS・JS などの静的アセットは Worker を経由しない。ページの HTML リクエストも Worker の無料枠（アカウントあたり 100,000 リクエスト/日、CPU 10 ms/回）を消費する。上限到達時は対象ページが配信不能になる可能性がある。

### 確認

pnpm test と pnpm build を実行し、pnpm preview またはデプロイ後の URL で以下を確認する。

```sh
curl -i -H 'Accept: text/html' https://philomagi.dev/
curl -i -H 'Accept: text/markdown' https://philomagi.dev/
curl -I -H 'Accept: text/markdown' https://philomagi.dev/
```

Markdown の場合は Content-Type が text/markdown で、Vary: Accept と Content-Signal: ai-train=no, search=yes, ai-input=yes が付与され、本文が Markdown であることを確認する。記事一覧と記事詳細でも同様に確認する。通常リクエストは HTML を返し、存在しないページは 404 を維持する。

- [Cloudflare Workers: Configuration and Bindings](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Cloudflare Workers: Pricing](https://developers.cloudflare.com/workers/platform/pricing/)

## ライセンス

CC BY-ND 4.0（Creative Commons Attribution-NoDerivatives 4.0 International）
