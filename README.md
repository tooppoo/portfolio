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

Cloudflare のゾーン設定で Markdown for Agents を有効にする（Pro / Business / Enterprise または SSL for SaaS が必要）。アプリケーション側の変換処理は追加しない。

1. `pnpm build` で `dist/_headers` の生成を確認し、デプロイする。
2. Cloudflare Dashboard で `philomagi.dev` の Agent Readiness > Markdown for Agents を開き、Serve Markdown to AI agents を有効にする。
3. 以下の GET リクエストで、通常の HTML と Markdown の両方を確認する。

```sh
curl -i -H 'Accept: text/html' https://philomagi.dev/
curl -i -H 'Accept: text/markdown' https://philomagi.dev/
```

Markdown のレスポンスで `Content-Type: text/markdown`、`Vary: Accept`、本文、および `Content-Signal: ai-train=no, search=yes, ai-input=yes` を確認する。通常の HTML リクエストでは HTML が返ることを確認する。記事一覧・記事詳細でも同様に確認する。

`public/_headers` の Content-Signal は `public/robots.txt` の方針と一致させる。Markdown for Agents はオリジンのヘッダーがない場合に学習許可を含む既定値を付加するため、明示的なヘッダーを維持する。

- [Cloudflare: Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/)
- [Cloudflare Workers: Headers](https://developers.cloudflare.com/workers/static-assets/headers/)

## ライセンス

CC BY-ND 4.0（Creative Commons Attribution-NoDerivatives 4.0 International）
