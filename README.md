# 東和電設株式会社（TOWA DENSETSU）コーポレートサイト ― 制作見本

電気設備工事・電力インフラを担う企業のコーポレートサイトの **制作見本（デモサイト）** です。
ビルド不要の静的サイト（HTML / CSS / Vanilla JS）で、Cloudflare Pages にそのまま公開できます。

> ⚠️ 本サイトは制作実績用のデモです。企業情報・施工実績は実在のものではありません。
> 全ページに `noindex` を設定し、検索エンジンに登録されないようにしています。

---

## ディレクトリ構成

```
towa-densetsu/
├── index.html              トップページ（全セクション）
├── privacy.html            プライバシーポリシー（仮の文面）
├── 404.html                404ページ（Cloudflare Pages が自動で使用）
├── _headers                Cloudflare Pages 用 HTTP ヘッダー（X-Robots-Tag: noindex 等）
├── robots.txt
├── functions/
│   └── api/contact.js      お問い合わせ送信 API（Pages Functions／現在は無効）
└── assets/
    ├── css/style.css
    ├── js/main.js          依存ライブラリなし
    └── img/                WebP 画像（各2サイズ）、favicon.svg、ogp.jpg
```

## ローカル確認

ビルドは不要です。任意の静的サーバーで確認できます。

```bash
cd towa-densetsu
python3 -m http.server 8000
# → http://localhost:8000
```

Pages Functions も含めて確認する場合：

```bash
npx wrangler pages dev .
```

## Cloudflare Pages への公開

1. このフォルダの内容を GitHub リポジトリのルートに配置して push
2. Cloudflare ダッシュボード → Workers & Pages → Create → Pages → GitHub リポジトリを接続
3. ビルド設定
   - Framework preset：**None**
   - Build command：**（空欄）**
   - Build output directory：**`/`**（ルート）
4. Save and Deploy → `*.pages.dev` の URL で公開されます（独自ドメイン不要）

`functions/` ディレクトリは Cloudflare Pages が自動で認識し、`/api/contact` として配置します。

## 仮の情報・未接続の機能について（重要）

| 項目 | 現状 | 差し替え方法 |
|---|---|---|
| 会社情報（代表者・所在地・設立年月日・建設業許可・保有資格・連絡先・営業時間） | 未掲載（「情報確定後に掲載します」と表示） | `index.html` の `<dd data-pending>` を正式情報に書き換え、`data-pending` 属性を削除 |
| 会社名・事業内容 | 会社名は指定どおり。事業内容は仮の内容 | `index.html` の会社案内セクション |
| 事業内容・当社の強み・安全への取り組みの本文 | 仮の文章（数値・実績・資格数などの事実表現は不使用） | 各セクションの本文を差し替え |
| 施工分野の写真 | 施工分野の **イメージ写真**（当社施工物件ではない旨をサイト内に明記） | 実績写真が用意できれば差し替え |
| プライバシーポリシー | 仮の文面（ページ内に明記） | 正式文面へ差し替え |
| お問い合わせフォーム | **送信無効**。送信ボタンを押すとバリデーション後「送信機能は無効」と表示し、何も送信・保存しない | 下記「フォームの有効化」 |
| noindex | 有効（meta タグ＋ `_headers`） | 本番公開時に下記「noindex の解除」 |
| コピーライト表記 | `© TOWA DENSETSU Co., Ltd.` | 正式表記に変更 |

### フォームの有効化（Resend の例）

1. Cloudflare Pages → Settings → Environment variables に登録
   - `CONTACT_ENABLED` = `true`
   - `RESEND_API_KEY` = Resend の API キー（**Secret** として登録）
   - `CONTACT_TO` = 受信先メールアドレス
   - `CONTACT_FROM` = 送信元（Resend で認証済みドメインのアドレス）
2. `index.html` の `<form class="form" ... data-enabled="false">` を `data-enabled="true"` に変更
3. スパム対策として Cloudflare Turnstile 等の導入を推奨

