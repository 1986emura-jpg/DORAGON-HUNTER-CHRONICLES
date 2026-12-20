# DORAGON HUNTER CHRONICLES（Google Apps Script 完全再現版）

**スマホ・タブレットだけで完結する方法** と、パソコンで `clasp` を使う方法の両方に対応しています。

---

## 方法A：スマホだけで設置する（おすすめ・PC不要 / 2.1MBのコピペ不要！）

2.1MBの `index.html` をスマホでコピペする必要はありません。**`コード.gs` だけ貼って、GitHubから `index.html` を直接読み込む**だけで動きます！

1. このアプリを **GitHub へ連携・push** する。
2. GitHub上で `gas/index.html` を開き、**「Raw」** ボタンをタップして表示された URL（`https://raw.githubusercontent.com/.../gas/index.html`）をコピーする。
3. Googleスプレッドシートを開き、**「拡張機能」→「Apps Script」** を開く。
4. **`コード.gs`** の中身をすべて消して、`/gas/コード.gs`（約50KB）を貼り付けて保存する。
5. 左の歯車 **「プロジェクトの設定」→「スクリプト プロパティ」** に次を登録する：
   - キー: `GITHUB_INDEX_URL`
   - 値: 手順2でコピーした Raw URL
   - （非公開リポジトリの場合のみ）キー: `GITHUB_TOKEN` / 値: 読み取り専用トークン
6. 右上 **「デプロイ」→「新しいデプロイ」→「ウェブアプリ」** を選ぶ。
   - 実行ユーザー: **自分**
   - アクセスできるユーザー: **全員**
7. 発行されたURLを開くだけでゲーム本体がそのまま起動します！

---

## 方法B：GitHub Actions + `clasp` で自動反映する（PCがある場合）

1. [Apps Script の設定画面](https://script.google.com/home/usersettings) で **Google Apps Script API** をオンにする。
2. GASの「プロジェクトの設定」から **スクリプト ID** をコピー。
3. PCのターミナルで `npm install -g @google/clasp && clasp login` を実行し、`~/.clasprc.json` の中身をコピー。
4. GitHubリポジトリの **Settings → Secrets and variables → Actions** に **`GAS_SCRIPT_ID`** と **`CLASP_RC_JSON`** を登録。
5. GitHub の **Actions → Deploy GAS Files → Run workflow** を実行すると、`コード.gs`・`index.html`・`appsscript.json` が自動で GAS へ反映されます。

---

## 自動作成されるシート
- `accounts`（アカウント情報・ハッシュ化パスワード・アイコンURL）
- `saves`（セーブデータ本体・セル上限対策でチャンク分割保存）
- `sessions`（ログインセッション・7日間有効）
- `market`（売買マーケット出品データ）
- `friends` / `friendRequests`（フレンド関係・申請）
- `chat`（チャット履歴・最新200件保持）
- `ranking`（TOP50ランキングの自動ミラー）
