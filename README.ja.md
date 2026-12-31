<div align="center">

<img src="docs/icon.png" width="96" alt="AMTV のアイコン">

# AMTV（Apple Music 本家風 UI フォーク）— Android TV・Google TV 向け Apple Music

**[megarohas/apple-music-android-tv](https://github.com/megarohas/apple-music-android-tv) をベースに、再生画面を Apple Music 本家（macOS / iPadOS フルスクリーン）風の見た目・モーションと超軽量な液面マーブル背景へ刷新したフォーク版です。**

[![APK をダウンロード](https://img.shields.io/github/v/release/minato-08/apple-music-android-tv?label=APK%20%E3%82%92%E3%83%80%E3%82%A6%E3%83%B3%E3%83%AD%E3%83%BC%E3%83%89&color=fa233b&style=for-the-badge)](https://github.com/minato-08/apple-music-android-tv/releases/latest/download/amtv.apk)
&nbsp;
[![ライセンス：MIT](https://img.shields.io/badge/%E3%83%A9%E3%82%A4%E3%82%BB%E3%83%B3%E3%82%B9-MIT-333?style=for-the-badge)](LICENSE)

[English](README.md) · **日本語**  
<sub>他言語ドキュメント（上流版ベース）：[Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Português](README.pt-BR.md) · [Русский](README.ru.md) · [हिन्दी](README.hi.md) · [简体中文](README.zh-CN.md)</sub>

[このフォークでの変更点](#このフォークでの変更点) · [スクリーンショット](#スクリーンショット) · [5 分でインストール](#インストール) · [リモコン操作](#リモコンでの操作) · [よくある質問](#よくある質問) · [しくみ](#しくみ)

<img src="docs/screenshots/now_lyrics_ja.jpg" width="820" alt="日本語の同期歌詞と液面マーブル背景を表示した AMTV の再生画面">

</div>

---

## このフォークでの変更点

上流の [megarohas/apple-music-android-tv](https://github.com/megarohas/apple-music-android-tv)（`v1.0.9`）をもとに、低スペックな Android TV でも軽快に動く設計を守りつつ、**再生画面と全体のモーションを Apple Music 本家風に刷新**しています：

- **超軽量な液面マーブル流体背景** — アートワークから K-means クラスタリングで実在する代表色を抽出し（補色ジャケットでの偽色混色を防止）、知覚輝度キャップとシェーダー統合ビネットで落ち着いた深みを保ちながら、粗密のある非対称 2 渦ドメインワーピングを描画（`64×36` WebGL / `32×18` 2D Canvas フォールバック、GPU ハードウェア拡大）。再生中 ~15fps・一時停止中 ~9fps の適応タイマー駆動と JS（64-bit）側の位相折り返しにより、Mali 系 GPU（FP16）で長時間再生してもカクつきません。
- **本家フルスクリーン準拠のレイアウト＆GPU トランジション** — 一時停止でキュッと縮小する大きな正方形アートワーク、左揃えの「曲名 / アーティスト — アルバム名」と ★ / ••• ボタン、丸ノブ付きの白いシークバー（経過時間 / 残り時間 `-M:SS`）、1行トランスポート（シャッフル・前へ・再生/一時停止・次へ・リピート）、右下角の歌詞・次に再生ボタン。中央・2カラム・アイドル状態の間を単一の GPU `transform` で滑らかに遷移します。
- **独立した「次に再生（キュー）」パネル** — サムネイル付きの曲リストを表示し、リモコンの **→** で曲を選んで **OK** で即ジャンプ再生できます。
- **日本語フォント同梱 & 同期歌詞の改善** — ヒラギノ角ゴ風のシャープな字面に近い **IBM Plex Sans JP**（Medium / Bold、SIL OFL 1.1）を APK に同梱し、`unicode-range` による日本語帯域限定ロード・詰め組み（`palt`）・`lang` 属性明示（中華フォント混入防止）・日本語の自然な折り返しと間奏ドット（`• • •`）を実装しました。
- **3 段階のエフェクト設定** — 「設定 → 再生画面のエフェクト」から **バランス（動く背景・軽快）**（初期設定）／ **フル（動く背景・歌詞ぼかし）** ／ **軽量（静止背景・最軽量）** を選べます。
- **固定署名鍵による継続アップデート対応** — GitHub Actions で同じ署名鍵を使って自動ビルド・リリースしているため、このフォーク版同士のアップデートは Apple ID の再ログインなしで上書き更新できます。

> **注意：** 上流版とは別の署名鍵でビルドしているため、上流の AMTV が入っている場合は初回のみアンインストールしてからインストールしてください。

## AMTV とは

**Android TV / Google TV 用の公式 Apple Music アプリはありません**。Apple の Android スマートフォン用アプリを手動でインストールすることはできますが、タッチ操作向けに作られているため、リモコンでは非常に使いづらいです。スマートフォンからキャストすることもできますが、その場合はスマートフォンがリモコン代わりになってしまいます。

**AMTV** があれば、テレビで本格的な Apple Music アプリが使えます：

- Apple ID でのサインインは**一度だけ**。Apple 自身のサインインページで行います。
- リモコンの矢印キーで**ホーム、見つける、ラジオ、ライブラリ、検索**の各画面を見て回れます。
- OK を押せば音楽が流れ、Apple Music 本家風のフルスクリーン**再生中**画面が表示されます。

無料のオープンソースで、**ハックは一切ありません**。内部では **Apple 公式の Webプレーヤー**（[music.apple.com](https://music.apple.com)）を動かし、その上にテレビ向けのインターフェイスを載せているだけです。再生、DRM、アカウントはすべて Apple の管理下にとどまります。

> **Apple Music のサブスクリプション**が必要です。AMTV は Apple と提携しておらず、Apple の承認も受けていません。

## スクリーンショット

### 刷新した再生画面・設定画面（フォーク版）

| | |
|:---:|:---:|
| <img src="docs/screenshots/now_controls.jpg" alt="通常再生中：中央アートワークと液面マーブル背景、丸ノブ付きシークバー"> | <img src="docs/screenshots/now_calm.jpg" alt="アイドル鑑賞モード：コントロールが隠れた落ち着いた表示"> |
| **再生中（通常）** — 中央アートワーク、白ノブ付きシークバー、1行トランスポート | **アイドル鑑賞モード** — 数秒後にコントロールが自動で隠れます |
| <img src="docs/screenshots/now_queue.jpg" alt="次に再生（キュー）パネルを表示した2カラム画面"> | <img src="docs/screenshots/settings.jpg" alt="3段階の再生画面エフェクト設定が追加された設定画面"> |
| **次に再生（Up Next）** — サムネイル付きキュー。**→** で選曲して即再生 | **設定** — 3段階の再生画面エフェクト、言語、Webサイトモード |

### ブラウズ・検索などの画面

| | |
|:---:|:---:|
| <img src="docs/screenshots/browse.jpg" alt="「見つける」：テレビに表示された Apple Music 編集部のおすすめ"> | <img src="docs/screenshots/radio.jpg" alt="「ラジオ」：Apple Music 1、Hits、Country のライブラジオ"> |
| **見つける** — Apple 編集部のおすすめ、新着ミュージック、チャート | **ラジオ** — Apple Music 1、Hits、Country とラジオ番組 |
| <img src="docs/screenshots/album.jpg" alt="曲リストと「再生」「シャッフル」ボタンのあるアルバムページ"> | <img src="docs/screenshots/artist.jpg" alt="バイオグラフィとトップソングのあるアーティストページ"> |
| **アルバム** — 人気の曲に印、「再生」/「シャッフル」 | **アーティスト** — バイオグラフィ、トップソング、アルバム、同じタイプのアーティスト |
| <img src="docs/screenshots/search.jpg" alt="アーティストと曲の検索結果"> | <img src="docs/screenshots/menu.jpg" alt="OK 長押しメニュー：「次に再生」「最後に再生」「ライブラリに追加」"> |
| **検索** — テレビの画面キーボードで入力 | **OK 長押し** — 次に再生、最後に再生、ライブラリに追加、ステーション |

*※ テレビの言語設定が日本語なら、UI はすべて日本語で表示されます。*

## 機能

- 🎛️ **リモコン操作に最適化** — 矢印キーでカードを移動し、OK で再生したり開いたり、「戻る」で前の画面に戻ります。どの行でも、前にいた位置をフォーカスが覚えています。
- 🏠 **ホーム** — あなた専用のおすすめ：「あなたにおすすめ」のプレイリスト、最近再生した項目、あなたにおすすめのステーション、ニューリリース。
- 🧭 **見つける**と**ラジオ** — Apple 編集部のおすすめ、チャート、ライブラジオ（Apple Music 1、Hits、Country…）、ラジオ番組。
- 📚 **ライブラリ** — 最近追加した項目、プレイリスト、アルバム、アーティスト、曲。
- 🔍 **検索** — アーティスト、曲、アルバム、プレイリスト、ステーションを検索でき、検索履歴も残ります。
- 💿 **アルバム、プレイリスト、アーティストのページ** — 「再生」「シャッフル」「ライブラリに追加」。人気の曲には Apple Music と同じように印が付きます。
- 🎵 **Apple Music 本家風の再生画面** — 大きな正方形アートワーク、ジャケットの色から生成する液面マーブル背景、滑らかな GPU トランジション。コントロールは自動で隠れ、隠れている間は **←/→ で曲をスキップ**できます。OLED 焼き付き防止の微細なドリフトや、再生中のスクリーンセーバー抑止にも対応しています。
- 📝 **同期歌詞 & 次に再生（Up Next）** — 単語・音節単位で同期する歌詞（日本語の折り返し対応）と、サムネイル付きのキューパネルを右下のボタンで切り替えられます。
- ⭐ **お気に入り & 曲メニュー** — 星ボタンでのお気に入り切替に加え、••• ボタンからライブラリ追加・ステーション作成・アーティスト／アルバム画面への移動ができます。
- ⚡ **非力な TV ボックスでも軽快** — Mali-G31 / Cortex-A55 クラスの端末向けに、超低解像度シェーダーのハードウェア拡大・リモコン操作時の一時 GPU 譲歩を採用。設定から **軽量（静止背景）** にも切り替えられます。
- 🗣️ **音声操作と自動化への対応** — Android インテント経由でステーション再生や曲送りを行えます（[自動化](#音声アシスタントと自動化)を参照）。オープンソースの音声リモコン [megarohas_tv_voice](https://github.com/megarohas/megarohas_tv_voice) とも連携できます。
- 🌐 **9 言語のインターフェイス** — English、Deutsch、Español、Français、Português、Русский、हिन्दी、日本語、简体中文。テレビの言語に自動で従います。
- 🖱️ **Webサイトモード** — 画面上のポインタで操作する、Apple Music のフル機能の Webサイト。TV インターフェイスでまだできないことに使えます。

## インストール

### 必要なもの

- **Android 10 以降**を搭載した **Android TV / Google TV** デバイス（TV ボックス、スティック、Android TV / Google TV 搭載のテレビ）。
- **Apple Music のサブスクリプション**と **Apple ID**。
- 5 分ほどの時間。

### 方法 1 — 無料アプリ「Downloader」を使う（いちばん簡単、パソコン不要）

1. テレビで **Google Play** を開き、**Downloader**（AFTVnews 製）をインストールします。
2. Downloader からのアプリのインストールを許可します：**設定 → アプリ → セキュリティと制限 → 提供元不明のアプリ → Downloader → オン**
   *（項目の場所はテレビによって少し異なります。設定で「提供元不明のアプリ」を検索してください）*。
3. **Downloader** を開き、次のアドレスを入力して **Go** を押します：
   ```
   https://github.com/minato-08/apple-music-android-tv/releases/latest/download/amtv.apk
   ```
4. ダウンロードが終わったら**インストール**を押し、続けて**開く**を押します。

### 方法 2 — スマートフォンやパソコンからファイルを送る

1. [`amtv.apk`](https://github.com/minato-08/apple-music-android-tv/releases/latest/download/amtv.apk) をダウンロードします。
2. **Send Files to TV** や **LocalSend** などのアプリ、または USB メモリでテレビに送ります。
3. テレビのファイルマネージャでファイルを開き、**インストール**を押します（確認が表示されたら、そのファイルマネージャに「提供元不明のアプリ」を許可してください）。

### 方法 3 — ADB（上級者向け）

```bash
adb connect <テレビのIP>:5555
adb install -r amtv.apk
```

### 初回起動

1. アプリの行から **AMTV** を開きます（音符の付いた赤いタイル）。
2. **サインイン**を押すと、リモコン向けに調整された Apple 自身のサインインページが開きます。**↑ / ↓** で入力欄やボタンを選び（赤い枠）、入力欄で **OK** を押すと画面キーボードが表示され、ボタンで **OK** を押すとそのボタンが押されます。Apple ID を入力 → 「続ける」 → パスワードを入力 → 「サインイン」と進みます。2 ファクタ認証のコードは、いつもどおり iPhone / Mac に届きます。
   > ヒント：スマートフォンの **Google TV** アプリはテレビのキーボードとして使えます。パスワードマネージャからパスワードを貼り付けることもできます。
3. これで完了です。AMTV が TV インターフェイスに切り替わります。サインインしたままになるので、次回からは「ホーム」が直接開きます。

> パスワードを入力するのは **Apple のページだけ**（`idmsa.apple.com`）です。AMTV がパスワードを見たり保存したりすることはありません。

## リモコンでの操作

| ボタン | 動作 |
|---|---|
| **← ↑ → ↓** | カード、行、上部のバーの間を移動します。タブはフォーカスが乗った時点で開きます。 |
| **行の末尾で → / 先頭で ←** | 次 / 前のタブに移動します（「ホーム」で **←** を押すと「再生中」に直接移動します）。 |
| **OK** | 曲やステーションを再生します。アルバム / プレイリスト / アーティストを開きます。 |
| **OK 長押し** | メニュー：「再生」「シャッフル」「次に再生」「最後に再生」「ライブラリに追加」「ステーションを作成」。 |
| **戻る** | 前のページ → 「ホーム」 → アプリを終了（音楽は一時停止します）。 |
| **再生/一時停止、次へ、前へ**（リモコンにある場合） | アプリ内のどこでも音楽を操作できます。 |

**再生中**画面では：

| ボタン | 動作 |
|---|---|
| 任意のキー | コントロールを表示（数秒後に隠れます） |
| コントロールが隠れているときに **← / →** | 前 / 次の曲 |
| **↓** で進行状況バーへ移動し、**← / →** | 1 回押すごとに 10 秒移動（押すのをやめると、なめらかに 1 回でシーク） |
| ⭐ / ••• | お気に入り切替、または曲メニュー（ライブラリ追加・ステーション・アーティスト/アルバムを開く） |
| 歌詞 / 次に再生（右下） | 同期歌詞または次に再生キューの切替（キュー表示中は **→** で曲を選択して再生） |

## 音声アシスタントと自動化

AMTV は簡単なコマンドを Android のインテントとして受け付けるので、音声リモコンや Tasker のようなツール、スクリプトから操作できます：

```bash
# ステーション / プレイリスト / アルバムを再生（必要ならアプリを開き、音楽が始まるとプレーヤーを表示）
adb shell am start -n com.megarohas.amtv/.MainActivity --es play ra.978194965      # Apple Music 1
adb shell am start -n com.megarohas.amtv/.MainActivity --es play pl.<プレイリストID>

# プレーヤーを操作
adb shell am start -n com.megarohas.amtv/.MainActivity --es cmd next        # next | prev | pause | play | toggle
adb shell am start -n com.megarohas.amtv/.MainActivity --es cmd favorite    # ⭐ 再生中の曲をお気に入りに追加
adb shell am start -n com.megarohas.amtv/.MainActivity --es cmd unfavorite  # お気に入りから削除（お気に入りでなければ何もしない）
```

ID は Apple Music のリンクに含まれているものです（`music.apple.com/…/playlist/…/pl.xxxx`、ステーションは `ra.…`、アルバムは数字）。音声リモコン [megarohas_tv_voice](https://github.com/megarohas/megarohas_tv_voice) はまさにこの仕組みを使っています。

## よくある質問

<details><summary><b>Android TV / Google TV 用の公式 Apple Music アプリはありますか？</b></summary>

ありません（2026 年時点）。Apple は Android スマートフォン向けと一部のスマートテレビ（Samsung、LG）向けに Apple Music を提供していますが、Android TV / Google TV のボックス向けには提供していません。AMTV は Apple 自身の Webプレーヤーを使って、その空白を埋めます。
</details>

<details><summary><b>合法ですか？DRM を破っているのですか？</b></summary>

AMTV は DRM を回避したり、トークンを抜き出したりは**しません**。音楽はテレビに内蔵された Widevine を使い、Apple 公式の Webプレーヤーで再生されます。パソコンのブラウザで music.apple.com を使う場合とまったく同じです。ご自身の有料サブスクリプションが必要です。AMTV は独立した非公式のプロジェクトです。
</details>

<details><summary><b>手持ちの TV ボックスや Fire TV で動きますか？</b></summary>

Android 10 以降と Widevine を備えた Android TV / Google TV デバイス（Chromecast with Google TV、NVIDIA Shield、Xiaomi TV Box、Onn、Sony Bravia など）で動作します。Fire TV は未検証です。
</details>

<details><summary><b>ロスレス、Dolby Atmos、ミュージックビデオは？</b></summary>

AMTV が再生できるのは、Apple の Webプレーヤーが再生できるもの、つまり高音質の AAC です。ロスレスと Dolby Atmos は Web では利用できません。ミュージックビデオにはまだ対応していません。
</details>

<details><summary><b>初回の起動に 10 秒ほどかかるのはなぜですか？</b></summary>

アプリが Apple の Webプレーヤーを読み込み、サインイン状態を復元するためです。起動画面には、いま何をしているかが表示されます。ステーションの開始に数秒かかるのは、再生前に Apple のプレーヤーがステーションの曲、再生ライセンス、最初の音声データを取得するためです。その後の画面移動はキャッシュされるので高速です。
</details>

<details><summary><b>アプリを離れても音楽は再生され続けますか？</b></summary>

アプリを離れると（ホームボタン、別のアプリ）一時停止します。テレビのスクリーンセーバーの表示中は再生が続きます。
</details>

<details><summary><b>別の国のコンテンツが表示される</b></summary>

Apple Music には、Apple ID の国のカタログが表示されます。サインインする前は、Webサイトが IP アドレスから国を推測することがあります。
</details>

## トラブルシューティング

| 問題 | 対処法 |
|---|---|
| 起動画面から先に進まない | インターネット接続を確認してください。起動画面は 30 秒で待つのをやめ、Webサイトを表示します。 |
| 毎回「サインインが必要です」と表示される | テレビの日付と時刻が正しいか確認し、「設定」→「Webサイトモード」からサインインし直してください。 |
| 音が出ない、または「再生できませんでした」と表示される | デバイスに Widevine が必要です（Google 認定のテレビにはすべて搭載されています）。music.apple.com でサブスクリプションが有効か確認してください。 |
| TV インターフェイスの代わりにポインタが表示される | **戻る**を押してください。Webサイトモードから TV インターフェイスに戻ります。 |
| 古いテレビで背景の動きが重く感じる | 「設定」→「**再生画面のエフェクト**」で **軽量（静止背景）** を選んでください。 |
| アップデート後に表示がおかしい | 「設定」→「**データを更新**」を実行するか、Android の設定でアプリのストレージを消去してください（もう一度サインインが必要になります）。 |

## しくみ

```
┌──────────────── AMTV (Android app) ────────────────┐
│  WebView ── music.apple.com (Apple's web player)    │
│    │          ├── MusicKit JS: your signed-in session│
│    │          └── <audio> + Widevine: playback       │
│    └── TV interface (HTML/CSS/JS in a shadow DOM)    │
│           data  ← MusicKit API (amp-api)             │
│           play  → MusicKit setQueue / play           │
│  Remote keys ─► MainActivity ─► the TV interface     │
│  Intents (--es play / --es cmd) ─► the player        │
└─────────────────────────────────────────────────────┘
```

- **DRM の小細工もトークンの抽出もありません。** インターフェイスは、ページ自身のサインイン済み MusicKit セッションを通じて Apple の API に問い合わせ、Webサイトと同じように MusicKit で再生を開始します。
- **Apple 自身のページは読み込まれたまま非表示になっています**（`display: none`）。プレーヤーを持っているのはこのページです。AMTV はこのページを動くアートワークのないページにとどめ、モーションアートワーク動画（HLS）や独自のサムネイル・アナリティクスのリクエストを遮断します。
- **TV 向け GPU に最適化した液面マーブル背景** — 「再生中」画面では、ジャケット画像を K-means クラスタリングで実在する代表色の 8×8 カラーグリッドへ抽出し、`64×36` の極小 WebGL キャンバス（非対応環境では `32×18` 2D Canvas）上で粗密のある非対称 2 渦ドメインワーピングの液面マーブルを描画して GPU 合成器で滑らかに拡大表示します。周辺ビネットをシェーダー内に焼き込んで全画面アルファレイヤーを 1 枚削減し、重い `exp()`/`pow()` を排除、非クロスフェード時は 1 テクスチャのみ参照。再生中 ~15fps・一時停止中 ~9fps のタイマー駆動により `page.js` の `requestAnimationFrame` フックを回避し、さらに JS（64-bit）側で位相を `[0, 2π)` に折り返してから GPU へ渡すことで Mali 系 FP16 GPU でも長時間再生でカクつきません。リモコン入力時は一時的に GPU を譲歩し、設定から静止背景へ切り替えることもできます。
- **GPU トランジションとタイマー駆動の歌詞** — 中央・2カラム・アイドル状態の切り替えは単一の GPU `transform` で処理します。歌詞はフレームごとのループではなく次の単語に合わせたタイマーで進み、OLED 焼き付き防止のドリフトやシークバー更新は通常 400ms・アイドル時 1 秒間隔に間引いています（長い曲名のスクロール時のみ高速化）。
- **正確な再生時間** — MusicKit は時間を秒単位の整数で返しますが、進行状況バーと時間表示は内部プレーヤーの正確な時間に従うため、表示が後戻りすることはありません。
- **リモコンでのナビゲーション** — 行ごとの位置記憶、`transform` でスライドするシェルフ、端からのタブ切り替え、Webサイトモード用のマウスポインタを備えた軽量フォーカスエンジンです。

コードの構成：

| パス | 内容 |
|---|---|
| `src/com/megarohas/amtv/MainActivity.java` | WebView、スプラッシュ画面、リモコンのキーの振り分け、インテント、リクエストフィルタ |
| `src/com/megarohas/amtv/Cursor.java` | Webサイトモード用の画面上のポインタ |
| `res/raw/page.js` | Apple のページに注入する最適化（モーションアートワーク HLS 遮断、非表示シーンの rAF 停止） |
| `res/raw/tv_i18n.js` | インターフェイスの翻訳（9 言語、ロシア語の原文をキーに持つ辞書） |
| `res/raw/tv_core.js` | TV インターフェイスの土台：フォーカスエンジン、タブ、共通モーション設定、API ヘルパー、再生制御 |
| `res/raw/tv_screens.js` | ホーム、見つける、ラジオ、ライブラリ、検索、設定（エフェクト設定含む）、アルバム / プレイリスト / アーティスト |
| `res/raw/tv_player.js` | 再生中画面：液面マーブル WebGL/Canvas 背景、2カラム遷移、同期歌詞、次に再生キュー、シーク、お気に入り |
| `res/raw/signin.js` | リモコン向けに調整した Apple のサインインページ（見た目のみの調整で、入力内容は読み取りません） |
| `res/values*/strings.xml` | 各言語の起動画面の文言 |
| `res/raw/brand.js` | ブランディングの設定（アイコン、フォント） |
| `.github/workflows/build.yml` | GitHub Actions での APK 自動ビルド、固定鍵署名、タグリリースへの自動添付 |
| `tools/cdp.mjs` | Chrome DevTools 用のヘルパー：実機のテレビでインターフェイスを調べたりホットリロードしたりできます |

## ソースからビルド

Gradle は使いません。Makefile が Android SDK のツールを直接呼び出すので、ビルドは数秒で終わります。

必要なもの：**Android SDK**（build-tools 36.0.0、プラットフォーム `android-36`）、**JDK 17 以降**、`make`、`adb`。

```bash
git clone https://github.com/minato-08/apple-music-android-tv.git
cd apple-music-android-tv
make                                   # → build/amtv.apk（自分のデバッグ鍵で署名）
make install TV=192.168.1.50:5555      # adb で接続した TV ボックス。または local.mk に `TV = …` と書く
make start

make dev-install && make dev-start     # テスト用に、別アプリ「AMTV Dev」を並べてインストール（サインインとデータは別）
```

パスは上書きできます：`make SDK=/path/to/sdk BT=$SDK/build-tools/36.0.0`。

**GitHub Actions**（`.github/workflows/build.yml`）での自動ビルドにも対応しています。`v*` タグを push すると自動で APK がビルドされて GitHub Release に添付されます。リポジトリの Secret に `ANDROID_KEYSTORE_BASE64`（alias `androiddebugkey` / パスワード `android` のキーストアを base64 化したもの）を登録すると、毎回同じ署名鍵でビルドされます。

再インストールせずに実機のテレビで開発するには：

```bash
make devtools                                  # WebView の DevTools を localhost:9222 に転送
node tools/cdp.mjs run res/raw/tv_i18n.js res/raw/tv_core.js res/raw/tv_screens.js res/raw/tv_player.js
node tools/cdp.mjs eval '__tv.boot()'          # インターフェイスをホットリロード
node tools/cdp.mjs shot screen.png             # または chrome://inspect で調べる
```

## クレジット

- [**megarohas/apple-music-android-tv**](https://github.com/megarohas/apple-music-android-tv) — このフォークのベースとなっている上流の AMTV プロジェクトです。
- [**JObersi10/apple-music-tv**](https://github.com/JObersi10/apple-music-tv) — 上流 AMTV の開発にあたり Apple の Web API 調査やテレビ向け UX の参考とされたプロジェクトです。
- [**Material Icons**](https://github.com/google/material-design-icons)（Apache License 2.0）— AMTV のアイコンセットのベースです。[NOTICE](NOTICE) を参照してください。
- [**IBM Plex Sans JP**](https://github.com/IBM/plex)（SIL Open Font License 1.1）— 日本語 UI・歌詞用に同梱しているフォント（`assets/fonts/`）です。[NOTICE](NOTICE) と [OFL-IBM-Plex.txt](assets/fonts/OFL-IBM-Plex.txt) を参照してください。
- **Apple MusicKit on the Web** — AMTV が通信する Apple のプレーヤーと API。

## 法的事項

AMTV は独立したオープンソースプロジェクトであり、**Apple Inc. と提携しておらず、Apple Inc. から許可も承認も受けていません。** Apple、Apple Music、Apple ID は Apple Inc. の商標であり、ここではこのアプリが何と連携して動作するかを説明するためにのみ使用しています。AMTV は Apple のフォント、アイコン、ロゴを含まず、DRM を改変したり回避したりせず、有効な Apple Music のサブスクリプションを必要とします。

## ライセンス

[MIT](LICENSE) © 2026 megarohas