`CONTACT_ENABLED` が `true` でない限り、API は 503 を返し送信成功を偽装しません。
フロント側も、API が `{ ok: true }` を返した場合のみ完了メッセージを表示します。
SendGrid 等の別サービスに変える場合は `functions/api/contact.js` の送信部分のみを書き換えてください。

### noindex の解除（本番公開時）

- `index.html` / `privacy.html` / `404.html` の `<meta name="robots" ...>` を削除
- `_headers` の `X-Robots-Tag` 行を削除
- サイト内の「制作見本」表記（ヒーロー左上、メニュー、フッター、会社案内、フォーム）を削除
- 必要に応じて `sitemap.xml` を追加し、`og:image` を絶対 URL に変更

## 実装メモ

- **フォント**：Noto Sans JP（日本語）＋ Barlow（英字）を Google Fonts から読み込み
- **画像**：すべてローカル（`assets/img`）。WebP・2サイズの `srcset`、ファーストビュー画像は `preload` + `fetchpriority="high"`、それ以外は `loading="lazy"`。色温度・彩度をネイビー基調に合わせて調整済み
- **アニメーション**：CSS + 軽量な Vanilla JS（IntersectionObserver / requestAnimationFrame）。スクロールジャックなし
  - ファーストビュー：写真のズーム、斜めパネルの出現、黄色ラインの伸長、コピーの行リビール、サブコピーのフェード（JS 不要の CSS アニメーション）
  - スクロール連動：パララックス、大きな英字の横移動、写真の表示範囲の変化、電力の流れを表すラインの描画、斜めマスクでの画像出現
- **JS が動かない場合**：`<html class="js">` が付かない（または 2.5 秒以内に main.js が動かない）とアニメーション初期状態が解除され、全コンテンツが表示されます
- **prefers-reduced-motion**：アニメーション・トランジションを無効化し最終状態で表示
- **レスポンシブ**：960px 以下でスマートフォン用の独立レイアウト（ハンバーガーメニュー、縦積みのファーストビュー等）

## 写真クレジット

すべて [Unsplash](https://unsplash.com/) の Unsplash License（商用利用可・クレジット表記不要）の写真です。
ファーストビュー写真はクライアント提供の写真です。

| ファイル | 内容 | 撮影者 | Unsplash ID |
|---|---|---|---|
| hero-* | 鉄塔を昇る作業員 | 提供写真 | ― |
| about-pylon-* | 青空の送電鉄塔（青森県弘前市） | Seiya Maeda | CXvJAcmtVrM |
| about-street-* | 電柱と電線が続く街並み（日本） | MARIOLA GROBELSKA | qWOrnta6B4Y |
| biz-electrical-* | 制御盤の配線確認 | Toolmash Expo | PkHf7BUWbtk |
| biz-infra-* | 変圧器付きの電柱（千葉県船橋市） | Dylan Frank | uCztE-Rkh8o |
| biz-maintenance-* | 保護具を着用した分電盤点検 | colsan ltda | LMb98OOtoYU |
| strengths-bg-* | 電柱と電線（モノクロ） | Ryoji Hayasaka | 61AOhENdXro |
| proj-office-* | 高層オフィスビル（東京） | Hennie Stander | kYtUDB4CXmg |
| proj-commercial-* | 銀座の商業ビル | Tsuyoshi Kozu | G_xwy4xqjuc |
| proj-factory-* | 夜間の工場プラント（川崎市） | mos design | 1uvJa08dNfQ |
| proj-public-* | 夜間のガラス建築（東京） | Valentin Klopfenstein | fvLB04BlhUk |
| proj-infra-* | 夕焼けの電柱と配電線 | Se. Tsuchiya | BHl5Suv62oc |
| safety-* | 高所作業車での配電線作業（ヘルメット・安全帯着用） | ― | Q3WVbAfdOoY |
| company-* | 高層ビル | Se. Tsuchiya | 74fCO6M6Bjw |
| contact-* | 夕暮れの送電鉄塔 | Se. Tsuchiya | Lsmjrop5huQ |

写真ページ URL：`https://unsplash.com/photos/<Unsplash ID>`
