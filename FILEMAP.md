# FILEMAP — 分割ファイル対応表
読み込み順: vendor.js → app-01.js → ... (index.html の末尾に記載)
各 app-*.js は「トップレベル文の境界」で分割。連結すると元コードと一致。

## 全体の約束事

**⚠️用語の改名 2026-08-17（損益の3種類）**
| 現在の名前 | 旧称 | 中身 | 出処 |
|---|---|---|---|
| **想定損益** | **最終損益** | 記録から計算した損益。見送り記録の仮想損益も入る。単位は**100株換算**・グレードは通常スケール`_profitGradeFromPnl`(S=2501円〜) | `_elHoldFinalParts(s,α,cut).main` |
| **試算損益** | **想定損益** | 「推奨αをこの母数に一律で当てたらこうなる」というシミュ値（ΣH1損益）。推奨α分析の列名 | `_elBaseAlphaEval` の pnl |
| 実現損益 | （変更なし） | 実際に約定した額。実額とその100株換算の2本立て | `_elRealPnlPair` (`item.pnl` 優先) |
- ⚠️**2段階の改名なので順序が重要だった**（先に「想定損益→試算損益」、その後「最終損益→想定損益」）。逆順だと二重置換で全部が試算損益になる。
- ⚠️**`最終` を含む他の語は巻き込んでいない**＝`損切り率(最終)`(34) / `利確率(最終)`(8) / `最終足` / `最終更新` / `最終月`(15) / `最終同期`。4文字の`最終損益`だけを置換したため。
- ⚠️**識別子・保存キー・比較文字列には一度も使われていない**（`=== "最終損益"` 等が0件）＝表示ラベルとコメントのみ。データ互換の心配は無い。
- 📌**このFILEMAPの下の「変更ログ」は当時の呼び名のまま残してある**（履歴を書き換えないため）。2026-08-17より前のエントリの「最終損益」は現在の「想定損益」、「想定損益」は現在の「試算損益」と読み替えること。

**数値入力欄は全角で打たれても打った瞬間に半角へ 2026-08-05x**（ユーザー要望「数値入力欄はすべて自動で半角に」・app-02/04/06/07/09 を横断）
- 変換関数は3つ。**用途で使い分ける**＝間違えると打てなくなる。
  - `_toHankaku`（app-03:203）… 全角→半角に**変換するだけで文字を消さない**。`．`→`.`／`ー`→`-`／`：`→`:` も直る。**小数やマイナスを打つ欄・時刻欄はこれ**。
  - `_toHankakuNum`（app-05:6211）… 変換＋**数字以外を全部捨てる**。整数だけの欄（株数・円・%）用。
  - `_toHankakuDecimal`（app-05:6218）… 変換＋数字と`.`だけ残す（小数点は1つに畳む）。
  - ⚠️**小数やマイナスを許す欄で `_toHankakuNum` を既定にしてはいけない**＝`.`や`-`を打った瞬間に消えて入力できなくなる。
- 効かせ方は3通り。**新しい数値欄を足すときはどれかに必ず乗せる**。
  1. **`FastInput`（app-02:243）は自動**＝`transformInput` 未指定でも `inputMode:"numeric"/"decimal"` か `type:"number"` なら `_toHankaku` を既定で当てる。キャレット保持も既存実装のまま。明示した `transformInput` が最優先。**inputMode を書かない数値欄は対象外**なので、数値欄には必ず `inputMode` を付ける。
  2. **素の`<input>`は onChange で包む**＝`setX(_toHankakuNum(e.target.value))`。controlled input なので state が半角になれば表示も半角になる。
  3. **`e` を渡し回す共通部品**（app-06 `_cfgStepField`）は `onCh({ target:{ value: 半角 } })` と**器を作って渡す**。⚠️DOMの `e.target.value` を書き換える方式は取らない（controlled なら state 経由で戻るので不要・キャレットが飛ぶ）。
- ⚠️**`type:"number"` は使わない**（2026-08-05x に残り4箇所を `type:"text"`＋`inputMode` へ統一）。全角で入力するとブラウザ側の値サニタイズで `e.target.value` が `""` に潰れ、こちらの変換関数まで文字が届かない＝どう頑張っても半角化できない。
- ⚠️**`//` コメントを1行のJSX風呼び出しの途中に足さない**（2026-08-05x に app-02/app-06 で実際にやらかした）。`onChange: ...,   // 説明 style: {...} })` となり**行の残りが丸ごとコメントに飲まれて構文エラー**。説明は行の上に置く。

## app-01.js (元 L378-6573)
_React, useState, useEffect, useRef, useCallback, useMemo, IS_TOUCH, **_SN_THEME_KEY/_snGetTheme/_snThemeIsDark/_snApplyTheme（ダークモード 2026-06-19=端末ローカル保存(localStorage sn_theme_v1: light/dark/auto)。html.sn-darkへCSSフィルタ invert(1) hue-rotate(180deg) で全体を明度反転＝色相保持で損益の赤/緑等は維持・img/canvasは逆フィルタで原状復元・SVG折れ線は反転のまま暗背景で明るい線。初期適用とautoのOS追従はindex.htmlの早期<script>・トグルUIはSettingsModal app-04「🎨表示」タブ）**, debounce, IMG_H, DEF_STOCKS, DEF_FM_INDICATORS, DEF_FM_STOCKS, DEF_NEWS_CATS, _DEF_STOCKS_FROZEN, _DEF_NEWS_CATS_FROZEN, MACRO_LEVELS, MACRO_LABELS, MACRO_LABELS_STOCK, MACRO_COLORS, getMC, DAYS_JP, _fmtDow, OPEN_TAGS, MOVE_TAGS, TECH_TAGS, GRADES, TAG_SEL, TAG_UNS, _TAG_QC, _isDarkColor, _tagColorTriple, EMPTY, ST_KEY, CF_KEY, getFC, dateFmt, todayStr, stripCat, stripHtml, _hasText, _sigNameNode, calcSim, **_imgToWebpMaybe（取り込み画像をWebP q0.88へ再エンコード=容量削減2026-06-15。gif/svg対象外・24x24縮小比較でiOS空化検証・8%未満縮小は元のまま＝壊さない。**2026-06-17: 長辺をMAXEDGE=1600pxまで縮小してから再エンコード＝1枚あたり容量を桁で削減・縮小時は多少でも縮めば採用。WebP非対応端末はJPEG q0.82/PNG(透過保持)へフォールバック。既webpも縮小対象に変更**）, fileToImg/_fileToImg（**2026-06-20: 取り込みは再エンコード/縮小せず原寸・原画質で保存＝書き込み画面を最高画質に。_imgToWebpMaybe経由のWebP化+1600px縮小を撤廃（容量はニュース画像の自動削除で管理・手動圧縮は設定の📉で随時）。addedAt(追加日時)/star(保護)付与は維持**）,** getAllNewsCatsData, getCatData, hasCatContent, getDayEvents, hasEventsContent, getEventColor, getEventCategoryName, _buildHolidayDateSet, _collectCatTagsFromTrades, _filterTagPoolForCat, migrateData（移行群。_migEpScheme3=OS1〜5導入前の旧記録(schemeなし・osVal有)をscheme:3化＝旧H1(holdHighVal)→OS2・旧H2(hold2HighVal)→OS3へ_epLegsベースで移しhold欄空に。scheme:2/3は対象外・損益保存・冪等。**_migMinBarDefault1=分足(minBar)未設定の既存記録を[1](1分足)に補完＝有効な1/5を持たない記録のみObject.assignで[1]に・既設定([1]/[5]/[1,5]・旧single)は不変・冪等 2026-06-24**。**_migLineCoexist 2026-07-08g=旧「ライン併存/併存ライン」を詳細(sigDetail b/k/f)・EPナビitem・候補マスターから除去しsignal/item.lineCoexist=true付与＝履歴のbaseAlphaVal/alphaVal/epは非書換・条件ベース冪等**）, stLoad, _stSaveTimer, _stSaveLatest, stSave, _stStrip, _snEvictExpendableCaches（localStorage容量超過時、再取得可能なキャッシュを退避してユーザー記録の保存を優先2026-06-16。**2026-06-17: 日足CSV sn_dc_csv_v1_* に加えCAバー sn_dcc_ca_bar_v1_* も退避対象に追加＝退避の穴を塞いだ。設定画面(SettingsModal app-04 メンテナンス欄)の「🧽 不要キャッシュを削除」ボタンもこの関数を再利用**）, _stWriteToStorage（容量超過時: 画像IDB退避→CSVキャッシュ退避→再保存→なお失敗ならalert警告。記録の「黙って保存失敗→消失」を防止）, _stFlush, cfLoad, cfSave, _FB_USAGE_PREFIX, _fbUsageCache, _fbUsageFlushTimer, _fbUsageKey, _fbUsageGet, _fbUsageFlush, _fbUsageSave, _fbUsageFormat, _FB_FREE, _fbWarnShown, _fbAutoPauseCb（未使用＝自動停止は廃止2026-06-16）, _fbSetAutoPauseCb（同左・未使用）, _fbTrack, _fbCheckLimits（90%は警告バナーのみ表示し同期は継続＝自動停止は廃止2026-06-16）, _fbShowBanner, _fbBase, _fbAuth, makeFbUrl, _makeFbDataUrl, _HEAVY_KEYS, _stripHeavy, _buildMeta, **_unionIds/_applyDelTombstones（削除トムストーン(削除id集合)方式 2026-06-19: signals削除は物理削除＋削除idを charts[ck]._delSig に記録し、_mergeRemoteMeta末尾でlocal/remoteのunionで対象配列から再除去＝相手端末が新しくても削除済みが復活しない。_delSig/_delItem キー不在の既存データには no-op。itemsは現状能動削除UI無しで_delItemは将来用）**, _mergeRemoteMeta（末尾で_applyDelTombstones適用）, fbGet, _fbLocalV, _fbLastPutHash, _fbHashStr, fbPut, _fbPut, fbPollV, _fbPollV, **_canonStr（キー順非依存の正準JSON）, **_rtdbNorm（署名前にRTDB保存形へ正規化＝空{}/空[]/nullはキーごと捨てる。書き手JS値と読み手のRTDB往復後値で署名が食い違い該当ckを毎回無駄再DLするのを防ぐ 2026-06-19）, _secSig（サブキー/セクション署名=正準JSON(rtdbNorm(stripHeavy))の長さ:FNV）, _SHARD_SECTIONS={charts,trades}/_SHARD_FULL_THRESHOLD=30/_SIG_EMPTY_OBJ/_SIG_EMPTY_ARR**, fbGetDiff（差分同期2026-06-15→**サブキー粒度シャーディング2026-06-19**: remoteの署名マップ(新:/meta/_svc.json=charts/tradesはck/日付ごとの署名・他は文字列／旧:/meta/_sv.json=セクション粒度)とローカルを比較し、**変更されたサブキー(ck)だけ/meta/charts/<ck>.jsonでDL**→「ローカル未変更＋取得した変更分」で完全なremote相当を再構成し既存_mergeRemoteMetaに全件渡す＝欠落削除リスク無し。1チャート編集で全charts再DLしていたのを当該ckのみに削減＝RTDB帯域の主因対策。**変更サブキーが多い(>=30 or 半数以上)時はセクション丸ごと1回DLへ切替(ローカル限定ckはObject.assignで保護)。null本体は署名が空相当(_SIG_EMPTY_*)なら局保持・非空なら競合で{status:full}。_svc無し→_svへ、署名無し/不確実時は{status:full}で全件フォールバック。トップレベル/サブキー消滅は伝播させない**。後方互換: 旧版端末は_svのみ見て従来動作・新writerは_sv/_svc両方書く）, _fbPollFetch（ポーリング版数変化時の取得=fbGetDiff→ダメなら全件fbGet・{ok,data,nochange}を返す）,** fbInitialLoad（起動時同期。**2026-06-19: 全件fbGetでなくfbGetDiffで変更トップレベルセクションのみDL＝起動時(file://は開く度に起動)の全件meta DLを回避しRTDBダウンロード帯域を削減。_sv無し旧DB/取得失敗/ローカル空など不確実時は内部_full()で従来どおり全件fbGetにフォールバック。nochange時はDL省略。戻り値(skip/ok+data/pushed/err)は不変で呼び出し側=app-08のL379/L784は無改修**）, _snIdb, _snIdbReady, snIdbGet, snIdbSet, snIdbDel, _SN_CACHE_NAME, snCacheGet, snCachePut, _stSaveImagesToIdb, _evictNonActiveImages, _fbStorageRef, _FB_STORAGE_BUCKET, fbStorageInit, base64ToBlob, _uploadToStorage, **_snStoragePathFromUrl/_snCollectReferencedStoragePaths/_snStorageAudit/_snStorageDeleteOrphans（Firebase Storage孤児GC 2026-06-17: dataの全/o/URL＋fbGetリモート全meta＋CAドラフトthumbUrl(chart-annotator-drafts)で参照集合を作り、listAllのうち本アプリ製(img_/orig_/html_に加え旧命名d_charts_*/d_trades_*も対象に拡張2026-06-17＝notebook-imagesフォルダ自体がオーナーシップ境界・CAはchart-images/chart-thumbsに書くので来ない)で未参照かつ30日以上前のみdeleteObject。remoteOk/caOk取得失敗時は削除中止＝多端末/CA参照の巻き込み防止。設定→メンテナンスの「🗂クラウド画像の整理」から診断/削除。敵対的検証2ラウンド済み）**, **_snRecompressImages/_snApplyImgMaps/_snRemapImg/_snForEachImg/_snImgIsImageObj/_snRecompressGetBytes/_snStorageBreakdown/_snImgUsableB64/_snImgB64Sig/_snB64Bytes（過去画像の再圧縮＋容量内訳診断 2026-06-17。当初ニュース限定→全画像に一般化）: **_snRecompressImages**=data全体の画像オブジェクト(ニュース/チャート/メモ。_snForEachImgで走査・base64/orig_base64/strokesへは降りない)をWebP/長辺1600pxへ再エンコード(_imgToWebpMaybe)・小さくなる時のみ新パス(notebook-images/img_<hash>)へ再アップロードし参照を張替え。**_imgと_origが同一内容なら同じhash→同じオブジェクトに集約＝重複保存を解消。注釈付き(strokes有)のorigは再編集元として温存(縮小で位置ズレ防止)**。**_snApplyImgMaps**=data全体を非破壊・不変に深く走査しURL/内容シグネチャ照合で画像参照をremap(変更無い枝は参照維持)。現バイト取得はライブb64→IDB→Cache→networkの順でegress最小化(_snRecompressGetBytes)。削除はせず旧オブジェクトを孤児化し既存GC(_snStorageDeleteOrphans。旧命名d_*も回収対象に拡張済)で同期後に回収＝多端末巻き込み防止。**_snStorageBreakdown**=バケット全フォルダをroot再帰listAll＋同時実行12のgetMetadataで件数/合計バイトとファイル上位を集計(読み取り専用)＝CA(chart-images/chart-thumbs)等notebook-images以外も可視化。**_snStorageCategoryAudit/_snCatOfKey（種類別内訳 2026-06-17）**=ハッシュ命名(img_/orig_)は名前から用途不明なので、data(ローカル＋fbGetリモート)全文字列の/o/<path>を拾い出現キー経路の目印(_snCatOfKey: newsCats→ニュース/chartImg・chartImgs→チャート画像/chartMemo・chartMemoHtml→チャートメモ/tradesMemo→取引メモ/summaryHtml・summaryMemo・tradesSummaryMemo→総括メモ/stockInfo→銘柄情報タブ/signals→エントリー記録)で分類→notebook-imagesをgetMetadataし種類別bytes/件数＋orig内数を集計。どの参照にも無いものは未参照(孤児)。設定の「📋種類別に分析」。カテゴリ判定はJScriptユニットテスト済。**_snStripOldNewsImages（古いニュース画像整理 2026-06-18）**=trades日付がcutoff(YYYY-MM-DD)より前のニュース画像(newsItems/newsMemo/subCatMemosのimages[])を「画像だけ」空配列化＝テキスト/タグ/記録は残す・非破壊不変で{data,count}返却。外したStorageは孤児化→「全部削除(grace=0)」で回収。設定の「🗞古いニュース画像を削除」(日付指定→対象枚数プレビュー→削除)。ユニットテスト14/14 pass。設定→メンテ(SettingsModal app-04)の「📊全フォルダの内訳を測定」「📉画像を圧縮」。データ変換はJScriptユニットテスト計13/13 pass）**, **_snImgAddedAt/_snPruneNewsImagesCore/_snAutoPruneNewsImages（★保護付きニュース画像の自動削除 2026-06-19）**=各ニュース画像に追加日時addedAt＋保護フラグstarを付与（fileToImgで採番・ImageAnnotator保存でも温存）。_snPruneNewsImagesCore=共通走査(dateOk(date)×keepImg(img)で判定・件数は実除去数・非破壊不変)。_snStripOldNewsImages(手動・日付前)は★画像を保護するよう変更。_snAutoPruneNewsImages(data,cutoffMs)=全日付で「★なし＆addedAt(無ければid)<cutoffMs」のみ除去＝起動時自動削除の本体。設定はdata.custom.newsImgAutoDelete{enabled(既定true=オン出荷),periodDays(既定7)}でmigrateDataがseed＋_newsImgAddedAtMigで既存画像にaddedAt/star一括backfill(idを実追加日時として使用)。自動実行はApp(app-08)のuseEffect([fbStatus])=enabled&&fbStatus==='ok'&&非空trades&&1日1回(localStorage sn_news_autoprune_day_v1)・初回のみsn_news_autoprune_ack_v1でwindow.confirm(対象枚数提示=大量削除の事前確認)。**push完了後に_snReclaimPrunedStorage(app-01)でStorage実体も自動回収**=pruneで全参照を失ったパス(before/after差)のみを、afterData＋リモート全fbGet＋CAドラフトで再診断(_snStorageAudit)し未参照(孤児)のものだけdeleteObject(remoteOk/caOk失敗時は中止＝安全・他端末の新規画像はlost範囲外で巻き込まない・リモート未反映なら削除0で次回回収)。**全端末でのアプリ上削除は既存_mergeRemoteMetaのid付き配列マージ(リモートmembershipに従い脱落＝復活しない＋images等は_DELETABLE_KEYS)で伝播**。設定UIはSettingsModal(app-04)の「画像・メンテ」タブ。ImgGrid/ImgThumb(app-02)に★トグル＋バッジ・NewsTab(app-03)/MemoSection(app-02)/NewsHistoryView(app-07)にonToggleStar配線。JScript構文＋機能テスト pass。**設定画面をタブ式(同期/データ・銘柄/画像・メンテ)に刷新＋死コード(通信量モニタ false&&)整理 2026-06-19**, urlToBase64, imgSrc, origImgSrc, _imgUploadStore, _imgUploadSubs, _imgUploadSet, _imgUploadSubscribe, _imgUploadGet, _imgUploadAnyPending, CaThumbImg, _preloadRunning, preloadImages, _collectAndUploadHtmlDataUrls, _replaceHtmlDataUrls, _applyHtmlUrlMapToData, **_applyImgUrlMapToData（構造化画像images[](ニュース等の{base64,mt,id})にアップロード済みStorage URLをライブstateへ書き戻す＝_stStripがbase64をlocalStorageから剥離可能にする。_applyHtmlUrlMapToDataの画像オブジェクト版・base64キーで照合・app-08の_snImgUploadCbから呼ぶ。ニュース画像のlocalStorage肥大→容量超過アラート修正 2026-06-17）,** _uploadAllImages（**2026-06-17: 構造化画像アップロード成功URLをimgUrlMap(base64→url)に集約しwindow._snImgUploadCbでライブstateへ書き戻し**）, analyzeChart, _analyzeChart, ANNOT_PRESET_KEY, DEF_PRESETS, _clipStroke, ColorPicker, TextEditor, ZoomLightbox, **_snMaxCanvasDim（端末が描けるcanvas最大1辺を16384/8192/4096でプローブ→キャッシュ。iOSストロークcanvas上限に使用＝M1等は最大8192/非対応は4096自動降格 2026-06-15。**2026-06-21: ストロークcanvasの1辺上限を8192固定→_snMaxCanvasDim(16384)＝デバイス実上限まで拡大**）, **_snMaxCanvasArea（canvas総画素=面積の上限を実機プローブ＝候補33.5M/25.2M/16.8Mを大きい順に試し遠端ピクセルが描けた最大を採用→キャッシュ・失敗時15.7M降格。テストcanvasは判定後即1px化でメモリ即解放。iOSストロークcanvasの面積上限(従来15.7M固定)に使用＝大きい画像でストロークを論理(保存)解像度より高精細に焼ける(背面の原寸ベース画像とのボヤけ差を解消・拡大描画ほど効く)。保存LOGICAL_MAXは据え置き＝保存サイズ/容量は不変。2026-06-21）**, ImageAnnotator（②方式: ベース画像は背面<img>で高精細表示・canvasは透明な手書きストローク専用＝iPad上限とは無関係にガビガビ解消。ストロークcanvasは_snMaxCanvasDim(8192)等で物理上限制限・保存_pngWorkは論理解像度ベクター合成→**PNG(可逆・最高画質。2026-06-20にWebP q0.88から復帰＝書き込み画面の画質を元の最高に)**。**線の太さ正規化 2026-06-18: lineWは論理座標(画像naturalサイズ)基準の絶対値→画像サイズで見かけ太さが約20倍ばらつく問題を_lineWScale(画像長辺/1200・0.5〜4クランプ)×lineW=_geomLineWで補正。ライブ描画/確定(buildStroke/freehand)/消しゴム半径/保存時確定の全経路に適用＝どの画像でもスライダー値=同じ見かけ太さ。スライダー値(toolPrefs)と保存済みs.lineWは不変=過去注釈は変わらない。**文字サイズ(fontSize)も同じ_lineWScaleで正規化＝新規テキスト作成時のみ(onStart idx:-1のtextInputState.fontSize)・再編集/+−は実寸調整 2026-06-18**）,** Pill
**2026-08-03e ニュース記事の保存(keep)と移行**
- `_snNiKept(ni)` / `_snNiKeepStocks(ni)` / `_snMakeKeep(cat,sub,stocks)` / `_snHashId(s)` を追加。**2026-08-03i `_isValidImg`(migrateData内)がローカルIDB退避済み(`lk`)の画像を「中身なし」と誤判定して捨てていた不具合を修正**＝`_stStrip`は`imageUrl`だけでなく`lk`でも`base64`をnull化する(2026-06-23)のに、`_isValidImg`が`lk`を見ておらず、Storage未アップロードの画像が再読込のたびに記録から消えていた（実体はIDBに孤児として残る）。復元は`_snPreloadImages`が`lk`から行う。記事に`keep:{at,cat,sub,stocks[]}`が1つあれば**保存済み**（中身が空なら未分類で保存）。
- **自動削除の保護が画像1枚→記事1件へ**: `_snPruneNewsImagesCore`の`keepImg`は`(img, ni)`で受ける。`_snAutoPruneNewsImages`/`_snStripOldNewsImages`は`_snNiKept(ni)`なら中の画像を全部残す（旧`im.star`も後方互換で保護継続）。`_snNewsItemEmpty`も`keep`があれば空と見なさない。メモ(newsMemo/subCatMemos)の画像には`ni=null`を渡す。
- **移行（migrateData・冪等なのでフラグで囲わず毎回走る）**: ①鍵付き画像`im.star`／②記事★`ni.starred` → その記事を保存済みへ昇格し当時のカテゴリ・サブを`keep.cat`/`keep.sub`へ継承（`keep.stocks`は空）。③`newsMemo`/`subCatMemos[サブ]` → `fromMemo:true`の記事カードへ変換して`newsItems`の先頭へ（id は`_snHashId(日付|カテゴリ|由来)`＝端末をまたいでも同じidになる）＋保存済みにする。④`newsCatDefaults`/`newsSubCatDefaults`/`stockSubCatRefs`はcustomから削除（`EMPTY`と`_LOCAL_WINS_KEYS`からも除去）。`im.star`/`ni.starred`のフィールド自体は消さない＝旧版の端末が読んでも壊れない。


## app-02.js (元 L6574-12637)
CPill, FlowChips, DeleteDlg, AddBtn, FastInput, _fiFlushAll, AutoTextarea, RichTextEditor, PasteZone, useImgUploadStatus, ImgThumb, ImgGrid, RichMemoEditor, LightTextarea, _summaryMemoToHtml, MemoSection, TagPicker, makeShapeTagPoolHandlers, makeTagPoolHandlers, _sigId, **出現シグナル・テクニカル(2026-06-18): _apByTime/_apSigNames/_apRowsForDay(data,stock,date=取引記録signals[]の自動シグナル(src:auto・stripCat名寄せ)＋手動appearances(src:manual)を時間順マージ。auto行メモは取引記録rationaleでなく出現欄固有=charts[ck].apMemos[s|sigId|名前]・_apSetAutoMemoで編集)/_apCollectAll(data=全銘柄日付横断)/_apSave/_apDelete(charts[ck].appearances編集)。TechnicalManageModal(custom.technicals=[{id,name}]の追加/削除/改名/並び替え)。AppearanceSection(銘柄×日付の「📡出現シグナル・テクニカル」欄=時間/シグナル・テクニカル/メモのエクセル風表＋＋追加(テクニカルはマスター/シグナルはプールから・自動行は読取・手動行は✎🗑)。ChartSectionのチャートメモ直下に描画・全銘柄(日経含む・外国市場除く))**, _sigStats, _sigStockHistory, SignalHistoryPopup, EntrySignalSection, _nikkeiMacroFromChange, _NikkeiManualInput, ChartSection, WeeklyPnlPanel（単一銘柄の「今週の損益データ」パネル＝取引タブ今週欄と同システムを独立再現。ChartSection末尾📝メモ下に表示・hideSignals(日経)/外国市場は非表示。自前state(週送り/α・損切りシミュ/明細行展開recExp/日別折りたたみdayExp)・週はdate基準の月〜金。**表示は取引タブ今週欄と同形の日別サマリー折りたたみに変更(2026-06-14)**＝曜日/件/勝/引/負/未達/平均OS値/EP損益/H１/H２/実現損益/タグの行(_sumRow=取引タブ_wkRowと同ロジック:_elCalcStats/_elAllMissRow/_elDynPlanned/_elDynHold/_elHold2TotParts)を週合計＋月〜金で表示し、行タップで展開(_expRowFor)。週合計展開=理想α表(_elIdealAlphaTableV2)＋α/損切りシミュ操作(_simControlsBar)＋週全体の明細、日別展開=その日の明細。明細テーブル(_detailTableFor/_detailRowsFor/_detailTotRowFor=旧フラット表を関数化)のセルは取引タブと同じグローバルヘルパー(_epOsChainCell/_epECell/_epPnlCell/_elHoldTd2/_elRPnlDispW)・合計は_elTotAccumで取引タブと一致。DayViewには非依存=既存今週欄は無改修）

## app-03.js (元 L12638-17335)
_fmIsBizDay, _fmPrevValue, _fmPrevValues, _fmPrevDates, _FMSparkline, _toHankaku, _fmToHalfWidth, _FMValueInput, _FMPriceChart, _FMHayamihyoTable, ForeignMarketTable, ForeignMarketSettingsModal, StockTabs, _RenameRow, **_ncsMapNewsItems/NewsClassSettings（ニュースの分類の管理 2026-08-03e。旧NewsCatTabsを置き換え）**, EventsTab, NewsTab

**2026-08-03e ニュース欄の再設計（カテゴリ／サブのタブを全廃・分類は保存時だけ）**
- **NewsTab**: カテゴリタブ・サブタブ・「⚙自動タグ」・記事★(`ni.starred`)・サブの`<select>`・独立メモ欄(`MemoSection`)をすべて撤去。その日の**全カテゴリのnewsItemsを串刺し**で1つのカードgridに並べる（B案＝画像主役のボード）。並びは`id`昇順＝追加順。上部に**使用中の材料タグをチップ（件数付き）**で出し、押すと絞り込み（複数選択＝AND）。カードは 画像／本文(`MemoEditableField`)／材料タグ／**「🔖この記事を保存」**。札の追加は「＋」への貼り付け・ファイル選択・D&Dのみ。**2026-08-03f 複数枚をまとめて追加できる**（`addNewsWithFiles`＝全部読み終えてから1回だけ書き込み・既存idを避けて採番するのでid衝突なし。1枚＝1札）。**2026-08-03h 並び順はファイルの更新日時`lastModified`の早い順**＝スクショを撮った順＝時系列に揃う（ドロップされる順はエクスプローラの表示設定しだいで変わるので当てにしない。日時が同じ／取れない分は渡された順のまま＝`Array#sort`は安定）。板の並び自体は`id`昇順なので、後からドロップした分は必ず後ろに付く。**2026-08-03g「ニュース画像1枚＝記事1件」を前提に、画像を持つ札には貼り付け枠を出さない**（画像が無い札＝旧メモ由来・自動削除で画像が消えた札にだけ出し、`PasteZone`へ`single:true`を渡して1枚しか受けない）。`PasteZone`(app-02)自体は複数ドロップ／複数選択／複数枚の貼り付けに対応（`single`未指定の他画面はまとめて足せる）。
- **2026-08-03i 札のレイアウトと並べ替え**: 画像を持つ札から本文欄を撤去（画像が無い札＝旧メモ由来と、すでに本文がある札にだけ出す＝移行したメモが見えなくならない）。「🏷️ タグ付け」と「🔖 記事を保存」は横並び（`TagPicker`に`addLabel`/`trailing`を追加。`trailing`が来た時だけ横並びの行を作るので他画面のレイアウトは不変）。横並びは最大3枚（`repeat(IS_TOUCH?2:3, minmax(0,1fr))`）にして1枚を広く取り、`ImgGrid`に`maxHeight`プロパティを追加してサムネイルを大きく（PC420/タッチ300・既定は従来のIMG_H=180）。
- **ドラッグ並べ替えを復活**（`_snNiOrderCmp`/`reorderNiTo`/`onNewsDragStart`）。PCは画像を直接掴める・タッチは☰ハンドル（画像でtouchstartを塞ぐと縦スクロールできなくなるため）。落とし先はカード中心との距離で判定（gridなので上下左右）。並べ替えると**その日の全札に`ord`(0,1,2…)を焼き込む**＝以後は`ord`順、`ord`が無い札は後ろに`id`昇順。クローンは同じ`ord`。`ord`は位置情報なので`_snNewsItemEmpty`(app-01)の無視キーに追加した（`ord:0`だけの空札が掃除されなくなるのを防ぐ）。
- **2026-08-03j 横長の画像はカードを2列ぶんに広げる**（`imgAspects`/`isWideNi`・比1.6以上＝16:9より横長）。縦横比はデータに持っていないので描画後にDOMの`naturalWidth/Height`から実測する＝以前から入っている画像にも効く。`gridAutoFlow:dense`は使わない＝空きができても並び順(`ord`)と画面の並びが食い違わないようにする（ドラッグ並べ替えと両立させるため）。
- **2026-08-03k 画像の形で出し方を3通りに分ける**（`_niShape`/`isWideNi`/`isTallNi`・実測した`naturalWidth/Height`で判定）。
  - **縦長(比0.95以下)** → `ImgGrid`の`fillHeight`（高さ固定＋`object-fit:cover`＋上端そろえ）でカード幅いっぱいに敷く。旧: 高さ上限420で頭打ち→幅が241pxに痩せて左右に61pxの死に領域＋行の高さがバラバラ。新: 全札同じ高さ＝行が揃い、画像も約25%大きい（**2026-08-03qに固定pxをやめ正方形の枠`fillAspect`へ**）。切れるのは記事下部（元々この幅では読めない）で、全体はクリックで拡大。
  - **横長(比1.6以上)かつ元が600px以上** → `span 2`。元が小さい横長を2列にすると拡大されず右側が丸ごと余るだけなので幅の下限を付けている。
  - **正方形〜ゆるい横長** → 従来どおり比率のまま（`cover`にすると左右が切れて記事の端が失われる）。
  - `ImgGrid`に`fillHeight`/`fillZoom`/**`fillAspect`(2026-08-03q)**、`ImgThumb`に`wrapStyle`（外枠に足すスタイル＝高さ固定＋`overflow:hidden`の窓）を追加。どちらも未指定なら従来の描画のまま＝他画面は不変。
- **2026-08-03m 横長スクショは「列」を検出して左端のブロックだけを出す**（`_snDetectImgColumns`/`_COL_SCAN_RATIO`/`niCrop`/`_effShape`・app-03）。ニュースサイトのPC表示を撮ると本文の横に別記事が並ぶので、そのままだと全部が小さくなる。縦にずっと伸びる「余白の帯(ガター)」を探してブロックに割り、2つ以上あれば先頭ブロックを`ImgGrid`の`fillCrop{left,width,ratio}`で切り出す。判定は背景色（ふちの最頻色＝白とは限らない）との差分で列ごとの中身の濃さを見る。canvasが汚染されて読めない場合（Storage経由のimageUrl等）は`null`＝従来どおり全体表示にフォールバック。
  - **2026-08-03n 実物で効かなかったのを修正**。①走査条件が`比1.25以上`＝実物の2段組スクショは全体がほぼ正方形(比1.07)で走査すらされていなかった→`0.85`へ。②ガター判定が「中身が全く無い列」＝実物はサイトのヘッダ・フッタ・全幅バーが必ず縦の帯を横切るので永久に見つからなかった→**本文列の濃さ(上寄り中央値)の28%を下回ればガター**という相対判定へ変更し、上端12%(ヘッダ)は最初から見ない。細い隙間はガターにせず・細い断片(縦罫線やアイコン列)はブロックにしない前処理を追加。1段組を割らない歯止めとして左ブロック幅0.18〜0.78・右ブロック幅0.12以上を要求。
  - 切り出し後が枠より縦長なら高さ揃えにも乗せる＝縦長札と同じ枠で行が揃う。それより横長なら切り出し後の比率で高さを決める（下に空きを作らない）。**2026-08-03qに枠が正方形になったので、この閾値は0.70→`_TALL_RATIO`(0.95)へ統一**（比1以下なら幅で決まる高さが枠を超える＝下に空きが出ない）。
  - **2026-08-03o さらに2点修正**（実物でまだ効かない札が残っていたため）。①**縦横比による足切り(`_COL_SCAN_RATIO`)を全廃**＝実物は2段組でも全体が縦長(比0.78)になることがあり、比で絞ると取りこぼす。1段組は受け入れ条件（左ブロック幅0.18〜0.78・右0.12以上）で弾かれるので、全画像を調べてよい（縦長1段組・細長い縦長・写真1枚・1段組の横長で誤検出なしを実測）。②**計測を`<img>`の`onLoad`からも行う**（`measureNiImg`・`ImgGrid`/`ImgThumb`に`onImgLoad`を追加）＝画像はIDB/Storageから後で差し込まれるので、描画直後の一括走査だけでは実寸を取れず、形の判定も列検出も走らないまま残る札があった。
  - **2026-08-03p CORS汚染への対処**。`imgSrc`がStorageのURL(`imageUrl`)を返す画像はcanvasが汚染されて`getImageData`が例外になる＝画素を読めない。従来はこれを握りつぶして`null`（＝列なし）にしていたため、**同じ画像でもbase64を持っている端末では効き、アップロード済みの端末では効かない**という分かりにくい挙動になっていた。`_snDetectImgColumns`は読めなかったとき`"blocked"`を返すようにし、`measureNiImg`が`crossOrigin="anonymous"`の別画像で読み直す（表示中の`<img>`には付けない＝CORSヘッダの無いサーバで画像自体が出なくなるのを避ける）。取れなければ従来どおり全体表示。
  - 切り分け用に`_snNewsColDebug()`（コンソールで実行）を追加。画面上の各札の実寸・比・src・「画素を読めない(CORS汚染)／列なし／Nブロック」を返す。
  - **2026-08-03q 判定を「列の中身の平均」から「縦に連続した空白の長さ」へ作り直した**（`_snColProfile`/`_COL_GUTTER_RUN`=0.75）。平均方式は紙面の内容量に左右されて不安定＝右カラムが下半分空白だと平均が下がって余白と誤り、左カラムが写真とグラフで埋まっていると基準が上がって本文列を余白と誤る。目で見て「太い余白の帯」と分かるのは上から下までつながっているからで、その特徴（縦の連続空白の最長割合）を直接測る。実測: 本物のガター0.99／記事が短く下が空白の列0.65。
  - **全幅の帯（サイトのヘッダ・区切り線・全幅の広告や写真＝その行の85%以上が中身）は行ごと除外**してから縦の連続を数える。「短い中断なら帯を切らない」という許容で処理しようとすると、本文の行間まで空白としてつながって本文列が丸ごと余白に見えてしまう（一度これで2ケース退行させた）。中断を許すのではなく、横に伸びるものを先に取り除くのが正しい。
  - 検証は9パターン（実物の日経記事2948x2750の再現・3段組・右パネル灰色・縦長2段組・写真+グラフ2段組／縦長1段組・細長い縦長・写真1枚・1段組の横長）で、検出と誤検出なしの両方を確認している。
  - 切り出した後は**切り出し後の形**で列数を決める（`_effShape`）＝1600x700の2段組は左ブロック780x700(比1.11)なので1列。それでも元の2.4倍に見える。
  - 実測: 2段組(1600x700)→左列 x38〜702・倍率0.189→0.452（2.4倍）／3段組(1520x660)→左列 x29〜431・0.199→0.747（3.8倍）／段組なしの写真と1段組は検出なしで従来表示（誤検出なし）。
  - **縦長は拡大しない**（2026-08-03lで入れた`_NEWS_HEAD_ZOOM`は撤回）。縦長は従来どおり高さ揃え＋全幅表示。
- **2026-08-03q 札を正方形に／操作ボタンを画像の外へ**（ユーザー指摘「縦が長い」「☰・移動・✕が画像に被る」）。
  - 縦長の枠を**固定px(PC 420 / タッチ 300)から縦横比(`_NEWS_BOX_R`=1＝正方形)へ**。`ImgGrid`に`fillAspect`（枠の幅に追従＝`aspectRatio`。`fillHeight`より優先・未指定なら従来描画のまま＝他画面は不変）を追加。PCで370x420→370x370。列数や画面幅が変わっても形は正方形のまま（固定pxだと幅だけ変わって縦長に戻る）。もっと縦を出したいときは`_NEWS_BOX_R`を下げる。
  - `maxHeight`（比率のまま出す札の高さ上限）も420→380（タッチ300→240）。
  - **2026-08-03r 余白を削って札を広げた**（ユーザー要望「もう少し大きく／欄内の余白をもっと無くす」）。ニュース欄の外枠だけ`Card`を`_objectSpread`で上書きし`padding:"16px 14px"→"12px 8px"`（他の`Card`使用箇所は不変）・グリッドの`gap:12→8`・札内テキスト欄`padding:"6px 8px"→"4px 6px"`・**幅の頭打ち`maxWidth:1140→1600`**。実測(1枚あたり)＝窓1115px:348→355／1440px:372→463／1920px:372→528＝**狭い窓では+2%しか増えず、効くのは頭打ちを外したぶん**。列数は3列のまま（2列にすれば1115pxでも537pxになるが一覧性が落ちるためユーザー判断で見送り）。
  - ☰/↪/🔗/✕ は札に`paddingTop:28`で空けた上端の帯へ収め、画像への重ねをやめた（記事の見出し＝一番読みたい所が隠れていた）。帯は札の地色なので、ボタンは半透明黒の丸→白地＋枠線の角丸に変更（☰は枠なし・✕は赤字）。絶対配置のまま`top:4→3`・☰は24→22pxで帯(28px)に収まる。
- カードの**保存シート**（`keepSheet`）でカテゴリ・サブ・銘柄（複数可）を選ぶ。**全部任意**＝何も選ばず保存すると「未分類で保存」。シート内の「＋新規」でカテゴリ／サブを追加できる（改名・削除・並べ替えは設定画面の`NewsClassSettings`）。保存＝記事に`keep:{at,cat,sub,stocks[]}`を足すだけで、**保存キー`trades[日付].newsCats[カテゴリ]`は動かさない**（画面だけ串刺し・後戻りできるように）。`saveNiKeep`/`unsaveNiKeep`はクローン(`groupId`)へも伝播。
- **廃止**: `newsCatDefaults`/`newsSubCatDefaults`（自動タグ）・`stockSubCatRefs`（銘柄←→サブの紐付け→記事の`keep.stocks`へ）・`newsMemo`/`subCatMemos`（→記事カードへ変換）。カテゴリの一覧`newsCategories`とサブ`newsSubCats`は**分類の語彙として存続**。
- **ドラッグ並べ替えは廃止**（カテゴリをまたいで1列に混ぜる以上、カテゴリ配列内の手並べ替えが画面の並びと対応できないため）。移動/複製(`moveTarget`)モーダルは従来どおり残す（日付をまたぐ移動に使う）。**→2026-08-03sに「日付移動だけ」へ縮小（下記）。**
- **2026-08-03s ↪「記事を移動/複製」を 📅「別の日に移す」へ縮小**（ユーザー指摘「移動ボタンはもう不要では？日付移動はいるか」）。フラット化の結果、3機能のうち日付移動しか効かなくなっていた。
  - **カテゴリ/サブ移動＝画面上は無変化だった**。`boardItems`は`getAllNewsCatsData`で全カテゴリを串刺しに集め`_snNiOrderCmp`(手並び順)だけで並べるので、保存キー`trades[日付].newsCats[カテゴリ]`がどこでも表示位置は変わらない。分類の正本は保存シートの`keep.cat`/`keep.sub`側。→移動先カテゴリ/サブの`select`を撤去し、`moveNewsItem`には**移動元のcat/subCatをそのまま渡す**（保存先は据え置き・日付だけ変える）。
  - **複製(クローン)＝画面上は増えなかった**。`cloneNewsItem`は同じ日の別カテゴリへコピーするが、板も`_nhvCollectFlat`も`groupId`で1枚に間引くため🔗バッジが付くだけ。→複製タブとチェックリストUIを撤去。**`cloneNewsItem`/`_findClones`/🔗バッジは残置**（過去データの表示と、戻したくなったとき用）。
  - モーダルは日付`input`＋「移動する」だけに。同じ日付ならボタン無効＋「同じ日付です」。未使用になった`moveToCat`/`moveToSubCat`/`moveMode`/`cloneTargets`のstateは削除。カード上のボタンは`↪`→`📅`(title「この記事を別の日に移す」)。
  - 実データで検証: 8/3の2件→1件・8/4へ1件移動を確認。札309x391／画像305x305（正方形）／☰・📅・✕とも画像との重なり0を実測。
- `_delThisClone`は現在タブのカテゴリだけでなく**全カテゴリを横断**して削除するよう変更。`updCatField`は「受け皿カテゴリ(`inboxCat`=先頭カテゴリ)」への追加専用。

## app-04.js (元 L17336-22687)
TradeForm, TradeItemCard, CalendarPreview, SearchView, SettingsModal（**メンテナンス欄に「🧽不要キャッシュを削除」(_snEvictExpendableCaches再利用)＋「🗂クラウド画像の整理」(_snStorageAudit/_snStorageDeleteOrphans=Firebase Storage孤児診断/削除・_runStAudit/_runStDelete・削除直前に再診断しremoteOk/caOk falseなら中止・_runStDelete(graceDays)はgrace=30の通常削除に加え「新しい孤児も含めて全部削除」(grace=0)ボタンも提供＝圧縮で置き換えた直後の旧画像を即回収。grace=0でもrefSet(ローカルdata＋remote＋CA)で参照中は保護2026-06-17)＋「📊全フォルダの内訳を測定」(_runBreakdown=_snStorageBreakdown・進捗_stBdP/結果_stBd・フォルダ別サイズ/件数+大ファイル上位を表示・CA画像も可視化)＋「📋種類別に分析」(_runCatAudit=_snStorageCategoryAudit・進捗_stCatP/結果_stCat・notebook-imagesをニュース/チャート/メモ/銘柄情報等の種類別に集計)＋「📉画像を圧縮」(_runRecompress=_snRecompressImages→saveで_snApplyImgMaps適用・進捗_stRcP/結果_stRc・全画像対象に一般化・圧縮後は孤児削除を案内)＋「🗞古いニュース画像を削除」(_runNewsPreview/_runNewsStrip=_snStripOldNewsImages・日付input _stNewsCut/結果_stNewsPrev・容量主犯のニュース画像を日付指定で整理)を追加 2026-06-17〜18**・**2026-07-08 「📊 データ・銘柄」タブに「📡 シグナル管理」セクションを新設＝既存の_EpnChipMgr＋_sig*(add/delete/reorder)＋_sigRename(=_elSignalRenameData呼び出し)をSettingsModalに移植（custom.signalTagsの追加/改名/削除/ドラッグ並び替え・改名で全記録・分析・EPナビ等へ全データ移行＝既存名へは統合・削除は候補から外すのみで記録の名前は残す）。3つ目のdataタブ兄弟ブロックとしてCA連携ブロックの直後に挿入・sw v74**）, NikkeiPriceChart, StockQuickRefTable, StockQuickRefTableWithChart, **_epnTagsOf/_epnReasonsOf/_epnPickWin/_epnCascade/_epnPut/_epnDelete/_epnRecalcBase/_epnCollectSignals/_epnBaseLevelKey/_epnSpecialRecoFrom/_epnSpecialReco/_rsnMaster/_rsnSetMaster/_rsnAddData/_rsnDeleteData/_rsnReorderData/_rsnRenameData/_EpnChipMgr/_EpnAddSection/_EpnCalcForm/EpNaviPanel（⚡EPナビ＝場中のEP計算・保存早見。取引タブのエントリー記録カードの【上】に独立表示。**2026-07-08: 計算フォームを銘柄列ごとに常設化＝_EpnCalcForm（最大3銘柄を同時に独立計算・①銘柄セレクタと＋計算ボタン廃止＝列に固定・番号は①基準分足〜④その他特徴へ繰り上げ・旧左右2カラムは縦積み1カラム化・早見上段/フォーム下段の2段グリッド整列・カードタップ編集/削除通知はregister(stock,api)のrefマップで親子連携・推奨カスケードは列ごと常時計算）**。**2026-07-08b: 早見カード刷新＝面色は分足（5分含む=緑/1分=オレンジ）・追加αありはEP/内訳の文字だけ赤＋「追」バッジ・「済」トグル新設（×の左・item.doneに保存・灰色薄く・並び=未済みEP降順→済み(済み内もEP降順)・再タップで解除・編集保存でdone維持=editDone state）**。推奨ロジックはEntryRecordForm._refSigAlphaと同一＝変更時は両方直す・保存はcharts[銘柄_日付].epNavi（item.minBars/reasons含む）・_EpnChipMgr＝チップの追加/改名/削除/ドラッグ共通部品・**2026-07-08c: 早見カードに「編集」ボタン新設（済の左＝loadForEditで全項目を計算フォームへ読込＋focus()でスクロール・カード全体タップ編集は廃止＝入力中フォームの誤上書き防止）・編集中は計算フォームを琥珀色＋見出し「✎編集：」に（_editing=!!editId）。併存ライン（シグナル/③底抜け/③起点/④その他特徴のどこで選んでも）選択で基本α欄へ1を自動入力＝EPナビ_EpnCalcForm＋記録フォームEntryRecordFormの両方に実装（_isKyozon判定＋_kyozPrevRef遷移useEffectでsetNBase/setFBaseAlpha("1")・手修正可・解除で1なら空に戻し推奨へ・二重実装＝変更時は両方直す・sw v72）**・**2026-07-08d 早見カードにインライン編集を追加（「編集」ボタン無しで直接編集・案C）＝③起点(select単一)/④その他特徴(トグルチップ)/追加α(±ステッパー)を各カードで直接編集→即_epnPut保存＋EP自動再計算。③④変更時は新helper_epnRecalcBase（_epnCascade＋autoPickと同じ段階フォールバック・併存ライン→1）で推奨基本αを再導出、追加αは基本α据え置きで直接再計算。「編集」ボタンは編集中(editId一致)だけ「💾保存」に変わりフォーム編集を上書き保存＝register APIにsave追加＋onEditingで編集idを親_editingMapへ通知。**罠**: register useEffect(deps無し=毎レンダー再実行)のcleanupでonEditing(null)を呼ぶと親再描画のたび打ち消される→通知は専用effect(deps[editId,stock])のみ・unmountクリアは別effectに分離。編集中カードはインライン編集を隠し「下の計算フォームで編集中」表示。sw v73**・2026-07-07e〜f＝詳細は変更ログ）**, DayView（末尾に「📊本日のデータ分析」=EP→OS5ホールド検証(_epHoldLadder)＋銘柄別OS1値分析(本日/今週/全期間比較・_elOsStatsV2)＋OS連鎖分析(_elOsChainSection dense=本日のOS1→OS2…帯別の次OS分布/遷移ヒートマップ/成績)。旧ホールド変動分析(_haEl)・本日のデータ(時間帯別/連勝)は2026-06-13削除。**銘柄別記録タブの活性銘柄末尾＋取引タブ本日の損益データ表(_pbMainEl)末尾に「この日 vs 全期間（銘柄別）」比較=_elDayStockBenchV2(app-06)を追加 2026-06-15**）

## app-05.js (元 L22688-27460)
Calendar, EventCategoryManagementModal, _hdRecentRecords, _hdEnteredOnly, _hdTagKey, _hdGroupByTag, _hdWinTop3, _hdLoseTop3, _hdConsecutiveLosses, SignalDashboard, CA_URL, DEFAULT_STOCK_MAP, _caGetStockInfo, _caResolveDate, _caBuildUrl, _caOpen, _caMetaCache, _caMetaInFlight, CA_META_TTL, _caFetchMeta, _caFilterByStockDate, _caDraftInFlight, _caFetchDraftData, _caExtractCode, _CA_BAR_CACHE_PREFIX, _caBarCacheGet, _caBarCacheSet, _caFindPrevDraftMeta, _businessDaysBetween, _MACRO_LOCAL_RANGES, _macroLocalFromPct, _macroLastClose, _macroLocalDetectFromCa, _simResample, _simComputeFeatures, _simCosine, _simHammingMatch, _simScoreDetail, _simScore, _simFeatureMemCache, _simBulkFeaturesLoaded, _simBulkFeaturesPromise, _simLoadFeature, _simSaveFeature, _simBulkLoadAllFeatures, _simEnsureFeature, _EVT_ROUND_GRIDS, _evtDetectIndicatorCrosses, _evtDetectRoundNumberCrosses, _evtDetectHighLowUpdates, _evtDetectVolumeSpikes, _evtDetectConsecutiveCandles, _evtDetectOpenType, _evtDetectAll, _patDetectBreakdownReject, _patDetectAll, _evtEnsureEvents, _patEnsurePatterns, PATTERN_DEFS, PatternSearchDialog, SimilarSearchDialog, CAChartSection, _elCollectAllSignals, _elIsEntered, **_elInclTotal（合計額算入フラグ: signal.includeInTotal!==false。false の記録だけ合計額/データ分析から除外・undefined/null/旧記録=算入true=後方互換・_elIsEntered(E成立)とは別概念）/_elFilterIncl（recs配列を算入対象だけに絞る）2026-06-18=除外は分析/合計の派生配列だけに適用し一覧/カレンダー/検索/明細展開の表示は全件＝チョークポイント:app-06 v2recs(1818)/_elBestAlphaBadgeV2/_elDayStockBenchV2・app-05 _hdRecentRecords/gradeByDate/_elCalcChartGrades(関数内)・app-08 _mAgg・app-04 _trEntryAgg(totRecords)/_pbMainEl(_pbAllRecsT/_skT/スカラーガード)/_wkRow/_dayRecs/_collectOS/_pnlDetailTableEl(_inclTpb)/検索日カード・app-02 EntrySignalSection(_recsForTot)/WeeklyPnlPanel(_sumRow/_detailTotRowFor)/_iaRecs/_sigStats。**不算入(includeInTotal===false)の可視化2026-06-18: _elIsExcluded/_elOutOfTotalBadge（**合計から外れた理由バッジ 2026-07-29**=スルー/不算入/データのみ(選外銘柄)を出し分け。includeInTotal未設定の選外記録が無印で消えるのを防ぐ）, _elNotInclBadge(水色「不算入」)/_elNotInclRowStyle(淡色+水色背景+左ライン)/_elExclDot(水色ドット)/_elExclCountRecs/_elExclCountSigs/_elDayStockExclCount/_elDayExclCount。各記録表の行に不算入バッジ+行スタイル(app-04 _pnlDetailTableEl/取引dataRows・app-02 EntrySignalSection/_detailRowsFor・app-06 _recTable・app-05 EntryLogCard)。銘柄タブ水色ドット(app-03 StockTabs←app-04でexclCount渡す)。カレンダー日ドット(app-05 Calendar/app-06記録帳カレンダー=filtered母数)。本日/今週損益データ表見出しに「不算入N件」(app-04)。記録帳一覧に「不算入のみN件」絞り込み(app-06 listExclOnly)。表示は全件のまま=不算入も見えて編集で再算入できる**, _compatSignal, _vcol, _elSignedVal, _epIsV2（EP起算方式判定 scheme:2/3）, _epIsV3（OS1〜5固定欄方式scheme:3判定）, _epOwnAlpha（記録固有の採用α・未設定は予想OS度α）, **_EL_RN_BANDS/_elRnAutoAt/_elRnAutoFrom/_elRnAutoOfRec（RN加算自動判定 2026-07-20c・`_elRnAdd`の直後）＝予定EPの下二桁がバンド内ならキリ番ちょうどまでの加算額を返す単一源。`_EL_RN_BANDS`=[{from:41,to:49,target:50},{from:91,to:99,target:100}]（**40・90は含めない**・後から調整できるよう定数外出し）。`_elRnAutoAt(epPre)`→**null=判定不可／0=対象外(自動×)／>0=加算額**。`_elRnAutoFrom(levelPrice, preAlpha)`。`_elRnAutoOfRec(s, alpha)`＝採用αからRN分を引き戻して判定（RN〇/×どちらの記録でも使える）。**⚠️判定は必ずRN加算“前”のEP（水準線＋基底α＋浮き足加算）に対して行う**＝予定EP＝水準線＋採用α で採用αにRNが含まれるため、RN込みEPで判定すると循環する。使用先＝記録フォーム(app-05 `fRnAuto`)・EPナビ(app-04 `nRnAuto`)・シミュの動的再判定(app-06 `_simRnAt`)・RN加算候補一覧(app-06 `_rnCandRecs`)**, **_elRnPreEpOfRec/_elRnDistAt/_elRnTierAt/_elRnAddAtT（RN加算閾値スイープの単一源 2026-07-20e・`_elRnAutoOfRec`の直後）＝「RNは何円手前から〇にすべきか」分析(app-06 `_elRnThresholdBoardV2`)の土台。`_elRnPreEpOfRec(s, alpha)`＝**RN加算“前”EP**＝水準線＋(採用α−`_elRnAdd`)・null=判定不可(水準線未入力/α不明)。**`_elRnAutoOfRec`もこれに委譲＝「RN前EP」の算出式は1箇所だけ**（2026-07-20dのリファクタ・結果は従来と同一・936通りの差分テストでpass）。`_elRnDistAt(epPre)`＝直近キリ番までの距離**1〜49／0=すでに…50・…00ちょうど／null=判定不可**。`_elRnTierAt(epPre)`＝"50"(下二桁1〜49)/"00"(51〜99)/null＝段別トグルの振り分け。`_elRnAddAtT(epPre, T)`＝閾値T(距離≤T円なら〇)での加算額・**T=9で現行バンド`_elRnAutoAt`と完全一致（1000通り検証済）・T≥10で…40/…90も含む**＝バンド定数を書き換えずに反実仮想スイープができる。⚠️運用の自動判定(`_EL_RN_BANDS`)は41-49/91-99のまま不変＝この4関数は**分析専用**で、記録フォーム/EPナビ/シミュの挙動には一切影響しない**, **_elAlphaBreakdownNode（α値欄の各数値の下に「（基本α+追加α）」の内訳を出す小ノード=baseAlphaVal/addAlphaValから算出・片方欠損は合計alphaValから逆算・基本α無の旧記録やα値シミュ中(表示α≠内訳合計)はnullで非表示。**追加α3状態(addAlphaUsed)対応 2026-06-25: ×不要(add=0)は「（基本α円）」表記(例（10円）・2026-06-25f修正＝当初は非表示にしていたが、本来は基本αを括弧で囲んで表示が正・算入/不算入とも)／未選択(addAlphaUsedがtrue/false以外=null)は「（未選択）」表記／〇要(add>0)は「（基本+追加）」。**2026-06-25b〜d修正: 当初「（不算入）」水色表記を入れたが勘違い依頼として撤回／旧記録(baseAlphaVal無し)への（未選択）付与も撤回。最終仕様(2026-06-25e)＝「（未選択）」は《新形式(baseAlphaVal有り)》で addAlphaUsedが〇/×以外なら表示＝**不算入記録でも出す**(ユーザー要望: 不算入でも追加αの〇×が未選択なら（未選択）を表記)。旧記録(baseAlphaVal無し=base==nullで早期null返し)だけは追加α3状態の概念が無いため対象外。途中で入れた「不算入は（未選択）を出さない」抑止(25d)は逆要望のため撤回。α値シミュ中は全状態でnull**。使用先=EntrySignalSection明細/WeeklyPnlPanel明細(app-02)・DayView本日/銘柄別明細(app-04)・EntryLogView一覧(app-06)のα値セル 2026-06-24）**, **_minBarBadge（各記録の分足signal.minBar(1/5)を表の時間欄の下に「1分/5分」緑バッジで表示）。新規エントリー記録フォーム(EntryRecordForm)に分足(1/5)選択欄をエントリーシグナル見出しの上にボタン式(「1」「5」を独立トグルで複数選択可・再タップで解除)で再導入(fMinBars→signal.minBar=number配列[1]/[5]/[1,5]・旧形式の単一numberも_minBarListが読む・バッジは両方選択時「1分/5分」・2026-06-18実装→α節改修で一旦廃止→2026-06-24再導入)＋水準線値欄の右に「予定EP(自動)」欄を新設(=水準線値fLevelPrice＋合計α_fAlphaの和を自動表示・非保存)。分足バッジ使用先=EntrySignalSection明細/WeeklyPnlPanel明細(app-02)・DayView本日/銘柄別明細(app-04)・EntryLogView一覧(app-06)の時間欄。バッジは緑枠の四角・中央寄せ・11pxに拡大 2026-06-24**, **_epEpDiffNode（E欄=_epECellの〇/×/未達の下に「EPとの差」を表示=OS1〜3の最高高値(_elOsMaxAll・アウトカム盲目)−α・ともに水準線比。〇/×(EP成立)は＋＝ピークがαを何円超えたか・未達は−＝あと何円でα到達か・0は±0・色↑赤/↓緑。基準はユーザー選択でOS1〜3最高に統一 2026-06-24）**, _epLegs（足配列[{h,c,exp,role}]構築=OS1〜3+H1+H2・符号規約:OS系sign"-"=↓負/hold系sign"+"=↓負・水準線比で統一。scheme:2のみ旧ミラー同期の写しレグ＝OS側と高値・確定値が完全一致するものを採用α基準のEP位置で除去（同期導入前の実データは残す）。scheme:3はhold*=常に4・5本目で除去なし）, _epIsXSkip（×宣言後の到達=judge'x'判定）, _epIsTriEntry（EP足の到達期待度△＝△の確信度でエントリー。2026-06-16: EP損益を（）内のみ算入・（）外は0＝H1/H2の△と同様。judge ok かつ ep.exp==="△"。旧記録/×見送り/未設定はfalse=○扱い）, **_elOsMaxFiltered（OS値列用の各記録OS値 2026-06-23）**＝損益サマリー表のOS値列(中央/平均)用。OS1→OS3を左から見て算入足の最高値を返す＝EP足は常に算入・それ以外は期待度×/損切り済でその足以降打ち切り(○/△/未設定は算入)・EP前=α到達期待(os1Exp/os2Exp)/EP後=H期待(holdExp/hold2Exp)・算入足無→null・旧記録(非v2)=OS1。alpha未指定は_epOwnAlpha。実関数で全11ケース機能テストpass。**適用先(損益サマリーのOS値列＝×/損切りで打ち切り維持)**=本日の損益データ(app-04 _pbRow×2/明細)・今週(app-02 WeeklyPnlPanel)・早見等(app-05 _elCalcStats.osVals/osAvg)。**_elOsMaxAll（分析用の各記録OS値 2026-06-23）**＝OS1〜3の最高値を結果に依らず全足から取る(×/損切り足も含む＝アウトカム盲目)。○△に絞らず全足を母数に入れα目安/帯別の選択バイアス・アウトカム漏れを避ける版。旧記録(非v2)=OS1(osVal)。**適用先**=記録帳の期間別/比較データ(app-06 _elPeriodStatsV2→_elDayStockBenchV2の中央/平均OS)＋OS総合分析(_elOsSectionV2の中央値/α目安/円グラフ/帯別成績_elOsBandPerfV2・分位_elOsPctlV2)。**2026-06-25: OS値の分析の数値クリックで取引展開＝ヒストの棒(_elOsHistV2にrecs/aiOf渡し時のみクリック有効・他2箇所は不変)／OS値別の成績の各行(_elOsBandPerfV2)をクリックすると、その帯の取引を「本日の損益データ」欄と同じ列構成の読み取り専用ミニ表_elOsTradeMini(新規グローバル・グローバルセルヘルパー_epOsChainCell/_epECell/_epPnlCell/_elHoldTd2/_elRPnlDispWで構築)で真下に展開。α別の総当たり_elBaseAlphaDetailV2に「平均H1損益(円/件=ΣH1損益pnl÷件数scN・_elBaseAlphaEvalのpnl/scN)」列を追加**。2026-06-23オプションCで統一＝_elOsStatsV2/_elOsPctlV2にosOf引数追加(既定OS1・OS総合は_elOsMaxAllを渡す)。**据え置き(OS1のまま=寄り付き初動)**=DayViewの銘柄別OS1値分析(app-04・寄り付き専用)・OS連鎖分析(_elOsChainSection 各足ベース)・銘柄/群別OS要約(_elOsStatsV2既定osOf)。, _epAsTraded（×宣言を無視した仮想signal=os1/os2Exp除去でjudge ok化→見送り記録の「取引していたら」参考損益を共通ヘルパーで算出）, _epResolve（EP解決:先頭3本以内で高値≥αの最初の足=EP。judge:"ok"E成立/"x"×宣言後到達(EPより手前のOSが×=xBefore。EP足=エントリー足なのでEP-OS自身×はありえず＝EP/OS1がEPは無条件算入)=参考/"miss"E未達。h1/h2=EPの次の足から配列位置で導出→αシミュ追従。旧記録はnull返し=各ヘルパーの従来ロジックへ。_elDynResult/_elDynPlanned/_elDynHold/_elDynHold2/_elPlanIsStop/_elHoldIsStop/_elHoldIsStop2/_elH2Miss/_elHoldMaxHighにv2分岐あり）, _epSignedNode（符号付き値ノード↑正/↓負）, _epOsChainCell（OS欄=OS足連鎖「8(↑3)→9(↑5)→15(↓2)」高値(確定値)・旧記録はOS1のみ。エントリー記録欄で使用）, _epECell（E欄=○E成立/×見送り/未達。旧記録は未達=_elH2Miss・他○）, _epPnlCell（EP損益欄=旧OS値・確定値・α値比・結果/EP損益を1セル統合「高値→確定値/α比/結果・損益」。pnlDisp引数で各表のランク表示を注入可・miss=「ー」のみ(Qバッジ廃止)・×は参考表示）, （_elIsValidReach＝有効な到達は2026-07-29cに廃止＝到達列は各表のE成立母数を使う）, _epReachedAt（成立判定: v2=3本以内α到達・旧=OS値≥α。成立率/α意思決定表で使用）, _elGradeBadge18（ランクバッジ18px・旧_esBadge/_trBadge/_pbBadgeを統合。各表のローカル名はエイリアス）, _elLane（固定幅レーン・旧_esLane/_trLane/_lane）, _elPnlColor, _elPnlFmt, _elRPnlDispW（ランク+金額レーン表示(valW,showZ)・旧_esRPnlDisp/_trRPnlDisp/_rPnlDisp）, _elRPnlDispABAll（合計表示・旧4コピー統合）, _elDeriveHoldProfit（損益変化○△ー×導出(hp,pp,res,fallback)・旧_dynHoldProfitES/_dynHPtr）, **時間かぶりの合計除外2026-07-07[[project_scalping_total_pnl_system #2]]: _elCollMemoCharts/_elCollMemoSet（data.charts参照のmemo）・_elCollKey(stock,date,signal)・_elCollisionExcludedSet(data)（同一日・全銘柄のv2算入記録を時刻昇順→隣接≤5分を上限2個の貪欲ペアリング→各ペアの（）外手じまい損益(_elHold2TotPartsのmain・採用α/損切り)が良い方（高い方）を除外・悪い方を残す＝{excluded,marked}。同額は後の時刻を除外・main無しペア/単独は除外なし）・_elCollExcluded(data,r)/_elCollMarked(data,r)・_elCollMarkNode(data,r)（残した側の明細行「※被り有」バッジ）。配線=表示総計のみ（_elTotAccumのget.excluded＋app-02 _sumRow/app-04 _pbRow/_wkRow/_pnlDetailTableElフッターのinline複製）・α総当たり/理想α/推奨基本αには非適用**, _elTotAccum（合計行の共通集計{real,plan,planAB,holdPlanCap,holdRaw,holdRef,holdPlanStopDiff,hold2,hold2Ref+各Cnt}。get.excluded=時間かぶり除外（表示総計だけ配線・trueは金額もCntも全スキップ）。H1=早見表と同一のキャップ後差分基準・H2=_elHold2TotParts・get={signal,alpha,cut,real?,norm?}で株数正規化注入。取引テーブルが使用・app-02/本日今週ループは移行候補）, _elPlanIsStop, _elHoldIsStop, _h2sig（H2=hold2*をhold*名にマップした仮想signal）, _epHoldLadder（EP→以降の足を順にホールドした損益ラダー OS1〜5対応・各足で手仕舞い損益と損切り発生{epIdx,items[{depth,role,leg,pnl,isStop,afterStop}],stopDepth,maxPnl,finalPnl}・本日のデータ分析で使用）, _epIncompleteMark（OS4/OS5未入力の記録の【未記録】マーク＝各表の時間欄の下に表示・v2/v3でhold/hold2欄空の時。完備/旧記録はnull）, _epHoldView（表示用仮想hold-signal: v2/v3はαで解決したH1/H2レグをhold*名に詰め替え＝H明細表示が役割に追従・旧記録はs/_h2sig）, _elDynHoldNoStop（損切りルール非適用のホールド損益＝値幅/確定値ベース。H2で想定orH1が既に損切りの時に使用）, _elDynHold2（想定orH1が既損切りならH2に損切りルールを適用せずNoStop損益を返す）, _elHoldIsStop2, _elHoldMaxHigh（OS(H0)〜H2の高値水準線比の最高値{ex:×除く,all:×含む}。OS値=常に↑正・H1/H2はsign"+"=↓負）, _elHighNode（符号付き高値の↑/↓ノード）, _elHoldMaxHighCell（日別集計「H中最高値」セル＝↑18（↑42）形式・括弧内=×含む最高値）, _elRealizedOutcome（日別集計「実現結果」判定: miss(E未達=_elH2Miss)/stop(想定orH1orH2損切り)/profit/loss/zero。利益損失は結果損益H2→無ければH1）, _elOutcomeCell（実現結果セル: E未達/損切り(緑pill)/利益(赤)/損失(緑)/±0）, _EL_IDEAL_ALPHAS（理想α候補=**0〜50円・1円刻み**。2026-06-21に5刻み0/5/10/15/20→1刻み0〜50へ変更＝理想α表/一括α理想値/記録帳の理想α分析が1円単位に精密化・上限20→50）, _elIdealAlpha（per-record理想αボタン用＝EP損益+H1が最大の単一α・候補0〜50円1刻み）, _elIdealAlphaV2（理想α完全刷新2026-06-13＝EP/H1/H2各指標について候補0〜50円1刻みを_elTotAccumで総当たりし合計最大のαを返す{ep,h1,h2}・各{maxA,maxSum,tgtA(=2500円以上の最小α),tgtSum}・合計行と同基準）, _elIdealAlphaTableV2（**2026-06-21に本日/今週/チャートの表は_elBaseAlphaTableV2(推奨基本α5〜20)へ置換＝呼び出し消滅で死蔵。_elIdealAlpha/_elIdealCut/_elIdealAlphaV2/_EL_IDEAL_ALPHAS(0〜50)は行ごとの個別α/損切りボタンで継続使用**・旧=銘柄別理想α表＝groups[{label,recs}]からEP/H1/H2列×最大α/目標α＋損益。本日/今週の損益データ表＋チャート解析(ChartSection)で使用）, _EL_IDEAL_CUTS, _elIdealCut（理想損切り値=候補10/15/20で損切り回避できる最小値・無ければ10。本日/今週「損切り値シミュ／理想損切り値」用）, _elHas2Data（v2/v3はαで解決したh2レグの有無・alpha省略時は採用α）, _elH2Miss（想定もH1もE基準未達=OS値<αかつH1高値もα未達の判定。trueでH2は非成立。表ではH2期待度「ー」＋Q ー円表示・合計除外）, _elH2ExpCounts, _elHoldGradeBadge, _elHoldStopPnlNode（EP損益が損切りの時のH損益セル「想定額（H額）」を両方ランク付きで描画。左=EP損益額そのまま・括弧内=H1/H2損益）, _elStopDoneLabel（損切り済ラベル「ー（損切り済）」。縦積み表では明細列にcolSpan中央寄せ）, _elHoldStopDetail（損切り行の明細「（高値→確定値/α値比）」を薄くインライン描画。hs=対象signal(H2は_h2sig)）, _elHoldStopAmtNode（損切り額ノード「ランク 損切額 損」。損益列。損益変化「損」(丸囲みなし)を損益額の右に配置）, _elHoldStopDoneNode（インライン損切り表示「損切 （高値→確定値/α値比） / ランク 損切額 損」。H1は想定損切り時・H2は想定orH1損切り時。縦積み表(_elHoldStackInner)の_stopRowは明細列(colSpan5)に（高値→確定値/α値比）を薄く＋損益列に「ランク額 損」で描画。明細無し時のみ「ー」）, _elHoldFlow（統合Hセル「高値→確定値/α値比値幅/損益・勝敗(○△×記号は損益額の右)」描画。isH2でhold2*使用。想定が損切りなら_elHoldStopPnlNode使用）, _elHold2Cell（H2期待度セル: ○/△=記号+統合表示・×=ー(統合)・未選択=空・H1までE基準未達=「ー」＋フロー(Q ー円)）, _elHoldBoth（旧:H1とH2を1セルに。現在は不使用＝表は2列に戻した）, _elHoldSumBoth（①H1合計｜②H2合計を1セルに。refH2/refCntで×参考合計を併記）, _elHold2RefSuffix（合計の（）参考表示：本合計（）外（=○のみ）＋△参考refの○△合計を「（Ⓐ+9900円）」で描画＝引数(mainSum,refSum,refCnt)でmainSum+refSumを表示。×は一切算入しない（[[project_scalping_total_pnl_system]]）。全合計欄で使用）, _elHold1TotParts（H1合計の1記録寄与{main,ref}。【合計損益2026-06-16改 [[project_scalping_total_pnl_system]]】（）外＝○のみ/（）内＝○△/×・未設定は一切算入しない: EP×→{null,null}・H1期待度×/未設定→想定額mainのみ(参考無)・△→想定額main＋H1結果との差ref(（）内=H1結果)・損切り済→従来どおりmain+ref・○のみ→H1結果(planCap)main（判定 holdExp!=="○"でフォールバック・未設定=×扱い 2026-06-16）。全H1合計サイトが本関数or同ロジック）, _elH1HeldBase（H2カスケード基準=「1段下(H1まで保有)で手仕舞いした損益」。H1×/損切り済→EP損益・他(○/△/未設定)→H1損益。H1=△でも実保有のH1損益を返す＝（）外H1列フォールバックとは別物。_elHold2TotPartsが使用）, _elHold2TotParts（H2合計の1記録寄与{main,ref}。【合計損益2026-06-16改 [[project_scalping_total_pnl_system]]】（）外＝○のみ/（）内＝○△/×は一切算入しない: EP×→{null,null}・H1期待度×/未設定→1段下(EP損益=_elH1HeldBase)mainのみ(参考無・H1×/未設定はH2期待度に関わらず優先)・H1損切り済→1段下main+参考(従来どおり)・H2期待度×/未設定→H1損益(1段下)mainのみ(参考無)・H2△→1段下main＋H2保有との差ref(（）内=H2損益)・H2損切り済→1段下main+参考・想定orH1損切り(H2=○)→損切り額main・H2○非損切り→_elDynHold2 main。判定 hold2Exp!=="○"でフォールバック・未設定=×扱い 2026-06-16。カスケード基準は_elH1HeldBase(H1未設定→EP損益)。planCapフッターで使用。**2026-06-17 損切り＝×統一: H1保有済(○/△)かつ(H1足損切り_elHoldIsStop or hold2Exp∈{×,損切り済,未設定})→自分の損益を出さず return _elHold1TotParts(=H1合計を丸ごと引き継ぐ)。例 H1=△・H2はH1足損切り→200(-1100)＝H1と一致。×期待度も同挙動に統一。H2=△/○は自前寄与のまま・EP×/_elH2Miss/H1撤退(4109)は不変。全表フッター自動追従・敵対的検証で退行なし** [[project_scalping_total_pnl_system]]）, _elHoldParts（H各部位[高値/値幅/α値比/損益]の描画ノードを返す＝縦積み用）, _elHoldStackInner（フロー明細のH1上/H2下を内部テーブルで縦揃え・H2行左端に期待度○/△/×。**2026-06-17 _stopRow刷新: 損切り行を「×（損）」(×=赤/（損）薄)＋明細(高値→確定値/α値比)＋損切額を _row(paren=2)へ委譲＝（）囲み+opacity0.6で薄く・H1/H2通常行と同一列で縦揃え。H1/H2両損切り行に適用。記録帳明細のみ**）, _elHoldTd2（フロー明細表用:H列を1セル(colSpan:2)に統合しH1上/H2下で縦積み＝_elHoldStackInner使用。集計/早見/損益データ欄は対象外で2列のまま）, _elHoldSumTd2（集計/早見表用:「H１合計」td＋「H２合計」tdの2セル配列＝統合しない）, _elCalcStats, _profitGradeFromPnl, _profitGradeFromPnlReal, _GRADE_STYLE, _GRADE_DESC, _GRADE_DESC_REAL（ランクQ=E基準未達のため非表示）, _qMissCell（miss時のEP損益欄「ー」のみ表示＝Qバッジ廃止2026-06-13）, _qZeroCell（集計が全記録E基準未達の時「Ⓠ ー円」セル表示）, _elAllMissRow（recs各記録を行と同じαで判定し全miss=trueをrecsベースで返す。本日/今週表で使用）, _elStatAllMiss（_elCalcStats結果がst.miss===st.total>0なら全miss。app-06集計表で使用）, _elCalcChartGrades（早見表の集計＝_elTotAccumと別関数だがルール共通で値一致。E×=planRefSum/holdRefSum/hold2RefSumに参考算入・本合計除外・allMissはx除外）, _GradeBadges3, _elPnlPeriodFilter, _elFilterPeriod, _elTagLabel, _elTagEntries, _elGetItemCandidates, _elSetItemSignalRef, _elSaveSignal, _elDeleteSignal, _toHankakuNum, _toHankakuDecimal, _lpState, _clearLpState, _stepBtn, VirtualAlphaCalc, EntryRecordForm（OS1〜5固定欄フォーム=scheme:3保存(2026-06-13)。**α値セクション 2026-06-21刷新(予想OS度欄の下)= 基本α値(fBaseAlpha/signal.baseAlphaVal)＋追加α値(fAddAlpha/signal.addAlphaVal)＝合計α値(自動計算・読取専用＝_fAlpha=_fBaseA+_fAddA・基本未入力は予想OS度の_gradeAlpha・追加未入力は0)。合計α値が従来の採用α＝signal.alphaValに保存(全計算で使用＝下流不変)。基本α/追加α/合計α/損切り値を1行に横並び＋αメモはその下(2026-06-21調整: 見出しαはtextTransform:noneでΑ大文字化を解消・合計αは薄色#F8FAFCのスマート表示・損切りを合計αの右へ移動)。見出し「α値」の右に推奨基本α(直近1週/1か月/3か月/全期間)の参考値を表示(_refBaseAlpha=useMemoで保存済み記録[この銘柄・v2・算入分]から_elBaseAlphaPick。期間はカレンダーの今週/今月でなくfDate起点の移動窓＝週初/月初の標本不足を避け「最近の傾向」を安定表示・記録の参考用)2026-06-21。予想OS度と基本αは連動しない(2026-06-21ユーザー指示で解除)。**さらに2026-06-21=予想OS度欄(A〜Eボタン)を廃止し「α到達の見立て」セクションに置換(fReachPred/signal.reachPred=◎○△×)。◎基本α不十分・追加α要/○基本αで十分/△基本αまでも微妙/×届かない＝基準線からのOSが基本αに対しどこまで伸びるかの予想。損益計算には不使用＝的中検証専用。上部にα参考(推奨基本α直近1週・理想αEP/H1/H2=_elIdealAlphaV2・追加α目安=_elBaseAlphaA(基本αに何円足すと損切り↓H1利益↑) を_refAlphaAux useMemoで全期間集計し表示のみ・到達率別α[OS分位a70/a80]は2026-06-22の再設計で撤去)。バリデーションは予想OS度→α到達予想に差し替え。difficultyフィールドは旧記録のα補完・編集保持のためデータは温存(新記録はnull)。各表の予想OS度列を「到達見立」(reachPred ◎○△×)へ置換済 2026-06-21＝共有ヘルパー`_reachPredBadge`(セル・色付きバッジ)/`_reachPredHead`(2行見出し「到達」「見立」)をapp-05に新設し、取引(app-04 _trTh/cell)・本日損益明細(app-04 _rTh)・EntrySignalSection(app-02 _esTh)・WeeklyPnlPanel明細(app-02 _rTh)・記録帳一覧(app-06 _th)の5表＋EntryLogCardチップ(app-05)＋並び替え「予想OS度順→到達見立順」(app-02 _esSortByDifficulty=reachPredでソート)に適用。旧記録(reachPred無)は「—」。**残=AB高確信集計の廃止(s.difficulty==="A"/"B"のAB専用合計・app-04/02・表示は内部のみ)。difficultyのα補完フォールバック(_gradeAlpha)は旧記録用に温存。****旧仕様: 予想OS度ボタンはfDifficultyのみ設定。新規記録は基本αに直近1週間の推奨基本α(_defBaseA=w1→無ければm1→m3→all)をuseEffectで自動入力(isEdit除外・_baTouchedRefで手動操作後は不介入・_baAutoRefで銘柄/日付変更時は追従)。_fBaseA/合計α/入力欄の未入力フォールバックも_gradeAlpha(fDifficulty)でなく_defBaseAに変更。基本α(_stepBA)/追加α(_stepAA)のステッパは関数型更新setX(prev=>)へ＝長押し中の連続増減に対応(旧=stale closureで絶対値setのため連続増減せず)。既存記録は基本α=旧alphaVal・追加α=0で初期化(合計=従来値で不変)。旧 分足(minBar/fMinBar)のフォーム欄は廃止＋**水準線(levelPrice/fLevelPrice)は2026-06-22にOS見出しの右へ再導入**(OS値=水準線比なので基準実価格を記録・signal.levelPrice・損益計算には不使用・priceInと同じ_toHankakuDecimal小数ステッパ+_stepBtn・灰色UI#F1F5F9/#CBD5E1)、分足のみ廃止のまま(保存もしない＝表の分足列は新記録で既定1)。****末尾(反省・メモの後・保存ボタン前)に「計算・データ算入」チェックボックス欄(旧「合計額算入」)=signal.includeInTotalに保存・既定チェック済(算入)・外すとその記録を合計額/データ分析から除外。状態fIncl=useState(initSig.includeInTotal!==false) 2026-06-18**。さらに各記録表(取引表app-04・損益データ表app-04・銘柄別記録app-02 _esTh/_detailTableFor・記録帳一覧app-06 _recTable full)のシグナル列の左に「分足」列（**2026-06-21に全テーブルから削除＝フォーム欄廃止で形骸化・ヘッダー/セル/合計/展開のcolSpan-1で整合**）(s.minBar===5?"5":"1"・既定1)を追加＝ヘッダー/行/totRowのcolSpan/展開行colSpanを各+1で整合****: 上段OS1〜3・下段OS4〜5(=hold*/hold2*フィールド)＋役割チップEP/H1/H2＋EPセクション(EP損益/メモ・想定値幅欄は表に出るためフォーム非表示)。H1/H2セクションは結果損益・損益変化・メモのみ＝高値/確定値は足ブロックで入力・期待度スロットは足ブロックに役割連動(OS1〜4)。ミラー同期廃止・scheme:2記録は_epLegsベースの取り込み変換(_initHold)でOS2〜OS5欄へ展開。バリデーション必須=OS1〜EP＋EPの次・その次の足(全欄未入力は確認のうえ保存可)。プレビュー損益は_fVSig(仮想signal)経由で表と同一基準）, _epOsChainCell（OS欄: 各足の数値＋下に期待度/↑EP/実E。実E=s.entryOsNoの足・EP足と被れば↑EP/実E・judge x時↑EP（×）/実E）。**2026-06-24: OS欄の最下部中央に「OS1〜3の最高値」を追加(_epOsMaxChainNode)＝通常は最高値1つ・到達期待度×/H期待度×/損切り済の足より後ろに更に高い足がある時だけ「打ち切り最高値（全体最高値）」例 12（21）。打ち切り版_elOsMaxCapped(×足自身は算入してから打ち切り・EP足は対象外・_elOsMaxFilteredは×足を除外する別物)・全体_elOsMaxAll**）の補足はFILEMAP既存項目参照, EntryLogCard, _tradeAlphaChip（取引時の採用α値チップ。実現損益の左に表示。signal.tradeAlpha）, **_epNextExpAt（次足期待度・2026-07-06統一の正本読み取り: 足x=0..3(OS1..OS4)の引けの「次の足へ継続するか」判断。読み順=新フィールドsignal.nextExp1〜4→レガシー導出(待ち足=os(x+1)Exp/EP足=holdExp/EP+1=hold2Exp/それより深い=null=×扱い)。足iの保有ガバナンス＝_epNextExpAt(s,i-1)＝_elHold1TotParts/_elHold2TotParts/_elH1HeldBase/_epIsTriEntryが使用。_epExpAtは表示専用に降格）**

**【CA タグを SN に表示 2026-10-14】新規（app-05・`_caFilterByStockDate` の直後）=`_caTagsRefresh(cfg,force)` `_caTagFetchFb` `_caTagLocalRaw` `_caTagIdx` `_caTagSetCustom` `_caTagsOf(stock,date)` `_caTagStrs` `_caTagStrsOnDate` `_caTagDates` `_caTagAllStrs` `_caTagsOfStock` `_caTagChip` `SnCaTagSection`／変数=`_caTagRaw` `_caTagVer` `_caTagIdxCache` `CA_TAG_TTL` `_CA_TAG_TRADE_CAT`。タグは CA で付けて SN は表示のみ（チャート詳細の `TagPicker` は `SnCaTagSection` に置換＝CA タグ＋SN 旧タグの×削除）。`_elTradeTagMarker(c, stock, date)` に引数追加（CA の取引タグも DNF/Z 判定）。**


**【詳細セクション名のシグナル別化 2026-09-28】新規=`_elSigSecs(data,tag)`／改訂=`_EL_SIG_SECS`（`num`/`name`を追加）／データキー=`custom.sigSecLabels` `custom._sigSecSeeded`（app-01。旧 `_sigSecSeed1` からは自動移行）**。`custom.sigSecLabels = { <シグナル名>: { b,k,f } }` で詳細セクションの表示名をシグナルごとに上書きする（未設定キーは既定へフォールバック）。⚠️**セクションの数と `key`/`multi` は共通のまま**＝記録側 `sigDetail` は `{b,k,f}` 固定なので、ここを可変にすると過去記録が読めなくなる。変わるのは表示名だけ。⚠️app-06 の詳細別集計は**全シグナル横断**なのでシグナルが特定できず既定名のまま。改名時は `_elSignalRenameData` が `sigSecLabels` のキーも追従させる。

**【同値除外損益の注記ノード 2026-10-04】新規=`_elFillEqFootNode(recsM, aiAlpha, aiCut, days)`（app-05・`_elFillRiskNode` の直後）。合計行の直下に出す横1本の帯＝「🎯 同値除外後の想定損益＋額＋指値同値N件を除外＋差額」。`recsM` は**その合計行に実際に入っている記録**（算入フィルタ＋時間かぶり除外後）を渡すこと。基準は `_elTotAccum` ＝想定損益列と同じ単一源。該当0件なら `null`（案B＝該当記録がある日だけ表示・ユーザー指定 2026-10-04）。配線＝`EntrySignalSection`/`WeeklyPnlPanel`(app-02)・`_pnlDetailTableEl`(app-04)の3経路。⚠️取引テーブルには出さない＝母数が `entered===true` だけで `_elFillRisk` が永久に0件を返すため**

**【合計損益に算入する銘柄 2026-10-01】新規=`_elAmtStocksSet` `_elAmtStockOk(stock,date)` `_elAmtRecOk` `_elAmtSinceLbl` `_elAmtStockPicker`／定数=`_EL_AMT_SINCE`（="2026-08-01"・**この日より前には効かせない**／集計ルール境界 `_EL_RULE_SINCE`(2026-06-29) とは別物）／変数=`_EL_AMT_STOCKS`（app-05）／データキー=`custom.amtStocks` `custom._amtStocksSeed1`（app-01・`_LOCAL_WINS_KEYS`にも追加）**。合計**金額**に足す銘柄を絞る。既定は `["フジクラ","SBG"]`（migrateDataで1回だけシード）。**空配列＝全銘柄算入**。⚠️件数・到達・勝率・分析母数は**全銘柄のまま**（金額だけ外す規約）。⚠️配線は**金額の単一源2つ**＝`_elTotAccum`(app-05) と `_elFinalPnlOf`(app-06)、加えて `_snDailyPnlMap`(app-05)。`_elTotAccum` は `data` を受け取らないので、`_EL_AMT_STOCKS` へ写して読む。写すのは **app-08 の App 本体（レンダー時・同期）**＝`data` は App 自身の state なので子は常に最新を見る（`useEffect` だと1描画ぶん古い）。未設定(null)は全銘柄算入にフォールバック＝配線漏れでも「金額が丸ごと消える」側に倒れない。

**【仮シグナル 2026-09-22】新規=`_elProvTags` `_elIsProvisional` `_elIsProvTag` `_elProvBadge` `_elProvPromoteData` `_elProvPromoteCount`（app-05）／データキー=`custom.provSignalTags`（app-01 EMPTY・migrateData・`_LOCAL_WINS_KEYS`）**。「シグナルではあるが合計に算入しないジャンル」。マスターは通常の`custom.signalTags`とは**別リスト**で、記録フォームのチップ欄では下段に並び、通常シグナル／カスタムタグとは**排他**（仮同士は複数可）。⚠️**新しい除外チャネルは作っていない**＝保存時に `includeInTotal:false` / `includeInData:true` / `provisional:true` を立て、既存の「金額母数(`_elInclTotal`)／分析母数(`_elInclData`)」の分離にそのまま乗せている。そのため金額を見る全ビューと時間かぶりの母数（`_elInclTotal`/`_elInclTotalAmt`由来）が無改修で追従し、**枠も占有しない**。金額の漏れ止めは `_elTotAccum`(app-05) と `_elFinalPnlOf`(app-06) の2箇所に1行ずつ（母数の作り方が呼び出し元ごとに違い、分析母数から金額を出すKPIがあるため）。件数側は `_stockAllV2`(app-06) に仮を戻している。
**【RN加算を 中RN(…50)／大RN(…00＝100・1000台) に分割 2026-09-02】app-05 `_elRnAdd` の直後**
- 新規=`_EL_RN_KINDS`（種別マスター: キー `"50"`＝中RN／`"00"`＝大RN。label/short/target/color/bg/bd）／`_elRnKindInfo(tier)`／`_elRnKindLabel(tier)`／`_elRnKindOfRec(s,alpha)`／`_elRnKindLabelOfRec(s,alpha)`。**種別は保存しない**＝RN加算“前”EPの下二桁から都度導出（既存の `_elRnTierAt` が同じキーを返すのでそれに委譲）。よって `migrateData` の移行処理は無く、過去記録も自動で中／大に分類される。保存済みの `rnVal` は書き換えないので**過去の損益は動かない**。
- 改訂=閾値Tが中／大で別々に。撤去`_elRnT(data)`/`_elRnTCur` → 新規`_elRnTVal` `_elRnTLegacy` `_elRnTMid(data)` `_elRnTBig(data)` `_elRnTOf(data,tier)` `_elRnTCurOf(tier)` と モジュール変数 `_elRnTMidCur`/`_elRnTBigCur`（同期は従来どおり `_elAlphaInfo` 内の1か所）。正本＝`custom.rnThresholdMid` / `custom.rnThresholdBig`。**未設定なら旧 `custom.rnThreshold` を両方が引き継ぎ、それも無ければ9**＝分ける前と完全に同じ判定。
- 改訂=`_elRnBandsAt(Tmid,Tbig)` / `_elRnAutoAt(epPre,Tmid,Tbig)` / `_elRnAutoFrom(lv,preA,Tmid,Tbig)` / `_elRnAutoOfRec(s,a,Tmid,Tbig)`（旧はT1本。**呼び出し側でTを明示している箇所は元から1つも無い**ので実挙動はTの既定値だけで決まる）。
- ⚠️**中と大の担当範囲は重ならない**（下二桁1〜49は必ず中RN／51〜99は必ず大RN）＝大RNが近い…50を飛び越えることはない（ユーザー決定）。よってTは各0〜49。1000台（…000）は下二桁00なので大RNに含まれる＝**2段階**。
- ⚠️`_elRnAddAtT(epPre,T)` は距離だけを見る**分析専用**で種別を区別しない（スイープ用）。運用の自動判定の正本は `_elRnAutoAt`。
- UIラベル: 記録フォーム(app-05)は「RN加算」の右に中RN/大RNバッジ＋加算行に「（…50へ）」、EPナビ(app-04)は行見出しが「中RN加算」「大RN加算」に変わる（種別不明時は「RN加算」）。

**【時間かぶりの手動選抜 2026-08-19／2026-08-19bで設計変更】改訂=`_elCollisionExcludedSet(data,scope)`／新規=`_elCollGid` `_elCollPickMap` `_elCollPickSince` `_elCollPending` `_elCollNa` `_elCollNaKind` `_elCollGroupOf` `_elCollPendingGroupCount` `_elCollSetPick` `_elCollAutoPickKey` `_elCollPickNode` `_EL_COLL_EMPTY_PICK` `_EL_COLL_HIDE_KEEP`（app-05）**。**選抜の正本＝`data.collPick={<グループID>:<選抜されたkey>}`**（通常データ＝Firebase同期に載る）＋**境界日 `data.collPickSince`**。⚠️**1グループ1エントリ**なのは同期の都合＝選び直しを「delete+add」ではなく**上書き**にするため（`_mergeRemoteMeta`は入れ子に`_v`が無いと削除を伝播しない）。返り値が `{excluded, marked, pending, na, info, groups, groupOf}` に拡張された。⚠️**判定の入口は従来どおり `_elCollisionExcludedSet` 1本**なので、`_elCollExcluded`/`_elCollExcludedSig` を使う約40か所（カレンダー・ホーム月次・記録帳・シミュ等）は**無改修で手動選抜に追従する**＝全ビュー共通（2026-08-19 ユーザー決定②）。`_elCollExclCountRecs` は**選抜済グループで落とした分だけ**を数えるよう変更（選抜待ちは `_elCollPendingGroupCount` で別建て）。

**【ホーム損益の単一源 2026-08-17】新規=`_snDailyPnlMap(data)`（日別損益マップ。基準＝最終損益 `_elHoldFinalParts(...).main`＝**元から100株換算**／除外規約は app-06 `_elFinalPnlOf` と同一＝データ算入外・時間かぶり・EP×見送り／実現損益は `real`(100株換算)/`realRaw`(実額)/`realCnt` を別建て／**単一スロットのdata参照同一性キャッシュ**＝ホームとカレンダーの二重走査を防ぐ）／`_snMonthPnlAgg(data,year,month)`（月の集計＋営業日数。`bizTotal`＝月全体・`bizDone`＝当日まで。`series`/`maxDD`/`best`/`worst`/`tradedDays` も返す）／`_snBizDaysLabel(agg,y,m)`（「12/20営業日」＝当月のみ経過/全体・他は総数）／`_snYen` / `_snPnlCol` / `_snSparkline(series,w,h)` / **`_SnMonthPnlPanel`（📊今月の損益 早見パネル＝カレンダー下のプレビュー枠の「未ホバー時」。ホバー時のCalendarPreviewは不変・`!IS_TOUCH`のPCのみ）**。
⚠️**この3か所（ホームの4チップ app-08 / カレンダー日次バッジ `gradeByDate` / 📊早見パネル）は必ず `_snDailyPnlMap` 経由にすること。** 旧実装は各々が `signal.realizedPnl` だけを独自集計していて `item.pnl` を拾わず、実現損益が未記録の記録は全部0円扱いになっていた（2026-08-17に是正）。グレードも最終損益は**通常スケール** `_profitGradeFromPnl`（S=2501円〜）＝実額スケール `_profitGradeFromPnlReal`（S=25001円〜）と混ぜないこと。**

**【シグナル詳細＋スルー 2026-07-06】新規=_elSigDetailOf(s,t)/_elTagDisp(s,t)（signal.sigDetail={タグ名:詳細名}の読取と表示用「タグ（詳細）」文字列・候補マスター=custom.sigDetails={タグ名:[詳細名]}・分析グループ化_elTagEntriesは素のタグ名のまま＝シグナル全体集計不変）・_elIsThru(s)（スルー判定=passThrough===true）。変更=_elInclTotal（スルーは算入チェックに関わらず常に不算入）・_elIsExcluded（不算入∪スルー）・_elNotInclBadge(extra,s)（第2引数sでスルー時は灰色「スルー」バッジ・従来水色「不算入」）・_elNotInclRowStyle（スルー=灰色行 #F5F5F4/#9CA3AF・不算入=水色のまま）・_elExclCountSigs（_elIsExcluded経由＝スルーも件数に含む）。EntryRecordForm=実エントリー欄3択化（あり/見送り/スルー・スルー=entered:false＋passThrough:true保存・選択時に不算入注意書き・実現損益欄非表示）＋シグナルチップ直下に選択タグごとの「└ タグ の詳細」行（案A階層型＝チップ1つ選択/再タップ解除・＋追加=window.prompt・「編集」=候補削除モード・save(prev=>)でcustom.sigDetails更新・未選択OK=未分類）＋推奨基本α行の下に「シグナル別参考」行（_refSigAlpha useMemo=先頭タグ/選択詳細で絞った_elBaseAlphaPick・全期間・fDate前日まで・表示のみ＝自動入力は従来どおり銘柄全体で値の統一性維持）。保存フィールド=sig.sigDetail（選択タグ分のみ・無ければnull）/sig.passThrough（true/null）。表示適用先=EntryLogCard（状態チップ「スルー」灰色・タグチップに（詳細）付与）・記録帳一覧app-06 _recTable/取引タブapp-04/銘柄別記録app-02の各明細＝シグナル列_elTagDisp・実エントリー列（スルー=灰「ス」）・時間欄バッジ_elNotInclBadge(null,s)。**追補（2026-07-06g）詳細・根拠チップの選択が効かない不具合を修正**＝ドラッグ対応で「span（ドラッグ＋setPointerCapture）＋内側button（選択onClick）」の入れ子にした際、setPointerCaptureをpointerdownで呼ぶとタップ時にclickがキャプチャ先のspanへretargetされ内側buttonのonClickが発火しない（＝選択できない）。修正＝setPointerCaptureをpointerdown→ドラッグ開始判定（移動7px超）時のpointermoveへ移動＝タップ時は非キャプチャでclickが内側buttonへ正常到達・ドラッグ時のみキャプチャ。シグナル詳細チップ・追加α根拠チップの両方。実クリック(preview_click=CDP)で選択/複数選択/解除/ドラッグ並び替えを検証。**追補（2026-07-06f）シグナル詳細を複数選択化**＝signal.sigDetail[タグ]を単一文字列→配列に変更（旧記録の文字列は_elSigDetailList(s,t)が配列へ正規化＝全読み取りはこれ経由・後方互換）。**→2026-07-07c 3セクション化＝sigDetail[タグ]={b:底抜け,k:起点,f:[その他特徴...]}（①②単一・③複数）・_EL_SIG_SECS/_elSigDetailSec(s,t)=セクション読み取りの正本（旧文字列/フラット配列は③(f)として読む）・_elSigDetailRenameSig=セクション内改名の記録追従・候補はcustom.sigDetails2[タグ]={b,k,f}（migrateDataで旧sigDetailsから複製シード・旧キーは旧端末互換で凍結）・_elTagDispは「底:X・起:Y」接頭辞表記・推奨基本αの自動入力は詳細別→シグナル別→銘柄全体の段階フォールバック（_refSigAlpha/_pickWin/_autoBaseA・★表示・推奨追加αも同カスケード_refAddAlphaSrc）。2026-07-07d 追加α根拠の詳細（_elAddReasonDetailList/signal.addReasonDetail）は**2026-07-09完全廃止**＝フォーム/ヘルパー/保存/改名追従削除＋migrateData._migDropAddReasonDetailで既存データ一掃（sw v84・下記app-05項）**。新ヘルパー_elSigDetailList・_elSigDetailOfは先頭値互換・_elTagDispは「タグ（詳細・詳細）」でjoin。フォーム=チップは複数トグル（membership add/remove・見出し「（任意・複数可）」）・保存は非空配列のみ・改名/削除/ドラッグ/_refSigAlpha（選択詳細ごとに参考α行）も配列対応。記録帳詳細サブタブ（app-06）=_detOf→_detHas(membership)/_detEmptyでフィルタしCount重複可（1記録が複数詳細バケットに算入・全体=実件数）・詳細ラベルにツールチップ注記。**追補（2026-07-06e）追加α根拠の選択肢＝ドラッグ並び替え＋prompt全廃・詳細候補に✎改名追加**＝①根拠チップ（EntryRecordForm・fAddAlphaUsed○時の「根拠」欄）をラッパーspan（data-rsn）にPointer Eventsドラッグ＝custom.addAlphaReasonsの配列順を保存（未設定時は既定_DEF_ADD_REASONSを実体化）・fRsnOrder/_rsnDragRef/_rsnMovedRef。②根拠の「＋追加」「✎改名」のwindow.promptを廃止→インライン入力行（fRsnInput={val}/{old,val}・_rsnValRef・_fiFlushAll確定・改名は既存_renameR＝過去記録一括追従のまま）。③シグナル詳細の編集モードを2タップ削除→根拠と同型の✎/×ミニボタンに統一（fDetDelPend廃止）＝✎改名はfDetAdd={tag,val,old}で入力行を改名モード化し、マスター＋過去記録のsignal.sigDetail[タグ]を一括変更（同名既存はno-op）・×は即削除。ドラッグハンドラはチップbutton→ラッパーspanへ移動。**残存window.prompt=app-03（外国市場の指標/銘柄追加・改名、銘柄タブ改名）とapp-07（銘柄情報タブ名）＝未対応（iPad standaloneでは同様に無反応のはず）**。**追補（2026-07-06d）詳細の＋追加/削除をネイティブダイアログ廃止**＝iPadホーム画面起動(standalone)でwindow.prompt/confirmが無反応（即null）＝「＋追加を押しても反応しない」の原因。＋追加→インライン入力欄（fDetAdd={tag,val}・FastInput type:text・値の正本は_detAddValRef・「追加」ボタンで_fiFlushAll→確定・開いている間は「✕閉じる」）／編集モードの削除confirm→2タップ方式（fDetDelPend・1回目=赤「もう一度タップで削除」表示・2回目で削除・編集切替/＋追加で解除）。pointercancel時の_detMovedRef戻し忘れも修正（ドラッグ中断後の初回タップが食われる穴）。**追補（2026-07-06c）スルーの根拠メモ**＝実エントリー欄でスルー選択時のみ、注意書きの直下に「スルーの根拠メモ」欄（反省・メモ欄と同システム=FastInput multiline/autoResize/rows2/minHeight56）。保存=signal.thruMemo（スルー時のみ・空はnull）。EntryLogCardに灰色左ライン付き「スルー根拠」表示（rationaleの上）・SearchView(app-04)のキーワード検索対象にもthruMemo追加。**追補（2026-07-06b）詳細チップのドラッグ並び替え**＝Pointer Events（onPointerDown/Move/Up/Cancel・touchAction:none=iPadタッチ対応・iOS13+/旧端末はタップのみに自然縮退）。移動量7px未満=タップ（選択/削除・従来どおり）/超えたらドラッグ開始＝fDetOrder={tag,list}で並びプレビュー（正本はrefの_detDragRef.list）→elementFromPoint+closest("[data-dettag]")で重なったチップ位置へsplice挿入→pointerupでcustom.sigDetails[tag]へ保存（並びはフォームと記録帳「詳細」バー両方に反映）。ドラッグ直後のclickは_detMovedRefで1回抑止・孤児チップ（マスター外の過去詳細）はドラッグ不可/ドロップ先にもならない・候補2つ以上で「チップをドラッグで並び替え」ヒント表示。

**【要審議 2026-07-14c】** 実エントリー第4状態＝_elIsReview(s)（signal.review===true）。要審議=無エントリー扱い（entered:false・realizedPnl等はentered条件でnull＝実現損益なし）＝合計損益に不算入だが、スルー（_elInclTotalで分析からも除外）と違い**_elInclTotalは通過する**ので分析母数（α推奨_elBaseAlphaEval/OS/reach/損切り率/件数/シグナル別）には算入。合計（仮想最終損益含む）からの除外は**_elTotAccum**（先頭で`if(_elIsReview(s))return`）と**_elCumPnlSectionV2**（累積・recsからreview除外）の2箇所＝見送りは仮想損益として合計に入るが要審議は入らない点が機能的差分。保存=signal.review（true/null）/signal.reviewMemo（要審議根拠メモ・スルーのthruMemoと同型・handleSaveで保存）。EntryRecordForm=実エントリー4択（あり/見送り/スルー/**要審議**）＝要審議ボタン（選択時#DB2777）/選択チップ/根拠メモ欄をピンク（#FCE7F3/#9D174D/#FBCFE8）・fReview/fReviewMemo state。表示適用先=EntryLogCard（状態チップ「要審議」ピンク・memo「審議根拠」ピンク左ライン）・コンパクト実エントリー列「審」ピンク（app-02×2/app-04/app-06のスルー「ス」の右）・SearchView(app-04)検索対象にreviewMemo追加。migrateData不要（review無記録は_elIsReview=falseで従来どおり・後方互換）。sw v147。

**【日数列に「その期間全体の営業日数」を併記 2026-08-12e】app-06.js `_elBizDaysCell`（トップレベル・`_elBizSpanDays` の直前）**
- 上段＝**今日までに**市場が開いた営業日数（従来値）。⚠️**1日平均・1日換算グレードの分母はこちらのまま**＝進行中の月を月末基準で割ると平均が過小に出るので触らない。下段＝その期間**全体**の営業日数（未来ぶん含む）。
- ⚠️2段になるのは `full > done` のとき＝**進行中の期間だけ**。終わった期間は同じ数字が2つ並ぶだけなので1段のまま。
- 実装は各表の `_bizDaysIn` に `full` 引数を足しただけ（`d > _today2` の頭打ちを外す）。**全体損益（期間別）(`_ovPnlTbl`・行と合計行の両方)** と **月間・週間タブ** の日数列で `_elBizDaysCell` を共用＝2か所で見た目と規約がずれない。
- **日別(`gg === "day"`)は日数列そのものを出さない 2026-08-12g**（ユーザー指摘「日別では日数欄は不要では？」＝全行が必ず「1日」で情報が無い）。ヘッダ・各行・合計行の3か所を `null` にして列ごと落とす。⚠️**ドリルダウン展開行の `colSpan` も 10→9 に連動させること**（`gg === "day" ? 9 : 10`）。合計の営業日数（＝合計行の「1日平均」の分母）は列を消すと見えなくなるので、**合計セルの下に小さく残す**。月別/週別は10列のまま不変。
- この数字が正しいには未来の祝日が分かっている必要がある → 同日の `_snJpMarketHolidays`（下）とセットの機能。

**【合計行に「月換算」を併記 2026-08-31】app-06.js `_ovPnlTbl` 内（`avgCntLine` の直後に `_MO_BIZ` / `_moSty` / `_moTip` / `_moAmtLine` / `_moCntLine`）**
- ユーザー要望「合計のところに月当たり換算も表示して」。**1か月＝20営業日の固定換算**（ユーザー選択）＝`合計 ÷ 営業日数 × 20`。実カレンダーの月営業日数で割る案は、含まれる月の長短・祝日の多寡で値が揺れて「このペースなら月いくら」の目安として読めなくなるので採らなかった（月間・週間タブの「5営業日換算/週＝1日平均×5」と同じ発想）。
- 出す列＝**「1日平均」がある5列すべて**（件数 / 到達 / 想定損益 / 同値除外損益 / 実現損益）。基準はその欄の1日平均と同じ値＝到達はE成立件数、同値除外損益は除外後の額、実現損益は**上段の実額ではなく下段の100株換算**（tooltipに明記）。
- ⚠️**合計行だけ**に出す。各セル（`cntCell`/`reachCell`/`pnlCell`/`friskCell`/`realCell`）の**末尾に `mo` 引数を足して opt-in** にしてあるので、`_lvlRows` の期間行は引数を渡さず従来どおり。月別行に「月換算」が並ぶとその月の実績と紛らわしいため。
- ⚠️**グレードバッジは付けない**＝凡例「※グレードはすべて1日換算」のとおり判定は1日平均のまま。
- ⚠️**丸めた1日平均×20ではなく生の比から出す**＝147件/44日×20は67件（表示上の3.3×20=66とは1件ずれる）。tooltipに式（`合計 ÷ 営業日数◯日 × 20営業日`）を書いてあるのはこの説明のため。
- ⚠️**分母 `_ovTotDays` は粒度トグルで変わる**（日別＝記録のある日だけ / 週別・月別＝その週・月まるごとの営業日）。検証時の実測で同じ35件が 日別28日・週別43日・月別42日。**合計額はどの粒度でも同じだが1日平均と月換算はトグルで動く**＝これは従来の1日平均から引き継いだ挙動。粒度非依存の分母を月換算だけに用意すると、同じ欄で1日平均と月換算が別の日数で割られて並ぶので採らなかった。
- ⚠️1日平均の行は日別トグルで消える（`avgCntLine`/`reachAvg2` が `g==="day"` で null）が、**月換算は粒度に関わらず出す**＝件数欄が「35件／月換算25件」と並ぶ。割った日数は合計セルの下（2026-08-12g で残した `_ovTotDays`）に出ているので式は追える。
- 見出し（`_secH("💰 全体損益（期間別）", …)`）の説明文にも1文追記。sw v458。

**【日本の祝日＝休場日を計算で自動化 2026-08-12f】app-01.js（`_buildHolidayDateSet` の直前に追加）**
- `_SN_JPH_CACHE` / `_snJpMarketHolidays(year)` / `_snJpHolidayName(ds)` / `_snAddAutoHolidayEvents(m, data)`。
- **外部APIは使わない**＝このアプリは file:// でも動く前提（オフライン・CSP/CORS）。祝日法のルールをそのまま実装して計算する。過去も未来も同じ精度で出るので「来月の営業日数」も手入力を待たずに正しく数えられる。
- 実装は固定日＋ハッピーマンデー（成人1月第2月/海7月第3月/敬老9月第3月/スポーツ10月第2月）＋春分秋分の近似式＋**国民の休日**（祝日に挟まれた平日・振替休日より先に判定）＋**振替休日**（日曜の祝日→次の非祝日）＋東証の年末年始休場（1/2・1/3・12/31）。
- ⚠️**2022年未満は空を返す**＝それ以前はルールが違う（体育の日→スポーツの日2020・五輪移動2020/2021・山の日新設2016・天皇誕生日移動2019）。黙って間違えないための意図的なガード。春分秋分の近似式は概ね1980〜2099年で有効。
- **`_buildHolidayDateSet` が計算結果を先に入れてから手入力イベントを重ねる（和集合）**＝手入力が消えることはない。年の範囲＝記録のある年 ∪ (今年-1…今年+2)。これで全画面の営業日数・頻度・1日平均が自動で正しくなる。
- **表示の配線は2系統。両方に入れること 2026-08-12h**（2026-08-12fではカレンダーのマス目にしか出しておらず、日ページの予定欄に出ていなかった＝ユーザー指摘）:
  1. **カレンダーのマス目** … app-05 `Calendar` の `eventsByDate` で `_snAddAutoHolidayEvents(m, data)`（年をまとめて流し込む版）。
  2. **日ページの「📅 今日の予定」＋「今週の予定」** … app-03 `EventsTab` が `getDayEvents(dd, date, data)` と呼ぶ。**`getDayEvents` は第2引数 date を渡したときだけ合成を足す**＝date無しの従来呼び出し（保存・編集系）は合成を掴まない。共通判定は `_snHolidayCatIds` / `_snHasManualHoliday` / `_snAutoHolidayEvent` に切り出してある。
- ⚠️**合成イベントは編集・削除できないようにすること**（`EventsTab` の `openEdit` 冒頭で `ev._auto` を return）。`data.trades` に実体が無いので、編集して保存すると `__jph_…` というidの偽イベントが記録に混入し、翌年から自動ぶんと二重になる。行の見た目も `cursor:default`＋淡色にして押せないことを示す。内容を変えたい場合は同じ日に手入力の祝日イベントを作れば自動ぶんは出なくなる。
- **カレンダー表示**（app-05 `Calendar` の `eventsByDate`）は `_snAddAutoHolidayEvents` で**表示用の合成イベント**を足すだけ。⚠️**`data.trades` には一切書き込まない**（記録を太らせない／Firebase同期に乗せない／年が変わっても勝手に正しくなる／ルール修正が過去にも一斉に効く）。合成は `id` が `"__jph_"` 始まり・`_auto:true`・`categoryId:"evcat_holiday"`・タイトルは `🎌 <名前>`。**手入力の祝日/休場イベントがある日は自動ぶんを出さない**（重複回避・ユーザーの記録を優先）。カレンダーのイベント札はクリック不可（セル全体が日付リンク）なので編集経路から触られない。
- 検算（2026年）: 成人1/12・春分3/20・憲法記念日5/3が日曜→振替休日**5/6**（5/4みどり・5/5こどもを飛ばす）・海の日7/20・山の日8/11・敬老9/21＋**国民の休日9/22**＋秋分9/23・スポーツ10/12。営業日数は 8月=**20日**／7月=22日／9月=19日。

**【記録フォームのα詳細データ表に「6/29以降のみ」トグル 2026-08-12c】app-05.js `EntryRecordForm`**
- 場所＝α値見出しの「📊 詳細表」ポップアップ（`_alTblModal`）。従来は母数が **前日まで全期間 固定**（`_alTblRecs = _elStockRecsBefore(data, fStock, fDate)`）で、記録帳側にある「6/29以降」プリセット（`_elPSelSince`）に相当する絞り込みが無かった。
- state=`_alTblSince`(bool)。フィルタは `_alSinceCut`＝**境界の正本は app-06 の `_elIsOldRule`(`_EL_RULE_SINCE`=2026-06-29)** を呼ぶだけ（日付比較を再実装しない）。ラベルの「6/29」も `_EL_RULE_SINCE` から生成（`_alSinceMD`）＝境界を動かしても文言が取り残されない。
- 株価帯別プール・銘柄別プールの**両方**に効く。頻度列の分母(`_alBandSpan`=`_pbBandBizDays`)も絞った後のプールで数える＝頻度がずれない。
- ⚠️**既定は false（全期間）から変えないこと。** この表の★推奨は `_elBaseAlphaA.pick` で母数から計算し直すので、母数を絞るとフォームに自動入力される基本α（`_defBaseA`＝`_refBaseAlpha.all`＝前日まで全期間）と★が食い違う。「詳細表と同一母数・同一関数なので★が完全一致」というユーザー指示を既定では守り、絞るのは閲覧操作のときだけ。絞っている間は赤字で「★はこの母数で再計算＝自動入力のαとは一致しない」と出す。開くたび false に戻す（`_tblBtn` の onClick）。
- ⚠️`_alBandOk`（帯プールが使えるか＝銘柄別への自動フォールバック判定）は**絞る前**の帯プールで決める。絞って0件になっただけで銘柄別へ飛ばすと、押した覚えがないのに母数が変わって見える。

**【月ごとの基礎取引株数＋見送りの理由 2026-08-12】app-05.js に追加（定義はいずれも `_profitGradeFromPnlReal` の直後）**
- `_SN_BASE_SHARES_DEF`(=1000) / `_snBaseShares(data, ym)` / `_snShareMul(data, date)` … 月ごとの基礎取引株数。保存は **`custom.baseShares = {"2026-08":600,…}`**（全端末同期）。**未設定の月は1000株**＝従来の `_profitGradeFromPnlReal`（通常スケールの10倍・S=25001円〜）と数字が完全に一致するので、入れるまで見え方は変わらない。`_snShareMul` は「その月の株数÷100」＝**記録1件ごとに引く**こと（週が月をまたいでも各記録が自分の月の株数で換算される。週合計を後から1つの株数で割ると月境界で狂う）。
- `_profitGradeFromPnlScaled(pnl, cnt, shares)` … しきい値を「株数÷100」倍したグレード。⚠️境界は**2500×倍率+1**（「キリのいい額は下のグレードに入る」2026-08-05gの規約を株数倍したもの）＝600株なら S は **15001円〜**（2501×6=15006 ではない）。shares=100 で `_profitGradeFromPnl`・shares=1000 で `_profitGradeFromPnlReal` と全境界一致することをブラウザで検算済み。**使うのは app-06 の月間・週間タブだけ**＝アプリ全体の `_profitGradeFromPnlReal` は無改修なので他画面の見え方は不変。
- `_snIsSkipRec(s, item)` … 「見送り」記録か＝実エントリー4択で あり/スルー/要審議 のどれでもない既定状態。⚠️**×見送り(`_epIsXSkip`＝足の×宣言)とは別物**。⚠️**EP未達の記録も他の状態を選んでいなければここに入る**（フォームの既定が見送りのため）。
- `_EL_SKIP_MISS` / `_snSkipMissWant(s)` / `_snSkipReasonsWith(list, want)` … 見送り理由の**予約タグ「未達」**（2026-08-24c）。α（EP）に到達しなかったという**事実**なので選択肢マスターには入れず、未達の見送り記録に自動で付き・未達でなくなれば自動で外れる（手では外せない）。`_snSkipReasonsWith` が保存する配列の**単一源**で、フォームの保存と移行 `_migSkipMissTag`（app-01）の両方が使う。詳細は変更ログ 2026-08-24c。
- `_DEF_SKIP_REASONS` / `_snSkipHasReason(s)` … 見送り理由の選択肢の既定配列と、「理由あり」判定の単一源（2026-08-18・`_snIsSkipRec` の直後に定義）。詳細は次項。
- **見送りの理由**（2026-08-18 に**2段構成**化）… ①**選択肢 `signal.skipReasons[]`（複数選択可）**＋②**詳細 `signal.skipMemo`（文章）**。表示は `EntryLogCard` の審議根拠の下（①はバッジ・②は本文）。検索対象は両方（app-04 L1273/L1411）。
  - **選択肢マスターは `data.custom.skipReasons`**（既定＝`_DEF_SKIP_REASONS = ["見逃し","エントリー迷い","市場見れず"]`）。追加/改名/削除/ドラッグ並べ替えが**フォーム内で**でき、応用αの根拠選択肢（`custom.specialReasons`）と同方式。state=`fSkipReasons`（選択値）/`fSkipRsnMgr`（✎編集モード）/`fSkipRsnOrder`（ドラッグ中の並びプレビュー）/`fSkipRsnInput`（インライン追加・改名）＋ref `_skipRsnDragRef`/`_skipRsnMovedRef`/`_skipRsnValRef`。
  - ⚠️**チップの `data-skiprsn` は応用α根拠の `data-rsn` と別名にしてある**。同じ画面に両方出るので、同名にすると `closest("[data-...]")` で掴んだチップが混線する。
  - ⚠️**改名は過去記録の `skipReasons` も一括追従**（`_renameSkipR`・既存名への改名は統合＝dedupe）。削除はマスターから消すだけで**過去記録に付いた名前は残る**。残った名前は編集時に「〇〇（一覧外）」の点線チップで選択済みのまま出す＝別項目を直すだけで理由が消える事故を防ぐ。
  - **「理由あり」の判定は `_snSkipHasReason(s)`（app-05・単一源）＝選択肢と詳細のどちらかがあればtrue**。⚠️`skipMemo` だけを見てはいけない（既定運用は「選択肢をタップするだけ」なので、分類済みの記録が軒並み「未記入」に数えられる）。呼び出し元は `EntryLogCard` の赤字「見送り理由 未記入」と app-06 の「理由なし」件数(`skipNoMemo`)。
  - **必須の対象は①選択肢だけ**（②詳細は常に任意）。2026-08-18のユーザー決定。選択肢に無い理由のときは「＋追加」でその場に足せる（追加したものは自動で選択される）。
  - **必須判定は `_skipMemoReq = !isEdit && !_indDataOnlyCand && _fEpIdxLive >= 0 && !_fXSkipLive`（単一源）**（`!_fXSkipLive`＝×宣言後の到達を外す条件は 2026-08-24 追加）。バリデーション(`handleSave` の `_vm`)とUI（必須バッジ・案内文）の両方がこれを見る＝片方だけ直して食い違うのを防ぐ。**定義は `_fEpIdxLive`（EP位置のライブ導出）の直後**＝EP位置を見るので `_indDataOnlyCand` の場所には置けない。任意のときの理由ラベルは `_skipOptReason`（"選定外"/"未達"/null）。
  - **新規限定(`!isEdit`)** … 既存の見送り記録は全部が理由なしなので、編集でも必須にすると「昔の記録を開いて別項目を直す→保存できない」になる。
  - **選定外を除外(`!_indDataOnlyCand`) 2026-08-12b**（ユーザー要望「日替わり銘柄のうち選定外のものは入力不要に」）… 選定外＝`custom.rotatingStocks` の銘柄で、その日の「本日の取引銘柄」(`dailyStock[日]`・判定は `_dailyStockHas`)に選ばれていないもの。そもそも張り付いて見ていた日ではないので「選定外」としか書きようがない。**合計算入OFF既定(`_indDataOnlyCand`)と同じ判定を使い回している**＝候補の扱いがフォーム内で1本になる。
  - **未達を除外(`_fEpIdxLive >= 0`) 2026-08-12d**（ユーザー指定「未達の場合は必須ではない」）… 未達＝α（EP）に届かず入りようが無かった記録＝「入れたのに入らなかった」判断ではない。判定は保存済み記録側の `_epReachedAt` と同義（v2は `epIdx >= 0`）。**×見送り（EPには到達したがEPより手前の足で×宣言）は未達ではない＝必須のまま**（自分で降りると決めた記録なので理由が要る）。
  - UIは必須バッジの代わりに灰色「任意（選定外）」「任意（未達）」＋案内文を差し替え。**`EntryLogCard` の赤字「見送り理由 未記入」も `_epReachedAt(s, _alpElc)` で未達を除外**＝未達は毎日出るので、除外しないと「埋めるべき記録」の目印として機能しなくなる（理由が書いてあれば未達でも表示する）。月間・週間タブの「理由なし」件数も未達を除く見送りの中だけで数えている（2026-08-12のC対応と同じ母数）。

## app-06.js (元 L27461-31104)
_EL_OSC_BANDS（OS連鎖分析用OS帯=下落/0〜4/5〜9/10〜14/15〜19/20円〜・OS2以降の基準線割れマイナス対応）, _elOscBandIdx, _elOscHighs（signalのOS1〜5高値を_epLegsのrole→[0..4]位置にマップ・OS4=H1/OS5=H2・未入力null）, _elOscAgg（指定OS足legIdxを帯別集計＝次OS中央値(nextVals配列→_elMedian・2026-06-14b平均から変更)/遷移行列matrix/成績(E成立率/勝率/EP損益/H1/損切り率・採用α基準・E成立分のみ)・**2026-06-15 第4引数granで帯/1円刻み(_elOscBucket)両対応・rows/colsは出現バケットキー昇順**）, _elOscChip（OS帯チップ）, **_elGranToggle（帯⇄1円刻みの粒度切替トグル 2026-06-15）, _elOscBucket（OS高値→粒度別バケットキー: band=帯index/each=整数値・負値=下落含む）, _elOscBucketLabel/_elOscBucketColor/_elOscChipG（粒度別のラベル/色/チップ・each時は値が属する帯色を継承）**, _elOsChainSection（**OS連鎖分析 2026-06-14**: OS1→OS2→OS3…の数値帯ごとの次OS分布を「遷移ヒートマップ＋ドリルダウン(行orヒートマップ行タップでpath絞り込み)＋成績テーブル＋自動読み取り」で表示。OS2以降はマイナス(下落)帯あり。シグナル絞り込みセレクタ内蔵・props recs/data/aiOf?/dense?。記録帳「OS連鎖」タブとDayView本日のデータ分析で共用・state=path[バケットキー]/sigFil/**gran（帯⇄1円刻み・切替でpathリセット・ヒートマップ/成績/絞り込み/見出し/読み取り全て粒度連動）2026-06-15**。aiOf省略時_elAlphaInfo）, _elOsLegsSectionV2（**各足OS値プロファイル 2026-06-14b**=OS1〜OS5(固定足位置・OS4=H1足/OS5=H2足)各足の高値(水準線比)の中央値/平均/下落率(高値<0=基準線割れ)/6帯分布(_EL_OSC_BANDS下落帯込み)。OS1専用の_elOsSectionV2を全足に拡張＝「OS2以降を同じ中央値目線で」。_elOscHighsで足高値取得・OS連鎖タブ上部に設置。**2026-06-15 コンポーネント化(props recs・useState)＋帯⇄1円刻みトグル＝分布列を6帯バー(_bar6)/1円刻みヒストグラム(_bar1=整数値ごとの件数棒・帯色)で切替**。**前足比 伸長率列を追加 2026-06-15c**＝記録ごとに「この足の高値＞前の足の高値」だった割合(伸長率%)＋下段に上回った時/下回った時の平均差(円)。母数=両足とも高値入力ありの記録。OS1→OS2・OS2→OS3のオーバーシュート伸長のみ算出(OS4/OS5=EP後足は符号系が異なり「最適ホールド本数」が担当→「—」)。読み取りに「OS2がOS1を上回ったのは◯%」を追加＝ユーザー質問「OS2がOS1より大きい割合はどの程度か」への回答）, **【OS値1円刻み化 2026-06-25】5円帯(_EL_OS_BANDS_V2/_EL_OSC_BANDS)を廃止し全OS分析を1円刻みへ。新バケット=下落(<0・連鎖のみ)/0〜4=帯/5〜24=1円/25〜=帯。色は赤系単色グラデ(_EL_OS_GLO#F4A6A6→_EL_OS_GHI#6E1414・_elOsShade(v)・高いほど濃い／下落のみグレー)。中核ヘルパー=_EL_OS_TOP(25)/_elOsLerpHex/_elOsShade/_elOsBucketKey(v,includeNeg)/_elOsBucketOrd/_elOsBucketLabel/_elOsBucketColor/_elOsBucketExpandable/_elOsCountMap(vals→{vc:整数件数,neg,tot})/_elOsBucketCounts/_elOsBucketChip/_elOsGradLegend。分布表示は円グラフ(_elOsPieV2=死蔵)→棒ヒストグラム_elOsHistV2(props{vals,includeNeg,w,barH,**markVal**}・各棒に件数・hoverで件数+%・25〜は棒/ボタンで1円内訳に展開・useState exp。**markVal=現在の推奨基本α(円)で該当OS値帯を青字+▲+青枠 2026-06-28**)、**_elFloatReasonSectionV2(recs,aiOf,data,secH)＝底抜け前足浮き(数値根拠)の追加α分析。α値タブ_elAddAlphaSectionV2から移設しシグナル別_groupPanelで描画 2026-06-28**。_elOsStatsV2は.dist[5]廃止→.vals/.bcounts/.bmode(最頻バケット)を返す。_elOsPctlV2は.bandMode→.bucketMode。_elOsDistBarV2(vals,w,h,incNeg)=1円バケットのグラデ積み上げ。_elOsBandLegendV2=_elOsGradLegend。_elOsBandPerfV2=トグル廃止し完全1円刻み+「25円〜を展開」ボタン。OS連鎖(_elOscBucket/Label/Color/Chip/ChipG・_elOscAgg・_elOsChainSection)と各足(_elOsLegsSectionV2)と未達最高値分布(_elMissSectionV2①)も粒度トグル廃止し1円刻み固定(数値キー: 下落=-1/0〜4=0/5〜24=整数/25〜=25)。EntryLogCardのOS帯バッジ・groupPanel最頻もバケット化。app-04のDayView比較データ分布バーは_elOsStatsV2(...).vals渡しに変更。旧の_EL_OS_BANDS_V2/_elOsBandIdxV2/_EL_OSC_BANDS/_elOscBandIdx/_elGranToggle/_elOsPieV2/legsの_bar6/_bar1は死蔵(参照なし・要掃除)。[[project_scalping_analysis_design]]**, _EL_OS_BANDS_V2（旧OS値帯定義・現在は死蔵 0〜4/5〜9/10〜14/15〜19/20円〜・予想OS度A〜Eの配色）, _elOsBandIdxV2, _elOsStatsV2（OS値統計: 平均/中央値/最頻/最小最大/帯別分布dist[5]）, _elOsPctlV2（OS値分位p25/p50/p75・歪みskewRight(平均-中央値>15%)・到達率別αa50/a70/a80/a90(=(1-p)分位を整数円)・帯最頻bandMode 2026-06-14）, _elOsSectionV2（**OS総合分析 2026-06-14**=中央値主軸の統計ライン＋右偏バッジ（成立率→α分位表(α目安50/70/80/90%)は2026-06-28に新関数_elOsAlphaPctlTableV2でα値タブへ移設）＋OS値帯別成績(E成立率/勝率/EP/H1/損切り率・**帯別表は子コンポ_elOsBandPerfV2に分離＝帯⇄1円刻みトグルで行を5帯/OS1値1円刻みに切替・集計ロジックは本体のbands集計と共通ルールで値一致 2026-06-15**)。集計タブに常設・OS質問の結論「重視は平均でなく中央値=α到達確率と直結」を反映）, ****_HScrollBox（記録帳の横長テーブル用ラッパー 2026-06-26）**＝内容が枠からはみ出す時だけ「タップして初めて横スクロール」(普段は固定でページの縦スクロールを妨げない・右端フェード＋「👆タップで横スクロール →」ピルで明示・タップで枠がオレンジに光り横スクロール可・外タップで解除)。はみ出さない表は素通り(innerのscrollW−clientW>4で判定・useEffectで計測)。app-06の全テーブルラッパー(overflowX:auto)21箇所を_HScrollBox化＝_elv2Table/_recTable/_ovPnlTbl/期間タブ表/週間サマリー/各分析表(時間帯/曜日/シグナル別/ヒートマップ等)。display:flexのナビ帯(銘柄フィルタ/タブ/サブナビ3本)は横スクロール自由のまま対象外。props.styleは外枠(余白)へ。, **_elWeeklyTargetSummaryV2＋定数_EL_DAY_TARGET_YEN=2500（週間サマリー 2026-06-26）**＝記録帳・期間タブ(view==="period")のIIFE結果の前にReact.Fragmentで連結＝全銘柄合算/各銘柄タブの両方に表示。日別損益を_elTotAccum(EP=plan/H1=holdPlanCap/H2=hold2・（）外＝○のみ・採用α基準・既に100株換算)で出し週(月〜金_elBucketKey/ラベル_elBucketLabel)に集約→実現損益(100株換算=損益÷株数×100・E成立分)/EP/H1/H2の4基準で「1取引日あたり平均損益(＝Σ損益÷取引日)＋5営業日換算/週(=×5)／達成率(達成日÷取引日)＋5日換算の達成日数/週(=達成率×5)」＋週別内訳表(各週の実額)。**2026-06-26b: 当初は週合計の単純平均だったが、休場で短い週があると下振れるバイアスのため日ベース(1取引日あたり/達成率)へ変更・週イメージは×5営業日換算で目安表示**。v2recs(上の期間フィルタ・銘柄・追加αに連動)を渡す。目標2500円は既存_elIdealAlphaV2 tgtAと一致。, _elPeriodStatsV2（recs({stock,signal,date})→記録系フル指標集計{n/osMed/osMean/reach/cnt/ok/ng/planAvg/planSum/h1Avg/h1Sum/h2Avg/h2Sum/h2Cnt/realAvg/realSum/realCnt/stop}・採用α基準・E成立分のEP/H1/H2/損切り＋実現損益(realizedPnl)の合計/平均/件数・cnt=osVal入力件数 2026-06-15→21に実現損益と各合計sumを追加→2026-06-21にH2損益(h2Avg/h2Sum/h2Cnt・_elHold2TotParts.main・後方互換の追加のみ)を追加）, _elDayStockBenchV2（日別ページ「📊比較データ」=指定銘柄の本日/今週(月〜金)/今月/全期間をdata.chartsから集め指標比較。指標=件数/OS値中央/推奨基本α(_elBaseAlphaPick)/E到達率/損切り率/E後勝率/EP損益/H1損益/H2損益/実現損益(損益は平均＋計を併記する内部pnlMT)。本日列を全期間比で↑↓色付け(↑赤=良い方向/↓緑=悪い方向・推奨基本αは▲▼で高低のみ・件数は無印・EPS閾値で≈は無印)＋💡読み取り(OS/推奨基本α/損切り率)。aiOf=_elAlphaInfo・recsAll空ならnull（2026-06-21=その日に取引記録が無くても過去データがあれば表示・本日列は「—」＝recsDay空でも非null・P.dayはnull可で全P.day参照をnull安全化）。DayView銘柄別記録タブ(活性銘柄)＋取引タブ本日の損益データ表末尾(銘柄別=_pbStks)に設置 2026-06-15→2026-06-21刷新(見出し「本日vs全期間」→「比較データ」・今月列追加・推奨基本α/実現損益追加・損益は平均＋合計併記)→2026-06-21「α比較・深掘り」化＝表にH2損益行＋常時表示の深掘り部(理想αEP/H1/H2=_elIdealAlphaV2・到達率別αa70/a80=_elOsPctlV2・推奨基本αの期間推移=_elBaseAlphaTrendV2を埋込)。取引本日(app-04:5230 _benchEl)＋DayView銘柄別(app-04:3986)に設置）**, _elStopOvershootSectionV2（**損切りの上振れ・損切り値シミュ 2026-06-18**＝実現結果が損切りのv2記録について、損切りライン(α＋cutLine)から最高値(_elHoldMaxHigh.all)がさらに何円上か=超過幅を1円ブロック(0/1/2/3/4/5+)で集計し、損切り損失(_epHoldLadder(cut).finalPnl)・保有なら(_epHoldLadder(BIG).finalPnl)・ベスト手仕舞い(.maxPnl)・改善額を併記＋個別一覧(超過幅小さい順=損切り早すぎ疑い順・日付/銘柄/シグナル/α/損切値/超過/各損益)＋読み取り(超過1円以下で保有利益化した割合・全保有時の利益化率・15〜20円で回避できた件数)。深掘りタブ先頭。実app-05関数でユニットテスト15/15）, _elHoldDepthSectionV2（**最適ホールド本数 2026-06-14**=_epHoldLadderを深さ別(EP/+1本H1/+2本H2…)に転置集計し平均損益/合計/ライン接触率(累積)/EP比改善率・★平均最大本数。深掘りタブ）, _elExpCalibSectionV2（**(A)は2026-06-21にα到達予想(reachPred◎○△×)→実OS1の的中に作り替え＝実カテゴリは_rpActual(OS1,baseAlphaVal)で ◎=基本α+_EL_REACH_GAP(5円)超/○=基本α前後/△=基本α未満/×=OS無し に分類し予想と一致率・予想超え/未満。旧difficulty版は廃止。** **期待度キャリブレーション 2026-06-14**=(A)予想OS度A〜E vs 実OS1帯の的中率・予想超え/未満 (B)H期待holdExp/hold2Exp ○△× vs 実H1/H2損益(_elDynHold/_elDynHold2)の的中。予想は当たりか過信か。深掘りタブ）, _elExecGapSectionV2（**計画EP vs 実エントリー乖離 2026-06-14**=実エントリー記録の計画EP高値 vs 実Entry-OS(entryOsVal)・tradeAlpha vs alphaValの規律遵守率・実Exit-OS。死蔵フィールド活用。深掘りタブ）, _elMemoPerfSectionV2（**メモ×成績 2026-06-14**=memo有無別(rationale/reflection/holdMemo/hold2Memo)の勝率/EP/H1/損切り/実現勝率＋負け記録の頻出キーワード_EL_MEMO_KW(簡易substring)。深掘りタブ）, _elStreakDDSectionV2（**連勝連敗・最大DD 2026-06-14**=実現損益の現ストリーク/最大連勝連敗＋実現/EP損益の最大ドローダウン(_ddOf)。集計タブ）, _elDowSectionV2（**曜日別成績 2026-06-14b**=月〜金(+土日)別の件数/OS中央値/E成立率/勝率/損切り率/平均EP・H1損益＋読み取り。時間帯別(_elTimeOfDaySectionV2)の曜日版・getDay()で分類。集計タブ＋groupPanel）, **_elMissSectionV2（未達記録の分析 2026-06-22）**＝記録帳のタブは現在「📊集計/📆期間」の2つ＋**銘柄を選んだ時のみ「❌未達」サブタブ(view==='miss'・全銘柄合算では非表示・タブ配列にconcat・badge=_missCnt・全銘柄ピルonClickでviewリセット)**。αに3本以内(OS1〜OS3)で届かずエントリーできなかった記録(_epResolve(s,α).judge==="miss"・×見送り除く)を分析: ①OS1〜3最高値(_elOscHighs[0..2]の非nullmax)の帯別分布(_EL_OSC_BANDS)＋一覧(惜しい順=α不足額の小さい順) ②α不足額(α−最高値)の分布(1円ブロック) ③α下げシミュ(Δ=1〜5円下げた時に未達のうち何件がmaxHigh≥α−Δで救えたか=short≤Δの累積) ④シグナル別未達率(タグ抽出は_sigGroupsと同ロジック・色は_elStopRateCell低い順)。recs=v2銘柄スコープ(v2recs)・aiOf=_elAlphaInfo・読み取り=_elInsightBoxV2(不足1/2円以下の割合・下落=基準線割れ件数・最未達シグナル)。実関数で機能テスト(miss判定/OS最高値/不足額/帯分類)pass＋new Functionパース2回OK。[[project_scalping_analysis_design]], **_elStopTabSectionV2（損切りの分析 2026-06-22）**＝記録帳の銘柄別タブ「🛑損切り」(view==='stop'・α値タブの右・全銘柄合算では非表示)。E成立(judge"ok")記録の損切りを分析: ①サマリー(損切り回数/率/損失合計/平均・_elStopStatsV2) ②損切り値別シミュ＝損切り値[5/8/10/12/15/20]を全記録に当てた損切り回数/率・EP/H1/H2損益(_elTotAccumのcut上書き)・★=H1損益最大の損切り値=意思決定表 ③損切りの上振れ・早すぎ検証(_elStopOvershootSectionV2を深掘りタブから移設) ④シグナル別損切り率(_isStop=_elIsStopFinal＝終値撤退方式・触れて且つ終値が損・損失=_epHoldLadder.finalPnl) ⑤理想損切り値(損切りした記録ごとに損切り値を最小いくつ広げれば回避できたか=cut+1〜40スイープでmin avoid cut・広げて保有なら損益=_epHoldLadder(avoid).finalPnl・増分[+1〜2/+3〜5/+6〜10/+11〜/回避不能]バケット別の実損失/保有なら/改善 2026-06-23) ⑥損切りvs×見送り比較(_epIsXSkipの×記録を_epAsTraded→_elDynPlannedで取引化しEP>0=機会損失/EP<0=損失回避・見送り正解率＝事前×判断の精度 2026-06-23)。recs=v2銘柄スコープ・aiOf=_elAlphaInfo・data。実関数で機能テスト(cut別stop判定/ladder finalPnl/miss除外)pass＋new Functionパース2回OK。深掘りタブからは損切りの上振れを削除(損切りタブへ移設)。集計タブ既定=今月に変更(2026-06-22)。, _elMedian（数値配列の中央値）, **_elMean（数値配列の平均・小数1位）, _elOsMMCell（OS系セル=中央値(主)＋平均(副)を1セル併記）, _elPnlMMCell（損益セル=平均＋合計。**損益は平均のみ＝中央値併記は取りやめ・平均の母数はE成立(エントリーできた)分のみ 2026-06-15b**）＝平均/中央値の片方しか出していなかった全分析表を両方併記に統一 2026-06-15（**2026-06-15b: 損益(EP/H1/H2/実損益/ホールド)は平均のみへ戻しOS値のみ中央/平均併記。さらに損益平均の母数を全表E成立分に統一＝時間帯別/曜日別/シグナル成功度が未達を0円で母数に含めていたのを除外修正。乖離(建玉ズレ/Exit-OS/α遵守ズレ)はOS水準系なので平均/中央併記を維持**）。グループ表の損益アグリゲータは sum/cnt に加え値配列(planArr/h1Arr/h2Arr等)を収集し _elPnlMMCell へ。OS列は既存osv/vals配列から両方算出。対象=_elOscAgg/_elOsChainSection(次OS・EP/H1)・_elEpPosSectionV2・_elTimeOfDaySectionV2・_elSignalSuccessTableV2・_elOsBandPerfV2・_elPeriodStatsV2(osMean/planMed/h1Med追加)→_elDayStockBenchV2・_elHoldDepthSectionV2・_elExpCalibSectionV2・_elExecGapSectionV2(ズレ/Exit-OS)・_elMemoPerfSectionV2・_elDowSectionV2＋app-04(本日/今週/銘柄別OS1)＋app-02(WeeklyPnlPanel)。見出しは「平均◯◯/◯◯中央値」→素の指標名(OS値/EP損益/H1損益)に統一しセル内ラベル中央/平均/計で識別（ラベルは略さず「中央」「平均」表記・_elDayStockBenchVは「本日 vs 全期間」見出し）。読み取り(insight)文は据え置き。休眠の_entryLogViewLegacy/EntryStatsSummary/_grpTableは対象外**, _elEwinCell（**E後の勝率セル 2026-06-14b**=エントリー(E成立)後にEP損益が利益だった割合＝ok/(ok+ng)・下に母数(E成立件数)・≥50%緑/未満橙・取引0は「—」。**全成績テーブルの「勝率」列はこれ**＝時間帯別/曜日別/EP位置別/OS帯別(_elOsSectionV2)/OS連鎖(_elOscAgg)/シグナル成功度/期間別合計表+期間KPI。共有なのでDayViewのEP位置別・OS連鎖カードにも反映。**左の列は「E成立率」→「E到達率」にリネーム(KPIカード含む・休眠_grpTableは除く)**。敗率・未達率は当初WLMで併記したがユーザー指摘で撤回(未達率=E到達率の裏返し・敗率不要・勝率はE後に限定)。miss集計(各mk・_ratesOf)はコードに残るが表示未使用）， **【2026-06-14b OS中央値統一】グループ比較表のOS列を平均→中央値に変更（OS値は右偏なので典型値は中央値・α到達確率と直結）。対象=_elDowSectionV2/_elTimeOfDaySectionV2/_elEpPosSectionV2(EP足高値)/_elExpCalibSectionV2(実OS)。各mk()のosSum/osCnt→osv配列に変更し_elMedian。損益(EP/H1)は期待値なので平均のまま（合計=平均×件数）。期間/月別/週別表は元から平均+中央値併記・休眠legacyは平均のまま**, _elv2Th/_elv2Td/_elv2Table/_elv2Card/_elv2CardRow/_elv2Avg/_elv2Rate（追加分析セクション共通小物 2026-06-14）, _elStopStatsV2（損切り回数集計: plan想定/h1/h2/any/rate/miss・採用α基準）, _elStopCellV2（損切り回数セル「n回(率%)＋内訳」）, _elOsDistBarV2（帯別積み上げミニバー）, _elOsPieV2（帯別円グラフSVGドーナツ）, _elOsBandLegendV2（帯色凡例）, _elInsightBoxV2（「💡 読み取り」欄＝分析の自動解釈ボックス・items配列+opts.title/note）, _elInsightEmV2（読み取り用強調スパン）, _elBestAlphaV2（記録群のα総当たりでH1/H2損益最大のαを返す {h1:{a,sum},h2:{a,sum},n}）, _elBestAlphaBadgeV2（早見表見出しの「現時点の最良α値」バッジ・H1/H2同値なら1つ表示。**2026-06-21にユーザー要望で早見表から撤去＝現在unused/死蔵。関数定義は残置（_elBestAlphaV2も連動で未使用）**）, _elEpPosStatsV2（EP位置別集計 ep0/ep1/ep2/miss/x・件数/EP損益/H1/H2/損切り＋勝敗(ok/ng)・EP足高値(平均OS値)）, _EL_EPPOS_DEFS（EP位置の定義・配色）, _elEpPosSectionV2（EP位置の積み上げバー+傾向表(件数/平均OS値/勝率/平均EP損益/平均H1/平均H2/損切り率)+読み取り。記録帳集計タブ＋DayView本日のデータ分析で使用）, _elTimeOfDaySectionV2（時間帯別の成績＝寄り足OSが出た時刻で分類(寄り〜9:15/9:16〜9:30/9:31〜10:00/10:01〜/時刻未記録/全体)し件数/平均OS値/E成立率/勝率/損切り率/平均EP・H1損益＋積み上げバー＋読み取り(〜9:15と〜9:30累計・早い寄り足OSの損切り率/OS値比較)。記録帳の集計タブ＋_groupPanel(シグナル別/銘柄別)で使用・採用α基準・2026-06-13）, _elSignalSuccessTableV2（シグナル別成功度ランキング＝「損失なし率(損切りもEP損益マイナスも無し・未達/×見送りは取引なし=損失なし)」と勝率で並べ替え＝どのシグナルが成功しやすいか。件数/損失なし率/勝率/E成立率/損切り率/平均EP・H1損益＋読み取り(最良/最悪シグナル)。期間タブの詳細展開で使用・採用α基準）, _elXSkipSectionV2（**期待度×（×見送り）分析 2026-06-14**＝×宣言後にα到達したが取引を見送った記録を_epAsTradedで「取引していたら」のEP/H1損益化し、見送り判断の精度を集計。取引EP<0=損失回避(正解)/>0=機会損失(逃した利益)。KPI5枚(×見送り件数/取引していたらEP合計/機会損失/損失回避/見送り正解率)+シグナル別内訳表+読み取り。集計タブ・_groupPanel・期間詳細_detailOfで使用・採用α基準。合計には一切算入しない（×は（）参考からも除外 2026-06-16）。△版＝_elTriangleHoldSectionV2）, _elTriangleHoldSectionV2（**△ホールド分析 2026-06-16**＝期待度△のH1/H2ホールドを本算入(（）外算入)していたらの損益＝△足実損益−1段下(H1△→EP損益/H2△→H1損益)の（）内寄与を集計。活きた(delta>0)/裏目(delta<0)/△保有正解率・シグナル別・採用α基準・E成立分。×見送り分析の△版で同じ3箇所(集計/_groupPanel/期間詳細)に並置）, _elLineChartV2（汎用SVG折れ線チャート series=[{label,color,pts}]・xTicks/ゼロ線/凡例。**Y軸はnice-number化＝生spanから_niceStep(1/2/2.5/5×10^k)を選びyMin↓/yMax↑をstep倍数へ丸める→目盛りが0/20,000/40,000…の切りのいい値に。ドメイン/グリッド/ラベルが同step共有 2026-06-17。記録帳の全折れ線(累積損益/α感応度/期間損益推移)が本関数経由なので中央1箇所でnice化**。**2026-06-17 opts拡張: targetTicks(目盛り目標本数・既定5・大で縦軸細かく)／height／xLabels(点ごとの日付)＋hoverIdx/onHover でホバー対応＝透明overlay rectのonMouseMove/onTouchで最近傍indexをonHover(idx)通知し、crosshair+各系列マーカー+ツールチップ(日付と各系列値)を描画。状態は呼出側が保持(関数のまま・hooks無し)**）, _elCumPnlSectionV2（累積損益チャート=EP損益/H1/H2/実現の累積・合計行と同一基準。**2026-06-17 ステートフル化(props{recs,aiOf}・React.createElementで描画・呼出側2箇所更新)＝useStateでhoverIdx/startDate保持。ホバーでその日の各損益ツールチップ／起算日セレクタ(選択日以降で累積を0から再計算・「最初から」/リセット)／グラフ拡大(height300)＋縦軸細かく(targetTicks10≒1万円おき)。xLabelsに日付を渡す**）, _elAlphaCurveSectionV2（α感応度カーブ=α0〜20円の合計推移+H1/H2最大αの読み取り）, **_EL_BASE_MIN_N（推奨基本αの最低件数=3・scN基準）/_EL_BASE_W_STOP（損切り回避の重み0.7）/_EL_BASE_W_H1（H1勝率の重み0.3）/_EL_BASE_SCORE_EPS（スコア僅差0.03）/_EL_BASE_ADD_MAX（追加α探索上限30・合計≤50）【再設計2026-06-22・旧_EL_BASE_ERATE廃止】, _elBaseAlphaEval（指定αを全recに一律適用＝entered(OS2でEP到達)/eRate＋新スコア用 scN(H1判定可能件数=母数)/stopH1N(EP〜H1損切り)/h1WinN(_elDynHold>0)/stopRate/h1win/score=0.7×(1−stopRate)+0.3×h1win。参考pnl/epPnl/stopN/ewin 2026-06-22）, _elPctCell（割合0〜1→%セル・70/50で色分け）, _elBaseAlphaPick（**【5回目 2026-06-22 現行・条件再設計】**＝推奨基本α(5〜20)を選定: 件数フロア(_EL_BASE_MIN_N=H1判定可能件数scN≥3)を満たすαから合成スコア(_EL_BASE_W_STOP 0.7×(1−損切り率)＋_EL_BASE_W_H1 0.3×H1勝率)が最大→僅差(_EL_BASE_SCORE_EPS 0.03)は到達率(件数)多い方→なお同点=最大α→フロア未満は件数最大αを参考'na'・entered皆無→'none'。到達率ゲート(_EL_BASE_ERATE)廃止→件数フロアへ降格・目的=損切り回避(0.7)＋H1勝率(0.3)の合成スコア。損切り率=EP〜H1で損切り割合(_elPlanIsStop∪_elHoldIsStop・H2は含めない)・H1勝率=_elDynHold>0割合(母数はscN)。_elBaseAlphaReach(到達率alias)削除・_elBaseAlphaPick引数からminERate削除・返り値{alpha,score,stopRate,h1win,eRate,entered,scN,status,sweep,minN}。追加α=_elAddAlphaReco(recs,aiOf,baseAlpha,baseScore)＝基本α+1〜+30(合計≤50)を同スコアで実データ総当たりし有意改善(>EPS)の最良加算幅{add,total,score,improved}(無改善は+0)・一括_elBaseAlphaA={pick,add}。表示=_elBaseAlphaSummary/_elBaseAlphaTrendBody(単一線+損切り率/H1勝率/スコア)/_elBaseAlphaTableV2(単一値+追加α)/フォーム_refBaseAlpha(各窓{alpha,ok}・自動入力はok のみ・到達率別α[OS分位]は撤去・_refAlphaAuxに追加α目安)。実ブラウザ(V8)で全app new Functionパース全OK＋スタブ機能テスト6/6 pass。ユーザー方針=損切りにならない＞H1利益＞到達率。**2026-06-22b 追加**＝`_elBaseAlphaDetailV2(recs,aiOf)`＝記録帳の新「📐 α値」タブ(view==='alpha'・L2746タブ配列に追加・銘柄スコープv2recs＝推奨基本α詳細+期間推移_elBaseAlphaTrendV2+α意思決定表+α感応度カーブを集約・α意思決定表/感応度は集計sumタブから移動)＋シグナル別パネル(_groupPanel)にも「🔬推奨基本α 詳細データ」として設置＝推奨値の根拠を全開示: 結論バー(推奨α/スコア/損切り率/H1勝率/母数/到達率/追加α)＋①α別の総当たり表(5〜20・到達率/件数/損切り率/H1勝率/スコア内訳[0.7×(1−stop)+0.3×win]/スコア・★採用・フロア未満淡色)＋②採用αでの全記録の内訳テーブル(日付/銘柄/EP到達足[OS1/OS2/OS3対象外/未到達]/EP損益/H1損益/判定[損切り/H1勝ち/H1負±0/対象外])＝損切り率・H1勝率の母数を1件ずつ可視化。実ブラウザ(V8)で実ソースの_elBaseAlphaDetailV2をeval実行しok/na/空3ケース描画パス(_elPnlColor/_elPnlFmtはapp-05)。[[project_scalping_analysis_design]]** _elBaseAlphaEvalにewin(=wOk/decided)/epStopN/wOk/wNg/wDr追加・返り値からminStop削除・statusはok/na/noneのみ。表示は_elBaseAlphaSummary(E後勝率カード＋sweep表を[基本α/E到達/E後勝率/EP損切/H1損益/EP損益]6列・gate外淡色・na時「該当なし」)/_elBaseAlphaTrendBody(損切り列→E後勝率列)/_elBaseAlphaTableV2(小書き「勝Z%」)/app-02・04・06のnote文を更新。**（旧経緯）方式A・到達率ベース 2026-06-21**＝①E到達率>=閾値thr(_EL_BASE_ERATE既定0.70)を満たすαに絞り→②損切り最少→③同点なら"最大"のα(＝確実に届く土台をなるべく高く)。**利益ゲート(EP/H1>0)は撤廃**＝利益は追加α＋ホールドで取る前提(pnl/epPnlは参考表示用に残す)。閾値を満たすα無し→到達率最大=最小α(low_entry)。entered=0(どのαも未到達)→none。返り{alpha,pnl,epPnl,stopN,eRate,minStop,status('ok'/'min_stop'/'low_entry'/'none'),sweep,thr}。**旧=単一α最適化(smallest profitable)はユーザー指摘「基本α＋追加αの2段構造と相性が悪い＝単一最適αは追加αで通り越す」で廃止。`_elBaseAlphaReach(recs,aiOf,target)`=thr指定エイリアス(a70/a80用)・`_elAddAlphaReco(recs,baseAlpha)`=◎記録のOS1−基本α中央値で追加α推奨(方式Bへの橋渡し)・`_elBaseAlphaA(recs,aiOf)`={a70,a80,add}。`_elBaseAlphaTableV2`は到達70%/80%両方＋◎追加α目安を表示(本日/今週/チャート/銘柄別)。a70/a80両方表示は全面適用済(Phase2 2026-06-21)＝比較データ(_elDayStockBenchV2のbase/base80 2行)・記録帳トレンド(_elBaseAlphaTrendBody=青70/橙80の2本線＋[期間/到達70%α/到達80%α/E到達/損切り/件数]表)・期間まとめ(_elBaseAlphaSummary=到達70%/80%/◎追加αカード)・フォーム参考(_refBaseAlphaが各窓{a70,a80}・α見出しとα到達の見立てに70%/80%併記・_defBaseAは.a70で自動入力)。80%は橙#B45309で色分け(チャート凡例と一致)。多角レビュー(workflow verify-method-a)で構文/ロジック/参照整合/表示一貫を検証=機能バグ無し**）, _EL_BASE_ALPHAS（推奨基本αの探索範囲5〜20円1刻み・内部理想α_EL_IDEAL_ALPHAS=0〜50とは別）, _elBucketKey/_elBucketLabel（日付→期間バケット month=YYYY-MM/week=その週の月曜・期間タブと共通の週ロジック）, _elBaseAlphaTrendBody（推奨基本αの期間別トレンド本体 gran=month/week＝期間ごとに_elBaseAlphaPick→折れ線(推奨基本α)＋表(期間/推奨基本α/損切り/合計損益/件数)＋最初vs直近の読み取り）, _elBaseAlphaSummary（「期間まとめ」＝推奨基本α1値＋α別(0〜20)の損切り件数/合計損益の早見表(★=推奨)＋読み取り）, _elBaseAlphaTrendV2（🎯推奨基本α値＝ステートフル(useState gran)で月別/週別/期間まとめを切替＝記録帳「銘柄別」**および「シグナル別」**タブの各パネル(α感応度カーブ直下)に表示・_groupPanelのstkKeyゲートは撤廃し常時描画＝銘柄別/シグナル別の両方で「この銘柄/このシグナルでは何円」が出る 2026-06-21）, _elBaseAlphaDayBlockV2（DayView「チャート」タブの早見表直下に出す「前日までの推奨基本α」ブロック 2026-06-24＝見出し(直近1か月→データ不足なら3か月→全期間にフォールバックした推奨α＋追加α)＋期間別表_elBaseAlphaPeriodTableV2。recs=_elCollectAllSignals→stock絞り・aiOf=_elAlphaInfo・refDate=その日(r.date<refDateで前日まで・当日除外)・履歴ゼロはnull。app-04:3947の早見表直下に設置・ChartSection内の同_elBaseAlphaPeriodTableV2とは両方残す。app-06に定義）, **_elBaseAlphaSimpleBoardV2（簡略版「本日の推奨基本α値」ボード 2026-06-25＝取引タブ「📊本日の損益データ」と「📝本日の総括」の間に新設(_simpleAlphaEl・app-04:5223の返却Fragmentで_pbMainElと_soukatsuElの間に挿入・ゲートは詳細版と同じ_pbHasAlpha&&_pbStks)。各銘柄(本日エントリーした_pbStks)を銘柄ごとのコンパクトカードで表示＝1か月をメイン(大きく)・1週/3か月/全期間はサブ行(小さく)。値は推奨基本α・推奨追加αの「再推奨＋次点」のみ(損切り率/勝率/想定損益は出さないシンプル版＝詳細は同じ_elBaseAlphaPeriodBlockV2)。期間窓は_elPeriodWindows(recs,refDate,false)=前日まで(当日除外)の移動窓・As=各窓_elBaseAlphaA。mainA=As[1](1か月)。1か月にデータ無しは「直近1か月：データ不足」、全窓無しは「推奨基本αのデータがまだありません」。recs=_elCollectAllSignals→stock絞り・aiOf=_elAlphaInfo。ユーザー選択=コンパクトカード/α値だけ/サブにも次点。**本日の取引記録が無くても表示 2026-06-25b＝app-04側で_alphaBoardStks=_pbStks.length?_pbStks:_elStocksWithV2Before(...)。早期return(!_pbStks.length)にも_simpleAlphaElを含め、取引0の日は黄色注記＋前日まで記録のある銘柄で推奨を出す。ゲートは_pbHasAlphaでなく_alphaBoardStks.lengthに変更。**本日の記録との乖離 2026-06-25c=各銘柄カードに当日の記録1件ごとの『採用基本α(_baseOf)・到達最高OS(_elOsMaxAll)』と推奨基本α(メイン1か月優先→3か月→全期間→1週=refA)の差(実際−推奨・_devNode +赤=深い/−緑=浅い)の明細表(devBlock・dayRecs=当日v2記録)。取引0の日は非表示。粒度=記録ごと・配置=簡略α欄統合(ユーザー決定)**）, _elStocksWithV2Before（前日まで(refDate未満)にv2かつ算入の記録がある銘柄一覧。orderHint(主要銘柄優先=_pbStkOrder)→件数多い順→名前順。簡略版ボードの本日取引0時のフォールバック銘柄に使用 2026-06-25b）, _elAddAlphaSectionV2（📐追加α値の分析 2026-06-24＝記録帳α値タブ(view==='alpha')・母数=追加α〇明示(_elAddAlphaYes)。①概況KPI(件数/全記録比/上乗せ幅中央/〇局面のE後勝率・損切り率) ②効果検証=反実仮想(各〇記録で採用α=基本+追加のH1損益 vs 基本αだけのH1損益を同値動き・同cutで比較・未達=取引なし=0円→「足して活きた率」/平均H1改善額/内訳[活きた・同じ・裏目]/損切り回避件数) ③上乗せ幅別の効果(_elBaseAlphaAの推奨追加α＋add別の件数/活きた率/平均H1改善) ④根拠別(addAlphaReasons別の件数/上乗せ中央/E後勝率/活きた率/損切り率・活きた率の高い順)。base=baseAlphaVal??(alphaVal−addAlphaVal)・_h1At=judge ok時のみ_elDynHold他は0。α値タブの推奨基本α期間推移の下に配線(app-06:3243)・〇は少数なので全銘柄合算で見やすい）, _elBaseAlphaTableV2（推奨基本α表＝groups[{label,recs}]・cutFn(r)→各グループの推奨基本α(_elBaseAlphaPick・5〜20)を1値表示＋E到達/損切り/H1合計の小書き。本日/今週/チャートの旧_elIdealAlphaTableV2を置換 2026-06-21）。【2026-06-21 3回目】①を「理想α分析」→「推奨基本α値」に再定義＝期間ごとに「損切り0(無理なら最少)かつ合計損益>0の最小α(0〜20)」を出す方式へ刷新・②(日次の基本α)は統合廃止。名称はアプリ全体で「理想α値→推奨基本α値」「一括α理想値→一括 推奨基本α」に統一(本日/今週/チャートのEP/H1/H2表ラベル・ボタンの表示のみ・関数名_elIdealAlpha*と内部0〜50計算は不変)** 【4回目 2026-06-21】推奨基本αの選定をv2化＝損益はΣH1損益(撤退floorなしはユーザー決定)・E到達率70%(_EL_BASE_ERATE)以上を条件に追加(高αで損切り回避できても“入れない”αを除外)・α別早見表とトレンド表にE到達率列を追加・_groupPanelのstkKeyゲート撤廃で銘柄別/シグナル別の両方に表示。背景=ユーザーの撤退ルール(H1<EPで撤退)とE未達(高αで建てられない)問題への対処**, EntryLogView（**出現タブ追加2026-06-18: タブ「📡 出現」=_apCollectAll(data)を期間(_elFilterPeriod)/銘柄(stockFil)で絞り、種別(apKindFil:signal/tech)・名前(apNameFil)でさらに絞ったエクセル風一覧(年月日/銘柄/時間/種別/名前/メモ)。** **タブ式記録帳 2026-06-12**: **【2026-06-22 銘柄別タブ化】トップ階層を『銘柄タブ』(主ナビ・記録のある銘柄をマスター登録順で固定=_tickerList・タップでstockFil設定→_selStockで解決・件数バッジ_cntByStockのみ期間連動・顔ぶれは全期間allRecsから固定)に変更し、下記の分析タブはその下のサブタブ＝全項目が選択銘柄スコープ(filtered/出現appearも_selStock)。冗長な「📈銘柄別」サブタブ(view==='stock')・_stkGroups・selStk stateは削除。シグナル別は残置(選択銘柄内のシグナル別分解)。** タブ=集計(**銘柄別タブのみ今月/全期間トグル2026-06-22＝_kpiBlockOf(rs)関数化＋_sumStockContent(rs)で同一構成を記録集合rsだけ差し替えて共用。今月=当月のみ(_stockAllV2→_sumMonthRecsで月抽出・top期間ドロップダウン非依存)・「←年月→データ早見」(_sumMonthNav/_shiftSumM/state sumMode・sumYM)で月移動・既定は全期間=v2recs。全銘柄合算は従来どおりトグル無し**／KPI+OS値の分析(_elOsSectionV2)+EP位置分析+累積損益+連勝連敗・最大DD(_elStreakDDSectionV2)+α意思決定表0〜20+α感応度カーブ+時間帯別成績+曜日別成績(_elDowSectionV2))/期間(粒度=日別/週別/月別/指定期間トグル・期間別合計損益表(EP/H1/H2/実現/勝率/損切り率)+損益推移折線(実現#2E7D32/EP#0369A1/H1#DC2626/H2#D97706/H2（）#DB2777の5本＝表の各列と値一致・2026-06-17にH1/H2/H2（）追加)・行タップで期間内詳細=シグナル成功度+時間帯傾向+EP位置・gran/cFrom/cTo/perExp state)/カレンダー(月グリッド・日付タップでその日の記録一覧=_recTable day・件数/実現損益バッジ)/シグナル別(各シグナルをサブタブ化→_groupPanelでリッチ分析=ミニKPI4列+OS円グラフ/統計+EP位置+累積+α曲線+記録一覧・複数タグは各タグ算入。2026-06-22に銘柄別サブタブは廃止＝銘柄は最上位タブへ移動)/OS連鎖(各足プロファイル_elOsLegsSectionV2(OS1〜OS5の中央値/下落率/分布)＋_elOsChainSection=OS帯ごとの次OS中央値分布・遷移ヒートマップ・ドリルダウン・成績・シグナル絞り込みセレクタ内蔵)/**深掘り(**損切りの上振れ・損切り値シミュ_elStopOvershootSectionV2 2026-06-18**+最適ホールド本数_elHoldDepthSectionV2+期待度キャリブレーション_elExpCalibSectionV2+計画EP vs 実エントリー乖離_elExecGapSectionV2+メモ×成績_elMemoPerfSectionV2・2026-06-14)**/一覧(旧記録含む全件・1行=1記録テーブル+さらに表示)。グループ行・記録行タップで明細(展開はfull列テーブル/EntryLogCard)。**集計はv2記録のみ**・旧記録は一覧のみ。絞込=期間+銘柄。内部部品=_recTable(day/fullモード)/_groupPanel(グループのリッチ分析パネル)/_subTabBar(シグナル・銘柄のサブタブ)。_grpTableはサブタブ化で休眠(2026-06-13)。**損益合計表示に×込み参考値（）併記 2026-06-14**＝局所ヘルパー_yenNR(v,cnt,ref,refCnt)で集計KPI/期間KPI/期間別合計表/groupPanel KPI/α意思決定表のEP/H1/H2合計に「期待度×でも取引していたらの合計」を_elHold2RefSuffixで（Ⓐ+9,900円）併記（実現損益は対象外）。期待度×専用分析は_elXSkipSectionV2を集計タブ・groupPanel・期間詳細に配置）, **_elIsEmaRefPeriod/_EL_PSEL_Y0/_elPSelAll/_elPSelThisMonth/_elPSelSet/_elPSelToggle/_elPSelMatch/_elPSelFilter/_elPSelSig/_elPSelOpts/_elPSelSummary/_ElPeriodPicker（年月週日カスケード期間選択 2026-07-20i・`_elBucketLabel`の直後）**＝記録帳の外側バーとシミュの対象期間を統一した絶対指定の期間ピッカー。選択値`{y,m,w,d}`で各階層`null`＝「全て」・全階層nullで全期間。**上位を変えたら下位はリセット**（`_elPSelSet`）。週は`_elBucketKey`/`_elBucketLabel`を再利用＝月曜始まり「7/13〜7/17」。`_elIsEmaRefPeriod`はEntryLogViewのローカル定義からトップレベルへ移動＝**2026年1〜4月を選択肢から隠す**足切りと既存の「※参考」表示が同じ単一源。既定は外側=全期間／シミュ=今月のみ。**⚠️新規に期間で絞るときは`_elPSelFilter`を使う＝`_elFilterPeriod`(app-05:5554)はJSTで窓が1日ずれる既知バグ持ちで呼び出し元ゼロ**, **multiTrade/effRows（🧮シミュ「複数回の取引 〇×」2026-07-20g）**＝既定×＝1回だけ建てる。`effRows = multiTrade ? rows : rows.slice(0,1)`が**計算・プレビュー・株数合計・行描画の単一の入口**（`rows`直参照を残すと×なのに第2取引が効く／effRowsはrowsの先頭からの部分列なので`_upd`等のindexはそのまま）。×に戻しても`rows`は消さず表示と計算から外すだけ＝〇で復活。自動配分も連動＝×は`for(_s1=totalN;...)`の1周＝単一取引25通り／〇は2分割1,225通り（**自動は2取引まで**・3取引は約33万通りで破綻するため手動専用）。〇の探索は×の上位集合（単一取引の配分も列挙）なので★が単一なら「分割不要」と読める, **_elKabuNoBuildReason/_kbStockTable/allStockモード（🧮全銘柄一括シミュ 2026-07-20f）**＝💰損益タブの3つ目のサブタブ「🧮 シミュ」（集計/期間の右・`_tabs`の`_isAllStock`分岐）。`view==="sim" && _isAllStock`の専用ブランチで`_elKabuLadderSimV2`に`{recs:_v2recsAll, baseRecs:allRecs, scopeStock:null, allStock:true}`を渡す＝**フォークせず既存コンポーネントを拡張**（複製すると今後のシミュ仕様変更が片方だけに入る）。⚠️**推奨α系（推奨α±X・推奨基本α値）は銘柄ごとに算出**＝`recoRef.current.fnByStock`/`pickByStock`（銘柄別に`_elKabuRecoBaseFn`）＋`_recoOfRec(r)`が単一の入口。**全銘柄を1本のrecoFnに混ぜてはいけない**（αは値幅の絶対値＝株価水準の違う銘柄をまたいで平均すると無意味・銘柄別シミュとも数字が合わなくなる）。⚠️**2026-07-20h訂正: 当初ここに書いた「全銘柄シミュ＝各銘柄シミュの合算」は誤り**＝αは銘柄ごとで正しいが母数の定義が3点で違う（①時間かぶり除外のスコープ ②銘柄別シミュの母数は選択中シグナルのみ ③floatModeで浮き足〇の除外が反転）。同一シグナル1本・被り無し・浮き足無しなら結果的に一致するが一般には一致しない（当初の実測が一致したのは合成データがその条件を満たしていたため）。`_recoOfRec`の呼び出し漏れに注意＝`_manTiersOf`/`_recoAs`/`_autoTiersOfFor`に加え**`_simCutOf`・`_simCutInfo`・マスター表の`recoA`**も通す（allStockでは`recoOf`がnullなので直呼びするとクラッシュ）。`_kbStockTable(calc,nShares)`＝銘柄別内訳（銘柄/対象/建った/**建たなかった理由**/シミュΣ/従来Σ/差額・シミュΣ降順・合計行はKPI通算損益と一致）。自動配分は`autoRunSig`＋`_autoSig`で**「総当たりを計算する」ボタン式**（全銘柄のみ・入力変更で再武装／銘柄別は従来どおり即時）。**検算＝採用α±0・100株・損切りオフセット空 で差額0円＝記録どおり再現**, **_EL_RN_T_MAX/_rnTierToggle/_elRnThrPool/_elRnThresholdBoardV2（RN加算閾値スイープ「RNは何円手前から〇にすべきか」2026-07-20e・`_elRnBoardV2`の直後）**＝📡シグナル総合→🔢RN加算→**4つ目のサブタブ「閾値」(`rnSub==="thr"`)**。③RN距離別(`_elRnBoardV2`)が`_elRnAdd`で分ける**実績の内訳**（母数＝〇にした記録だけ）なのに対し、こちらは**RN×も含む全記録の反実仮想**。`_EL_RN_T_MAX`=12（現行バンド=9・10以上は…40/…90を含む＝「現行バンド外」グレー表示＝40・90を外した2026-07-20の判断をこの表で再検証できる）。`_elRnThrPool(recs, aiOf, tier)`→`{pool, noLv, onRn, offTier, rnYesN}`＝**母数の仕分けの単一源**（ボード本体とサブタブの件数バッジが共用）・母数＝水準線値入り かつ RN前EPが…50/…00ちょうどでない記録（ちょうど＝どのTでも動かないので除外・件数は注記に表示）。`_elRnThresholdBoardV2(recs, aiOf, holiSet, tier)`＝①閾値スイープ表(T=0〜12・10列 閾値T/該当/到達率/E成立/頻度/損切り率/利確率/Σ最終損益/平均/**T=0比**)＋②距離別の限界寄与表(6列 距離/件数/またぐΣ/またがないΣ/差/**累計差**・最初にマイナスへ転じた距離に「符号反転」)。**⚠️検算不変条件: ②の累計差(距離d) ≡ ①のT=0比(T=d)**（距離dの記録はT=dでちょうど〇になるため数学的に恒等・ズレたら実装バグ。実マウントで検証済）。★はE成立≥`_EL_BASE_MIN_N`かつΣ黒字で平均最終損益 最大＝**①EP位置スイープと同じ軽いゲート**（推奨基本αの4条件フルゲートは使わない＝全T行が同じ母数・ほぼ同じ到達率/頻度でゲートが効かず「条件適合無し」しか出ないため）。`_rnTierToggle(tier,onSet)`＝全体/…50の段/…00の段（state `rnTier`・作法は`_ukiScopeToggle`に合わせる）。**RNの間隔は50円＝Tを1上げても該当は全体の約2%ずつしか増えず、母数の大半が不変でΣの差が埋もれる**→「該当」「T=0比」列と②の距離別で判断する設計
- **RN加算の中RN／大RN分割（UI側）2026-09-02**: `_ElRnThrCtl` を**中RN・大RNの2本のステッパー**に作り替え（1本ぶんの描画は新規 `_ElRnThrOne`＝`tier`/`ckey`/`value`/`save` を受ける）。`_rnTierToggle` の呼称を「…50の段/…00の段」→「中RN（…50）/大RN（…00）」へ、`_tierName` も同様。
  - `_elRnThresholdBoardV2`: 「現行」バッジ・「現行バンド外」のグレー表示・★の「このTを採用」を**種別トグルに追従**させた（`_curT`/`_curKey`/`_curLbl`）。合算表示で中と大のTが違うときは `_curT=null`＝「現行」行を示さず、★ボタンは中大の両方に書き込む。距離別表の「現行バンド外」も旧`d>=10`固定から設定値基準へ。
  - `_elRnBoardV2(recs,aiOf,holiSet,kind)`: 第4引数 `kind`（"all"/"50"/"00"）で①②③の母数を種別で絞る。**④「中RN／大RN 別」表を新設**＝この表だけは絞る前の全RN〇が母数で、中／大／種別不明を常に並べて比べる（件数・平均RN値・到達率・E成立・Σ現実・ΣRN無しなら・寄与差・平均）。
  - 📡シグナル総合→🔢RN加算→**分析タブにも種別トグルを設置**（state は閾値タブと同じ `rnTier` を共有）。KPI早見の母数 `_sigRnKindPool` も種別で絞る。
- **app-06.js 「📆 期間」→「📅 月間・週間」タブへ作り替え 2026-08-12（EntryLogView）**: ユーザー要望「期間テーブルは全く使っていないので廃止し、その場所に月間テーブルを」＋「月間に加えて週間もほしい」。
  - **view id を `"period"` → `"mw"` に改名**（タブ配列2か所・`_secH`の追加αバッジ条件・💰損益ボタンのビューガード・追加αトグルの表示条件＝計5か所）。粒度は**新state `mwGran`**("month"/"week"・既定month)。⚠️**旧`gran`(L6061)は💰損益タブの「全体損益（期間別）」の日別/週別/月別セグメント(`_granSeg`)と共有している**ので、こちらを2択に狭めると損益タブで日別を選んだあと月間タブに来て壊れる。タブ本体の中で `var gran = mwGran;` とローカルに束ねて旧コードを流用している。
  - **日別・指定期間(custom)は廃止**（`cFrom`/`cTo` stateごと撤去）。**グラフ（損益バー＋利確・累積カーブ・曜日ヒートマップ）と行タップの詳細ドリルダウン（シグナル成功度/時間帯/EP位置/×見送り/△）はそのまま引き継ぎ**（ユーザー指定「捨てない」）。
  - **表1＝金額**: `①理論値／②実績／③執行ロス／④見送りコスト＋グレード＋前月(週)比`。⚠️**実現損益と最終損益をそのまま引き算してはいけない**＝(a)単位が違う（最終損益＝(α−終値)×**100株**の仮想値／実現損益＝実額）→ 最終損益に基礎株数倍率を掛けて揃える。(b)母数が違う（最終損益には**見送り・要審議の仮想損益も入る**が実現損益は実エントリー分だけ）→ ①②③は「実エントリー済み＆実現損益あり＆最終損益が出せる」記録**だけの同一母数**(`_mwCore`)で出し、見送りは④に完全分離。②の下段に「実現損益の記録件数/実エントリー件数」を出す（記録率が低いと③が一部しか見ていない）。
  - **基礎取引株数の入力欄は表1の各行にインライン**（`_sharesCell`・**月間タブでだけ編集可**／週間は「その週の初日が属する月」の値を読み取り表示＝設定箇所を2つに増やさない）。素の`<input type=text inputMode=numeric>`＋`onChange`で`_toHankakuNum`（FILEMAP冒頭「全角→半角」の②の型）。保存は`custom.baseShares`（app-05 `_snBaseShares`）。
  - **表2＝件数と行動**（旧・期間集計の表を拡張）: 期間/日数/**稼働**(記録日÷営業日=出勤率)/件数/**実エントリー**/**見送り**/**要審議**/到達/**未達**/利確/同値/損切り率/見切り率/最終損益/実現損益。⚠️**スルーの列は作らない**＝このタブの母数(`v2recs`→`_elInclData`)が`passThrough`を常に外すので必ず0になる（スルーの件数は💰損益タブで見る）。件数系は被り除外を効かせず（＝その期間に何回どう判断したかの記録）、金額系は効かせる（表2の損益列・💰損益タブと同基準）。
  - **見送り列は「未達を除く見送り(`skip`)」と「＋未達(`skipMiss`)」に分けて出す 2026-08-12（ユーザー選択C）**＝フォームの実エントリー4択は**既定が見送り**なので、EPに届かなかった記録も他の状態を選ばなければ全部見送りに落ちてくる。混ぜると「入れたのに入らなかった」判断の件数が読めない。判定は `_epReachedAt(s, alpha)`。**理由なしの件数は主数字（未達を除く見送り）の中だけで数える**＝埋めるべき記録の数になる。⚠️これにより **実エントリー＋見送り＋要審議 を足しても100%にならない**（差＝見送りの中の未達＋スルー）。⚠️**未達列(`rr.miss`)は4状態に関係なく全部数える**ので、見送り列の「＋未達」より多くなることがある。④見送りコストは最終損益が出せる記録だけを見る（未達は`fin=null`）ので**金額はこの分離の前後で不変**。
  - ※見送り理由の必須化（app-05 `skipMemo`）は **2026-08-12d で未達を、2026-08-24 で×宣言後の到達（E：×）を必須から外した**（`_skipMemoReq` に `_fEpIdxLive >= 0` と `!_fXSkipLive` を追加）。**この表の見送り件数(`skip`)は `_epReachedAt` で数えるので×見送りも入ったままだが、金額側は `_elHoldFinalParts` が `_epIsXSkip` で null を返すので0**＝件数だけ乗る非対称は 2026-08-24 時点でも未解消（必須判定だけを直したため）。この表の「理由なし」件数は元から未達を除く見送りの中だけで数えているので、必須の範囲と一致する。
  - `_periodTot` の実現損益の取り出しを `signal.realizedPnl` 直読み → **`_elRealPnlPair`（`item.pnl`優先）へ統一**（`_mwRealOf`）＝取引に紐づいた記録で💰損益タブと数字がずれていたのを解消し、表2の実現損益と①②③が必ず同じ母数になる。
- **app-06.js シグナル軸再構成 2026-07-01（EntryLogView）**: 記録帳を「銘柄 → シグナル軸 → 分析タブ」の3階層化。**🎯シグナル別タブを廃止**し、シグナルを銘柄の下の常設ピル列に昇格（`_sigAxisGroups`=`_sigGroupsAll`＝トグル非依存の固定母数・既定=件数最多・件数<`_EL_BASE_MIN_N`は「参考」薄色）。選択シグナル=`_selSigKey`/`_selSigGrp`/`_selSigRecs`（EntryLogView top-levelで算出・`_missCnt`も選択シグナル母数に）。分析タブ順=集計/α値/損切り/未達/期間/深掘り。集計=旧シグナル別`_groupPanel(_selSigRecs)`を移設・α値/損切り/未達/深掘りは`_selSigRecs`でスコープ（α意思決定表は`_alphaTable`即時実行→`_alphaTableFn(_atRecs)`関数化して`_selSigRecs`で per-signal 化）。**期間タブのみ全シグナル合算(`v2recs`)据え置き**＋注記。追加α分析トグルは期間タブ限定に変更（`_secH`絞り込みバッジも`view==="period"`限定）。`_elStopTabSectionV2(recs,aiOf,data,hideSig)`/`_elMissSectionV2(recs,aiOf,hideSig)`に末尾引数`hideSig`追加＝単一シグナルで内蔵「④シグナル別」表を抑制（非破壊・既定=表示）。全銘柄合算(💰損益)は現行維持（集計/期間のみ・シグナル軸なし）。旧`view==="signal"`分岐/`_subTabBar`/`_sigGroups`/`_sumStockContent`/`_sumModeBar`は休眠。V8構文OK＋モックで銘柄→シグナル→全タブ巡回エラー0。
- **app-06.js 底抜け前足浮きサブタブ 2026-07-02（EntryLogView）**: 選択シグナルの記録を数値根拠（底抜け前足浮き＝`data.custom.addAlphaNumericReason`・`_elHasNumReason`）で二分する「内訳」サブタブをシグナルピルの直下に常設。ピル順＝`底抜け前足浮き`（左）/`その他`（右・既定）。state=`floatSub`("float"/"other"・銘柄/シグナル切替で"other"リセット)。`_selSigFloat`/`_selSigOther`/`_selSigRecsScoped`(=floatMode?float:other)をEntryLogView top-levelで算出し、**集計(`_groupPanel`)/α値/損切り/未達/深掘りの母数を`_selSigRecs`→`_selSigRecsScoped`にスコープ**（OS値分布・KPI・損切り率・未達率など全て内訳ごとに分かれる）。**基本α/追加αの推奨カード（KPI・α値①/detail）だけはシグナル共通=`_selSigRecs`で算出**（前足浮きは追加α〇で基本α母数に入らないため。base-α(その他)==base-α(全体)で一貫）。集計は`_groupPanel(_selSigRecsScoped, null, _selSigRecs)`（recs=内訳・fixedRecs=全体）。**前足浮きタブでは追加α母数トグル(osDistFil)を無効化**＝`_addFilOf`はidentity・`_addFilBar`は固定ノート・OS分布の赤/青マークは基本α＋追加α＋損切りの〇ロジック。α値②追加αは**前足浮きタブ=`_elFloatReasonSectionV2`（前足浮き値の何%を追加αにすべきか）**／その他タブ=通常の`_elAddAlphaSectionV2`＋期間表。`_elFloatReasonSectionV2`は`_groupPanel`(集計)から撤去しα値②追加αへ移設（数値根拠は根拠別分析からは従来どおり除外）。サブタブは全シグナルで常時表示（前足浮き0件のシグナルでは前足浮きタブが空・ユーザー選択）。期間タブは全シグナル合算のまま対象外。V8で全8ファイルPARSE_OK＋空配列ガード(_elOsAlphaPctlTableV2/_elAlphaCurveSectionV2/_elAddAlphaPeriodTableV2/_elAddAlphaSectionV2/_elFloatReasonSectionV2)＋合成データで底抜け水準線(10)→前足浮き(5)/その他(5)・集計件数その他3/前足浮き5・両サブタブ×全6タブ巡回エラー0を実証。
- **app-06.js 🧮株数ラダー・シミュレーション 2026-07-03（α値タブ④）**: 「基本α〇円で〇株・×円で×株から空売りしていたら通算何円だったか」を記録ごとの内訳つきで試算（[[project_scalping_kabu_ladder_sim]]の実装）。新トップレベル4定義＝**`_elKabuRecoBaseFn(baseRecs,aiOf)`**（日付時点の推奨基本α: `_elPeriodWindows`前日まで窓・直近50件→100件→全期間のok推奨優先→無ければna参考値・日付キャッシュ付きクロージャ）／**`_elKabuTierEval(s,a,cut)`**（1段=1建値の評価: `_epResolve`でOS1〜3到達判定・judge x=×見送りは建てない・損切りは`_elPlanIsStop`∪`_elHoldIsStop`・損益は`_elDynHold`＝H1手仕舞い(推奨基本α/追加α/%シミュと同一基準)・α<0は0クランプ・cut未設定は10既定=`_elDynHold`にnull cutを渡さない防御）／**`_elKabuLadderCalc(recs,aiOf,tiersOf)`**（ラダー一括適用: tiersOf(r)→[{a,add増し株数}]・sum/builtRecN建玉あり/stopRecN/indetRecN判定不可/xRecN/noBaseRecN・pnl=pnl100×add÷100）／**`_elKabuLadderSimV2(props)`**（UI: recs=内訳スコープ(_selSigRecsScoped)・baseRecs=シグナル全体(_selSigRecs=推奨α一貫母数)・floatMode。**手動ラダー**=基準モード[絶対値0円/推奨α±X(補正input+推奨−10/−5/−3/±0チップ)]＋段行エディタ{α(or推奨オフセット),累積株数}(α昇順ソート・増し=累積差分=積み増しスケールイン)＋実効ラダープレビュー＋通算/1記録平均/建玉あり/損切りカード＋_SNCollapse記録ごと内訳。**自動配分**=合計株数input(既定500・100株刻み)→段1α0〜20円×配分100株刻みを総当たり(段1=0株はα無意味なので1行に集約・段ごと評価はrecord×αでevCacheメモ化)・段2=日付時点推奨α(不明記録は段2建てない)・★最適カード+上位10ランキング表(行タップで記録ごと内訳展開)。推奨αの重い計算はuseRef+内容署名(recoSig=日付+α+〇×+cut)でスコープ実変更時のみ再構築(EntryLogViewは毎レンダー配列再生成のため参照同一性不可)。入力は全てtype=text+inputMode=numeric+全角→半角サニタイズ(_kbSan)**。α値タブに4番目ピル「④ 株数シミュ」(#0F766E teal)追加＝`_alphaSubs`+`_alSel==="kabu"`分岐。検証=V8全9ファイルPARSE_OK＋エンジン手計算11ケース一致(+2,600通算/損切り−1,500/×見送りskip/αクランプ/null cut防御)＋実マウントで手動+2,600円・自動★=α6円×500株+4,500円(手計算一致)・内訳展開・前足浮きサブタブ空状態・コンソールエラー0。※ランキング表の行タップは_HScrollBoxの仕様で表がはみ出す時1タップ目=横スクロール有効化・2タップ目=展開（全表共通UX）。**損益整合性監査 2026-07-03b**＝アプリの損益計算は2系統: **シミュ系**（生`_elDynHold`のΣ＝`_elBaseAlphaEval`/`_elSimPnlByDay`/%シミュ/感応度・期待度無視の反実仮想）と**合計行系**（`_elTotAccum`/`_elHold1TotParts`＝損益データ表/α意思決定表/損切り値別シミュ・H1○のみ本算入・×/△/未設定はEP額フォールバック・EP足損切りはEP額キャップhCap・EP△（）外0・（）refシステム）。株数シミュは**シミュ系と数値一致を実証**（記録ごと7パターン=○/×/△/未設定/EP足損切り/×見送り/未到達・通算・株数×3スケール・2段合成すべて一致／同一5記録でシミュ系2,100 vs 合計行（）外900・差1,200=×/未設定/△のEP額フォールバック分＋（）内ref=△差分400も検算一致＝設計どおりの別基準）。UI注記に「期待度は参照せず＝（）外合計とは基準が異なる」を明記。**2026-07-06 浮き足加算・追加α上乗せ**＝シミュの入力α/探索α＝基本α部分と再定義し、実効α＝入力＋浮き足加算（常時・`_elUkiAdd`）＋追加α上乗せ（〇記録のみ・`addOn`セレクタ 実追加α(既定)/推奨追加α/なし・`_simAddOf`）。`_elKabuRecoBaseFn`に`fn.addAt(date)`（同窓の推奨追加α）追加。
- **app-06.js 推奨基本α詳細の1円表示 2026-07-02（`_elBaseAlphaDetailV2`）**: 「🔬 推奨基本α 詳細データ」のα別総当たり表を**1円から表示**（従来5〜20円）。`_EL_BASE_ALPHAS`(5〜20)と`_elBaseAlphaPick`の推奨選定ロジックは不変＝**★・推奨対象は5〜20円のまま**、α=1〜4円は参考行として表示のみ追加。実装＝関数内で`_baseRecs`(=recsの×+未選択・`_elBaseAlphaPick`内部の〇除外に一致)を先頭で確定し`_lowSweep=[1..4]`を`_elBaseAlphaEval`で算出→`pick.sweep`(5〜20)へ前置(`_dispSweep`)。件数フロア`minN`は`pick.minN`(5〜20のmaxScN基準)不変＝1〜4を混ぜてもフロアは動かさない。ラベルを「1〜20円・★＝採用[推奨対象は5〜20円]」に更新。集計タブ`_groupPanel`とα値①基本αの両方に反映（同一関数）。V8で全8ファイルPARSE_OK＋合成データで1〜4円行が先頭に出ることを実証。
**【シグナル詳細スコープ＝セクション独立プルダウン 2026-07-08e（旧・詳細サブタブ2026-07-06を置換）】EntryLogViewのdetScopes state（_uDS・既定{}＝secKey→"all"(まとめて)/"__cmp__"(詳細ごと比較)/詳細名/"__none__"(未分類)のマップ）。旧・第3の「詳細」チップバーは撤去し、各分析セクションの見出しに小型プルダウン_detCtl(secKey,base)（まとめて(n件)/📊詳細ごと比較/各詳細(n件)/未分類(n件)・候補=_detNames＝custom.sigDetails∪sigDetails2∪記録実在名・候補が無いシグナルでは非表示＝従来と同一母数）。_detBody(secKey,base,renderFn)＝選択詳細で母数を絞ってrenderFn(rs,scopeVal)・"__cmp__"は全詳細（1件以上）を琥珀枠カードで縦積み比較。_detCtlRow＝見出しの無いブロック用の右寄せコントロール行。_secHに第3引数right（見出し右端コントロール）。設置: 集計_groupPanel（第4引数useDet＝シグナル別のみtrue・詳細タグ別モードは非表示）＝gp_kpi(KPI+OS値分布＝_kpiOs(rs,baRs)関数化・詳細選択時は推奨基本α/追加αカードやOS分布▲も詳細母数)/gp_ba(基本α詳細)/gp_baAdd(追加α詳細)/詳細分析collapse内7(gp_ep/gp_cum/gp_ac/gp_tod/gp_dow/gp_x/gp_tri)/gp_recs(記録一覧)、α値タブ(al_pctl/al_baD/al_addP/al_addA/al_float/al_tbl/al_curve)、損切りst・未達ms・シミュsim・深掘りdp_*7。_selSigRecsScoped＝内訳スコープのみ（詳細の一括絞りは廃止）。銘柄タブ/損益タブ/シグナルピル切替でsetDetScopes({})リセット（候補に無い選択は_detScopeOfが自動で「まとめて」へフォールバック）。

- **app-06.js シグナル総合タブ＋浮き足加算率の最適化 2026-07-12（EntryLogView）**: 記録帳の損益ピルの右に📡シグナル総合ピル（センチネル`_SIG_TOTAL`・`_isSigTotal`・全銘柄共通の分析）を新設。サブタブ`_SIG_TABS`=[浮き足%/時間帯/曜日/RN]（state=`sigSub`）。**浮き足%**＝`_elUkiPctBoardV2(_v2recsAll,_ai)`＝全銘柄の浮き足〇・浮き値>0記録で「採用α（基本＋追加＋RN）は実績のまま、浮き足加算だけをP=0〜100%(10刻み)で振り最終損益(H2)で評価」。新設ヘルパー: `_elH2EvalByFn(recs,aiOf,alphaOf)`＝`_elAlphaEvalByFn`の最終損益版（到達/E成立decided/損切り率/利確率(最終損益>0)/想定損益Σmain/平均/スコア=0.7×(1−損切)+0.3×利確）／`_elUkiPctSweep(pool,aiOf)`＝alphaOf=（alphaVal−floor(uv/2)）+floor(uv×P/100)でP=0〜100%スイープ・best=件数(decided)≥`_EL_BASE_MIN_N`&想定損益>0でスコア最大・**P=50%が現行(半額)＝実績と一致**／`_elUkiPctSweepNode(sweep)`＝表(浮き足%/到達率/件数/損切り率/利確率/平均最終/スコア/想定損益計・★・現行50・参考)。**時間帯/曜日**＝既存`_elTimeOfDaySectionV2`/`_elDowSectionV2`を全銘柄(_v2recsAll)で描画＝期間タブ末尾(旧`_timeScope`)から**移設**（期間タブからは削除）。**RN**＝近日プレースホルダ。既存シグナル別「浮き足」分析`_elFloatReasonSectionV2`の%別シミュも同`_elUkiPctSweep`に統一（旧「基本α＋浮き足%・ΣH1最大」を廃止・追加αを捨てない・最終損益基準・★スコア最大）＝Q4。配線=`_selStock`/`_isAllStock`に`!_isSigTotal`ガード追加・`filtered`/`_collScope`は全銘柄扱い・シグナル軸/内訳/追加αバーは`!_isSigTotal`で非表示・サブタブバーは`_isSigTotal?_SIG_TABS:_tabs`。検証=V8マウント＋合成データ+スタブでスイープ11段/P=50実績一致(到達13/20)/スコア/単調減/★/描画・EntryLogView実マウントでピル→4サブタブ→空メッセージ/RN/時間帯/損益復帰・console0。sw v97。[[project_scalping_uki_alpha]] [[project_scalping_analysis_design]]

- **app-05.js EPセクション新設＋浮き足を水準線側へ（EntryRecordForm）2026-07-12**: 新規エントリー記録フォームで浮き足加算を「α値でなく水準線値に加算」する見せ方に再設計（**UI表示のみ・保存データ/EP/損益/シグナル総合分析は完全に不変**＝alphaValは基本+浮き足+追加+RN畳み込みのまま・水準線生値のまま）。α値セクションの上に**EPセクション**を新設＝水準線値(fLevelPrice入力・OS見出し右と同一state＝自動同期・placeholder"—"の入力が2つに)＋浮き足加算(〇×+前足浮き値・α値セクションから移設・ラベル「＋浮き足加算」)＋**最終水準線**(=水準線+floor(浮き値/2)・自動)。α値セクションから浮き足行を除去し、合計αバーの見出し値を`_fAlpha`→`_fBaseA+_fAddA+_fRnAdd`(浮き足除外)にして内訳から浮き足を外し「→ 予定EP」(=水準線+_fAlpha=最終水準線+合計α・不変)を併記。α説明文・OS見出し右予定EPのtooltipも更新。**EPナビ(_EpnCalcForm app-04)は未変更**(別画面・浮き足はα側のまま＝将来揃える余地)。ユーザー決定(AskUserQuestion)=UI表示だけ/計算行は「最終水準線」命名/実EPはα下・OS見出し右。検証=実マウントでEP見出し→最終水準線→α値の順・**最終水準線=98(水準90+floor(17/2))**・水準線値2欄同期・console0。sw v98。[[project_scalping_uki_alpha]]

- **浮き足加算率を推奨%に（EPナビ・記録フォーム）2026-07-12b（app-04/05/06）**: 浮き足加算の自動計算を50%固定→**推奨%**に。app-06に`_elUkiRecoPcts(data,refDate)`新設＝全銘柄の浮き足〇記録(記録日前日まで)から`_elUkiPctSweep`で推奨(best.P)＋次点(runnerUp.P)を算出（`_elUkiPctSweep`に`runnerUp`＝best以外の有資格スコア最大を追加）。フォーム(app-05 EntryRecordForm)・EPナビ(app-04 _EpnCalcForm)の浮き足加算に**加算率セレクタ**（推奨%ピル/次点%ピル/手入力%）を追加＝選んだ%で`加算=floor(浮き値×%/100)`・既定=推奨(無ければ50%)。**データ**＝各記録に`signal.ukiPct`(使った%)を保存し`_elUkiAdd=floor(ukiVal×(ukiPct??50)/100)`（app-05・旧記録はukiPct無し→50%で従来と一致＝migration不要）。EPナビはitem.ukiPct保存(item.uki=加算額はそのまま＝`_epnRecalcBase`無改修)。分析`_elUkiPctSweepNode`の「現行50%」マーカーは★推奨＋次点表示に一本化（50%が普遍でなくなるため）。フォームは""=自動(推奨)・編集時はukiPct/旧uki〇は"50"で採用α保持。検証=V8マウントで推奨/次点top2・フォーム加算率セレクタ(推奨50%フォールバック→最終水準線108/手入力25%→104/推奨タップ復帰108)・EPナビ描画・sweepNode/board描画・console0。sw v99。[[project_scalping_uki_alpha]]

- **記録表・EPナビのα値欄から浮き足加算を除外 2026-07-12c（app-02/04/05/06）**: 浮き足を最終水準線側に移した再設計に合わせ、α値の表示から浮き足加算を除外（ユーザー指摘「α値欄にまだ浮き足がある」）。app-05に`_elAlphaShown(s,a)=a−_elUkiAdd(s)`新設＝表示用α（基本+追加+RN・浮き足抜き・浮なし記録はukiAdd=0で不変）。`_elAlphaBreakdownNode`の内訳から「＋浮uki」を除去（「（5＋浮14）」→「（5）」）。全記録表のα値欄**8箇所**（app-02:4684/5008・app-04:5103/5446・app-06:2619/4067/4528・app-05:8431 EntryLogカード）の数字を`_elAlphaShown(s, α)`に置換（採用α19→表示5）。EPナビ＝計算フォームの実効α（`effA−ukiAddV`・内訳から浮除去＋「最終水準線＝水準線＋浮」併記 app-04:3913）・早見カード（`bk`から浮除去＋起点に「＋浮N」併記・α表示`alphaSum−uki` app-04:4059/4120）。**保存alphaVal・EP・損益・分析は完全に不変＝表示のみ**（EP列`_epECell`は従来どおり採用α全体で計算＝正）。RN記録は内訳null（従来通り）＋数字はα−浮で整合。※浮き足専用分析(`_elFloatReasonSectionV2`の現実/推奨表)は浮きを見る目的なので対象外。検証=V8で`_elAlphaShown`(19→5/RN22→8/浮なし不変)・内訳「（5）」浮なし・EPナビ早見カード「起点1234.5＋浮14＋α5（基5）」・console0。sw v100。[[project_scalping_uki_alpha]]

- **app-06.js 🗓 期間指定（カレンダー）2026-07-12（EntryLogView）**: 上部の期間セレクトに新オプション `range`（🗓 期間指定）を追加。新state `rngFrom`/`rngTo`（"YYYY-MM-DD"・空=最古から/今日まで）。`_periodRecs` を `period==="range"` のとき日付範囲でフィルタ（それ以外は従来通り `_elFilterPeriod`）＝ v2recs→シグナル軸→全分析タブ（集計/📊OS値の分析/α値/損切り/未達/期間/深掘り/シミュ）の母数がその期間に追随。UIは `_rngBar`（月ピッカー`input[type=month]`＝選ぶと1日〜末日／開始日・終了日`input[type=date]`／プリセット 今月・先月・今日まで・クリア／右端に「開始〜終了・N件」）。※全銘柄合算の集計タブ「〇年〇月データ早見」は従来通り期間セレクト非依存（_stockAllV2ベース）。

- **app-06.js 🩹 補正は必要だったか 2026-08-18（α値タブ→② 応用α の末尾・根拠セレクタ連動）**: `_elSpAltRow(r, aiOf, recoFn)`（1記録ぶんの反実仮想行）＋ `_elSpNeedSectionV2(pool, aiOf, fullRecs, secH, reasonLabel)`（セクション本体）。応用α〇の記録に「その日の推奨基本αのままにしていたら」を当て直し、想定損益（手じまい）の差額を記録ごとに出して合計・判定・件数内訳を表示する。**型は `🔁 応用α換算`（`_elUkiAltRow`）の流用**。
  - ⚠️**符号は「補正の効果」＝実際(応用α) − 補正なし(基本α)**（プラス＝補正して正解）。**`_elUkiAltRow` の diff は逆向き（alt − cur）** なので取り違えないこと。
  - 母数＝`_alAddPool`（**根拠セレクタ通過後**の応用〇・浮き足/RN除外＝推奨応用αと同じ母数）。recoFn の母数＝`_selSigRecs`（根拠で絞らないシグナル全体＝基本α履歴は根拠に依らない・既存規約 app-06:7805）。
  - `_elKabuRecoBaseFn` が「その日より前」だけで算出するので **look-ahead 無し**。損切り値は記録の採用値のまま両側に使う＝αだけの比較。
  - 片側がエントリー不成立でも**0円で両側に算入**（2026-07-27の🔁応用α換算と同規約）。真の比較不可は推奨基本αが出ない日だけで、その行は `opacity:0.45` で薄くし合計から除く。
  - ⚠️旧 `_elAddAlphaSectionV2`（app-06:3267）の「🎯 足して正解だったか」は **2026-07-13以降どこからも呼ばれていないデッドコード**。今回も復活させていないので、似た機能を探すときに間違えて拾わないこと。
  - **2026-08-18e 📡シグナル総合にも設置**（`_SIG_TABS` の `["spn","🩹 補正要否"]`）。母数＝全銘柄の応用〇プール・根拠セレクタは `alphaReasonFil` をα値タブと共有。⚠️こちらは第6引数 `byStock=true` で呼ぶ＝**recoFnを銘柄ごとに作る**（全銘柄を1母数にすると混合基本αとの比較になり反実仮想が壊れる）。

- **app-04.js 日替わり銘柄の前日引き継ぎ 2026-08-18**: `_dsSeedMark` / `_dsTodayStr` / `_dailyStockPrevList` / `_dsShouldSeed` / `_dsSeedFromPrev`（`_dailyStockToggle` の直後）＋ `DayView` の `useEffect(...,[date])`。今日以降の日を開いたとき、未選定なら**その日より前で選定のある直近日**の選定を既定として入れる。
  - ⚠️**過去日は絶対に触らない**。`dailyStock` は合計損益の算入判定の正本なので、遡ると過去の合計が変わる。
  - ⚠️印は `data.dailyStockSeed[日付]=1`（新しいトップレベルのマップ・汎用マージで同期）。**自動で入れたときと手で指定/解除したときの両方**で立てる＝全部外した日を開き直しても復活しない（`_dsWrite` は0件でキーを消すので `dailyStock` だけでは「未選定」と「全部外した」が区別できない）。

**📥 確定値で入るべきか 2026-08-20 / 2026-08-20b（⚠️2026-10-19 タブごと削除＝以下の定義は存在しない）**: `_EL_CE_NOTE`（見出し下の※注記）, `_EL_CE_SKIPLBL`（母数外の理由ラベル low/noconf/noep/noamt/shift/**fillEq**）, `_elConfEntRow(r, aiOf)`（1記録の比較行＝EP足の確定値を建値にαを差し替えて`_elHoldFinalParts`を再計算。返り値 {a,c,gain(①),cur,alt,diff,d2(②),curStop,altStop,skip}）, `_elConfEntAgg(rows, withLow)`（集計。withLow=確定値<EPの行を「確定値方式では見送り0円」として両側に算入。**内訳①②とcore/coreNは確定値≥EPの行だけ**）, `_ElConfEntSection`（セクション本体・母数トグルを持つのでコンポーネント。props recs/aiOf/secH/th/**recTable**/title?）。**設置＝💰損益タブ（全銘柄合算）の新タブ「📥 確定待ち」（`view==="ce" && _isAllStock`・📊集計の右）の1か所**。記録一覧は**標準の損益テーブル `_recTable("full")` に比較4列を差し込んだもの**（`extra` 引数・`at:10`＝想定損益・詳細の直後）。詳細は変更ログ 2026-08-20b を参照。

## app-07.js (元 L31105-36524)
useModalBack, **_snNiCatHit（shvExtraCatsの突合。keep.cat/keep.subを先に見て旧cat/ni.subCatも併用 2026-08-03e）**, _shvIsStockNewsTag, _csCollectNewsForStock, _ntExtractStockFromTag, _aggregateBarsToDaily, ChartSectionDailyCandle, _parseDailyCsv, _bizDaysBetween, _dcVerifiedStocks, _dcSaveCsvToFb, _dcLoadCsvUploadedAt, _dcLoadCsvFromFb, _dcCacheLoad, _dcCacheSave, _calcEMA, _pickPriceStep, DailyCandleChart, _nhvUpdateNi, _nhvDeleteNi, _nhvCollectFlat, NewsHistoryView, _shvCollectFlat, _shvCollectSoukatsu, _shvTogPin, _shvAppendToToday, _SummaryCard, SummaryHistoryView, SI_DEFAULT_TAB_NAMES, SI_TEMPLATE_TAB_NAMES, _siFormatRelTime, _siGetTabs, _siSetTabs, _siGetTabContent, _siUpdateTabContent, _siAddTab, _siDelTab, _siRenameTab, _siReorderTab, _siCopyFromOtherStock, StockInfoTabsManagementModal, _renderUnsavedDialog, MemoEditableField, StockInfoSection, StockHistoryView
**2026-08-03e NewsHistoryView を保存済みライブラリに**
- `_nhvCollectFlat(trades)`＝カテゴリ引数を廃止し**全カテゴリを串刺し**で収集（クローンは同日1枚）。`NewsHistoryView`は`keep`のある記事だけを並べ、**カテゴリ（未分類を含む）／サブ／銘柄（銘柄なしを含む）**で絞り込む。分類は`keep.cat`/`keep.sub`/`keep.stocks`が正本。
- 記事★(`starred`)トグルと「★星のみ」絞込、サブの`<select>`、`_nhvAddNiToDate`＋「+今日に追加」は撤去（保存前の札は一覧に出ないのでボタンが成立しないため）。カードには保存分類バッジと「解除」（keepごと外す＝記事はその日のボードに残る）を追加。ピン留め(`ni.pinned`)は従来どおり。
- `_csCollectNewsForStock`（銘柄の関連ニュース）は`custom.stockSubCatRefs`の代わりに**記事の`keep.stocks`**で突合。StockInfoSection側の集計も同様。


## app-08.js (元 L36525-37896)
HomeEventFormModal, App

**【ホームヘッダの月次表示 2026-08-17】`App` 内: `_mAgg`＝`_snMonthPnlAgg(data,cY,cM)`（app-05）を呼ぶだけに縮小（旧＝data.chartsを自前走査して`realizedPnl`だけ合計していた）／`_homeChips`＝4チップの定義配列（損益・取引・勝率・**営業日**。各チップ `{la,v,c,sub,subGrade,title}` の2段構成で、下段の小書きは「1日あたり」＝**経過営業日 `bizDone` で割る**。グレードバッジは1日あたりにだけ付ける＝月の合計額に通常スケールを当てても全部Sになるため）／月見出し行の `»` と `今日` ボタンの**間**に営業日数ピル（`_snBizDaysLabel`）。

**【ホームヘッダの配置 2026-08-18】`App` 内: KPIチップ行と入口ボタンを**別コンテナに分離**（旧＝同じ `flexWrap` 行に同居）。外側は `{flex:"1 1 100%"}` だけの素の入れ物で、中に2行を縦に積む。
- ①**チップ行**＝`{display:"grid", gridTemplateColumns:…, gap:8, alignItems:"stretch"}`（`_homeChips` 5枚）。**flexではなくgrid**＝列が伸縮して常に全幅を埋めるので、右余白が出ず折り返しも起きない。
  - 列指定は `IS_TOUCH ? "repeat(auto-fit,minmax(130px,1fr))" : "minmax(0,1.25fr) minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)"`。損益・実現だけ1.25倍幅。
  - ⚠️**`minmax(0,…)` を外してはいけない**。`1fr` の既定は `minmax(auto,1fr)` で列が中身の最小幅より縮まず、狭い窓でヘッダごと横にはみ出す。
  - ⚠️タッチ端末を `auto-fit` にしているのは、iPad縦で5列に潰さず2〜3列へ折り返させるため。
- ②**ボタン行**＝`{display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", marginTop:8}`。記録帳・ニュース一覧・メモ·アイディア一覧を左、**`＋予定` にだけ `marginLeft:"auto"`** を付けて右端へ隔離（唯一の「作る」操作なので押し間違い防止）。
- ⚠️`_mChipMinH`（チップ高さの決め打ち）は**廃止**。行が独立して `alignItems:"stretch"` が使えるようになり、いちばん背の高いチップに他が自動で揃うため。
- 実測（幅700〜1920pxで確認）: チップは**常に1段・グリッド幅＝利用可能幅ちょうど（右余白0px）・横スクロールなし**。`＋予定` の右端はグリッドの右端とpx単位で一致する。

## app-09.js（新規 2026-08-05・分割前コードには対応部分なし）
`_dtsYmToIdx` / `_dtsIdxToYm` / `_dtsYmLbl` / `_dtsMonthCount` / `_dtsPickByYm` / `_dtsNumOrNull` / **`_dtsSimulate`（計算コア）** / `_DTS_SENS` / `_dtsSensitivity` / `_dtsFmtYen` / `_dtsFmtMan` / `_dtsFmtPct` / `_dtsUseTone` / `_dtsInitCfg` / `DtsNum` / `DtsYm` / `_dtsSec` / `_dtsRow` / `_dtsLbl` / **`_dtsAlphaMark`（丸囲みα）/ `_dtsSwitchRow`（⑤の切替）** / **`DaytradeProjection`（UI本体）** / `_dtsHeader` / `_dtsSummaryCards` / `_dtsXLbl` / `_dtsSvgText` / **`_dtsChartAssets` / `_dtsChartPower`（自前SVGグラフ）** / `_dtsLegend` / **`_dtsHitIdx` / `_dtsTipD` / `DtsChartBox`（ホバー）** / `_dtsCharts` / **`_DTS_UP`/`_DTS_DOWN`/`_DTS_ZERO`（表の配色）/ `_dtsAlign` / `_dtsOut` / `_dtsRest` / `_dtsFlow` / `_DTS_W_TONE`/`_DTS_W_FLOW`** / `_dtsTable` / **`_dtsWarnBox`（効いていない前提の警告欄）** / `_dtsMarks` / `_dtsReachTarget` / `_dtsSensTable`

⚠️ **この索引は 2026-08-06 の点検で実体に合わせた**。以前ここに載っていた `_dtsNiceMax` / `_dtsDelta` / `_DTS_W_DELTA` は**存在しない**（前2つは削除・最後は元から宣言が無くコメント内の言及だけだった）。同じく `_dtsStepBaseNote` / `_dtsMaxNote` も**廃止済みで実体は無い**（下の 2026-08-05L・2026-08-05z の記述は当時の履歴）。`summary.stepOrigin` / `summary.injFloor` / `summary.grade` も読み手が無いまま残っていたので削除した。

**📈 損益推移シミュレーター 2026-08-05** — 記録帳の💰損益タブ（全銘柄合算）、🧮シミュの右のタブ。前提を入れて資金・株数・生活口座・総資産の月次推移を出す。**実績の集計ではなく将来の見通し**。

- **🔧 調整案 2026-08-06H**: `_DTS_SAFE_USE` / `_dtsScore` / `_dtsCfgClone` / `_dtsSetPath` / `_dtsRange` / `_dtsLeverDefs` / `_dtsSweep` / `_DTS_ADV_MIN` / `_dtsAdvice` / `_dtsAdviceBox`（`_dtsSensTable` の直前）。入力を1つずつ動かして総当たりし、**安全条件（保証金不足0ヶ月・余力使用率95%未満）を満たす中で**期末総資産が最大になる値を出す。詳細は変更ログ 2026-08-06H。

- **タブ名と見出し 2026-08-05u**（ユーザー要望）: タブのラベルを「📈 損益推移」→**「📈 損益推移シミュレーター」**（`_tabs` の `_isAllStock` 分岐・app-06.js:5992）。合わせて本体の上にあった**青い説明ヘッダー（「損益推移シミュレーター ― 資金・株数・生活費の月次推移」＋前提の説明文＋オレンジの注記）を撤去**（app-06.js:7811付近）＝タブ名で分かるので見出しが二重だった。タブのピル列はラベルの絵文字を落として表示する（`kv[1].slice(indexOf(" ")+1)`）ので画面上は「損益推移シミュレーター」。ピル列は `overflowX:auto`＋`flexShrink:0` なので長いラベルでも折れずに横スクロールになる。

- **⚠️読み込み順**: `index.html` 末尾で **app-06.js の直後・app-07.js の前**に読む。番号順（app-08の後）に置くと、app-08.js の `render()` が即実行されるためタブを開いた瞬間に `DaytradeProjection` が未定義になる。グレード判定に app-05.js の `_profitGradeFromPnl` / `_elHoldGradeBadge` を使うので app-05.js より後であることも必要。`sw.js` の `APP_SHELL` にも要追加。
- **口座モデル＝A**（ユーザー決定）: 利益(税引後) → 生活費を先に引く → 余剰を生活口座へ積立（目標残高まで） → あふれた分が取引資金。モデルB（生活口座から生活費を出す）とは**総資産の推移が完全に一致**する（差は残高の内訳と「生活口座が枯れるのが見えるか」だけ）ので、足すなら月次ループ⑤⑥の2行の差し替えで済む。
- **収益の単位＝1日あたり円/100株換算**。アプリ既存のグレード（`_profitGradeFromPnl` S=2501〜/A=2001〜/B=1001〜/C=1〜）と同じ土俵なので、記録帳の実績をそのまま既定値にできる。月次は `1日額 × 営業日数` で内部換算する（月額で持つと実績と単位が食い違って自動入力できない）。オートフィル値は app-06.js の描画分岐（`view === "proj"`）で `_elHoldFinalParts(...).main` の合計 ÷ 記録のあった日数として作り `actual` propで渡す。**最終損益は値幅×100で既に100株換算なので株数で割り直さない**。実現損益ではなく最終損益を使うのは実現損益がほぼ未記録で母数にならないため。
- **月次ループ①〜⑥は順序を変えると結果が変わる**（仕様として固定）。①外部資金投入 ②株数決定 ③損益 ④支出 ⑤積立 ⑥確定。
- **株数ラダー**: `floor(max(0, 前月末capital − base) / stepAmount)` の**累積判定なので端数は自動で次段へ繰り越す**（別処理は不要）。判定は**前月末の資金**（当月の利益は含めない）。資金が減っても下げない（ラチェット）。**外部資金の投入月に `base`/`baseShares` を張り替える**＝これが無いと投入額を利益と誤認して株数が跳ねる。
  - **🔴⑧で株数を置き直したら段の基準株数もそこへ乗せ替える 2026-08-05C（挙動変更・ユーザー報告「上がるべきところで上がらない」）**。2026-08-05A で⑥の起点を生かした結果、ラダーが**②の基礎取引株数から数え直す**ようになり、⑧で増やした株数に計算が追いつくまで段が全部潰れていた。実測（起点210万・刻み20万・②600株・⑧で1,000株）＝**資金が218万→310万と4.5段ぶん増えても8ヶ月間1,000株のまま**。
    - 修正＝`baseShares = sa − floor(max(0, 投入直後の資金 − base)/刻み) × 刻み株数`。**base（⑥に入れた額）は動かさない**ので注記に出す起点はユーザーが打った数字のまま。
    - ⚠️**引き算が要**＝投入直後にすでに乗っている段を引かないと同じ段を二重に数えて跳ねる。実測: 起点210万・資金491万で1,800株の状態から2,500株を指定すると、引かなければ14段(+1,400株)が上乗せされる。引いた結果 12月＝2,900株＝資金+80万(4段)ぶんだけ増える正しい値。
    - 修正後: 11月1,000株 → **12月1,100株**（前月末235万＝1段越え）→ 以降きちんと段が進む。起点空欄の経路は不変（期末577.66万・株数推移とも一致）。
  - **🔴⑥の起点を明示している時は⑧が起点を上書きしない 2026-08-05A（挙動変更）**（ユーザー指摘）。2026-08-05z では「⑧が起点を張り替えるのは正しい挙動・注記が不足しているだけ」と判断したが、**それだと⑥に何を入れても結果が1ビットも変わらない**（実測: 起点210万／335万／500万／999万で株数推移が完全に同一）。ラベルが「月末の資金口座が◯万円になった次の月から」と言っている以上、入れた額が使われないのは仕様として通らないので**計算を変えた**。
    - `stepBase` が**明示されている → ⑧は `base`/`baseShares` を一切触らない**。起点は「口座がこの額になったら」という**絶対の水準**で、投入で勝手にズレてはいけない。
    - `stepBase` が**空欄 → 従来どおり⑧が両方張り替える**。空欄＝「開始時の資金が暗黙の起点」なので、張り替えないと投入額を利益と誤認して段が跳ねる（レビューの設定なら+70万＝3.5段＝+350株の幽霊）。**この経路の結果は変更前と完全一致**（回帰なし）。
    - ⚠️**⑧の「投入直後の株数」を `baseShares` に焼いてはいけない**＝すでに稼いだ段と**二重計上**になる（起点210万・資金300万で1,000株の時に投入して1,200株指定すると、8段ぶんが上乗せされて2,000株に飛ぶ）。代わりに②のラチェット `shares = max(want, prevShares)` が**下限**として受け止める。`sum.injFloor = {ym, shares}` に記録して注記で「◯株を超えるまではその値のまま」と説明する。
    - ⚠️**保存済みの `dtsCfg` で `stepBase` に値が入っている人は結果が変わる**（今まで無視されていた値が効き始めるため）。空欄の人は不変。
    - 検証: 起点210万で 2027/08 に1,100株へ進む＝**外部レビュー §4 が「注記どおりに読めばこうなるはず」と書いた予測と一致**。起点335万・500万では期間中1,000株のまま＝「その額に届くまで増やさない」がそのまま出る。
  - **⑧の起点リセットを注記に明示＋実効起点を表示 2026-08-05z**（外部レビュー `simulator-step-amount-review.md` §6・§9-A の指摘）。**⑧で外部資金を投入すると `base`/`baseShares` が投入直後の資金・株数へ張り替わり、⑥に入れた起点は捨てられる**。投入が期間の前半にあると⑥の起点が結果に一切効かなくなる（**実測: 起点を210万→1,000万にしても出力が1ビットも変わらない**＝実質デッドインプット）。挙動自体は正しい（張り替えないと投入額を利益と誤認して段が跳ねる。レビューの設定では+70万＝3.5段＝+350株の幽霊が乗る）ので**注記が実装に追いついていないだけ**と判断し、計算は一切変えずに表示だけ直した。
    - `_dtsSimulate` が `sum.stepOrigin = {ym, capital, shares, fromInjection}` を返す。⚠️**張り替えた本人（①の投入分岐）が記録する**＝投入直後の資金はその月までシミュを回さないと出ないので、入力欄側で再計算すると本体とズレる。`_dtsStepBaseNote(cfg, res)` はこれを読むだけで**絶対に自前計算しない**。
    - ⚠️**⑧由来の起点は円単位で出す**（`_dtsFmtYen`）。投入直後の資金は計算結果なので `2,182,488円` のような端数になり、「218.2万」と丸めると次の閾値を手で足せない（レビュー §6-3-2 の指摘そのもの）。⑥に手入力した起点は丸い数字なので万表記のまま。
    - 投入直後がすでに上限株数なら「次に段が上がるのは…」ではなく「すでに上限株数なのでこれ以上は増えません」。
    - 検証: レビューの16ヶ月設定で `stepOrigin.capital === 2182488`／1段目の閾値 `2382488` がレビューの手検算と一致。期末577.66万・株数推移とも**変更前と完全一致**（回帰なし）。
  - ⚠️**2段飛びは「余剰が刻みの2倍あるから」ではない**（レビュー §7-1 の原因説明は誤り）。段は `floor((前月末資金 − 起点) / 刻み)` の**累積**なので、**端数の繰り越しが境界を2本またぐと1段ぶんの増加でも2段上がる**。実測: 2027/03末→04月は生の段数 3.853→5.175（資金増加は26.44万＝**1.32段ぶん**）で 1,300→1,500株。刻み額をどう変えても防げず、止めたいなら「月あたり段数の上限」を別に持つしかない。
  - **⑥のラベルを「月末の資金口座が◯万円になった次の月から◯万円増えるごとに」へ 2026-08-05y**（ユーザー要望）。⚠️**表記だけの変更で計算は1行も変えていない**＝元から「前月末の資金で判定→当月に反映」なのでユーザーの言う規則と同一。実測で確認済み（起点210万・刻み25万・基礎600株で 8月末210万→9月末236万→**10月に700株**）。旧ラベル「資金口座◯万円から」はいつの資金で判定していつ反映されるかが読めなかった、というだけ。セクション副題からも「判定は前月末の取引資金」を落とした（ラベルが言っているので二重）。
  - **起点を明示できる `cfg.stepBase` 2026-08-05v**（ユーザー要望）＝⑥の先頭「資金口座◯万円から」。`base = (stepBase != null ? stepBase : capital)`＝**未入力(null)なら従来どおり開始時の取引資金**なので保存済み `dtsCfg` は挙動不変。単位は②取引資金に合わせて**万円**（`unit:"man"`）。**⑧の投入月の張り替えは stepBase より優先**（投入は利益ではないので基準点ごと更新する）。
  - ⚠️**stepBase は「その資金だった時が②の基礎取引株数」という後付けの基準点**＝今の資金が起点より多いと**初月からいきなり段が乗る**（130万・600株・刻み25万で起点100万なら初月700株）。驚かせないよう `_dtsStepBaseNote(cfg)` が⑥の下に初月株数を先出しする。**この注記は本体②と同じ式（floor→上限クランプ→ラチェット）で計算する**＝別式で書くと表と食い違う。開始月に⑧の投入があるとその月は②を通らない（①で指定株数へジャンプ）ので警告は出さない。
  - ⑥の**万円欄の▲▼刻みは 1万円**（`step:1`・2026-08-05v にユーザー要望で 5→1）。株数欄は 100 のまま。
- **社会保険料は生活費の期間別の行に足す**規約（別枠を持たない）。これで依頼メモ§8の期待値を完全再現できることを確認済み。
- **余力使用率で行を色分け**（〜70%緑／〜85%無地／〜95%黄「警戒」／95%超 赤「危険」／バッファ<0 は「保証金不足」で最優先の赤）。株価6,500円・保証金率30%だと100株あたり必要保証金195,000円なので、刻み250,000円では**1段ごとにバッファが55,000円しか増えず使用率が90%台で高止まりする**（検算で判明）。入力欄⑦にこの差額を出している。
- **入力欄の▲▼ 2026-08-05**（ユーザー要望）: `DtsNum` が既存の共通部品 **`_stepBtn`（app-05.js:6232）** を使う＝押しっぱなしで**350ms後に80ms間隔**の連続増減・`pointerup`/`pointercancel` で停止。app-05.js は app-09.js より先に読まれるのでそのまま呼べる。
  - **⚠️長押しリピートは pointerdown 時点のクロージャを `setInterval` で呼び続ける**ので、`props.value` を直接読むと初回の値のままになり**1段しか進まない**。`DtsNum` は `useRef` で最新値を保持して読む（app-04.js:4041 の推奨基本α欄と同じ理由・同じ対処）。`onChange` 側は `setCfg` の関数アップデータなので古いクロージャでも安全。実測: 8.1秒の長押しで +97（理論値98）。
  - **`props.step` は表示単位で渡す**（`unit:"man"` なら `step:1` が1万円）。内部で `×10000` して円に直す。**`step` 省略＝ボタンを出さない**＝「いじらない欄」の意思表示。現在ボタンが無いのは**税率**と**委託保証金率**の2つだけ。
  - 刻み（ユーザー指定）: ①月間営業日 `1` ／ ②取引資金・生活口座 `1`(万円)・基礎取引株数 `100` ／ ③1日あたり `100`(円) ／ ④生活費 `1`(万円) ／ ⑤積立 `1`・目標残高 `5`(万円) ／ ⑥刻み額 `5`(万円)・株数と上限 `100` ／ ⑦メイン株価 `100`(円) ／ ⑧投入額 `5`(万円)・直後の株数 `100`。
  - `min` 既定0（`min:1` は月間営業日だけ）。空欄（無制限）から▲を押すと0起点で1段ぶん入る。
- **🎯グレード感度表（`_dtsSensTable`）**: 1日あたり成績だけを `_DTS_SENS`（C=500 / B=1,500 / A=2,250 / S=3,000）に差し替えて同じ前提を回し直し、期末を比較する。
  - **「◯◯株に届く月」に到達月の差 2026-08-05b**（ユーザー要望③）＝実績の本(`self`)を基準に「**5ヶ月早い**（緑）／◯ヶ月遅い（赤）／同じ（灰）」を（）で併記。**実績自体が期間内に届かない場合は差を出せない**ので「（実績では届かない）」と添えて月だけ出す。
  - 目標株数は **`_dtsReachTarget(cfg)`**＝既定1,000株。ただし**基礎取引株数がすでに1,000株以上だと全部の本が初月到達になって列が死ぬ**ので、その時は次の500株刻みへ繰り上げる。見出しにも実際の目標株数を出す。
- **月次テーブル（`_dtsTable`）の配色と縦ぞろえ 2026-08-05w**（ユーザー要望）:
  - **配色は株式の慣習＝増える赤／減る・出ていく緑**（`_DTS_UP` #B91C1C・`_DTS_DOWN` #047857・`_DTS_ZERO` #9CA3AF）。⚠️**`_dtsDelta` は元が緑↑・赤↓で逆だったので反転した**。記録帳の比較データ（`_elDayStockBenchV2`）が「↑赤=良い方向」なので、この表だけ逆だと同じアプリで符号の読み方が食い違う。適用先＝株数（増えた月だけ赤・**旧「↑」記号は廃止**）／生活費・積立（`_dtsOut`＝「−◯万」緑・0はグレーの素の0）／残金（`_dtsRest`）／月末取引資金の（↑◯万）。
  - **「残金」列を生活口座の右に新設**＝`r.toCapital`（＝手取り−生活費−積立＝その月に取引資金へ残った額）。値は既に `_dtsSimulate` が持っていた（2026-08-05 に列として出したが caf8857 で（↑◯万）へ一本化した経緯あり）。合計行用に `sum.toCapital` を追加。⚠️**投入月だけ `capitalDelta` と食い違う**＝差が投入額そのもの（残金は自力で積んだ分だけ）。
  - **数値の縦ぞろえは `_dtsAlign(main, extra, exW)`**＝セルを［数値］［**固定幅の添え物枠**］に割る。**バッジの無い行にも同じ幅の空枠を置く**のが要で、これが無いと「（↑9.1万）」「警戒」の文字数ぶん数字の右端がずれる（td を `textAlign:right` にするだけでは揃わない）。`exW` は列内で最長の添え物に合わせる＝`_DTS_W_DELTA`(62)は合計行の「（↑396.7万）」、`_DTS_W_TONE`(56)は「保証金不足」。**開始時行・合計行にも同じ空枠を入れる**（入れ忘れるとその2行だけずれる）。列追加に伴い table の `minWidth` は 780→880。
  - 検証＝実マウントでRange計測。全10列×14行（開始時＋12ヶ月＋合計）で数値の右端が**列ごとに単一値**（例: 月末取引資金 803px×14・余力使用率 959px×14）。
- **全面バグ点検 2026-08-05B**（ユーザー依頼「不具合・バグ・不整合がないか徹底的に」）。app-09.js 全962行を読み、疑わしい箇所を**推測でなく実際に `_dtsSimulate` を叩いて**確認した結果の修正。
  - **⑧の「投入直後の株数」が今より少ないと株数が1ヶ月だけ落ちて翌月跳ね上がっていた**（実測 1,500→**700**→1,700）。⑥の「資金が減っても下げない」に反する。`shares = sa` の素の代入にラチェットを掛け、下回って無効化された時は `warnings` で知らせる。
  - **⑧の投入年月が期間外だと完全に黙殺されていた**（500万・3,000株を入れても影響ゼロ・警告なし）。`warnings` に出す。
  - **⑤「目標まで全額」＋目標残高が空欄＝取引資金が永久に増えない**（実測: 資金300万のまま6ヶ月・生活口座だけ55万→228万）。placeholder が「無制限」なので害が無さそうに見える罠。`warnings` に出す。
  - **`_dtsOut` が負の生活費を「0万」と表示していた**＝生活費に −10万 と打つと**表は0万なのに計算は−10万で回る**（残金が10万増える）＝表が計算に嘘をつく。負は「＋◯万」赤で出す。
  - **`_dtsFmtMan` の負値だけ半角ハイフン**で、`_dtsOut`/`_dtsRest` の全角「−」と同じ表の中で混在していた。全角に統一。
  - **注記の「次に段が上がるのは起点+1刻み」は1段でも進むと嘘**（段は起点からの累積なので2段目は+2刻み）。「最初に段が上がるのは…（2段目は◯円）」へ。
  - **グレード感度表の1行目が「実績 ◯円/日」**と出していたが、これは③に入っている**前提値**で実績ではない（保守的に実績より低く置くのが普通なので事実と違う数字を実績として提示していた）。「今の前提」へ。ツールチップと「実績では届かない」も同様。
  - **感度表の「今との差」の色が月次表と逆**（＋が緑）。2026-08-05w で決めた 増える赤／減る緑 に統一。
  - **`_dtsWarnBox`（新規）**＝「⚠️ 効いていない前提」欄。`sum.warnings` を出す。⚠️**節目(marks)とは分ける**＝marksは時系列の出来事、warningsは時点を持たない設定の不備。警告ゼロなら何も描かない。
- **全面バグ点検の第2弾 2026-08-05D**（「ほかに直すところは？」）。1弾で「許容」と書いた分も含めて再検証し、**黙って握り潰される入力**を全部潰した。
  - ④⑤の**期間より後ろの `from` 行は一度も選ばれない**（`_dtsPickByYm` は「from が当月以前で最も新しい行」を採る）。実測: 2030-01の40万円行を足しても各月10万円のまま・警告なし。→ warn。
  - ④⑤に**同じ `from` の行が2つあると後ろが必ず負ける**（`fi > bestIdx` の厳密比較で先勝ち）。実測: 10万と30万を同月に置くと10万が採用。→ warn。
  - **上限株数が②の基礎取引株数より小さいと一度も効かない**（ラチェットが勝つ）。実測: 上限500株・現在2,000株で2,000株のまま。→ warn（株を減らしはしないので挙動自体は正しい）。
  - **⑦保証金率0%／⑥刻み額0円は黙って既定値（30%・25万円）で計算されていた**＝`+cfg.X || 既定` の副作用で、入力欄の数字と計算に使う数字が食い違う。→ warn（0では割れないので既定に戻す挙動自体は維持）。
  - **保証金不足の節目を連続区間で1行にまとめた**（実測10行→1行「2026年9月〜2027年6月（10ヶ月） 最大◯円」）。金額は区間で最も不足した月。
  - **取引資金がマイナスに落ちる月**を🛑で別途1行出す（保証金不足より重い）。最初の1回だけ。
  - ⚠️**「最初の行が開始月より後」は警告にしない**＝「積立は11月から」は正当な設定で実際にユーザーの前提がそれ。意図どおりの設定を警告欄に出すと狼少年になり本物が読まれなくなる（一度入れて外した）。
  - 2026-08-05F に残りも対応（下記）。
- **右軸（株数）の目盛りを丸い株数にし区切り線を追加 2026-08-05E**（ユーザー指定「株数の区切りは100・500・1000台だけ」「100ごとに点線・500ごとに実線」）。旧は `_dtsNiceMax(maxS)` を機械的に4等分＝2,500株なら **625 / 1,250 / 1,875** という実際には建てられない株数が並び、区切り線も無かった。`SPAIR`（実線/点線の組）から**実線が8本以内に収まる最小の組**を選ぶ＝`[[500,100],[1000,200],[2000,500],…]`。⚠️**組で持つのは 2000/400 のような半端な点線刻みを作らないため**（単純に major/5 にすると割り切れない）。実測: 期末2,500株で 0/500/1,000/1,500/2,000/2,500。
  - ⚠️**2026-08-05G に区切り線だけ撤去した**（ユーザー指定）＝左軸のグレーの線と二重になって画面が線だらけになったため。**刻みの選び方（SPAIR）は残す**＝消すと625株のような目盛りに戻る。右軸は目盛りの数字だけ。
- **月次テーブルの列を組み替え＋税率クランプ＋グラフの負値対応 2026-08-05F**（ユーザー指定）。
  - **税率を 0〜90% にクランプ**して範囲外は warn。旧は無制限で、200% と打つと手取りがマイナス＝「利益を出すほど資金が減る」推移が黙って出ていた（落ちないので気づけない）。
  - **総資産グラフが 0 より下も描く**。旧は 0 起点固定で `Math.max(0, …)` により**マイナスの月は棒の高さが0にクリップされて画面から消えていた**＝いちばん見たい破綻月が無表示。`minT` を見て下側にも段を取り、資金マイナスの棒は**赤**（#FCA5A5）で下向きに描く。⚠️生活口座はマイナスの棒の上には積まず**ゼロ線から積む**（マイナスの上に積むと総資産の位置に浮いて何を見ているか分からない）。⚠️**株数の軸は金額のゼロ線と原点を揃える**（`ys` を `yz` 基準に）＝マイナス域があるとき株数だけ下へ伸びるのを防ぐ。マイナスが無ければ `yz` は描画域の下端なので**従来の式と完全に一致**する。
  - **列の変更**: 「損益分岐/日/100株」を廃止／「残金」→**「残金（取引資金組入）」の2行見出し**（`th` が要素配列も受けるようにし、キーは第3引数で明示）／「月末取引資金」→**「取引資金」で「月初 → 月末」表記**（（↑◯万）の差分バッジは廃止＝同じ数字が残金列にあるため）／その右に**「信用余力」列を新設**（同じ「月初 → 月末」表記）。
  - **信用余力＝委託保証金 ÷ 委託保証金率 − 建玉金額**。`rows[].powerOpen`/`powerEnd` を追加＝建玉はその月の株数で固定なので、月内で動くのは資金の分だけ。検算: 資金130万・600株・株価6,500円・率30% → 130万/0.3 − 390万 = 43.3万。
  - **`_dtsFlow(a, b)`（新規）**＝「月初 → 月末」の2値セル。⚠️**両側とも固定幅の右寄せ**にする（`_DTS_W_FLOW`）＝そうしないと矢印の位置が行ごとにずれて数字が縦に揃わない。
  - `_DTS_W_DELTA` と `_dtsDelta` は（↑◯万）の廃止で**未使用**になった（関数は残置）。table の `minWidth` は 880→980。
- **「残金を全額 生活口座へ」の切替を選べるようにした 2026-08-05L**（ユーザーと構想を詰めて決定）。2026-08-05J の「株数が⑥の上限に達したら」を一般化したもの。
  - **`cfg.livingSwitch = {mode, shares, capital, ym}`**。mode＝`off` / `shares`（株数が◯株に達した次の月から）/ `capital`（取引資金が◯円を超えた次の月から）/ `ym`（指定の年月から）。UI は **`_dtsSwitchRow`（新規）＝⑤の中**。
  - ⚠️**置き場所は⑤**＝これは「お金の行き先」の話。⑥（株数の話）ではない。旧版は**⑥に注記だけ置いて処理は⑤にある**という捻れだった（⑥からは注記を全撤去）。
  - ⚠️**判定は月末の値・効き始めるのは翌月**（決定①）＝⑥の「月末に◯円になった次の月から」と作法を揃えた。**旧実装は到達した当月から効いていて食い違っていた**。実測: 10月に2,500株到達 → 10月の残金49.7万は取引資金へ入り、**11月から残金0**。
  - ⚠️**年月指定だけはその月から**＝絶対指定なので「達した翌月」の概念が無い。
  - ⚠️**一度成立したら戻さない**（決定②）。資金トリガーは条件を割りうるが、往復させない＝「もう十分だから生活へ回す」という意思決定なので。
  - **目標残高は無視して積み続ける**（決定③）＝⑤の目標残高はあくまで積立の目安で役割が違う、というユーザーの整理。
  - **株数モードの既定値は⑥の上限**（決定④）＝`shares` 空欄なら `maxShares` を使う。placeholder にも出す。
  - 切り替わった月を🚩節目に1行（決定⑤）。実測「2027年11月 以降は残金を全額 生活口座へ（株数が 2,500株 に到達）」。
  - ⚠️**保存済みcfgには `livingSwitch` が無い**ので `_dtsInitCfg` の saved 分岐で `{mode:"shares"}` を補う＝**直前の版と同じ挙動**になる既定。ここを `off` にすると保存済みの人だけ結果が変わる。
  - 各モードで条件値が未入力なら warn（「切り替わりません」）。実測4モードとも意図どおり。
- **🔴クラッシュ修正 2026-08-05N**: ⑤の切替を選ぶと `Cannot read properties of undefined (reading 'push')` で画面ごと落ちた。**`var warns = []` の宣言より前に `warns.push` を書いていた**のが原因。`var` は巻き上げで `undefined` になるだけでエラーにならないので、**条件が揃った時（切替の値が未入力の時）だけ**落ちる＝書いた直後のテストをすり抜けた。⚠️**この受け皿への push は必ず宣言より後**に置くこと。回帰確認＝6パターン（各モードの値未入力・`livingSwitch` 自体が無い等）＋UIで4モードを実際に切り替え。
- **切替中の移動を「積立」から外して「残金（生）」で見せる 2026-08-05M**（ユーザー指定）。切替で生活口座へ回った額は**⑤の積立ルールで動いた金ではない**ので、積立欄に混ぜず残金欄に行き先付きで出す。金の流れ自体は変わらず、内訳の呼び分けだけの変更。
  - 行データを `toLiving`（⑤の積立）と **`toLivingSwitch`（切替による全額移動）に分離**。⑥確定は `living += toLiving + toLivingSwitch` / `capital += surplus − toLiving − toLivingSwitch`。summary にも `toLivingSwitch` を追加。
  - 表: 積立欄は切替中**「—」**（0円と「そもそも動いていない」を区別）。残金欄は `_dtsRest(v, sw)` が `sw>0` なら **「54.7万（生）」** を出す。⚠️**色は緑**＝取引資金から出ていく向き（生活費・積立と同じ）。赤にすると取引資金が増えたように読める。
  - ⚠️**合計行の残金は `toCapital + toLivingSwitch`**＝各月の残金欄の足し算。片方だけ足すと列の縦の合計と合わない。
  - ホバー吹き出し（`_dtsTipD`）も同じ読み方に揃える＝表と食い違わせない。
  - 検算: 生活口座の期末 189.4万 ＝ 初期20万 ＋ 積立60万（5万×12）＋ 切替109.4万。合計行の残金 476.9万 ＝ 367.5＋109.4。
- **`_dtsFlow` を縦2行へ 2026-08-05L**（ユーザー提案）。「月初 → 月末」の横並びの列が3つになり表の最小content幅が **915px** まで膨らんで横スクロールが復活したため、`月初` / `→月末` の2行に。⚠️**2行とも同じ固定幅の箱の中で右寄せ**にする＝矢印を2行目の頭に付けても数字の右端が動かないので縦ぞろえは保たれる（実測: 全11列とも右端が単一値）。最小content幅 915→**779**。
- **信用余力を総枠へ・上限到達で全額生活口座・⑧→丸囲みα・理論最大株数 2026-08-05J/K**（ユーザー指定）。
  - **信用余力の定義変更**＝旧「総枠 − 建玉（新規に建てられる残り）」→ **新「取引資金 ÷ 委託保証金率」＝建てられる総枠**（率30%なら資金の3.33倍）。⚠️隣の余力使用率がちょうど `建玉 ÷ 信用余力` になるので2列が直接つながる。検算: 資金139.1万 → 463.7万。
  - **`_dtsMaxNote`（新規）／`_dtsStepBaseNote` は廃止**。⑥の注記はユーザー指定で全部消し、**上限到達時の振る舞い1行だけ**にした。`summary.stepOrigin`・`injFloor` は読み手が消えて未使用になった（`_dtsDelta`/`_DTS_W_DELTA` も未使用のまま残置）。
  - **★株数が上限に達した月から残金を全額 生活口座へ**（⑤の `atMax` 分岐）。上限に張り付くと取引資金を積んでも株数が増えず遊ぶだけなので、**⑤の定額・目標残高より優先**して全額を寄せる（目標残高も超えて積む）。⚠️赤字月（surplus<0）は積み立てない＝0でクリップしないと生活口座が減る。実測: 10月に2,500株到達 → 残金0・積立54.7万・取引資金517.9万で固定・生活口座が129.7→184.4→239.1万。⚠️**この文言（`_dtsMaxNote`）と⑤の `atMax` 分岐は対で変える**（片方だけ直すと表と説明が食い違う）。
  - **⑧ → 丸囲みα**（`_dtsAlphaMark`）。①〜⑦の連番と違う「使わなくてもいい追加の前提」を見た目で分ける。⚠️**丸囲みギリシャ文字はUnicodeに無いのでCSSの円で作る**。画面に出る警告文の「⑧」も「α」へ。
  - **「理論最大株数」列を信用余力の右に新設**＝`信用余力 ÷ メイン株価` を**100株単位で切り捨て**（切り上げると実際には建てられない株数が出る）。⚠️⑥の上限は掛けない＝これは**資金の天井**で運用ルールの上限とは別物。株価0なら null＝「—」。⚠️この列を足して表の最小content幅が 757→**915** に増えた。
- **表の横スクロールを解消＋見出しを右寄せへ 2026-08-05I**（ユーザー指摘）。
  - **原因は `minWidth: 980`**＝2026-08-05F に根拠なく置いた値。**実測した最小content幅は775**だったので、980が「枠が980未満なら必ずはみ出す」状態を作っていた。⚠️**minWidthは実測値に合わせる**（今は700・実測757）。枠760pxでも収まることを確認。
  - **見出しを中身と同じ右寄せに**（年月だけ左）。中央寄せだと、表が枠いっぱいに広がって列が中身より太くなったとき**右寄せの数字だけ右へ流れて見出しから離れる**＝「右寄せすぎる」の正体。`th` に第4引数 `al` を追加。
  - 幅の内訳を詰めた: `_DTS_W_FLOW` 48→41 / `_DTS_W_TONE` 56→44（⚠️これ以上詰めると「保証金不足」や「266.8万」が枠から押し出されて縦ぞろえが壊れる）。padding は 5→6px に**広げた**（数字が詰まって見えるため）。差引で最小幅 775→757。
  - 縦ぞろえは維持を確認＝全10列の数値の右端が**列ごとに単一値**（18行、Range計測）。
- **グラフのホバー表示 2026-08-05H**（ユーザーが4案から**案D＝2カラム**を選択）。両グラフともカーソルを合わせるとその月の内訳が出る。
  - **`DtsChartBox`（新規コンポーネント）**＝グラフ1枚ぶんのホバー状態を持つ。`_dtsCharts` は関数呼び出しから `React.createElement(DtsChartBox, …)` に変更（hooksを使うため）。`draw` propに `_dtsChartAssets`/`_dtsChartPower` を渡す＝描画側は第2引数 `hi`（ホバー中のindex）を受けてクロスヘアと強調を足すだけ。
  - **`_dtsHitIdx(clientX, el, n)`**＝カーソルx → 何月目か。SVGは viewBox 720 幅の100%表示なので**実寸から viewBox 座標へ戻してから**列幅で割る。⚠️`pL=58`/`pR=54`/`W=720` を両グラフと共有＝**ここの余白を変えたら当たり判定もズラす必要がある**（ズレるとカーソルと違う月が光る）。
  - **`_dtsTipD(r)`**＝吹き出しの中身（案D）。左＝損益の引き算／右＝資金と余力／下に余力使用率。⚠️**縦を短く保つのが案D採用の理由**なので、行を足す時は列に振り分けること。投入月は「外部資金◯円を投入」を頭に出す。
  - 吹き出しは**SVGのtextではなくHTMLの絶対配置**＝2カラムの折り返しをCSSに任せられる。⚠️`position:absolute` の親は `overflowX:auto` の**内側**に置く（外だと横スクロール時に吹き出しだけ取り残される）。
  - 端で画面外に出ないよう寄せ方を3段階に切替（実測: 左端 `translateX(0)` / 中央 `-50%` / 右端 `-100%`）。
  - ⚠️**検証時の注意**: Reactの状態更新は非同期なので、`mousemove` をdispatchした直後に同期でDOMを読むと前回の値が見える（一度これで「更新されない」と誤判定した）。**70ms待ってから読む**。また React は `onMouseLeave` を **`mouseout`(relatedTargetが外) から合成する**ので、`mouseleave` をdispatchしても発火しない。
- **前提の保存**は `data.custom.dtsCfg`（💾ボタン）。既存の `stSave`→`fbPut` 経路にそのまま乗るので専用の同期実装は無い。
- **回帰テスト**: 依頼メモ§8の12ヶ月・年間集計・境界ケース（2027-06 の 4.906→4段→1,400株）で **54 pass / 0 fail**。JScript（`cscript`）で `_dtsSimulate` を直接叩く方式。
- **グラフは自前SVG 2026-08-05**（ユーザー要望「視覚的にわかりやすいものもほしい」）。Chart.js/recharts は**使わない**＝ビルド工程なし・`file://` 運用・SWプリキャッシュのためCDNを増やせない。ダークモードは `html.sn-dark` のCSSフィルタ（invert+hue-rotate）が全体に掛かるので **light 前提の色で描く**（個別対応は不要）。
  - `_dtsChartAssets`（W720×**H300**）… 総資産の積み上げ棒（下=取引資金 `#93C5FD` / 上=生活口座 `#FCD34D`・左軸 万円）＋ **株数の階段線**（右軸・`#B45309`）。「資金が増える→株数が上がる」の連動を1枚で見せる。
    - **区切り線は100万円ごとに実線・50万円ごとに点線**（ユーザー指定 2026-08-05b）。旧 `_dtsNiceMax` の4分割はやめた。期間が長く総資産が伸びると本数が増えすぎるので `MAJ=[100万,200万,500万,…]` から**実線が12本以下**になる最小の刻みを選ぶ（点線は常に実線の半分）。`yTop` は刻みの倍数へ切り上げ＝上端の無駄な余白が出ない。
    - 右軸（株数）は左の区切り線とは**独立に4分割**。位置を揃えようとすると刻みが汚くなるので揃えない。
  - `_dtsChartPower`（W720×**H230**）… 余力使用率の折れ線。**70/85/95%の帯と破線**を敷き、点は `_dtsUseTone` と同じ色。目盛りは**25%ごと（左）**、警戒ラインのラベルは**右側**に置く＝左の目盛りと衝突しない。上端は25%刻みで切り上げ。
  - **⚠️軸タイトルは目盛りラベルと同じ x に置かない**（旧実装で「総資産」と「1,000万」、「株数」と「2,000」が重なっていた）。上端の余白 `y=13` に、左タイトルは `x=4` 左寄せ・右タイトルは `x=W-4` 右寄せで逃がす＝目盛りとは列がずれるので絶対に重ならない。検証は `getBBox()` の総当たり交差判定（現在0件）。
  - X軸ラベルは `Math.ceil(n/12)` 件おきに間引く（最長120ヶ月でも潰れない）。`viewBox` + `width:100%` + 親を `overflow-x:auto` ＝横スクロールで縮まない。
- **月次テーブルの列 2026-08-05**（ユーザー指示で3回に分けて調整）。現在の**10列**＝`年月 / 株数 / 税引前 / 手取り / 生活費 / 積立 / 生活口座 / 月末取引資金 / 余力使用率 / 損益分岐`。各列の見出しに `title`（ホバー説明）付き。
  - **出さない列**: 「税」（税額合計はサマリーカード「手取り合計」の下に残存）／「総資産」（＝月末取引資金＋生活口座で両方すでに列にある＝冗長。**サマリーカードとグラフ①には残す**）／「バッファ」（余力使用率と同じことを額で言っているだけ。**保証金不足は節目の警告として残る**）。
  - **「月末取引資金」に先月比** = `capitalDelta` = `capital − 先月末capital`（`_dtsDelta` で「（↑〇万）」）。
  - **旧「残額」列（`toCapital`）は廃止＝先月比に一本化した**（2026-08-05b ユーザー決定）。`toCapital` = `手取り − 生活費 − 積立` は**投入月以外は `capitalDelta` と必ず同値**（差は投入額そのもの）で、2列並べる意味が投入月にしか無かったため。投入は節目に「外部資金◯万を投入」と出るので情報は失われない。**`toCapital` は行データには残してある**ので、復活させたければ列を足すだけ。
  - **合計行（`<tfoot>`）2026-08-05b**（ユーザー要望④）。他の集計表には合計行があるのにここだけ無かった。⚠️**フロー（期間の足し算に意味がある＝税引前/手取り/生活費/積立）とストック（残高＝生活口座/月末取引資金）が混在する**ので、ストック側は合計ではなく**期末の残高**を「期末 ◯◯万」と明記して出す（合算すると無意味な数字になる）。検算: `手取り − 生活費 − 積立 = 取引資金の増加` と `開始生活口座 + 積立合計 = 期末生活口座` の2本が実描画で一致することを確認済み。
  - **表の先頭に「開始時」行**（薄いグレー）＝ `initialShares / initialLiving / initialCapital`。これが無いと1行目の「（↑〇万）」の起点が画面に無い。
  - `_dtsDelta(v, {lowerIsBetter, fmt})` … （）内の差分バッジ。**「増える方が良い」欄にだけ既定で使う**。余力使用率のように下がる方が良い欄は `lowerIsBetter:true` で色が反転する。
  - **サマリーカードは全カードに開始時からの増減を出す**（旧: 期末取引資金だけ「＋◯◯万」で不揃いだった）。カード上に「2026年8月 〜 2027年7月末（12ヶ月）の見通し」の1行。

- **全面点検の中・軽微修正 2026-08-06**（ユーザー依頼「不具合や疑問点を徹底的に洗い出して」→「中・軽微はすべて直して」）。重大9件と要確認3件は**未着手のまま残っている**（下の「未修正で残っている重大」参照）。
  - **入力の生値と実効値を対で持つ**: `daysRaw`/`stepAmtRaw`/`stepShRaw`/`mainPriceRaw`/`mgnRaw` を実効値の隣に置き、**食い違ったら必ず `warns` に出す**。⑥刻み額は 0だけでなく**負も既定値へ**（旧 `Math.max(1, +x || 250000)` は負値だと刻み1円になり株数が 4.5e51 株まで飛んだ）。⑦保証金率は税率と同じ作法で **0%超〜100% にクランプ**。
  - **`summary.eff` / `summary.start` を新設**。⑦の注記・表の開始時行/合計行は**必ずこちらを読む**＝cfg 直読みだと「刻み額 —円 との差 −195,000円」（本体は25万で計算）や、②に −500 と打った時に開始時行だけ「−500株」といった食い違いが出る。
  - **`mgnOk`（株価>0 かつ 保証金率>0）**を導入し、成り立たない時は拘束額・必要保証金・バッファ・余力使用率・理論最大株数を **0ではなく null**（表は「—」）。⚠️0を返すと余力使用率が全月0%で `_dtsUseTone` が緑の「余裕」を出し、株価の入れ忘れが「安全な前提」に見える。
  - **②の判定元を `capital` → `prevClose`（前月末）へ**。同値なので通常月の結果は1円も動かないが、これで**投入月も②を通せる**ようになり、αの「直後の株数」が空欄の月に段を取りこぼさなくなった。基準点の張り替えは②の**後**へ移動（先にやると当月の段が消える）。
  - 警告の追加: ⑤切替の年月が期間外／④⑤の行の年月が空・不正／⑥上限が0以下（＝上限なし扱い）・②と同値／①営業日と⑥刻み株数の0以下。
  - 表示: 積立欄の「—」判定を `toLivingSwitch>0` → **`switched`**（切替中の赤字月だけ「0万」に戻っていた）／合計行の残金を「取引資金組入」と「＋◯万（生）」に**割って**表示／節目の初月の段を「開始時株数 → 新株数」に（旧は「700 → 700株」）／株価未入力時は「バッファ最小」の節目を出さない。
  - グラフ: x軸ラベルを**最終月から逆向きに間引く**（120ヶ月で右端9ヶ月が無名だった）／棒の実頂点でも `maxT` を取る（資金マイナス月に生活口座の棒が軸を突き抜けた）／余力使用率が計算できない月で**折れ線を切る**（黙ってまたいでいた）／マイナス月があるとき凡例に `#FCA5A5` を追加／`onTouchEnd`・`onTouchCancel` で吹き出しを消す。右軸の `SPAIR`（実線/点線の組）は線を引かなくなって点線側が死んでいたので **`SMAJ`（単純配列）** へ。
  - 感度表: 到達目標を②の入力ではなく**シミュ1行目の株数**から決める／③が代表値ちょうど（500/1500/2250/3000）の時に**同一内容の行が2本並ぶ**のを抑止／到達月の（）を中立色に（左隣の「今との差」と赤の意味が反転していた）／ヘッダのツールチップ「実績の前提」→「今の前提」。
  - `DtsNum`: **空欄から▼を押しても0を作らない**（⑤の目標残高＝無制限 が 0＝積立しない に反転し、「生活口座が目標 0円に到達」の節目まで出ていた）。
  - `DaytradeProjection`: `useEffect` で**未編集の間だけ**、同期で後から届いた `data.custom.dtsCfg` を取り込む（旧は `useState` の遅延初期化なので初回マウントの data しか見なかった）。編集したら `dirtyRef` が立って取り込まない。
  - 削除: `_dtsNiceMax` / `_dtsDelta`（呼び出しゼロ）、行データの `capitalDelta`/`ownBase`/`runway`/`bePerDay`/`tied`/`needMargin`/`livingOpen`/`surplus`、`summary.stepOrigin`/`injFloor`/`grade`（いずれも読み手なし）。`_dtsFmtYen` の負値は全角「−」に統一。
  - **回帰確認**: 既定前提・「⑥起点明示＋α投入」・「⑤切替(取引資金)」の3本で期末資金/生活口座/株数/節目が**1円も動かないこと**をブラウザ上で `_dtsSimulate` を実行して確認済み。描画6ケース×7関数のスモークも通過。

- **重大10件の修正 2026-08-06B**（ユーザー指示「重大もやって」）。前日の点検で挙げた重大9件＋報告から落ちていた実績オートフィルの1件。**これで点検で挙がった不具合は全部塞がった**（残りは下の「仕様として確認したいこと」3件のみ）。
  - **①損失の月に税を掛けない**（`tax = (gross > 0) ? gross * taxRate : 0`）。旧は gross<0 で tax も負＝**還付**になり、実測で 税引前 −24.0万 なのに手取り −19.1万（損失が20.3%小さく出る）。負けの前提が丸ごと2割楽観的で、🛑資金が尽きる月も本来より遅く出ていた。損益通算・繰越控除は「他に十分な利益がある」前提の話なので単月モデルには乗せない。
  - **②αの投入で段の端数を捨てない**。旧は無条件に `base = capital; baseShares = shares;` で、投入直前に貯まっていた次段までの端数（最大 stepAmount−1円）が毎回消えた。実測で **100万円を入れると期末 800株 → 600株（昇段ゼロ）＝入れないほうが伸びる**という逆転。⑧で株数を置き直した時(`jumped`)だけ従来どおり起点ごと乗せ替え、置き直していない時は **`base += injected` の平行移動**にして (capital − base) を保つ（baseShares は動かさない＝動かすと二重計上）。
  - **③⑥の上限0を「上限なし」に正規化**（`maxShRaw`/`maxSh` を分離）。旧は 0 のまま `swShares` へ流れ、⑤の切替が「株数が0株に到達」＝**初月末で必ず成立**。上限は効かないのに取引資金だけ凍結する二重の壊れ方だった（実測: 資金134.1万で12ヶ月固定）。
  - **④⑤切替中に「以降は全額が取引資金へ」を出さない**（goal 判定に `!r.switched`）。実際は真逆で、しかも同じ月に正しい切替の節目も並ぶため ym ソートで**誤ったほうが後に読まれて**いた。
  - **⑤年月が空のまま💾保存できないようにした**＋`_dtsInitCfg` を**マージ**へ。旧は `saved.startYm && saved.endYm` のオール・オア・ナッシングで、一度でも空年月で保存すると生活費の期間別行・⑤⑥⑦・αまで全部が初期値へ戻り**復元できなかった**。⚠️マージでは `stepBase:null`(＝開始時)・`maxShares:null`(＝無制限) のような**意味のある null** を既定値で塗り替えないこと。
  - **⑥⑦ app-06.js のタブ遷移**: 銘柄ピル(7899)・📡シグナル総合(7893)に `if (view === "proj") setView("sum")` を追加（`proj` は全銘柄タブ専用なので `_isAllStock` が落ちると**本文が丸ごと真っ白**になっていた）。💰損益ピル(7889)の許可リストに `"proj"` を追加（2026-07-20h に `"sim"` で同じ更新漏れをやった記録がコメントに残っているのに再発）。さらに if/elseチェーンの**最終else**を新設して `_tabBody` が undefined になり得ない形にした。
  - **⑧グラフの目盛り本数に上限**。左軸の刻みを maxT ではなく**上下を合わせた幅(span)**で選び、MAJ を使い切っても収まらない桁は10倍ずつ粗くする。実測で ④生活費に10億円を入れた時の描画要素が **約36,000 → 58**。右軸（株数）にも同じ保険（39億株でも75要素）。余力使用率は**上端200%でクランプ**し、超えた月は赤丸＋軸ラベルに「●は200%超」（実測 目盛り**121本 → 12本**）。
  - **⑨感度表に「注意」列**。各本の `shortMargin` の月数と `capital<0` の初月を出す。旧は期末総資産・株数・手取りしか無く、「Sに乗れば＋320万」の裏で全月保証金不足でも表から分からず**楽観方向にだけ**誤っていた。
  - **⑩実績オートフィルの単位ずれ**。`actual.perDay` の分母は「記録のあった日数」であって営業日数ではないのに、シミュは 1日あたり × ①月間営業日 で月次にしていた（月10日しか記録が無い人は月次が約2倍）。app-06.js の `_projActual` に `mons`/`daysPerMon`/`sinceOnly` を足し、**オートフィルのボタンが①の月間営業日もセットで置く**ようにした（ラベルも「◯円/日 × 月◯日」）。注記の「÷ 営業日数」「母数は集計ルール統一後の記録のみ」も実体に合わせて訂正（母数は「分析の母数」トグル次第で、📈タブにはトグルが出ていないので既定は全期間）。
- **仕様確認3件の結論 2026-08-06C**（ユーザー回答）。点検で「要確認」として残していたもの。
  - **①新規ユーザーの既定で⑤の切替がON**（`mode:"shares"`・しきい値＝⑥の上限3,000株）→ **このままでOK**。`_dtsDefaultCfg` は変更しない。
  - **②「切替が成立すると取引資金が固定される＝株数も永久に固定される」を⑤の説明文に書き足すか** → **書き足さない**。`_dtsSwitchRow` の注記は現状のまま。
  - **③サマリーの「期末 総資産 ＋◯万」に外部投入額が含まれる** → **内訳を出す**。`card()` に4行目(`sub2`)を足し、**期末 総資産に「うち外部資金 ◯万」**、**自己資金ベースに増減**（＝トレードで増やした額そのもの）を追加した。⚠️`sub`（3行目）は全カード増減で揃える約束＝1枚だけ別の意味の文字を入れると3行目の読み方が崩れるので、但し書きは必ず `sub2` へ。実測: 2027-01に300万投入で「期末 総資産 581.8万 ＋431.8万／うち外部資金 300万」「自己資金ベース 281.8万 ＋131.8万／外部 300万 を除く」（431.8−300＝131.8＝投入なしの時の総資産増分と一致）。
- **余力使用率の帯を 70/90/95% へ 2026-08-06D**（ユーザー指定「警戒は90%〜／95%〜は赤」）。旧は 70/85/95。刻み250,000円・株価6,500円だと**90%台が延々と続く**ので、警戒を85%に置くとほぼ全行が黄色になって帯として機能していなかった。
  - ⚠️**数字を持っているのは4箇所**（`_dtsUseTone` の判定／`_dtsChartPower` の帯 `band("b2",…)`／同 警戒ライン `refs`／`_dtsCharts` の凡例テキスト）。**必ず4つ同時に**変えること＝片方だけだと表とグラフで色が食い違う。SVGの `<title>` とコメントの「70/90/95%」も対。
  - ⚠️**判定は生の値ではなく「画面に出るのと同じ丸め（小数第1位の%）」で行う**。`_dtsUseTone` の中で `var p = Math.round(u * 1000) / 10;` してから比べる。生値で比べると 600株・株価6,500円・資金130万の月が `3,900,000 ÷ (1,300,000÷0.3) = 0.8999999999999999` になり、**表には「90%」と出ているのに帯だけ無地**という食い違いが出る（85→90へ動かした時に実際に踏んだ）。境界を跨ぐ値ほど目につく。
  - 境界は `>=`（90.0%・95.0% は上の帯に含める）。余裕だけは「〜70%」なので `p > 70` で 70.0% を余裕側に残す。実測: 表示70%→余裕／89.9%→無地／90%→警戒／94.9%→警戒／95%→危険、で**画面の数字と色が必ず対応**する。
  - **表の minWidth を実測し直した 2026-08-06C**。「注意」列を足した時に根拠なく 620→760 と置いたが、**実測の必要幅は最大655px**（危険表示が最長の前提で622・通常655）だったので **660** へ。760 のままだと約100px ぶん横スクロールを余計に強制していた（FILEMAP 2026-08-05I の「980は根拠なく置いた値」と同じ失敗の再発）。実測: 375px幅で 感度表のはみ出し 453→**353px**、ページ全体の横スクロールは無し。月次表は設定700／必要717＝min-widthは下限なので害なし（**上に振るのが害・下に振るのは無害**）。
  - **株数の意味**（ユーザー質問）: 表の「株数」は**その月に取引する株数**。前月末の資金で段を決めてその月の損益をその株数で計算する（⑥のラベル「月末の資金口座が◯万円になった**次の月から**」と対）。月末に到達する株数ではない。

  - **回帰**: 既定前提・⑥起点明示＋α投入・⑤切替(取引資金) の3本が**1円も動かない**ことを確認。14ケース×8描画関数=112件のスモークも例外ゼロ。⚠️`doSave` の保存経路だけは `setData→stSave→fbPut` で**実データがFirebaseへ書かれる**ので実アプリでは叩いていない（ガードは `res` 定義(774) → `doSave`(783) → early return(788) → `setData`(789) の順序をコードで確認）。

## 変更ログ

### 2026-11-24j 確度BのEP②は次の足1本だけ（app-05/app-06 / sw v726→v727）
- ユーザー指示「EP②はEP①の次の足以内に入れなければ未達に」。選択＝確度BのEP②だけ・過去も変わってよい。
- `_epResolve`：確定足の終値がα以下で skip したとき、`s.kakudo === "B" && s._epFrom == null` なら `_to = Math.min(_to, i + 2)`（Bの①は `_elSplitDef` で ceOn を外すので通らない＝②だけに効く）。フォームの skip 文言（B）と ⏭ の説明文も更新。

### 2026-11-24i 確度Dの②は直上VAP②だけに（app-01/04/05 / sw v725→v726）
- ユーザー指示「Dは分割エントリーかつEP①が確定待ちor直上VAP①、EP②が直上VAP②」。選択＝既存は直上VAP②に置き換え・EPナビもそろえる。
- app-05 フォーム：`_fCe2Top = fKakudo === "D"`（`fCe2Mode`/`_modeSeg`/`_in2Off` は未使用で残置）。計算の ce2Off 分岐（`_elSplitDef`）も残置（移行後は通らない）。
- app-01 一回性 `_migKakudoD2Top1124`：kakudo D・ce2Off あり・ce2TopPx なしの記録/EPナビ保存EPに ce2TopPx＝（ceTopPx か 記録＝levelPrice＋alphaVal／EPナビ＝ep）＋ce2Off、ce2Off=null、元値を `_ce2OffOrig`。
- app-04 EPナビ：`nCe2Off`→`nCe2TopRaw`/`nCe2Top`（未編集は `_nCe2Auto`＝直上VAP①＋10円・無ければ ep＋20円）・保存 ce2TopPx・`_EpnKakudoBox` の②欄は株価（①以下なら赤）・`_EpnKakudoCard` は「EP② 直上VAP② 〇円」。

### 2026-11-24h 🎯 直上VAP の3つの比較を表に（app-06 / sw v724→v725）
- ユーザー要望「レイアウトが見づらい・表などで端的に」。選択＝説明はⓘでたたむ・カード＋灰色の一行→1つの比較表・記録ごとも表・3つともそろえる・記録帳の中も新しい表。
- 新設 `_ElCmpView(p)`（`_ElCeTopSection` の直前）：見出し＋ⓘ説明／確度の絞り（filt）／比較表（行＝合計・1件平均・入った件数・勝ち負け・最大負け・1件ずつ比べて良い件数、列＝やり方、合計最大の列に★と淡黄）／届いた件数・同じ額の件数／対象外の注記（note・CAから終値を補うボタン含む）／記録ごとの表（日付・時刻・銘柄・シグナル・直上VAP・各やり方の額と内訳・差。行ごとに良い方を黄色）。
- `_ElCeTopSection`/`_ElNextTopSection`/`_ElCloseWaitSection` は集計を渡すだけに（旧 cards/summary/list は撤去・`extra` は未使用で残置）。

### 2026-11-24g 確度DのEP②に直上VAP②（株価指定）方式を追加（app-05 / sw v723→v724）
- ユーザー要望「DのEP②を『EP①の約定値＋〇円』のほかに直上VAP②でも入力したい・①の直上VAPは直上VAP①に」。選択＝ノブで2択・新規の初期は直上VAP②／VAP補正あり／初期値＝直上VAP①＋10円（無ければEP基準ライン＋20円）／②が①の約定値以下なら入らない。
- 保存：signal.ce2TopPx（株価）か ce2Off のどちらか一方（`_ce2IsTop(s)`＝ce2TopPx の有無で方式を判定）。旧 _migKakudoD2Off1122（一回性・済み）は再実行されない。
- 計算 `_elSplitDef`：top2 のとき a2＝`_epCe2Rel(s)`（`_epCeTopRel` 経由＝`_ceTopVapAdj`）。①が入ったら from＝①のEP足（終値エントリーなら次の足）・a2≦①の約定値（r1.px）なら le1=true で from=99（入らない）。戻り値に top2/le1。
- フォーム：`fCe2Mode`（"top"/"off"）・`fCe2TopPx`（未編集は `_ce2AutoVal` に追従）・`_fCe2Rel`・`_in2Top`/`_in2Off`/`_modeSeg`・保存値 `_fCe2SaveOff`/`_fCe2SaveTop`・必須チェックは方式ごと（`_fCe2OffOk`）。推奨損切り値の②も方式どおり。Dの①の表示は「直上VAP①」。
- 表のEライン欄（`_elLineInner`）：直上VAP②で未約定は株価を出す（＋〇円方式は従来どおり「①+〇」）。EPナビ（app-04 `_EpnKakudoBox`）は未対応。

### 2026-11-24f 記録フォームのシグナルをドラッグで並べ替え＋並び順が戻る不具合（app-05/app-01 / sw v722→v723）
- ユーザー要望「記録フォームでもシグナルの順番を変えたい」（選択＝いつでもドラッグ・仮シグナルの段も）。EntryRecordForm に `_sgDragProps(t, k, base, style)`（チップを包む span に付ける・作りは app-04 `_EpnChipMgr` と同じ・7px で開始・`[data-sgchip="k|名前"]` で段をまたがない・離したら save で custom[k] を書き換え・途中で増えた名前は落とさない）。ドラッグ直後のクリックは `_sgMovedRef` で無視。
- ユーザー報告「入れ替えたはずの順番が元に戻ってしまうときがある（選択肢が並ぶ所すべて）」。原因＝app-01 `_m3` の文字列配列の統合が、並びを常にこの端末のまま＋サーバーの追加を末尾にしていた。片方で並べ替え・もう片方で名前の出し入れ、または基準が読めない（iPadでIndexedDB 3秒時間切れ→基準なし・pl=true）と古い並びの端末が送り返して戻していた。
- 新 `_m3StrArr(b,l,r,pl)`：出し入れは従来どおり（両方にある＋基準に無い追加は残す・基準にあって片方で消えたら消す・基準なしは和集合）。並びは基準から並びを変えた側（`_m3SameOrd`＝共通要素の相対順）、両方変えたら pl、基準なしは `_m3NoBaseOrdLocal`（`_fbResolveRemote` が lv>rv で立てる）。片方だけの名前はその側での直前の名前の後ろへ。

### 2026-11-24e 直上VAP（EP②）のVAP補正を①の例外と切り離す（app-05/app-08 / sw v721→v722）
- ユーザー指摘「EP①はRNなのでVAP補正なし、②は入るのでは（5210→5209）」。原因＝`_epCeTopRel`・フォーム `_fCeTopRel` が記録の補正値（①が例外だと0円で保存）を使い、さらに①の例外判定で0にしていた。
- 新設 `_ceTopVapAdj(baseAdj, exempt1, topPx)`：①が例外なら設定の補正値（`_SN_VAP_ADJ_SET`＝app-08 App のレンダー時に `_vapAdjSetting(data)` を写す・未設定は `_VAP_ADJ_DEF`）、そうでなければ記録の補正値。直上VAPの株価が50円単位ちょうど（`_vapLvBigRn`）ならマイナス補正なし。実エントリーも含む（計算時に効くので過去記録も変わる）。

### 2026-11-24d 🏷銘柄別の損益割合＝灰色系の色を使わない（app-06 / sw v720→v721）
- ユーザー指定。`_STK_SHARE_COLORS` の #475569（灰色）を #EAB308（黄色）に差し替え。

### 2026-11-24c 🏷銘柄別の損益割合＝日数の列を件数の左へ（app-06 / sw v719→v720）
- ユーザー指定。`_stkShareSection` の `cellsOf` と見出し配列の順を入れ替えただけ。

### 2026-11-24b 🏷銘柄別の損益割合の色かぶり（app-06 / sw v718→v719）
- ユーザー指摘「異なる銘柄で色が被ってることがある」。原因＝リスト位置 mod 色数・リスト外は灰色固定・似た色（橙系が3つ）。
- `_stkShareSection`：第一希望＝リスト位置の色、同じ表で使用済みなら次の空き色へ（12銘柄までは表内で必ず別色）。`_STK_SHARE_COLORS` を色相の離れた12色に差し替え。

### 2026-11-24 🏷銘柄別の損益割合＝全銘柄を1行ずつ（app-06 / sw v717→v718）
- ユーザー要望「日替わり銘柄とひとくくりにせず各銘柄に分けたい」。選択＝全銘柄を件数順・印なし・帯グラフも銘柄ごとに色分け。
- `_stkShareSection`：銘柄ごとにグループ化し件数降順（同数は名前順）。色は `fixed.concat(rot)`＋残りの allStocks の位置で `_STK_SHARE_COLORS`（12色に拡張）から＝月をまたいで同じ色。日替わり銘柄だけ日数の下に「選定N日」。▶内訳（rotShareOpen）は使わなくなった（state は残置）。

### 2026-10-14 CA で付けたタグを SN に表示（app-02/04/05/07/08 / sw v514→v515）

ユーザー指示「CA でつけたタグは SN に自動で反映」。決定：①SN でのタグ付けはやめて CA のタグだけ ②SN は読み取り専用 ③SN の旧タグは並べて残し、後から消せる ④別端末でも見える（Firebase 経由）。

- 読み込み `_caTagsRefresh`（app-05）＝Firebase `chart-annotator-drafts` / `ca-chart-tags` / `ca-tag-defs` / `ca-tag-cats`、足りない分は CA の localStorage。App（app-08）が起動時・画面復帰時に呼ぶ（30秒キャッシュ）。中身が変わったら `sn_ca_tags_loaded` → App 再描画。
- 照合＝`_caFilterByStockDate`（CA ticker/日付 → SN 銘柄_日付）。文字列は "カテゴリ:名前"。「取引」扱い（CA カテゴリ「取引」／SN の `custom.chartShapeCats["取引"]` にある名前／ノーシグナル・有効シグナルなし）は "取引:名前"。
- DNF/Z：`_elTradeTagMarker(c, stock, date)`（早見表の想定損益欄）／本日の取引銘柄バー `_rotHasTradeTag`（app-04）。
- 表示：チャート詳細 `SnCaTagSection`（app-02 ChartSection・旧 TagPicker 置換）／日別カード CalendarPreview／早見表の行／損益データ表 `_pbStockTags`／振り返り StockHistoryView（チャート欄＋「CA のタグで絞込」）。
- 検索ページ（app-04）：絞り込み・キーワード・候補・日付一覧に CA タグを追加。
- ⚠️SN にチャート記録が無い日は、振り返りの一覧には出ない（`allEntries` は SN のデータから作るため）。

### 2026-10-04b カレンダーと記録帳で月合計が食い違う不整合の修正＋同値除外損益を日別ページにも（app-02/04/05/06 / sw v475→v476）

ユーザー指摘「9月の合計額違わない？」（カレンダー +47,700円 vs 記録帳 +41,000円）。

**原因＝旧記録（非v2＝`scheme` が付いていない記録）**。記録帳は `_v2recsAll` の段階で `_epIsV2` を掛けて丸ごと除外しているのに、
カレンダー・ホーム月次・📊今月の損益パネルの単一源 `_snDailyPnlMap`(app-05) だけが拾っていた。
ランダム差分テスト40試行で、両者の食い違いは**この1要因だけ**であることを確認（他は0件）。

- `_snDailyPnlMap` に `if (!_epIsV2(s)) return;` を追加＝ユーザー選択で記録帳側に揃えた。修正後は40試行すべて差0円。
- 旧記録は `oldCnt`(app-06:6675) で**数えてはいたがどこにも表示していなかった**ため、差の正体が画面から追えなかった。
  💰全体損益（期間別）の上に `_oldRecNote`（旧記録N件・想定損益・月別内訳チップ・titleに日付/銘柄/時間）を追加。
- 旧記録が生まれる経路: 2026-06-13の `_migEpScheme3` は `osVal` 未入力の記録を変換対象外にしており、
  かつ `_migEpScheme3` フラグは1回きり＝後から同期で入ってきた旧形式記録も変換されない。
  記録フォームは `isV2Form = true` 固定なので**新規には発生しない**。該当記録を開いてOS値を入れ直せば通常記録に戻る。

**算入銘柄フィルタ(2026-10-01)の取りこぼしも同時に修正**。`_elTotAccum`/`_snDailyPnlMap` には入れてあったが、
本日/今週の損益データは `_elCalcStats` 系＋手書きループの別経路で金額を積むため、選外銘柄の金額だけ残っていた
（同じ日にカレンダー200円／日別ページ400円）。`_pnlDetailTableEl` の `_amtOkPb`（合計ループより**前**に宣言＝var巻き上げ対策）、
`_pbAllRecsT`、`_wkRow` の3か所に `_elAmtRecOk` を追加し、📊本日の損益データの見出しに「算入外 N件」バッジを追加。

**同値除外損益を日別ページにも（案B＝該当記録がある日だけ表示・ユーザー指定）**。
共通ノード `_elFillEqFootNode(recsM, aiAlpha, aiCut, days)`(app-05) を新設し、合計行の直下に
「🎯 同値除外後の想定損益 ＋額＋指値同値N件を除外＋差額」の帯を出す。該当0件なら `null`＝出さない。
配線＝🎯エントリー記録(app-02 EntrySignalSection)／今週の損益データ(app-02 WeeklyPnlPanel)／
本日・今週の損益データ(app-04 `_pnlDetailTableEl`)の3経路。
⚠️**取引テーブルには出さない**＝あちらの母数は `entered===true` の記録だけで、`_elFillRisk` が先頭で `_elIsEntered` を弾くため永久に0件。

### 2026-10-04 金額計算の全体監査＋データのみが一部KPIに混入する不整合の修正（app-06 / sw v474→v475）
- ユーザー指摘「エントリー記録帳内での合計額計算がおかしい気がする。アプリ全体で整合性がとれているかチェックして」。
- **見つかった不整合（修正済み）**: `データのみ`（候補銘柄だがその日の取引銘柄に指定しなかった記録）の金額が、
  **📡シグナル総合の RN加算〇／浮き足〇 のKPIブロック**と**分析パネルの🎯同値除外損益セクション**にだけ入っていた。
  原因は母数が `_v2recsAllData`（＝`_elInclData`）由来で、**`_elInclData` は `_isDataOnly` を見ない**こと。
  記録帳の全体損益（期間別）・日別・ホーム月次はいずれも `!_isDataOnly` で弾いているので、ここだけ金額が大きく出ていた。
  → `_kpiBlockOf`(app-06:7572) と `_friskTotOf`(app-06:7620) の **excluded（金額の分子）** に `_isDataOnly` を追加。
  件数カードは `rs.length` 由来なので不変＝規約どおり「金額だけ外す」。
- **⚠️構造上の注意（今回は実害なし・将来の罠）**: `_elTotAccum` は **`_elInclTotal` を見ていない**。
  スルー・不算入・データのみは**呼び出し元の母数で弾く**前提で、仮シグナル(2026-09-22)と算入銘柄(2026-10-01)だけが単一源で効く二重構造。
  現状は全母数が `_elInclTotal` か `_elInclData` を通していて、どちらもスルー・不算入を false にするので実害は無い。
  **新しい母数を足すときは、前段でスルー/不算入/データのみを弾いたか必ず確認すること。**
- **意図的な差（仕様・修正不要）**: ①全体損益（期間別）は各行に旧ルール期間(`_EL_RULE_SINCE`=2026-06-29 より前)を出すが合計行からは外す
  ②月間・週間タブの銘柄別は `_isDataOnly` を外さない（自銘柄の自データなので据置・コメント明記）
  ③指値同値の除外後合計は記録帳の「同値」列にだけある（日別には無い）。
- 実測の突き合わせ（同一データ・1件1000円）: `_snDailyPnlMap`／記録帳 全体損益／日別 本日の損益データ の3経路は一致を確認。

### 2026-10-01b 算入銘柄フィルタを8月以降だけに限定（app-04/05 / sw v473→v474）
- ユーザー指定「8月以降のみにして」。初版（v473）は**全期間に遡って**効かせたので、過去の週間・月間・カレンダーの金額が一斉に変わっていた。
- 新設 `_EL_AMT_SINCE = "2026-08-01"`。`_elAmtStockOk(stock, date)` が日付を見て、**境界より前は従来どおり全銘柄算入**。
- ⚠️集計ルールの境界 `_EL_RULE_SINCE`(=2026-06-29・app-06) とは**別物**。あちらは「集計ルールが変わる前の記録」の線引きで、用途が違うので専用定数にした。
- ⚠️**日付が分からない呼び出しは素通し**（除外しない）。境界のどちら側か判定できないので、「金額が丸ごと消える」側には倒さない。
- 設定とピッカーの説明文にも「2026年8月以降の記録にだけ効きます」を明記（`_elAmtSinceLbl`）。
- 実測: 7/31のフジクラ+JX金属=2000円（全算入）／8/1・9/15は1000円（JX除外）／日付なしは1000円（素通し）。

### 2026-10-01 合計損益に算入する銘柄を選べるように（app-01/04/05/06/08 / sw v472→v473）
- ユーザー要望「週間・月間の合計損益に算入する銘柄を選択できるようにして。デフはフジクラ・SBGのみ」。
- 決定事項: ①効かせる先は**今週の損益データ／ホーム月次・カレンダー／記録帳の期間別の全部** ②**日別にも効かせる**（整合重視＝日別を足せば週間に一致する）
  ③**金額だけ外す**（件数・到達・勝率は全銘柄のまま）④UIは設定＋合計欄の両方から変えられる。
- ⚠️配線は**金額の単一源**に入れた。`_elTotAccum`(app-05)・`_elFinalPnlOf`(app-06)・`_snDailyPnlMap`(app-05) の3か所。
  `_elTotAccum` の呼び出しは15か所あり、うち**5か所は `excluded:` 述語を持たない**ので、呼び出し元に足して回ると必ず漏れる
  （仮シグナルで実際に「分析母数から金額を出すKPI」へ漏れた）。単一源で止めるのが確実。
- ⚠️`_elTotAccum` は `data` を受け取らないので `_EL_AMT_STOCKS` へ写す。写すのは **app-08 の App 本体（レンダー時・同期）**。
  `data` は App 自身の state なので、変われば必ず App が再描画される＝子が `_elTotAccum` を呼ぶ時点で常に最新。
  `useEffect` で書くと1描画ぶん古い値で金額が出る。
- ⚠️**空配列＝全銘柄算入**。未設定(null)も同じ。配線漏れや誤操作で「金額が丸ごと消える」側には倒さない。
- ⚠️**既存ユーザーも初回に既定（フジクラ・SBG）が入る**＝これまでの全銘柄合計から数字が変わる。消しても復活しないよう `_amtStocksSeed1` で1回だけ。
- UIは `_elAmtStockPicker`（閉じている間は「算入: フジクラ・SBG ✎」の1行）を、設定→📊データ・銘柄 と 📅今週の損益データの見出し横に置いた。

### 2026-09-30c 損益推移シミュ: 外部資金を消しても結果が変わらないバグ修正（app-09 / sw v471→v472）
- ユーザー報告「損益推移シミュレーターが、詳細の内容を変えても変わらない。外部資金のやつとか」「追加していた外部資金を消しても変わらない」。
- 原因は `_dtsNormCfg`(app-09:128) の `if (!(Array.isArray(c.injections) && c.injections.length))`。
  **length を見ていたため `injections: []`（＝🗑で全部消した状態）が「未設定」と誤認**され、
  旧形式 `cfg.injection` から**消したはずの投入が復活**していた。画面上は行が消えているのに金額だけ効き続ける。
- 流れ: `_dtsInitCfg` は読み込み時に旧 `injection` → `injections` へ移行するが**旧キーは残したまま**cfgに入る。
  そのあと 🗑 で行を消すと `injections:[]` になり、`_dtsSimulate` 冒頭の再正規化で旧キーから戻ってしまう。
- 修正: 判定を `if (!Array.isArray(c.injections))` に。⑧外部資金は「1行も無い＝投入しない」が正当な設定
  （`delRow` も⑧だけ空を許している）なので、明示的な空配列は必ず尊重する。
- ⚠️③`perDayRows` / ⑦`priceRows` は `delRow` が空になった時に必ず1行埋め戻すので空配列にならず、
  「空ならスカラーから移行」のままでよい（旧データの移行経路として必要）＝今回は触っていない。
- ⚠️旧 `cfg.injection` キーは**消していない**（移行後も残る）。今回の修正で不活性になるので害はなく、
  古い版のアプリで開いたときの後方互換を優先した。
- 実測（初期資金100万・6ヶ月）: 修正前は「行あり50万＝1,536,000円」「🗑で全消し＝1,536,000円（変わらない）」。
  修正後は全消しで 1,036,000円＝外部資金なしと一致。金額編集（50万→200万＝3,036,000円）と旧データ移行も正常。

### 2026-09-30b 「本日の取引銘柄」も単一選択に（app-04 / sw v470→v471）
- ユーザー指摘「銘柄別記録テーブルではまだ2つ選択できるようになってるよ」。前日のEPナビ1列化（v470）は**表示列**の話で、
  こちらは**その日に取引した銘柄の指定**＝`data.dailyStock[日付]`（2026-08-06に複数指定へ広げていた）で別物だった。
- `_dailyStockToggle` を単一選択に（`cur.push` → `cur = [stock]`）。押し直し＝解除／別の銘柄を押す＝置き換え。
- `_dsSeedFromPrev`（前日引き継ぎ）も `slice(0, 1)` に。過去日に2件以上あっても1件しか引き継がない。
- ⚠️**押し出された銘柄の合計算入を揃える処理が要る**。単一選択では「Bを指定＝Aの指定が自動で外れる」が起きるが、
  記録の `includeInTotal` は指定の切替に自動追従しない（記録フォームが保存時に明示保存するため）ので、
  放置すると**Aの記録が「指定していないのに合計へ入ったまま」**になる。
  クリックハンドラで押し出される銘柄を検出し、新規指定ぶんとまとめて1つの確認ダイアログで揃えるようにした。
- ⚠️保存形（`_dsWrite`＝1件は文字列/2件以上は配列）と読み出し（`_dailyStockList`）は**配列のまま据え置き**。
  過去の日に2銘柄以上が入っているデータはそのまま読める＝遡って書き換えない。

### 2026-09-30 EPナビの日替わり銘柄を1列に戻す（app-04 / sw v469→v470）
- ユーザー指定「日替わり銘柄は1つだけ選択できるようにして。現状2つでしょ」。
- 2026-08-07に日替わり列を2列化していた（`_rotSel` / `_rotSel2` の2スロット）。1日に選ぶ日替わり銘柄は1つ、という運用に戻した。
- 削除したのは2列目まわりの `_uRotSel2` / `rotSelRaw2` / `_rotDefault2` / `_rotSel2` / `_hasRot2` と、slot 1 の描画・列数加算。
- ⚠️`_rotColTop(slot, sel, setRaw, other, setOtherRaw)` の**引数は2列時代のまま残してある**。1列目には `other=""` を渡すので
  候補は絞られず（全銘柄が出る）、2026-08-19に入れた「相方の銘柄を選んだら入れ替える」処理も走らない。2列に戻すなら slot 1 を push するだけで復帰できる。
- ⚠️localStorage の slot 1（`_epnRotGet(date, 1)`）に残っている値は**読まないだけで消していない**。

### 2026-09-29 記録フォームから仮シグナルを昇格できるように（app-05 / sw v468→v469）
- ユーザー要望「どこで仮シグナルを昇格できる？ 新規エントリー記録画面などでもできるようにしたい」。
  従来の入口は 設定→📊データ・銘柄→🌱仮シグナル管理 の「→ 通常へ」だけだった。
- 「✎ 編集」モード中、仮シグナルのチップの右に「⬆」を追加（通常シグナルには出ない）。新規 `_promoteSigTag(t)`。
- ⚠️処理は設定側と**同じ `_elProvPromoteData`** を呼ぶ＝入口が増えても挙動は1本。過去記録の算入フラグが外れるので、
  その日の合計・カレンダー・月次の金額が変わる。対象件数を確認ダイアログに出す。
- ⚠️編集中の記録で仮を複数選んでいた場合、**昇格した1つだけ残して他の仮は選択から外す**。
  そうしないと「通常タグ＋仮タグ」が混ざった選択になり、排他の前提（`_fIsProv` で算入を決める）が崩れる。混在するときは確認文にもその旨を出す。
- モードのラベルを「✎ 名前変更・削除」→**「✎ 編集」**に統一。機能を足すたびラベルが伸びるのを避け、
  できることは説明行（「シグナルを押す＝名前変更／✕＝一覧から削除／⬆＝仮を通常へ昇格」）に出す方式へ。

### 2026-09-28d 記録フォームからシグナルを削除＋仮シグナルが「削除済み」に数えられるバグ修正（app-05 / sw v467→v468）
- ⚠️**データ消失バグの修正（こちらが重要）**: シグナル欄の下にある「プール外の削除済みシグナル（N種・計M件）を全記録から一括除去」の母数が
  `signalTags.indexOf(t) < 0` だけで判定していた。**仮シグナルのタグは `custom.provSignalTags` にあって `signalTags` には無い**ので、
  登録中の仮シグナルが丸ごと「削除済み」として数えられ、一括除去を押すと**全記録から仮タグが消える**状態だった（2026-09-22の仮シグナル追加時の見落とし）。
  `&& !_isProvT(t)` を足して除外。チップ欄の孤児表示（app-05:8574）は追加時に対応済みだったが、こちらのカウンタが漏れていた。
- **削除**（ユーザー要望「シグナルは同画面からも消去できるようにして」）: `_delSigTag(t, isProv)` を新設。
  「✎ 名前変更・削除」モード中、各チップの右に「✕」が出る（通常・仮の両方／マスターにあるタグのみ＝孤児タグはここでは消さない）。
- ⚠️削除の意味は**設定画面の削除と同じ**＝マスター（一覧）から消すだけで、過去の記録に付いたタグは残す。
  記録からも消すなら既存の「一括除去」動線を使う。ここで記録まで消すと設定側と挙動が食い違ううえ取り返しがつかない。
  確認ダイアログに該当記録の件数とその旨を出す。削除時は `sigSecLabels` のセクション名設定も道連れにする。
- モードのラベルを「✎ 名前変更」→「✎ 名前変更・削除」に変更（中でできることを名前に出す）。

### 2026-09-28c 詳細セクション名を常時編集可能に（app-05 / sw v466→v467）
- ユーザー指摘「そもそも各シグナルで①の名前を変えられるようにしよう」。
- ⚠️**機能自体は 2026-09-28 で入っていた**（「✎ 名前変更」モード中にセクション見出しを押す）が、モードの裏に隠れていて気づけなかった。
  **仮シグナル行を `provTags.length` で条件付き表示にしたときと同じ失敗**＝「使わない人の画面を汚さない」を優先して入口ごと消していた。
  UIを隠す判断は、その機能に辿り着く別経路が画面上にある場合だけにすること。
- 修正: 各セクション見出しの右に**常時見える小さな「✎」ボタン**を置き、モード無しで直接変更できるようにした。
- 「✎ 名前変更」モードは**シグナル名の改名専用**に戻した（記録側のタグまで書き換わる破壊的操作なので、こちらはモードのままでよい）。
- 空で確定すると `sigSecLabels` からそのキーを消す＝既定名（①底抜け）に戻る。

### 2026-09-28b 「大VAP」の詳細セクション名＋初期値をシグナル単位の適用に作り直し（app-01 / sw v465→v466）
- ユーザー指定「大VAPのは ①VAPカテゴリ ②起点 ③その他 にして」。
- ⚠️前回の初期値は `_sigSecSeed1` という**一律フラグ1つ**で入れていたため、既に一度アプリを開いた環境では二度と走らず、
  新しいシグナルの初期値を足せなかった。フラグを上げ直す手もあるが、それだと利用者が画面で変更済みのラベルまで巻き戻る。
  → `_SIG_SEC_SEED`（テーブル）＋ `custom._sigSecSeeded`（**シグナル単位の適用済み記録**）に作り直した。以後は表へ1行足すだけで足りる。
- 既に `sigSecLabels` に設定があるシグナルは上書きしない＝画面で変えた内容が復活で潰れない。消したラベルも復活しない。
- 旧 `_sigSecSeed1` が立っている環境は「区切り売りポイントOS」を適用済みとみなして移行する（改名済みでも元キーが復活しない）。
- ⚠️シードは**シグナル名の完全一致**で当たる。保存名が違えば当たらないので、その場合は「✎ 名前変更」モードでセクション見出しを押して設定する。

### 2026-09-28 記録フォームでシグナル名の変更＋詳細セクション名のシグナル別化（app-01/05 / sw v464→v465）
- **シグナル名の変更**（ユーザー要望「ここでシグナル名を変えられるようにして。あくまで名前を変えるだけなので、新旧で別シグナルとしないでね」）。
  🎯エントリーシグナル見出しに「✎ 名前変更」トグルを追加。ON の間はチップを押すと選択ではなく**改名**になる（通常・仮の両方）。
  ⚠️**新旧で別シグナルにしない**のが要件なので、必ず既存の `_elSignalRenameData`（設定のシグナル管理と同じ処理）に通す。
  記録側の `tag`/`tags`/`sigDetail`キー・各マスターをまとめて書き換えるので過去記録がそのまま追従する。
  ここで `custom.signalTags` だけ差し替えると、過去記録が旧名のまま孤児タグになって別シグナル扱いになる。
  フォーム側の `fTags`/`fSigDetail`/`fSecBar` もタグ名をキーにしているので同時に付け替える（しないと旧名のまま取り残される）。
  ⚠️通常↔仮をまたぐ改名は拒否（同名が両リストに乗ると排他が壊れ、合計に入るかが名前で決まらなくなる）。同種別内の既存名への改名は「統合」として確認のうえ許可。
- **詳細セクション名のシグナル別化**（ユーザー要望「シグナルによって詳細の内容が変わるようにしたい」）。
  新規 `_elSigSecs(data, tag)`。`custom.sigSecLabels` で上書きし、未設定キーは `_EL_SIG_SECS` の既定へ。
  初期値として「区切り売りポイントOS」＝①区切りライン／②起点／③その他 を migrateData で一度だけシード（`_sigSecSeed1`・消しても復活しない）。
  「✎ 名前変更」モード中はセクション見出しも押せて、そのシグナルだけのセクション名を変更できる（空で確定すると既定名に戻る）。
  ⚠️セクションの数と `key`/`multi` は共通のまま＝記録側 `sigDetail` は `{b,k,f}` 固定。表示名だけが変わるので過去記録は読める。
  ⚠️app-06 の詳細別集計は全シグナル横断の集計でシグナルが特定できないため、既定名のまま出る。

### 2026-09-22b 記録フォームからシグナル名を直接追加できるように（app-05 / sw v463→v464）
- ユーザー指摘「ここのどこから仮シグナルを追加できるの？ そもそもシグナルの追加ボタンがないね」。
- 前提の確認: **記録フォームにシグナル名の追加ボタンは元から無い**（マスター管理は設定→📊データ・銘柄に集約。フォームの「＋ その他」はマスターに入れないその場限りのカスタムタグ）。
- さらに仮シグナル行を `provTags.length ? ... : null` で出し分けていたため、**1件も登録していないと行ごと消え、フォームから存在に気づけない**状態だった（設計ミス）。
- 修正: 新規 `_addSigTag(isProv)`（app-05 EntryRecordForm 内）。`window._snPrompt` で名前を受け取り、`custom.signalTags` / `custom.provSignalTags` へ追加して**そのまま選択**する。通常行に「＋ シグナル追加」、仮行に「＋ 仮シグナル追加」を追加。
- 仮シグナル行は**常時表示**に変更。未登録のときは見出しと追加ボタンだけが出る＝1行ぶんの軽さで入口になる。
- ⚠️**通常と仮で同じ名前は許さない**（同じタグ名が両方のリストにあると排他が壊れ、算入判定が名前で決まらなくなる）。既にある名前はエラーにせず、その既存タグを選択するだけにしている。
- 追加時も排他は維持＝仮を足せば通常が外れ、通常を足せば仮とカスタムが外れる。

### 2026-09-22 仮シグナル（合計に算入しないシグナルのジャンル）を追加（app-01/04/05/06 / sw v452→v453）
- ユーザー要望「シグナルではあるが合計には算入しないもの」。記録フォームのエントリーシグナル欄で、既存シグナルの**下段**に並ぶ。
- 決定事項: ①仮シグナル用タグを**複数登録できるジャンル**（`custom.provSignalTags`）②除外は**金額だけ**（件数・到達・勝率は残す＝アプリ全体の規約に一致）③通常シグナルとは**排他**（仮同士は複数可）④時間かぶりの**枠は占有しない**⑤**昇格**でき、過去記録も算入に変わる⑥緑系の「仮」バッジ＋淡い緑の行色。
- ⚠️**新しい除外チャネルを作っていない**のが設計の肝。保存時に `includeInTotal:false` / `includeInData:true` / `provisional:true` を立てるだけで、既存の金額母数／分析母数の分離に乗る。結果、金額を見る全ビューと時間かぶり判定が無改修で追従する。
- ⚠️ただし `_elTotAccum` は算入判定をしておらず、母数の作り方が呼び出し元ごとに違う（`_elInclTotal`由来のプールと`_elInclData`由来のプールが混在）。**分析母数から金額を出すKPI（📡シグナル総合のRN/浮き足）に仮の金額が漏れる**ため、`_elTotAccum`(app-05) と `_elFinalPnlOf`(app-06) に仮のガードを1行ずつ入れた。既存記録に `provisional` は無いので既存の数字は動かない。
- 件数側は逆に `_stockAllV2`(app-06・月次サマリーの母数)が `_elInclTotal` 由来で仮が落ちるので、そこだけ `|| _elIsProvisional` で戻している。
- **昇格**（設定→🌱仮シグナル管理）: タグを `provSignalTags` → `signalTags` へ移し、そのタグの過去記録から算入フラグを外す＝**過去の合計・カレンダー・月次の金額が変わる**（ユーザー了承済み）。確認ダイアログに対象件数を出す。仮タグを複数持つ記録は**全部昇格して初めて**算入に変わる（通常タグと仮タグが混ざった記録を作らないため）。手で「不算入」にした記録（`provisional`が立っていない）は触らない。
- 昇格した記録は `_elInclTotal` を通るので時間かぶりの母数に入る。過去日は `collPickSince` より前なので自動確定され選抜待ちは出ないが、その日の合計は変わりうる＝**従来の時間かぶりルールのまま**（ユーザー指定）。
- ⚠️実装中のハマり: `_fIsProv = fTags.some(...)` を `fTags` の useState より前に置くと **var巻き上げで `undefined.some()`** になりフォームが即クラッシュする。ページを開くだけの確認では EntryRecordForm が未マウントで素通りするので、**フォームを実際に ReactDOM.render して**確認すること。
### 2026-09-02c 🩹補正要否を底つきラインタブへ移設＋中RN/大RN別を新設（app-06 / sw v461→v462）

ユーザー指示「この補正は底つきラインというシグナルでしか使わないので、底つきラインの分析ページ内に組み込んで。また、中RN・大RNに分けてほしい」。

**⚠️用語の衝突に注意（このリポジトリで「中RN/大RN」は2つある）**

| | 出どころ | 段階 | 使う所 |
|---|---|---|---|
| **①底抜け詳細（手入力）** | `signal.sigDetail[タグ].b`（記録フォームで単一選択・マスターは`custom.sigDetails2[タグ].b`） | 中RN / 大RN / **特大RN** | 🩹補正要否の段別（この項） |
| **RN加算の種別（自動導出）** | 予定EPの下二桁（`_elRnKindOfRec`・app-05） | 中RN(…50) / 大RN(…00) の2段階 | 🔢RN加算タブ（2026-09-02の項） |

言葉が同じで**別物**。色は揃えてあるが出どころが違う。`_elSpnBTierOf` と `_elRnKindOfRec` を取り違えないこと。

| 論点 | 決定（ユーザー） |
|---|---|
| 置き場所 | **底つきラインタブだけに置き、独立タブ「🩹補正要否」は撤去** |
| 分ける軸 | **①底抜け詳細（手入力）** で分ける（自動導出のRN種別ではない） |
| 特大RN | **大RNにまとめて2行**（大RN行の副文で「大RN n件・特大RN m件」の内訳を出し情報は落とさない） |
| 見せ方 | **ピル追従＋種別別の比較表**（🔢RN加算タブの④と同じ思想） |

- **新規（app-06・`_elSpAltRow`の直前）**: `_SPN_DEFAULT_SIGNALS`(=["底つきライン"]) / `_elSpnSignalNames(custom)` / `_elSpnIsTargetSig(custom,sigKey,sigLabel)`（浮き足の`_UKI_DEFAULT_SIGNALS`と同じ作法＝既定は定数・`custom.spnSignalNames`で差し替え可＝**改名してもコード修正なしで追従できる**。sigKey＝カテゴリ接頭辞つきの生タグ／sigLabel＝stripCat済みのどちらで一致してもよい）。
- **新規**: `_EL_SPN_TIERS`（mid/big のラベル・色）／`_elSpnBTierOf(bName)`／`_elSpnBTierOfRec(r,sigKey)`。判定は「RNを含む選択肢だけ対象」→「特大→big」→「大→big」→「中→mid」の順。**`"特大RN"`は`"大"`も含むので特大を先に見るのが要**。RN系でない①底抜け（肉薄足・底抜け直後など）は`null`＝「その他」行へ。
- **切り出し**: `_elSpNeedRecoOf(fullRecs,aiOf,byStock)`（その日の推奨基本αを作る単一源）と `_elSpNeedTotals(rows)`（合計の集計規約）。`_elSpNeedSectionV2` を両方へ寄せ、🔎ボードと**同じ作り方・同じ規約**で計算する。⚠️byStock=false時に旧は「fullRecsが空ならpool」だったので、切り出し後も同じになるよう呼び出し側で`(fullRecs&&fullRecs.length)?fullRecs:pool`を渡している。
- **新規セクション**: `_elSpnTierBoardV2(recs,aiOf,fullRecs,sigKey,secH)`＝🔎中RN／大RN別の補正効果。行＝中RN／大RN（特大RN含む）／その他・未選択。**行の件数合計が母数と一致する**（消えた件が出ない）。合計行に「推奨基本α無しで比較不可 N件」も出す。
- **UI（`_bandAxisBody`）**: `_o.bSigKey` が対象シグナルのタブでだけ、`_groupPanel` の下に区切り線つきで 根拠セレクタ → 🔎中RN/大RN別ボード → 🩹補正要否の明細 を出す。
  - **母数の流れ＝帯ピル → 根拠セレクタ →（明細だけ）①底抜けピル**。🔎ボードは①底抜けで絞らない（それ自体が①底抜けで分ける表なので、絞ると1行しか出ない）。
  - 根拠セレクタは `_spnCtx(baseRecs)` として`_bandAxisBody`の手前に共通化。stateは従来どおり **α値タブと同じ `alphaReasonFil` を共有**。
- **撤去**: `_SIG_TABS` から `["spn","🩹 補正要否"]` を削除し、`sigSub === "spn"` ブランチ（32行）を削除。銘柄タブ→📐α値→応用αゾーンにある `_elSpNeedSectionV2` は**存続**（そちらは銘柄×シグナル母数）。
- ⚠️**数字が旧タブと変わりうる**: 旧タブは recoFn の母数に `_v2recsAllData`（その銘柄の**全シグナル**）を使っていた。移設先ではそのシグナルの記録に揃える＝α値タブ（銘柄×シグナル）と同じ土俵になる。

- **検証**: `node --check` OK。headless Chromium で `_elSpnBTierOf` の全マスター値（中RN/大RN/特大RN/肉薄足/底抜け直後/DB形成後/空/null）、特大→大の合流、RN以外を拾わないこと、`_elSpnIsTargetSig` の既定と`custom`差し替え、段別グルーピングの件数一致（中2/大2/その他2＝母数6）を確認。`_elSpnTierBoardV2` を実データ有り・空プールの両方で実描画（空はnull＝何も出さない）。アプリ全体の読み込みでコンソールエラーなし。

### 2026-09-02b KPI早見の全カードを「指値同値 除外」にそろえる（app-06 / sw v460→v461）

ユーザー指摘「こういうところでの想定損益は、指値同値は不算入にしてる？」から。調べたところ**同じ画面で基準が3つに割れていた**。

| 場所 | 改修前の同値の扱い |
|---|---|
| ①EP位置スイープ／③RN距離別／④中大別 | **全列から除外**（`_elH2EvalByFn` 第4引数 `fillEqSkip`・2026-08-10のユーザー決定） |
| ②RN待ちの寄与・内訳 | 除外ではなく **0円算入**（差額を見る表なので意図的） |
| **KPI早見（`_kpiBlockOf`）** | **算入したまま**。除外は時間かぶり(`_elCollExcluded`)だけ |

そのため画像の例では **E到達率が KPI 52%（○16）／ボード 42%（E成立13）** と並び、差＝同値3件ぶんちょうどなのに画面からは読めなかった。
さらに件数カードの副文言「**同値除外損益3件**」が「3件を除外済み」と読めるが、実体は🎯同値除外損益セクションの**該当件数を出していただけ**で、KPIの数字からは1件も抜けていなかった。

- **決定（ユーザー）**: 想定損益だけでなく**カード全体**を同値除外にそろえる。
- **規約はボードに合わせる**＝**同値は「母数」には残し、到達／E成立／損益／損切り／頻度の分子から外す**（`_elH2EvalByFn` が `n++` してから `fillEqSkip` で return しているのと同じ）。したがって「件数」カードは `rs.length` のまま。
- **実装**: `_kpiBlockOf` の先頭で `_fqN=_elFillRiskCountRecs(rs)` / `_rsE=rs.filter(!_elFillRiskRec)` を作り、ok/x/miss・E後の勝率・`_elStopStatsV2`・頻度の分子(`_elEnteredDays`)を `_rsE` へ。`_elTotAccum` の `excluded` に `|| _elFillRiskRec(r)` を追加。**0件なら元配列を使い回す**＝該当が無いデータでは従来と完全に同じ経路。
- **実現損益は不変**＝`_elFillRisk` が `_elIsEntered`／実現損益あり／×見送り を先に弾くので、同値該当は定義上 実現損益を持たない。
- **副文言を実態へ**: 件数カード「・うち同値N件は各カードの母数から除外」／E到達率カード「○x・×y・未達z・**同値N**」＝`○+×+未達+同値` が件数カードの `n` と一致するようになった。
- 旧 `_friskN` は `_fqN` に統合（同じ `_elFillRiskCountRecs` の二重呼び出しを解消）。呼び出し元は3か所のみ（📡シグナル総合のRN加算タブ・浮き足タブ／📊集計タブの月次）。

⚠️**判定述語の食い違い（この改修で作ったものではない・既存）**: KPIは実績版 `_elFillRisk`(app-05)、ボードは掃引版 `_elFillEqAt`(app-06) を使う。採用αで突き合わせても**2ケースで結果が割れる**（総当たり48通り中5通りで確認）。
  1. **実現損益あり かつ `_elIsEntered` が false** … `_elFillRisk` は「約定した証拠あり」で対象外、`_elFillEqAt` は `_elIsEntered` しか見ないので同値扱い（`_elFillEqAt` のコメントは「約定した証拠があるので数えない」と書いているので取りこぼしに見える）。
  2. **OS値/αが小数** … `_elFillEqAt` は `Math.round` して比較、`_elFillRisk` は `Number` のまま比較。
  現状は**明細の「指値同値」バッジ・🎯同値除外損益セクションと同じ集合**になるよう `_elFillRisk` 側へそろえてある。どちらかへ寄せるとボードの数字が動くので別途判断。

- **検証**: `node --check` OK。headless Chromium で `_elFillRisk` × `_elFillEqAt` の総当たり48通りを突き合わせ（一致43／食い違い5＝上記2ケースのみ・想定どおり）。アプリ全体の読み込みでコンソールエラーなし。

### 2026-09-02 RN加算を「中RN（…50）」「大RN（…00＝100・1000台）」に分割（app-04/05/06 / sw v459→v460）

ユーザー指示「いままでRN加算としていたものを、50台は中RN加算、100・1000台は大RN加算に分けたい」。詰めた仕様は以下（すべてユーザー決定）。

| 論点 | 決定 |
|---|---|
| 何を分けるか | ①自動判定の閾値Tを別々に ②表示ラベルを中/大で分ける ③分析を中/大で分けて見る（加算額の計算式そのものは変えない＝キリ番ちょうどまでの距離をそのまま加算） |
| 大RNの範囲 | **…00 だけ＝2段階**。1000台（…000）は下二桁が00なので自動的に大RNに含まれる |
| 種別の持ち方 | **保存しない**。RN加算“前”EPの下二桁から都度導出＝移行処理ゼロ・過去記録も自動で中／大に分類。`rnVal`は不変なので過去の損益は動かない |
| 優先関係 | 大RNが近い…50を**飛び越えない**＝下二桁1〜49は必ず中RN・51〜99は必ず大RN。担当範囲が重ならないのでTは各0〜49 |
| 既定値 | **中9・大9＝現行維持**。入れた直後は判定結果が1円も変わらない。分析を見てから設定で広げる |
| 旧設定の引き継ぎ | `rnThresholdMid`/`rnThresholdBig` 未設定なら旧 `custom.rnThreshold` を両方が引き継ぐ（旧値を9以外にしていた人もそのまま） |

- **エンジン（app-05）**: `_EL_RN_KINDS`/`_elRnKindInfo`/`_elRnKindLabel`/`_elRnKindOfRec`/`_elRnKindLabelOfRec` を新設。`_elRnT`/`_elRnTCur` を撤去して `_elRnTMid`/`_elRnTBig`/`_elRnTOf`/`_elRnTCurOf` と `_elRnTMidCur`/`_elRnTBigCur` へ。`_elRnBandsAt`/`_elRnAutoAt`/`_elRnAutoFrom`/`_elRnAutoOfRec` は T 1本→`(Tmid,Tbig)` の2本受けに。
- **設定UI（app-06）**: 🎚ステッパーを2本（`_ElRnThrOne` × 中/大）に。種別トグル（旧「段別トグル」）を中RN/大RN表記へ。閾値ボードの「現行」「現行バンド外」「このTを採用」を種別に追従。
- **分析（app-06）**: `_elRnBoardV2` に `kind` を追加して①②③を種別で絞れるように＋**④「中RN／大RN 別」表を新設**（常に中大の両方を並べる）。分析タブにも種別トグルを設置しKPI早見の母数も連動。
- **ラベル（app-04/05）**: 記録フォームは「RN加算」の右に中RN/大RNバッジ＋「→ ＋N円を加算（…50へ）」、EPナビは行見出しが「中RN加算」「大RN加算」に。自動判定バッジも「自動判定中・大RN」と種別を出す。ツールチップの「41〜49／91〜99」固定文言は設定値ベースの説明へ差し替え。
- **検証**: `node --check` 全ファイルOK／実ブラウザ(headless Chromium)で **T=9/9 が旧ハードコード判定と200通り一致**・中大別Tの判定・バンド不重複（下二桁1〜99の全域で大が…50を飛び越えないこと）・種別導出・記録からの導出を自動テストしALL PASS。加えて `_ElRnThrCtl`/`_rnTierToggle`/`_elRnBoardV2`(空・中・大・データ有)/`_elRnThresholdBoardV2`(空・合算・中) を実レンダリングして例外ゼロを確認。

### 2026-08-31b ✕見送りを「指値同値」から除外（app-05/06 / sw v458→v459）
- ユーザー指摘「これ、指値同値ではないのでは？ EPに到達した時点で期待度が✕だよ」。
  スクショの記録＝OS 2 / ↓1 / **9**・採用α**9**・OS2で`次✕`。`_elOsMaxAll`が9でαと一致するため指値同値が付いていたが、**✕見送り（`_epResolve`のjudge="x"）だった**。
- **なぜ誤りか**（2点）:
  1. ✕を宣言した時点で**指値を出していない**＝「EP価格に触れただけで約定しなかったかも」という懸念自体が成り立たない。
  2. `_elTotAccum` が `if (_epIsXSkip(s, a)) return;` で✕見送りを想定損益に**一切算入しない**＝除外しても**差額は必ず0円**。それでいて「同値」列の件数だけ増え、除外の効き目を過大に見せていた。
- 修正は2か所。どちらも判定に `_epIsXSkip` を1行足しただけ:
  - **`_elFillRisk`(app-05)** … 実績版。バッジ・同値除外損益・指値同値セクションが対象。`os===α` を確かめた**後**に呼ぶ＝`_epResolve`の再計算を該当記録だけに限定。
  - **`_elFillEqAt`(app-06)** … α総当たり版。⚠️**採用αではなく掃引αで判定し直す**（αが動けばEP位置＝「✕宣言がEPより前か」も変わるため）。`_epIsXSkip(s, a)` がそれをやる。
- ⚠️**α詳細表の件数が動く**: `_elH2EvalByFn` はこの判定を `_epResolve` より**手前**で使うので、falseを返すぶん `entered`(到達) が増え `fillEqN`(同値) が減る。これで✕見送りは「同値かどうか」で扱いが割れなくなり、os≠αの✕見送りと同じ経路（到達には数え、`_elDynResult`が"miss"なのでE成立・損益の母数からは外れる）へ揃う。
- ※`os===α` なら必ずEPには到達している（h>=α のレグが在る）＝ここに来る judge は "ok" か "x" の2択で "miss" は有り得ない。
- スルー・不算入の記録に出るバッジは**今回は据え置き**（ユーザー選択）。集計には元から入っていないので影響は一覧の見た目だけ。
- 列見出し(`_headTr`)のtooltipを「（実エントリー済みは対象外）」→「（実エントリー済み・✕見送りは対象外）」に更新。
- 検証: 3記録を仕込んだ実ブラウザで修正前後を比較。A=✕見送り＋同値（スクショ再現）/ B=E成立＋同値（対照）/ C=✕見送り＋非同値。
  同値除外損益の件数 **合計2件67%→1件33%**（A が 1件→0件・B は 1件のまま）、明細行の指値同値バッジ **2個→1個**（A から消え B は残る）。JSエラーなし。

### 2026-08-31 全体損益（期間別）の合計行に「月換算」を併記（app-06 / sw v457→v458）
- ユーザー要望「ここの合計のところに月当たり換算も表示して」（💰損益タブ →「全体損益（期間別）」の合計行）。
- **1か月＝20営業日の固定換算**（ユーザー選択）＝`合計 ÷ 営業日数 × 20`。「1日平均」の1行下に橙（#9A3412）で出す。
- 対象＝**「1日平均」がある5列すべて**（件数 / 到達 / 想定損益 / 同値除外損益 / 実現損益・ユーザー選択）。
- 実装は `_ovPnlTbl` 内に `_MO_BIZ`/`_moSty`/`_moTip`/`_moAmtLine`/`_moCntLine` を新設し、5つのセル関数の**末尾に `mo` 引数**を足しただけ。**期間行の呼び出し（`_lvlRows`）は引数を渡さないので完全に従来どおり**＝集計値・レイアウトとも不変。
- 詳細と注意点は上の app-06.js セクション「【合計行に「月換算」を併記 2026-08-31】」を参照。

### 2026-08-24c 見送り理由に予約タグ「未達」を追加（app-01/05 / sw v456→v457）
- ユーザー要望「見送りの理由欄の選択肢に『未達』を追加し、未達の場合の見送り理由は自動的に『未達』が選択されるようにして。過去の記録についても」。
- **「未達」はユーザーの分類ではなく事実**（足の値と採用αから決まる）。ユーザー決定で**自動の固定タグ**として実装した:
  - 未達の見送り記録に**自動で付く**／高値を直してEP到達に変わったら**自動で外れる**＝完全な派生値。
  - フォームでは 🔒 付きの選択済み固定チップとして先頭に出し、**手では外せない**。
  - **選択肢マスター(`custom.skipReasons`)には入れない**＝改名・削除されて自動付与が名前を見失う余地を作らない。追加・改名でこの名前は弾く（alertで拒否）。
- 新設（app-05・`_DEF_SKIP_REASONS` の直後）: `_EL_SKIP_MISS = "未達"` / `_snSkipMissWant(s)`（見送りかつ採用α未到達か）/ `_snSkipReasonsWith(list, want)`（保存配列の組み立て＝予約タグ先頭・重複除去）。
  - `_snSkipReasonsWith` が**単一源**＝フォームの保存と移行の両方がこれを通る。
  - ⚠️`_epOwnAlpha` は difficulty 未設定でも 10 を返すので**αがnullになることは無い**＝判定不能で漏れる記録は無い。
- フォーム側（app-05 `EntryRecordForm`）:
  - **stateには予約タグを入れない**（`fSkipReasons` の初期化で除去）＝stateは「ユーザーが選んだ理由」だけを持ち、未達は保存時に派生で足す。入れてしまうと「マスターに無い名前」＝マスター外チップとして出て、手で外せる普通の選択肢に見えてしまう。
  - 保存は `skipReasons: _snSkipReasonsWith(fSkipReasons, _fEpIdxLive < 0)`（見送り以外へ切り替えたら従来どおり null）。
- **過去記録の一括付与＝`_migSkipMissTag`（app-01 `migrateData`）**:
  - ⚠️**一回性フラグを置かず条件ベースで毎回そろえる**。フラグ方式だと、まだ更新していない端末や移行より後に同期で降ってきた記録が未達タグ無しのまま取り残される。
  - **付けるだけでなく外しもする**＝「見送りでない」「EPに到達した」記録に付いていたら取る。これでタグが嘘をつかない。
  - ⚠️**1件も変わらなければ `d` を触らない**＝毎回走る移行なので、無駄な保存・同期を起こさないことが重要。
  - ⚠️app-05 の関数を使うので `typeof` でガード。呼び出しは stLoad / Firebaseマージ / インポートの3経路でどれも全ファイル読み込み後だが、読み込み順が変わっても落ちないようにしてある。
  - 既存の理由（見逃し等）は**残して足す**（ユーザー決定）。複数選択なので矛盾しないし、手で書いた情報を消さない。
- ⚠️**集計の数字は1つも動かない**（実装前にユーザーへ伝達済み）。app-06 は `skipReasons` を `_snSkipHasReason`（理由あり/なし）でしか見ておらず**理由別の内訳表は存在しない**。しかもその「理由なし」件数(`skipNoMemo`)は `_epReachedAt` が真の記録しか数えない＝**未達記録は元から対象外**。効くのはフォーム・記録カードのバッジ・検索の3つ。
- 確認: 実関数を叩く**15ケース**（判定7＝見送り×未達/EP到達/実エントリー/スルー/要審議/記録固有α/difficulty未設定、組み立て4、移行4＝付与・既存温存・嘘タグの除去・冪等かつ参照不変・他フィールド非破壊）。実ブラウザで①起動時に過去4記録が正しく仕分けされる（未達→付く／既存の理由は残る／EP到達には付かない／実エントリーありは無変化）②新規フォームで高値をαの上下にまたがせるとチップが自動で出入りする③理由を何も選ばずに保存して `skipReasons:["未達"]` が入る。**JSエラーなし**。

### 2026-08-24b 見送り理由の必須から「×宣言後の到達（E：×）」を外す（app-05 / sw v455→v456）
- ユーザー質問「この場合でも見送り理由は必須だっけ？」（E：×＝EPには到達したがEPより手前の足で×を出した記録のスクショ）→ **必須だった。しかも 2026-08-12d が名指しで「必須のまま」と決めていた**（注記あり）。そのうえで実態と合っていないと判断し、ユーザー決定で**任意**へ変更。
- 変更は `_skipMemoReq` の1行と、それに連動する `_skipOptReason` / 案内文だけ:
  - `var _fXSkipLive = !!(isV2Form && _epFormState && _epFormState.judge === "x");` を新設（**旧記録(非v2)は judge を持たない＝従来どおり必須**）。
  - `_skipMemoReq = !isEdit && !_indDataOnlyCand && _fEpIdxLive >= 0 && !_fXSkipLive`。
  - `_skipOptReason` に `"×宣言"` を追加（**未達と×宣言は排他**＝未達なら judge は "miss" なので、既存の分岐順のままで競合しない）。案内文にも1分岐追加。
- **なぜ変えたか（旧 2026-08-12d の「自分で降りると決めたのだから理由が要る」が3点かみ合っていなかった）**:
  - (a) **選択肢に該当が無い**。`_DEF_SKIP_REASONS`＝見逃し/エントリー迷い/市場見れず（＋ユーザー追加のEPミス）は全部「入りそこねた」系で、意図して降りた記録に当たるものが無い＝実態と違う「見逃し」を付けさせることになる。
  - (b) **月間・週間タブの見送り列の定義と食い違う**。件数(`skip`)は `_epReachedAt` で数えるので×見送りも入るが、その列は「EPに到達したのに入らなかった＝**入れたのに入らなかった**判断」と定義されている。×宣言は「入らないと決めた」ので別物。しかも金額側は `_elHoldFinalParts` が `_epIsXSkip` で null を返す＝**件数だけ乗って金額は0**の非対称。
  - (c) 「なぜ降りたか」は**次足期待度×そのものが記録**で、🔬深掘りの「🚫 次足期待度×（見送り）の分析」が別建てで扱っている。
- ⚠️**任意にしただけ**＝書きたいときは書ける。**保存済み記録の扱いも集計側（app-06 の `skip`/`skipNoMemo`/見送りコスト）も一切変えていない**。上の (b) の非対称はこの変更では直していないので、気になったら別タスクで。
- 確認: 実ブラウザで同じフォームに2ケースを作って比較 — ①OS1の次足期待度=○（E：○）→ 「見送りの理由 **必須**」のまま（**従来の挙動が変わっていない**こと）／②OS1=×（E：×）→ 「**任意（×宣言）**」＋案内文が出る／③その状態で理由を1つも選ばずに保存してエラーが出ないこと。**JSエラーなし**。

### 2026-08-24 EPナビ「本日の採用α値」を前営業日から引き継ぐ（app-04 / sw v454→v455）
- ユーザー要望「初期状態は前営業日に入力された数値が引き継がれるようにして」。新しい営業日を開くと基本α/応用αの欄が空で、EPナビの銘柄ぶん毎回入れ直しになっていた。
- 新設: `_epnDaySeeded` / `_epnDayAlphaPrev` / `_epnDayShouldSeed` / `_epnDaySeedFromPrev`（app-04・`_epnDaySpecialAlphaSet` の直後）＋ `_ElDayAlphaPair` に `useEffect(..., [stock, date])` を1つ。**型は 2026-08-18d（日替わり銘柄は前日の選定を既定にする）をそのまま流用**。
- ⚠️**「表示だけ引き継ぐ」ではなく実際に保存する**（ユーザーに説明のうえ実装）。`_epnDayAlphaGet` が null のままだと「未設定＝推奨αに追従」の既存規約が生きるので、**画面に見えている数字と、記録フォーム（app-05 `_dayBaseA`/`_daySpecialA`）やEPナビの計算（app-04 `_dayA`/`_dayB`/`_daySp`）が実際に使う値が食い違う**。実測でも計算フォームの「合計α値2円＝基2・本日採用α」まで通っていることを確認した。
- ⚠️**適用は今日以降の日だけ**（ユーザー決定）。この値は記録フォームの採用αの初期値にも流れるので、過去日を遡って埋めると「あとからその日に記録を足したときの採用α」が勝手に変わる＝2026-08-18d とまったく同じ理由。
- ⚠️**「前営業日」＝暦の前日ではなく、その銘柄でその日より前に入力のある直近日**。暦の前日だと土日祝を挟む月曜が必ず空になり機能しない。
- ⚠️**引き継ぎは1銘柄1日につき1回きり**。印は **`charts[銘柄_日付].epNaviDaySeed=1`**で、①自動で入れたとき ②ユーザーが手で入力/クリアしたとき（`_epnDayAlphaSet`/`_epnDaySpecialAlphaSet` に追記）の両方で立てる。
  - これが無いと「引き継がれた値を消す→開き直す→また入る」になり、**その日だけ推奨αに任せる**ことができない（ユーザー決定＝空欄に戻したらその日は空欄のまま）。
  - 印を `charts` に置いたのは `epNaviDayAlpha` と同じオブジェクトだから＝**Firebase同期も既存の charts マージにそのまま乗る**。2026-08-18d の `dailyStockSeed` はトップレベルの新キーで `_mergeRemoteMeta` 側の考慮が要ったが、ここは不要。`_stStrip` は base64 しか触らないのでローカル保存でも落ちない。
- ⚠️**基本αと応用αはそれぞれ独立に直近日を探す**。片方だけ入れた日があっても、もう片方が巻き添えで飛ばないようにするため。
- ⚠️`_epnDayAlphaPrev` のキー走査は接頭辞一致だけでなく**残りがちょうど `YYYY-MM-DD` の形か**まで見る。銘柄名にアンダースコアが入りうるので、`"AAA"` で `"AAA_X_2026-08-20"`（別銘柄 `AAA_X`）を拾わないため。
- ⚠️effectの依存は `[stock, date]` だけ（`data` では回さない）。判定の最終確認は `_epnDaySeedFromPrev` の `save(function(prev){...})` の中＝**同じ日に5列が同時マウントしても二重に走らない**（`prev` 基準で条件を満たさなければ `prev` をそのまま返す＝保存も走らない）。
- 配線は `_ElDayAlphaPair` の1か所で足りる＝EPナビの**固定列も日替わり列も同じコンポーネント**を通るため（app-04:4900 / 4934）。
- 確認: 実ファイルをnodeへ読み込ませた**11ケース**（直近日から引き継ぐ／基本・応用が別の日／過去日は触らない／未来日は入る／既存値を上書きしない／**手で空欄に戻したら復活しない**／引き継ぎ元なしなら印も立てない／銘柄をまたがない・アンダースコア銘柄で誤爆しない／二重実行しても同じ／0円も引き継ぐ／signals等を壊さない）。実ブラウザでも①引き継ぎが入り計算フォームまで流れる②手で消す→リロードで復活しない③過去日には一切書かれない、を確認。**JSエラーなし**。

### 2026-08-20b 「📥 確定値で入るべきか」を詰め直し（app-06 / sw v453→v454）
- 2026-08-20 の初版を**ユーザーに確認せず判断で決め切って実装した**ので、決め打ちしていた箇所を洗い出して確認を取り、4点を反映した。**「構想を詰めよう」は詰める相談の合図であって、実装してよいという意味ではない**（同じことを繰り返さないこと）。
- ユーザーの質問「そもそもエントリーできた記録に絞ってる？」への回答＝**E成立（`_epResolve.judge==="ok" && epIdx>=0`）だけ**。未達・×見送りは `skip:"noep"` で母数外（件数だけ画面に出る）。この質問で下の①②の取りこぼしが見つかった。
- **①指値同値を母数から除外**（ユーザー決定）。`_elFillEqAt(s, r.item, a, a)` が真なら `skip:"fillEq"`。2026-08-10A で「指値同値＝そのαでは取引していない扱い＝全列の母数から除外」に統一済みだったのに、初版だけ普通のEP約定として数えていた。
  - ⚠️**判定そのものは動かない**。指値同値ならEP足の高値＝αなので確定値≤α＝差額はプラスになりえず、`low`（算入外）か差額0にしかならないため。効くのは**「丸ごと乗り換えたら」の通算**＝刺さっていないかもしれない取引の想定損益を「乗り換えると失う分」に数えなくなる（乗り換えコストの過大計上が消える）。
  - 実エントリー済み（約定の証拠あり）は `_elFillEqAt` 自身が対象外にするので、そのまま母数に残る。
- **②損切りラインの前提＝建値と一緒に上へずれる**（ユーザー決定・初版のまま）。損切り幅は建値からの距離という読み。「水準線基準で据え置き（α+cutの絶対ライン）」も選択肢として出したが不採用。
- **③第2モード＝見送り0円で算入**（ユーザー決定・初版のまま）。「その確定値でも入る」案は不採用。⚠️そちらを選ぶ場合、**αを下げるとEP足が前の足へ動くので `_elHoldFinalParts` の差し替えでは実装できず別計算が要る**（採否が変わったら注意）。
- **④配置を1か所へ集約**（ユーザー決定「損益テーブル（＝💰損益タブ）でいいのでは？」）。**📡シグナル総合の `_SIG_TABS` から `ce` を撤去・🔬深掘りのセクションも撤去**し、**💰損益タブ（全銘柄合算 `_tabs`）の📊集計の右**へ新タブ `["ce","📥 確定待ち"]` として移した。
  - ⚠️**全銘柄タブ専用ビューを足したら遷移ガード3か所も必ず直す**（本文 app-06:8683 に既存の警告あり）。💰損益ピルの許可リスト・📡シグナル総合ピル・銘柄ピルの `if (view === "proj") setView("sum")` に `ce` を追加。抜けると銘柄ピルを押した時に最終elseへ落ちて本文が真っ白になる（`proj` で2回やった事故と同じ）。
  - 母数＝`v2recs.filter(!_isDataOnly && !_elIsOldRule)`＝**「💰 全体損益（期間別）」の合計行・「📈 累積損益」と同じ線引き**。置き場所が損益タブなので、「現行（EPで約定）」の合計が同じタブの他の数字と地続きになるようにした。
- **記録一覧を標準の損益テーブルへ差し替え**（ユーザー指摘「比較のために必要な情報が少ない」）。自前の9列テーブルを捨て、`_recTable("full")` に比較4列（EP確定値／①入値／想定損益(確定値)／差額）を差し込む形にした。
  - **`_recTable` に第6引数 `extra = {head, cells, at}` を新設**。`at` 省略なら右端・`at:10` で「想定損益・詳細」の直後に splice する。**初版は右端に足したが、肝心の差額が横スクロールの外に出ていた**ので `at:10` にして現行の損益と横並びにした。
  - ⚠️`head` と `cells` は**同じindexでspliceするので要素数を揃える**こと。⚠️**展開行の `colSpan`(colN) にも追加列数を足す**こと（足さないと明細カードが表より狭くなる）。`extra` 省略時は完全に従来どおり＝**他8か所の呼び出しは無変更**（実測でヘッダ13列・colSpan14のまま不変を確認）。
  - これで OS連鎖（各足の 高値(確定値) と ↑EP）／手じまい（最高↑17→決済↓23）／**行タップでの記録カード展開（チャート画像・メモ・編集導線）**／並び順トグル／被り・不算入・指値同値バッジが全部そのまま乗る＝ユーザーが「必ず出したい」と挙げた3点をすべて満たす。
  - 母数外の行は `dimOf`（淡色＋グレーのバッジ）に理由を出させ、**セル側では繰り返さない**（同じ文言が2か所に出て列幅を潰していた）。
  - ⚠️行データの引き当ては**セル関数の中で `_elConfEntRow` を呼び直している**。`_recTable` の並べ替え後にレコードから行を引く必要があるが、このコードベースは `Map` を1つも使っていないため（文字列キーだと同一銘柄・同一時刻・id無しで衝突しうる）。純関数なので再計算しても結果は同じ・表示中の行数ぶんしか走らない。
- 確認: 単体テストを**13ケース**へ拡張（指値同値→`fillEq`／指値同値でも実エントリー済みなら母数に残る、を追加）＋集計2モード＋恒等式2本＋描画。実ブラウザで①💰損益タブに新タブが出る②比較4列が想定損益の右に入り横スクロール無しで読める③既存の記録一覧はヘッダ13列・colSpan14のまま不変④確定待ち側はヘッダ18列・colSpan18で記録カードが開く⑤🔬深掘りから消えている⑥銘柄ピルに遷移しても白画面にならない、を確認。**JSエラーなし**。

### 2026-08-20 「📥 確定値で入るべきか」を新設（app-06 / sw v452→v453）
- ユーザー要望「エントリー記録帳の中に、確定値で入ったほうがいいのか、という分析が欲しい。※確定値がEPより低い記録は算入外」。
- 新設: `_EL_CE_NOTE` / `_EL_CE_SKIPLBL` / `_elConfEntRow` / `_elConfEntAgg` / `_ElConfEntSection`（app-06・`_elSpNeedSectionV2` の直後）。
- **設置は2か所**（型は 2026-08-18e の「🩹 補正要否をシグナル総合にも」と同じ）:
  - **📡シグナル総合 → 新サブタブ「📥 確定待ち」**（`_SIG_TABS` の💴株価帯別の右）。母数＝分類トグルを通した `_v2recsAllData`（全銘柄）。
  - **銘柄タブ → 🔬深掘り**（「📍 EP位置の分析」の直後・「🎯 計画EP vs 実エントリーの乖離」の手前＝EP位置→入り方→執行の並び）。`_detCtl`/`_detBody`（詳細スコープ）に乗せる。
- **モデル＝「αを確定値に差し替えて `_elHoldFinalParts` をもう一度回す」だけ**。建値がα→EP足の確定値へ動くと**損切りラインも建値からの距離(cut)ぶん一緒に上へずれる**ので、これで規約が丸ごと再利用できる（🔁応用α換算・🩹補正要否と同じ反実仮想の型）。
  - ⚠️**αを確定値へ上げてもEP足は動かない**＝手前の足は高値<α≤確定値で条件を満たさず、EP足自身は高値≥確定値。それでも `_epResolve(確定値)` の epIdx/judge が元と一致するか毎回確かめ、ズレたら母数から外す（`skip:"shift"`）。**高値<確定値という入力事故の検知にもなっている**（実際、実装中の単体テストでこの分岐が誤ったテストデータを捕まえた）。
  - ⚠️**EP足の引けで次足期待度が×＝その場で降りる記録は、確定値エントリーだと建値=決済値で0円**になる。「確定値を見た時点で×と判断＝そもそも入らない」と同額なので特別扱いは不要。
- 母数（ユーザー指定の「確定値がEPより低い記録は算入外」を既定に）: `skip` は5種＝`low`(確定値<採用α)／`noconf`(確定値 未記録)／`noep`(E不成立＝未達・×見送り)／`noamt`(両方式とも（）外に損益が乗らない＝△確信度エントリー等)／`shift`(EP足がズレる)。
  - ⚠️**`noamt` を「0円で算入」しない**のがポイント。cur/altが揃って0になるだけなのに①の内訳だけ動いて **①＋②＝差額 の恒等式が壊れる**。🔁応用α換算の「片側不成立は0円算入」は"片側"だけ落ちる話なので、ここには当てはまらない。
- **差の内訳（この機能の肝）**: diff＝(確定値方式−現行) を必ず割り切れる2つに分解する。
  - **①入値の改善 = (確定値−α)×100**（母数の中では常に0以上）。
  - **②降り方の変化 = diff−①**。同じ足で降りるかぎり**必ず0**で、損切りラインが上へずれて手じまい足が変わった記録だけが乗る。
  - ⚠️`_elConfEntAgg` の `core`/`coreN` は「確定値≥EPの行だけ」の合計＝**①＋②と突き合わせるのはこちら**（`diff` は乗り換えモードで見送り行も含むため別物）。
- **母数トグル**（見出し右）: 既定「確定値≥EPのみ」＝ユーザー指定の純粋な入値比較／「戻った分も算入」＝確定値がEPを割った記録を**確定値方式では見送り(0円)**として両側に算入＝方式を丸ごと乗り換えたら通算いくらか。
  - 既定モードでも読み取り欄に乗り換え時の通算を出す（`TS = _elConfEntAgg(rows, true)`）＝**「算入外にした分は現行なら取れていた利益」という選抜バイアスを画面から隠さない**ため。
- ⚠️**`stopMade`（新たに損切りになる）は構造上ほぼ起きない**＝確定値≥αなら損切りラインは必ず上へずれるので `altStop ⊆ curStop`。保険として計上だけしてある（`_elIsStopFinal` の規約が変わった時の検知用）。
- ⚠️**`_secH` の ※注記は素のテキストしか出さない**＝`**強調**` を書くと記号がそのまま画面に出る（既存の🩹補正要否がそうなっている）。文面は `_EL_CE_NOTE` に1本化し、シグナル総合（コンポーネント内の`secH`）と🔬深掘り（外側の`_secH`）の両方から同じ定数を渡している。**🔬深掘りの説明文は※で始まらないと1文字も表示されない**ので注意。
- 確認: 実ファイル（app-01〜06）をnodeに読み込ませ、合成のscheme:3記録で **11ケース**（EP足×で0円／同じ足で降りる＝diff=①・②=0／損切り回避で②が効く／`low`／`noep`／確定値=αちょうどの境界／`noconf`／高値<確定値の`shift`／×宣言後の到達／△確信度の`noamt`／EP=OS2）＋集計2モード＋**恒等式 `cur+diff===alt` と `gain+d2===core`** ＋描画（母数あり/空/全件E不成立 × secHあり/なし）を検証。

### 2026-08-19c EPナビ日替わり列の銘柄が入れ替えられない問題（app-04 / sw v451→v452）
- ユーザー報告「古河電工の欄でSUMCOが表示されず、SUMCOのところで古河電工が表示されない」。
- 原因は `_rotColTop`(app-04) の `var _opts = rotStocks.filter(function(s) { return s !== other; });` ＝**相方の列に出ている銘柄を候補から除外**していたこと。重複表示は防げるが、2列の中身を入れ替える手段が無くなっていた。
- 修正: `_opts` の絞り込みをやめて全候補を出し、重複は onChange 側で防ぐ＝**相方に出ている銘柄を選んだら2列を入れ替える**（相方にはこちらのいまの銘柄を移す）。
- 既存の「もう一方が未選択（既定追従）なら現在の銘柄で固定する」処理（2026-08-07）は入れ替え以外の経路でそのまま残している。

### 2026-08-19b コードレビュー指摘の修正（app-04/05/06/08 / sw v450→v451）
`/code-review` で前コミット(f24d2c4/c60c9eb)を精査して出た指摘の修正。**同期と移行の設計を変更している**ので要注意。
- **選抜の保存形式を `{key:1}` → `{gid:選抜key}` に変更**（最重要）。旧形式では選び直しが「delete＋add」になるが、`_mergeRemoteMeta`(app-01:1716) は入れ子オブジェクトに `_v` が無いと `rv===undefined` を `out[key]=lv` に落とす＝**削除が伝播しない**。結果、端末Aの旧選抜と端末Bの新選抜が和集合になり「先にソートされる方が勝つ」ため**選び直しが黙って元に戻り、その日の合計が変わる**。gidキーなら選び直しは同じキーの上書き（primitiveは `return remote` で伝播）＝削除が不要。gidずれに備え、解決時は `collPick` の**値**に現れるメンバーも拾う。
- **一括移行(`_elCollMigrateAllPicks`)を廃止し、境界日 `collPickSince` 1つに置き換え**。旧方式は①起動直後の無条件`save()`が`fbInitialLoad`と競合し、初期ロードがdebounce(3秒)を超えると古いローカルが`fbPut`(全書き換え・CAS無し)でリモートを上書きしうる ②初期ロードの`.then`は移行前の`ld`からマージするので移行結果が捨てられる ③フラグを立てると後から届いた古い履歴が二度と自動確定されない、の3つを抱えていた。境界日方式なら`_elCollisionExcludedSet`がその場で確定するので書き込みは1フィールドだけ。初期化は `fbStatus==="ok"` を待つ。
- **`_elCollAutoPickKey` の母数を「想定損益を持つ記録」に限定**。最早分だけで選ぶと、グループ先頭がmain無しの場合にそれが枠を取り、同じグループの実損益が丸ごと合計から消えていた（旧実装はmain無しが絡むペアを除外しなかったので退行になる）。
- **銘柄別scope固有のグループは常に自動確定**。選抜ラジオは全銘柄横断のグループにしか出ないので、銘柄別スコープにしか存在しないグループ（例: 両方データのみ）は選抜待ちのまま**どこからも選べず永久に合計から消えて**いた。
- **`main===null` を2種類に分離**: `"miss"`＝EP未到達＝真の未達（選べば枠は0円）／`"ref"`＝EP到達済みだが（）外損益なし（`_elHold2TotPartsFixed`が`{main:null,ref:X}`を返すケース）。後者を「未達・0円」と説明するのは誤り（（）内参考値は集計される）ため、バッジを「想定なし」に分けた。`_elCollNaKind` を追加。
- **`_elCollExclCountRecs` を差し戻し**（選抜待ちも数える）。警告バーを持たないビュー（記録帳KPI・銘柄タブ）で「被り除外0件」なのに金額だけ消える無言の欠損になっていた。
- 軽微: グループIDを`groups[gid].gid`として公開しapp-04での再構築をやめた／`_elCollPendingGroupCount`の二重計算を解消／「選ぶ →」の走査を`[data-sn-pnltable]`で自分の表に限定（複数表があると別の表へ飛んでいた）／app-06の`_dimLbl`を`background`→`backgroundColor`に（ショートハンドが未達ハッチの`backgroundImage`を消していた）／未使用の`_elCollPendingSig`を削除。

### 2026-08-19 時間かぶり＝グループ判定へ全面改訂＋算入記録の手動選抜（app-04/05/08 / sw v449→v450）
- **バグ修正**: `_elCollisionExcludedSet`(app-05) の判定ループが `i += 2` で**2件ずつのペア**に区切っていたため、同時刻に4件並ぶと `{1,2}{3,4}` の2組に割れ、組ごとに1件残す＝**必ず2件が合計に算入**されていた。さらに片方が `main` 無し（未達）だとその組は「除外なし」で素通りするのに `i` だけ2つ進むので、**他の記録と一度も比較されない記録**が出ていた。実測（2026-08-19 10:55 の4件＝JX金属/SBG(未達)/フジクラ/古河電工）で **JX金属+古河電工=+300円** が算入され、フジクラだけが除外されていた（本来は1件のみ算入）。→ **重なりの連鎖をまとめて1グループ＝1枠**に変更し、グループからは必ず1件だけが算入されるようにした。
- **自動選抜を廃止（ユーザー決定④）**: どれを算入するかは**手動選抜が正本**（`data.collPick`）。未選択のグループは「選抜待ち」＝**グループ全員を合計から外す**（`excluded` に入れる）ので、合計が過大にも過少にもならない。3層で選び忘れを防ぐ: ①未選択の組を合計に入れない ②該当行を赤枠＋〇に赤リング＋「未選択」バッジ＋グループ見出しに「要選択」 ③表の先頭に警告バー＋「選ぶ →」ボタン（`[data-sn-coll-pend]` へスクロール）。
- **未達も選抜対象（ユーザー決定①）**: EP未到達＝建玉なしの記録も選べる（選べばその枠は0円＝「実質ノートレード」の意思表示）。ただし**破線の〇＋斜線ハッチ行＋グレーの「未達」バッジ**で他と区別する（案4）。未達は `exitMin` を伸ばさない＝枠を広げない。
- **移行（ユーザー決定＝案あ）**: `_elCollMigrateAllPicks` を app-08 の `useEffect([data])` で一度だけ実行し、既存グループを旧ルール（早い方／同時刻なら想定損益が小さい方・未達は後回し）で自動確定して `collPick` に保存する。これをしないと**過去の記録が全部「選抜待ち」**になり、かぶりのあった日の合計がカレンダー・ホーム月次まで遡って未確定になる。横断scopeと銘柄別scopeの両方のグループを埋める。`collPickInit` が立つまで再試行（選抜済みには触らないので冪等）。
- ⚠️**バグ修正の性質上、過去の合計は「正しい値」に変わる**。移行は「過去が未確定にならない」ことを保証するもので、ペア割りで二重算入されていた日の金額は下がる（実測例では +300円 → +100円）。
- UI配線は `_elCollPickNode(data, r, save)` を app-04 の明細表2か所（`_elCollMarkNode` の直後）へ。グループ見出し行は `colSpan:99` の `<tr>` を`_pnlDetailTableEl` の `expRecs.forEach` 先頭で1組1回だけ push（`_pbSeenGrp`）。

### 2026-08-18f 浮き足の「%テーブル」を全撤去（app-04/05/06 / sw v448→v449）
- ユーザー要望「浮足％テーブルはもう不要」。撤去範囲は**%テーブルだけ**（ユーザー選択）＝タブや他のブロックは残す。
- 消したのは**描画4か所**: ①📡シグナル総合→⚡浮き足 ②銘柄タブ→シグナル別→浮き足（`_elFloatReasonSectionV2`）③記録フォームの📊モーダル ④EPナビの📊モーダル。③④は `_elUkiPctBoardScoped` 経由なので実質2関数の修正で足りる。
- 実体ごと削除した関数2つ:
  - `_elUkiPctSweepNode`（%テーブルの描画）… 撤去後どこからも呼ばれなくなったため。
  - `_elUkiPctBoardV2`（全銘柄共通の%ボード）… **2026-07-18に `_elUkiPctBoardScoped` へ置き換わって以降すでにデッド**で、中身は%テーブルを描くだけだった。
- ⚠️**`_elUkiPctSweep`（計算側）は残してある**。フォーム/EPナビの推奨%（`_elUkiRecoPcts` / `_elUkiRecoPctsScoped`）と、シグナル別2段テーブルの推奨%(`bestP`)がこの値を使う。**「表が無い＝%の仕組みも無い」ではない**ので消さないこと。浮き足加算の自動入力は無傷。
- ⚠️共通描画の `_elUkiSweepNodeCore` は**円版（`_elUkiValSweepNode`）が使い続ける**ので存置。
- 残るのは**円建てブロック（`_elUkiValBoardBlock`）**で、これが浮き足加算の唯一の最適化表になった。説明文の「上の%表と同じ母数」という参照は外した。
- 表示の辻褄合わせ: サブタブ名「⚡ 浮き足%」→**「⚡ 浮き足」**、見出し「⚡ 浮き足加算率の最適化」→**「⚡ 浮き足加算の最適化（円）」**、フォーム/EPナビのモーダル題「加算率 詳細データ」→**「加算 詳細データ（円）」**と説明文も円建てへ差し替え。
- ⚠️**⚡浮き足タブそのものは残っている**＝中の `🔁 応用α換算`（FILEMAPに「残すべき」と判断が記録されている）と KPI早見・記録一覧は無傷。

### 2026-08-18e 「🩹 補正要否」を📡シグナル総合にも追加（app-06 / sw v447→v448）
- ユーザー要望「さっきのα値タブの件はシグナル総合でも見えるようにして」。`_SIG_TABS` に `["spn","🩹 補正要否"]` を追加（🛑損切りの右・⚡浮き足%の左）。
- 母数＝全銘柄の応用〇プール（`_v2recsAllData.filter(_elIsSpecialAlphaPoolRec)`）＝α値タブの `_alAddPool` と同じ判定。
- 根拠セレクタは**α値タブと同じ state（`alphaReasonFil`）を共有**＝タブを行き来しても選んだ根拠が続く。候補と件数はこのタブの母数（全銘柄）から作り直す。
- ⚠️**`_elSpNeedSectionV2` に第6引数 `byStock` を追加**し、シグナル総合では `true` で呼ぶ＝**recoFn（その日の推奨基本α）を銘柄ごとに作る**。全銘柄を1母数にすると「銘柄をまたいで混ぜた推奨基本α」との比較になり、誰も使っていない値が相手になって反実仮想が壊れる。既存のα値タブからの呼び出しは引数を足していないので `byStock=false`＝従来どおり単一母数。
- 確認: 銘柄AAA/BBBで推奨基本αが違うスタブを与え、**recoFnが銘柄ごとに1つずつ作られること**と、各記録が自分の銘柄の基本αと比較されることを検証（+1,500 / −2,000 → 合計 −500）。

### 2026-08-18d 日替わり銘柄: 新しい日は前日の選定を既定にする（app-04 / sw v447→v448）
- ユーザー要望「新しい日からは、デフォルトで前日に選択されていた銘柄が選択されているように」。
- 新設: `_dsSeedMark` / `_dsTodayStr` / `_dailyStockPrevList` / `_dsShouldSeed` / `_dsSeedFromPrev`（app-04・`_dailyStockToggle` の直後）＋ `DayView` に `useEffect(..., [date])` を1つ。
- ⚠️**適用は今日以降の日だけ**（ユーザー決定）。`dailyStock` は**合計損益の算入判定の正本**なので、過去日に遡って埋めると**過去の合計損益が変わる**（候補プールの銘柄にその日の記録があれば算入されるため）。過去日は一切触らない。
- ⚠️**「前日」＝暦の前日ではなく「その日より前で選定のある直近日」**。暦の前日だと土日祝を挟む月曜が必ず空になり機能しない。
- ⚠️**引き継ぎは1日1回きり**。印は新しいトップレベルのマップ `data.dailyStockSeed[日付]=1` で、**①自動で入れたとき ②ユーザーが手で指定/解除したとき**の両方で立てる（`_dailyStockToggle`/`_dailyStockSet` にも追記）。
  - これが無いと「その日の指定を全部外す→開き直す→また入る」になる。`_dsWrite` は0件でキーごと消すので、`dailyStock` だけでは**「まだ選んでいない日」と「全部外した日」が区別できない**のが理由。
  - 新キーは top-level なので同期は汎用マージ（`_mergeRemoteMeta`）に乗る＝`dailyStock`/`foreignMarkets` と同じ扱い。
- ⚠️`_dsSeedFromPrev` は **`save` の中でもう一度 `_dsShouldSeed` を判定**する。effectの依存は `[date]` だけで `data` が古い可能性があるため、prev基準の再判定が最後の砦（条件を満たさなければ `prev` をそのまま返す＝保存も走らない）。
- 確認: 14ケースの単体テスト（今日/過去日/未来日・選定済み・フラグ済み・直近なし・土日跨ぎ・より近い日の優先・未来日の選定を拾わない・実行後の値とフラグ・全部外すとキーが消える・**開き直しても復活しない**・手で触った日は対象外）。

### 2026-08-18c 「🩹 補正は必要だったか」を応用αタブに新設（app-06 / sw v446→v447）
- ユーザー質問「底つきラインというシグナルの分析に、底つきライン補正がそもそも必要だったかという分析はすでにある？」→ **無かった**ので新設。根拠セレクタ連動。
- ⚠️**かつて近いものがあったが死んでいた**: `_elAddAlphaSectionV2`（app-06:3267）の「②効果検証＝🎯 足して正解だったか（採用α=基本+追加 vs 基本αだけ の反実仮想）」。2026-07-13に応用αタブが日付別方式＋根拠セレクタへ刷新された際に**呼び出しが外れ、定義だけ残っている**（今回も未参照のまま。応用αが「基本α＋増分」から独立α値に変わって比較の意味が変わったのが実質的な理由と読める）。
- 新設したもの: `_elSpAltRow(r, aiOf, recoFn)`（1記録の反実仮想行）＋ `_elSpNeedSectionV2(pool, aiOf, fullRecs, secH, reasonLabel)`（セクション本体）。**型は `🔁 応用α換算`（`_elUkiAltRow`・2026-07-25g）をそのまま流用**。
- 中身: 応用α〇の記録に「その日の推奨基本αのままにしていたら」を当て直し、記録ごとに想定損益（手じまい）の差額を出して合計＋判定（補正して正解／補正しない方が良かった／差なし）＋件数内訳（得した/損した/同じ）。
- ⚠️**符号は「補正の効果」＝実際(応用α) − 補正なし(基本α)**（プラス＝補正して正解）。**`_elUkiAltRow` の diff は逆向き（alt − cur）**なので、並べて読むとき取り違えないこと。
- 母数: `_alAddPool`＝**根拠セレクタを通した**応用〇プール（浮き足/RN除外）＝推奨応用αと同じ母数なので画面内で食い違わない。recoFn の母数は `_selSigRecs`（根拠で絞らないシグナル全体）＝基本α履歴は根拠に依らない（既存規約 app-06:7805 と同じ）。
- `_elKabuRecoBaseFn` は「その日より前」の記録だけで算出＝**look-ahead無し**。損切り値は記録の採用値のまま両側に使う＝αだけの比較になる。
- 片側がエントリー不成立（α未達/スルー/（）外なしの△）でも**0円として両側に算入**＝「αを下げていたら取れていた取引」が集計から消えない（2026-07-27に🔁応用α換算で決めた扱いと同じ）。真の比較不可は**推奨基本αが出ない日だけ**で、その行は薄く落として合計から除く。
- 確認: 依存（`_elHoldFinalParts`/`_elUkiAltWhy`/`_elRecoFnCached`）をスタブした単体テストで、差額の符号・0円算入・比較不可のskip・合計・判定・件数内訳・新しい順ソート・空プールでnullを検証。

### 2026-08-18b 見送り理由を「選択肢＋詳細」の2段構成へ（app-04/05/06 / sw v445→v446）
- ユーザー要望「新規エントリー記録画面の見送り記録の理由欄を、選択肢（追加・名前変更・削除・ドラッグ入れ替え）と詳細（文章・システムは既存のもの）の2段構成に」。
- **①選択肢** `signal.skipReasons[]`（**複数選択**）＋**②詳細** `signal.skipMemo`（従来の `FastInput` をそのまま流用＝「システムは既存のもの」）。
- 選択肢マスターは `data.custom.skipReasons`。既定は `_DEF_SKIP_REASONS = ["見逃し","エントリー迷い","市場見れず"]`（ユーザー指定）。
- **管理UI（追加/改名/削除/ドラッグ並べ替え）は応用αの根拠選択肢（`custom.specialReasons`・2026-07-06e）をそのまま型として流用**。`window.prompt` がiPad(standalone)で無反応な件も同じ理由でインライン入力にしてある。
- **必須の対象は①選択肢だけに変更**（②詳細は常に任意）。ユーザー決定「選択肢が必須・詳細は任意」。よくある理由はタップだけで済み、特殊な回だけ文章を書く運用になる。
  - ⚠️`_skipMemoReq`（新規／選定外でない／EP到達）という**必須の条件そのものは無変更**。変わったのは「何が埋まっていれば満たすか」だけ。
- ⚠️**`_snSkipHasReason(s)` を新設して「理由あり」判定を単一源化**。`skipMemo` だけを見る旧判定のままだと、**選択肢だけ付けた記録が軒並み「未記入」に数えられる**（既定運用がタップだけなので大半がそうなる）。`EntryLogCard` の赤字「見送り理由 未記入」と app-06 の `skipNoMemo`（理由なし件数）の両方をこれに寄せた。
- ⚠️**改名は過去記録の `skipReasons` も一括追従**（既存名への改名は統合＝dedupe）。**削除はマスターから消すだけで過去記録の名前は残す**＝残った名前は編集時に「〇〇（一覧外）」の点線チップで選択済みのまま出す（別項目を直すだけで理由が消える事故を防ぐ）。
- ⚠️チップの `data-skiprsn` は応用α根拠の `data-rsn` と**別名**。同じ画面に両方出るので、同名だと `closest()` で掴んだチップが混線する。
- 検索対象に `skipReasons` を追加（app-04 L1273/L1411）。
- 確認: `EntryRecordForm` を直接マウントするテストページで、複数選択／追加（追加したものが自動選択される）／改名（選択状態が追従）／削除（選択も外れる）／ドラッグ並べ替え（並びが保存され、ドラッグで選択がトグルしない）を実操作で確認。`_snSkipHasReason` は8ケースの真理値表で確認。JSエラーなし。

### 2026-08-18 ホームヘッダのKPIを全幅グリッド化＋入口ボタンを独立行へ（app-08 / sw v444→v445）
- ユーザー依頼「PCでのここのレイアウトが気になる。いい配置案を画像つきでいくつか示して」→ 4案を提示し**案D（全幅グリッド）を採用**。
- **原因は1つ**＝KPIチップ（見る数字）と入口ボタン（押すもの）が同じ `flexWrap` 行に同居していたこと。ここから3症状が同時に出ていた。

  | 症状 | 中身 |
  |---|---|
  | 折り返しが幅任せ | どのボタンが2行目に落ちるかがウィンドウ幅で変わる（PCで「メモ·アイディア一覧」「＋予定」だけが落ちていた） |
  | 行の重心が合わない | 88pxのチップと36pxのボタンが `alignItems:"center"` で並ぶ |
  | 右が余る | 行が内容幅で止まるので、広い画面ほど空く |

- **直し方**＝チップを**flexからgridへ**変えて全幅に伸ばし、ボタンは独立した1行へ下ろした。上段（月ナビ＋🔍⚙️🔥）は元から `marginLeft:"auto"` で右端固定だったので**無変更**。
- ⚠️**副産物として `_mChipMinH` を廃止できた**。「親の alignItems を stretch にする手は使えない（同じflex行にボタンが並んでいて一緒に伸びてしまう）」という旧コメントの制約が、行を分けたことで消えたため。
- 実測（変更前後を同条件で比較。幅700〜1920pxで確認）:

  | 画面幅 | 変更前 | 変更後 |
  |---|---|---|
  | 900px | ヘッダ210px・9個中7個が1行目（2個は折り返し）・**右余白152px** | ヘッダ210px・**右余白0px**・折り返しなし |
  | 1100px | ヘッダ166px・全部1行・**右余白113px** | ヘッダ**210px（+44px）**・右余白0px |
  | 1280px | ヘッダ166px・**右余白293px** | ヘッダ210px（+44px）・右余白0px |
  | 1440px | ヘッダ166px・**右余白453px** | ヘッダ210px（+44px）・右余白0px |

- ⚠️**縦は「同じか+44px」でトレードオフがある**。折り返しが起きている幅（＝ユーザーのスクショの状態）では高さ同じで右余白だけ消えるが、**折り返しが起きない広い幅では、ボタンを独立行に下ろしたぶん44px高くなる**。案Dは「右余白ゼロ・折り返しゼロ」を縦44pxで買う選択。縦を詰めたいだけなら案B（左右分割）のほうが効く。
- チップ高さは全5枚が自動で揃う（`alignItems:"stretch"`）。横スクロールは全幅で発生しないことを確認済み。

### 2026-08-17J 実現損益の読み方を全画面で統一＋旧ルール期間の明示（app-02/04/05/06/08 / sw v443→v444）
- ユーザー依頼「アプリ全体で修正すべき点は無いか」→ 監査して見つけた2件を修正。
- **① `item.pnl` の取りこぼし 9か所を `_elRealPnlPair` へ統一**。正本は `_elRealPnlPair(s, item)`＝**item.pnl 優先**、無ければ `signal.realizedPnl`。
  | 直した場所 | 画面 |
  |---|---|
  | app-06 `_elCumPnlSectionV2` | 📈 累積損益（記録順） |
  | app-06 `_elStreakDDSectionV2` | 📉 連勝連敗・最大ドローダウン |
  | app-06 `_elMemoPerfSectionV2`（2か所） | 📝 メモ×成績 |
  | app-06 `_elPeriodStatsV2` | 期間別の統計 |
  | app-06 `EntryLogView` | 記録帳の一覧 |
  | app-04 `DayView` | 日別ページの合計額算入 |
  | app-02 `EntrySignalSection` | 記録カード |
  | app-05 `_elCalcChartGrades` | チャートのグレード |
  - ⚠️`_elPeriodStatsV2` は条件も直した。旧＝`_elIsEntered(...) && s.realizedPnl != null && s.realizedPnl !== ""` で、**取引テーブルにだけ損益がある記録が丸ごと落ちていた**。
  - `_elCalcChartGrades(signals, alpha, cutLine, exclFn)` は rec ラッパーを持たないので **第5引数 `itemOf(signal)` を新設**（省略時は従来動作＝呼び出し側を直さなくても壊れない）。app-04 の呼び出し2か所に配線。
  - 引き当てには **`_elItemOfSig(data, date, s)`** を新設（app-05・`_elRealPnlPair` の直前）＝`_elCollectAllSignals` が内部でやっている itemId 引き当てを単独関数化。
  - 残った8か所の `_elSignedVal(s.realizedPnl…)` は**すべて item.pnl を先に見ている正しい形**＝規約が1つに揃った。
- **② 旧ルール期間（`_EL_RULE_SINCE`＝2026-06-29 より前）の明示**。記録帳の💰全体損益は `_keyIsOld` で薄く表示して合計・平均から外しているが、ホーム側は同じ区別をしていなかった。
  - **除外はせず注意書きだけ出す**（ユーザー判断＝「ホームは月を素直に見る場所なので、黙って消すより言うほうが親切」）。
  - `_snMonthPnlAgg` に `oldRuleCnt` を追加 → 📊今月の損益パネルの見出しに `⚠️ 旧ルールの記録 N件を含む` バッジ／ホームの損益チップの tooltip にも1行。
- 検証: 新しいタブで console 0・`eval(src)` で app-02/04/05/06/08 とも構文OK。
  | 確認 | 結果 |
  |---|---|
  | `item.pnl=7000` だけ持つ記録（signal側の実現損益なし・200株） | 実現チップが **実額 +7,000円 / 100株 +3,500円 / 1日 +700円**＝**旧実装では0円だった記録を拾えた** |
  | 2026年6月（旧ルール期間の記録1件） | パネルに `⚠️ 旧ルールの記録 1件を含む`／損益チップの tooltip にも注意書き |
  | 2026年7月・8月 | バッジは出ない |
  | 記録帳を開く | クラッシュなし・従来どおり描画 |
- **監査で問題が無かったもの（推測ではなく実測）**: `sw.js` の APP_SHELL と index.html の script は一致（vendor＋app-01〜09）／`_buildHolidayDateSet` は **0.016ms/回**・19回でも0.29msで性能問題ではない／`_elTotAccum` の `t.hold2` は `_elHoldFinalParts(...).main`＝ホームと同じ関数で基準は揃っている／`debugger` の残留0件。
- **未対応で残したもの**: `console.log` が59件（app-01:17 / app-05:13 / app-07:3 / app-08:26）。Firebase同期の追跡など**有用なものが混ざっている**ため一律削除は危険＝消すなら1件ずつ判断が要る。

### 2026-08-17I ヘッダ整理（検索/設定/同期を上段右端へ）＋KPIチップ拡大（app-08 / sw v442→v443）
- ユーザー要望「検索・設定・同期済を今日ボタンの右に右寄せ」「その分KPIの縦幅と数字を大きく」「1日換算の文字が金額より小さくて薄いのを解消」。
- **`_snHeadTools`**（🔍/⚙️/同期バッジ）を新設し、月ナビ行の末尾に `marginLeft: "auto"` で差し込む。左ブロックに `flex: "1 1 100%"` を与えて**1行を占有**させ、KPIチップ行が必ず次の行に落ちるようにした。
  - 旧＝チップと同じ行の末尾に並んでいて、チップが増えるたび折り返して⚙と🔥だけが2段目に落ちていた。
  - ⚠️**`_snHeadTools` は `var fbBadge = …;` の“後”に置くこと。** 前に置くと `var` 巻き上げで `fbBadge` が `undefined` のまま束縛され、**同期バッジだけ静かに消える**（エラーも出ない）。実際に一度踏んだ。
- **チップ拡大**: 主値 13→**18px**（weight 700→800）／ラベル 10→**11px**・`#999`→`#8A8578`／小書き 9→**11px**・`#888`→**`#5F5E5A`**（「金額より小さくて薄い」の解消）。余白 `5px 8px`→`8px 12px`・minWidth 50→62・角丸 8→9。
- 高さ `_mChipMinH` は 56/68 → **70/88**（3段目を持つチップがあるときだけ88）。
- 検証: 新しいタブで console 0・`eval(src)` 構文OK。
  | 確認 | 結果 |
  |---|---|
  | ツール群の中身 | `🔍` / `⚙️` / 同期バッジ の3点 |
  | 位置 | 今日 y=32 に対しツール群 y=27＝**同じ行**・x=1075（右端寄せ） |
  | チップ | 5枚とも h=**88px**・y=72（上段の下）・主値 18px・小書き 11px `rgb(95,94,90)` |
- ⚠️**この回で踏んだ罠（前回の記録に追加）**: `React.createElement` の入れ子から要素を切り出すときは**閉じ括弧の数を必ず数え直す**。`}, "＋ 予定"), …3点…, fbBadge))` から3点を消して `}, "＋ 予定"))` にしたら括弧が1つ足りず `missing ) after argument list` になった（正解は `)))`＝予定ボタン・右ブロック・ヘッダの3つ）。

### 2026-08-17H カレンダー日セルのレイアウト刷新（案A+C・損益は上）（app-05 / sw v441→v442）
- ユーザー決定「A+Cで、損益は上」。モック4案（現行／A=フッター固定／B=2カラム／C=ヒートマップ）から、**Aの「損益を専用の帯に固定」＋Cの「背景で示す」を、位置は上**で採用。
- **①ヒートマップ**: `_SN_HEAT`（`_GRADE_STYLE` の直前）＝想定損益グレード→**ごく淡い**背景色。S〜C=赤寄り／D=無彩／E〜G+=緑寄り。Z（営業日なのに取引なし）は着色しない＝白で「記録が無い」ことを示す。
  - ⚠️彩度は `_GRADE_STYLE` より2段階以上落としてある。予定バー（決算=赤/SQ=緑/祝日=紫）の**下に敷く**ので、濃くするとバーの色と競合する。
  - ⚠️ホバー/タップの背景はヒートマップより**優先**＝操作中の反応を潰さない。
  - ⚠️**今日**は旧来 背景 `#E0F4FF` で示していたが、ヒートマップと背景を取り合う（記録のある今日は色が消える）。記録がある日は `boxShadow: inset 0 0 0 2px #7DBFDC` の**内側リング**に切り替えた。記録が無い今日は従来どおり水色背景。
- **②損益帯**: 日付行から金額を追い出し、その下の1行に `グレード / 想定損益 / 実 実額 / (100株換算)` をまとめた。**記録のある日だけ**出す＝無い日は縦を1pxも食わない。
  - 日付行に残すのは 日付・Zバッジ（記録が無い営業日のみ）・除外/被りドット・＋ボタン。
- **③予定バーの上限を4→5件**。⚠️これは**縦の空きではなく件数のハードコード**（`dayEvents.slice(0, 4)` / `length > 4` / `length - 4` の3か所）。レイアウトを詰めただけでは自動で増えないので、3か所とも直す必要がある。
- 検証: 新しいタブで console 0・`eval(src)` 構文OK。合成データ（8/3=S・実現+21,000/200株・予定5件／8/5=B・実現なし／8/12=E・実現−3,400／8/17=今日）で実測。
  | 日 | 背景 | 内容 |
  |---|---|---|
  | 3日 | `#FFEDE8`（S） | `S +5,600 実+21k (100株+10.5k)` ＋ **予定5件が全部表示**（旧＝4件＋「+1件」） |
  | 12日 | `#F8FCF9`（E・緑寄り） | `E -900 実-3,400 (100株-3,400)` |
  | 17日（今日） | Bの色＋**内側リングあり** | `B +1,400` |
  | 18日（記録なし営業日） | 白・リングなし | 日付と＋のみ |
  - はみ出し（縦・横とも）**0セル**。3日の内容高さ115px＜枠130px。
- ⚠️⚠️**この作業で踏んだ道具の罠（次回必ず読む）**:
  1. **Bashのヒアドキュメントは `<<'PY'` と引用してもバックスラッシュを1段食う。** Python側で `\\n` と書いたつもりが `\n` になり、**JSソースの文字列リテラルが実改行で分断されて SyntaxError**になった。`\\u3053` も `こ`→実文字に化ける。**バックスラッシュを含むスクリプトはヒアドキュメントで渡さず、Writeツールで .py に書いてから実行すること。**
  2. **Editツールは nbsp(U+00A0) を含む行に一致しない**（app-08のチップ空行プレースホルダ）。Python でバイト単位に置換する。
  3. **ブラウザのHTTPキャッシュがSW解除後も旧JSを返し続ける。** サーバ側は `fetch(url,{cache:"no-store"})` で新しいのに画面が古い、という形で出る。`String(Calendar).indexOf("新しい文字列")` で実際に読み込まれた関数を確認し、`fetch(url,{cache:"reload"})` で全ファイルを引き直してから `location.reload()`。それでも駄目なら新しいタブ。
  4. **`read_console_messages` はナビゲーションを跨いで履歴が残る。** 修正の効果判定は必ず**新しいタブ**で。

### 2026-08-17G カレンダー日セルに実現損益の行を追加（app-05 / sw v440→v441）
- ユーザー要望・案B「日付行の下に1行足す。実額と100株換算を両方出す」。`実+21k (100株+10.5k)` の形。
- ⚠️**実現損益が入っている日だけ**行を出す＝大半の日は従来と1ピクセルも変わらない（縦を食わない）。
- 値は `gradeByDate[key]` の `realRaw`（実額）/`real`（100株換算）＝**`_snDailyPnlMap` の同じ戻り値**なので、ホームのチップ・📊今月の損益パネルと必ず一致する。
- 桁の丸めは上の行（想定損益）と同じ＝1万円以上は `12.3k`。100株換算は `(…)` で従属を示す。色は `_snPnlCol`（プラス赤/マイナス緑）。
- ⚠️**上の行の金額は想定損益**（記録から計算した値・見送りの仮想も含む）。この行だけが「実際に約定した額」。ツールチップに両方の実額を出して区別できるようにしてある。
- 検証: preview(3462) console 0・構文OK。合成データで実測。
  | 日 | 表示 | 高さ |
  |---|---|---|
  | 3日（実額+21,000 / 200株） | `3 S +5,600` ＋ `実+21k(100株+10.5k)` | 130px（不変） |
  | 12日（実額−3,400 / 100株） | `12 E -900` ＋ `実-3,400(100株-3,400)` | 130px |
  | 5日（想定のみ・実現なし） | 行なし | 130px |
  | 18日（記録なし） | 行なし | 130px |
  - 横はみ出し（`scrollWidth > clientWidth`）なし。セル幅178pxで収まる。
- ⚠️**検証時のハマり（再発）**: SWを解除して `navigate` しても、ページが**HTTPキャッシュ経由で旧app-05.jsを掴んだまま**になることがある。`fetch(...,{cache:"no-store"})` でサーバ側は新しいのに画面が変わらない、という形で出る。`String(Calendar).indexOf("新しい文字列")` で**実際に読み込まれた関数**を確認し、古ければ**新しいタブを開く**のが確実。

### 2026-08-17F ホームの「実現」チップを3段化（app-08 / sw v439→v440）
- ユーザー要望「実現損益は実額を上・100株換算を下に。1営業日換算も欲しい」。
  | 段 | 内容 | 例 |
  |---|---|---|
  | 主値 | **実額**（実際に動いたお金） | +4,000円 |
  | 2段目 | 100株換算（株数の違いをならした比較用） | 100株 +1,500円 |
  | 3段目 | 1日あたり | 1日 +400円 |
- ⚠️**1日あたりは実額基準**（主値と単位を揃える）。損益チップの「1日」は想定損益＝**100株換算基準**なので、隣り合う2つの「1日」は**単位が違う**。分母だけは両方とも経過営業日(`bizDone`)で共通。
- チップ描画に `sub2`（3段目）を追加。高さは `_mChipMinH` で全チップ共通にし、**`sub2` を持つチップが1つでもある時だけ 56→68px** に上げる＝実現が「—／未記録」の月に全チップが無駄に高くならない。
  - ⚠️親の `alignItems` を `stretch` にする手は使えない。**同じflex行に📖エントリー記録帳などのボタンが並んでいて一緒に伸びてしまう**ため、チップ側の `minHeight` で揃えている。
- ⚠️編集時のハマり: 2段目の空行プレースホルダは半角スペースではなく **nbsp(U+00A0)** が入っていて Edit の文字列一致が通らない。この行を触るときは Python 等でバイト単位に置換すること。
- 検証: preview(3462) console 0・構文OK。合成データ（実額+5,000/200株 と −1,000/100株）で実測。
  | 確認 | 結果 |
  |---|---|
  | 3段の値 | 実額 **+4,000円** / 100株 **+1,500円** / 1日 **+400円**（=4,000÷10営業日） |
  | 高さ（実現あり=8月） | 損益・実現・取引・勝率・営業日 とも **68px** |
  | 高さ（実現なし=9月） | 全チップ **56px**（3段目が無いので上がらない） |

### 2026-08-17E 分析ボードの監査＋RN加算の閾値を設定で可変に（app-05/06 / sw v438→v439）
- ユーザー依頼「分析のうち現行にそぐわない・古いままのものがないかチェック」＋「RN加算にも推奨が欲しい」「RNに何円近いところから適用すべきか知りたい」。
- **まず判明したこと: 後者2つは既に実装があった。**
  - 🎚閾値スイープ（RN加算タブ→「閾値」）＝T=0〜`_EL_RN_T_MAX`(12)を総当たり・★推奨・②距離別の限界寄与つき。これが「何円手前から」の答え。
  - ①EP位置スイープの★（RN−3〜+3・RN無し）が実質のRN推奨。
  - 足りなかったのは**分析→運用の導線**＝★が別のTを指しても反映する手段が無かった（下記で対応）。
  - 「閾値 (—)」はバグではなく、そのタブを開くまで件数を計算しない実装（`rnSub === "thr" ? … : null`）。他3タブは件数が出るので**ここだけ空に見える**。
- **監査で見つけた古い記述（いずれも画面に出ていた・修正済み）**:
  | 場所 | 旧記述 | 実装 | 対応 |
  |---|---|---|---|
  | 🎚閾値ボード②の注記 | 「①の★は**『平均』**想定損益が最大のTなので2つは違うTを指す／総額なら累計差・質なら★」 | `_gated.sort(h2Sum)` の末尾＝**Σ最大**（2026-08-02k） | 「①の★も同じΣ最大なので基本は同じTを指す。食い違うのはゲートで弾かれた行があるサイン」へ書き換え |
  | 推奨基本αの説明（**3か所**） | 「**平均**想定損益（手じまい・1件あたり）が最大のα」 | `_elBordaBest(…, e.h2Sum, e.avgH2, e.a)`＝**Σ最大→同点は平均大→低α**（2026-08-02k） | 「Σ想定損益（手じまい・累計）が最大のα」へ／同点の説明「E成立多→低α」も実装どおり「平均が大きい方→低α」へ |
- **監査で見つけた未修正の課題（要判断・今回は手を付けていない）**:
  - **`signal.realizedPnl` 直読みで `item.pnl` を取りこぼす箇所が10件残っている**（ホームで直したのと同じ系統）。正本は `_elRealPnlPair`（item.pnl優先）。
    app-04:6363/6565・app-05:6000/9561・app-06:1225/3994/4682/4702/**4748(連勝連敗・最大DD)**/6910。実現損益がほぼ未記録なので現状の見た目の被害は小さいが、取引テーブル側に損益を入れると食い違う。
  - ⚡浮き足%タブは**残すべき**。サブタブ🔁応用α換算が「浮き足%を使わず株価帯別の応用α＋RN加算にしていたら」の差額を全件再計算する＝**2026-08-17Cの引退判断の答え合わせがここでできる**。
    - 📌 2026-08-18f 追記: **タブは残っている**（名称のみ「⚡ 浮き足%」→「⚡ 浮き足」）。この日に撤去したのは**中の%テーブルだけ**で、🔁応用α換算はそのまま＝上の「残すべき」理由は生きている。
  - 指値同値（2026-08-10A）・浮き足専用α化（2026-07-14g）・想定損益への改名（2026-08-17B）は**書き換え漏れなし**を実測で確認。
- **RN閾値を設定で可変に（app-05）**: 旧 `_EL_RN_BANDS`（41-49/91-99のハードコード）を撤去し `_EL_RN_T_DEF=9` / `_elRnTCur` / `_elRnT(data)` / `_elRnBandsAt(T)` へ。正本は `custom.rnThreshold`。
  - `_elRnAutoAt(epPre, T)` / `_elRnAutoFrom(lv, preA, T)` / `_elRnAutoOfRec(s, a, T)` に T を追加（省略＝現在の設定値）。
  - モジュール同期は **`_elAlphaInfo` 内**＝前提損切り値(`_elAnaCutCur`)と同じ地点・同じ理由（全画面のaiOf構築が必ず通る）。
  - ⚠️**T=9 で従来と完全一致**（バンド＝50−T〜49／100−T〜99）。T=0＝RN加算を使わない。範囲外・不正値は既定9へフォールバック。
  - ⚠️Tを変えても**保存済み記録の `rnVal` は書き換わらない**＝実績の損益は動かない。変わるのは「これから建てる分」と候補一覧・閾値ボードの判定。
- **UI**: 🎚閾値ボードの上に `_ElRnThrCtl`（ステッパー・前提損切り値のコントロールと同じ作法）。★行が現行と違うTのとき「**このTを採用**」ボタン。ボードの「現行」バッジ／「現行バンド外」も `rw.t === 9` 決め打ちから設定値基準へ（**旧のままだとTを変えても9に現行バッジが残る**）。
- 検証: preview(3462) console 0・`new Function(src)` で app-05/06 とも構文OK。
  | 確認 | 結果 |
  |---|---|
  | `_elRnBandsAt(9)` | `41〜49→50 / 91〜99→100`＝**従来と一致** |
  | `_elRnBandsAt(5)` / `(0)` | `45〜49 / 95〜99` ／ `[]`（無効化） |
  | T=9の自動判定 | 4991→**+9** / 4999→+1 / 4941→+9 / **4940→0** / **4990→0** / 5000→0（…40/…90を含めない従来仕様のまま） |
  | T=5の自動判定 | 4991→**0**（対象外）/ 4995→+5 / 4945→+5 |
  | 不正値 `"abc"` / `99` / `-1` | いずれも既定**9**へフォールバック |
  | `_elAlphaInfo` 経由の同期 | T=5設定で `_elRnTCur`=5・4991→0 → 未設定dataを通すと9に戻り4991→+9 |
  | ステッパー実マウント | `🎚 RN加算の閾値 9円以内 ↑↓ 下二桁 41〜49 →…50／91〜99 →…00 を自動で〇。既定9円`／↓押下で `custom.rnThreshold`=8 |

### 2026-08-17D 「本日の取引銘柄」チップをドラッグで並び替え（app-04 / sw v436→v437）
- ユーザー要望「ドラッグで自由に順番入れ替えできるように」。📅日替わりタブ最上部のチップバー（`_rotPickerBar`・DayView内）。
- **並び順の正本＝`custom.rotStockOrder`（銘柄名の配列）**。候補プールの所属を持つ `custom.rotatingStocks` とは**別キー**にした理由:
  1. プールへの追加/削除（設定・＋ボタン）と並びを混ぜない
  2. EPナビの日替わり列（app-04 `rotStocks` L4614付近）はプール順のままで影響を受けない
  3. 未設定なら従来の自動順（銘柄コード昇順→名前順 `_rotAuto`）へフォールバック＝**一度もドラッグしていなければ見た目が変わらない**
- 並びの解決（`_rotSorted`）: 手動順のうち**プールに現存する名前だけ**を採り、手動順に載っていない銘柄を`_rotAuto`順で末尾に足す。重複は先勝ちで潰す（同じkeyの二重描画でReactが壊れるため）。
- `_rotMove(from,to)` は**画面に見えている `_rotSorted` を土台に**差し込んで丸ごと保存する＝自動順からの初回ドラッグでも順番が飛ばない。
- 操作は app-02 のシグナルタグ並び替え（`looseDragRef`/`looseTStart`一式）と同じ作法: **PC＝HTML5 drag** ／ **スマホ＝300ms長押しで掴む**（掴む前に8px動いたら通常スクロール扱いでキャンセル）。長押し中の追従・確定は**バー全体**の `onTouchMove`/`onTouchEnd`/`onTouchCancel` で受ける（指がチップから外れても拾えるように）。落とす先は `outline: 2px solid #6366F1` でハイライト。
- ⚠️`_rotTStart` はチップ内の `BUTTON`（銘柄名・●）で始まった時は何もしない＝**タップの挙動は従来のまま**。
- ⚠️**掴み手（⠿）を各チップの左端に足してある。これが無いと成立しない。** チップの中身は銘柄名ボタンと●ボタンで埋まっていて掴める余白が無く、上のBUTTON除外と噛み合って**スマホでは長押しが一切発動しなかった**。掴み手はSPAN＝除外に当たらない。1銘柄のときは出さない。
- ⚠️**`_rotTMove` で `e.preventDefault()` を呼んではいけない。** Reactは touchmove を**passiveリスナ**で張るので `Unable to preventDefault inside passive event listener invocation` がコンソールに出るだけで効かない（**app-02のシグナルタグ並び替えは今もこれを踏んでいる**）。スクロール止めは掴み手の `touchAction:"none"` 側でやる＝タッチはその掴み手の上で始まるので、そのジェスチャの間ブラウザはパンしない。
- ⚠️**銘柄改名に追従させること**（app-04 `_prord`）。追従しないと改名した銘柄だけ手動順から外れて末尾へ飛ぶ。
- 検証: preview(3462) console 0・`new Function(src)` 構文OK。`DayView` を実マウントして📅日替わりタブを開き、合成 DragEvent で実測。
  | 操作 | 画面の並び | 保存された `rotStockOrder` |
  |---|---|---|
  | 初期（手動順なし） | SUMCO / ファナック / ローツェ / 古河電工 / 安川電機 | null（自動順のまま） |
  | 古河電工を 3→0 | 古河電工 / SUMCO / ファナック / ローツェ / 安川電機 | 画面と一致 |
  | 安川電機を 4→1 | 古河電工 / 安川電機 / SUMCO / ファナック / ローツェ | 画面と一致 |
  - 銘柄を新規追加 → **末尾に付く**（手動順に載っていないため）。
  - プールからSUMCOを削除 → 表示から落ちるだけ。手動順の配列にはSUMCOが残るので**戻せば元の位置に復帰**する。
  - チップ内の●をタップ → `dailyStock` が更新され、**並びは不変**（ドラッグ実装がタップを奪っていない）。
  - 掴み手を**素早くタップ**（100ms）→ 並び不変。**長押しして指を動かさず離す** → 並び不変。銘柄名タップ → 並び不変。
  - スマホ経路は合成 TouchEvent で実測（掴み手に touchstart → 400ms後にバー内へ touchmove → touchend）。安川電機 4→1 が画面・保存とも反映。
  - ⚠️検証時のハマり: `elementFromPoint` は**ビューポート座標**なので、テスト用マウントが画面外（実測 y=1318 / 高さ720）だと必ず null を返して並び替えが起きない。`scrollIntoView({block:"center"})` してから座標を採ること。
  - ⚠️`read_console_messages` はナビゲーションを跨いでも履歴が残る。修正の効果は**新しいタブ**で確認すること（古いタブでは修正前のエラーが残って見え続ける）。

### 2026-08-17C 浮き足加算の入力欄を新規記録から引退（app-04/05 / sw v435→v436）
- ユーザー判断「浮き足加算は応用αの根拠にしたので、独自の浮き足加算欄は不要」。**入力欄だけを畳む案A**を採用（読み取り・分析は全部残す）。
- 実装は**定数1つ**: `_UKI_INPUT_RETIRED = true` / `_elUkiInputVisible(hasUki)`（app-05・`_elUkiYes` の直前）。戻すときは false にするだけで両画面が復活する。
  | 画面 | ゲート | 判定材料 |
  |---|---|---|
  | 記録フォーム(app-05 `_showUki`) | `_elUkiInputVisible(_elUkiYes(initSig))` | **編集開始時の記録**。⚠️ライブの`fUkiUsed`で見ると編集中に×へ倒した瞬間に欄が消えて〇へ戻せなくなる |
  | EPナビ計算フォーム(app-04 `showUki`) | `_elUkiInputVisible(nUkiUsed==="○" \|\| nUkiVal!=="" \|\| nUkiPrev!=="")` | **入力欄に値が残っているか**。常設フォームで initSig 相当が無いため。既存カードのタップで値が入り(L4366)、reset(L4338)で""に戻る |
- ⚠️**読み取り・表示・分析は1行も触っていない**＝過去の浮き足〇記録は「浮き基本/浮き応用」ラベル・α内訳・記録帳の浮き足ブロック(`_elUkiPctSweep`/`_elUkiValSweep`/`_elUkiValBoardBlock`)・基本α母数からの除外が全部そのまま効く。**数字は1つも動かない**。
- 保存時の副作用: 新規・浮き足✕の記録は `ukiUsed` が `false`→`null` になる。`_elUkiYes` は `=== true` 判定なのでどちらも同じ扱い＝無害。
- **前提として確認したこと（撤去してよい根拠）**:
  - 二重計上は元から起きていない。2026-07-14g の浮き足専用α化で `_elBaseLevelAlpha` が浮き足〇に0を返す＝基本α/応用αは合計に入らない（app-05 `_fAlpha`/`specialUsed` も同じ排他）。
  - 応用αの推奨は**根拠別に絞れる**（`_epnSpecialRecoFrom` が根拠でプールを絞る）。⚠️ただし**その根拠の応用〇記録が `_EL_SPECIAL_MIN_DECIDED_DEF`=15件**に満たないと銘柄全体へフォールバックする＝移行直後は浮き足特有の水準が出ない期間ができる。
  - 唯一代替できないのは**「その日の浮き値に比例」**（`floor(浮き値×%)`）という性質。応用αは固定値なので、比例が必要になったら定数を false に戻すこと。
- **α値欄の説明文を実挙動へ追従**（app-05 L8341付近）。旧文『採用α値（基本α or 応用α）＋浮き足加算＋RN加算＝合計α値』は 2026-07-14g より前の仕様のままだった。浮き足の状態で出し分ける:
  - 浮き足✕ … `合計α値（水準線比）＝（基本α or 応用α）＋ RN加算。`
  - 浮き足〇 … `合計α値（水準線比）＝ 浮き足加算 ＋ RN加算。⚠️浮き足〇のあいだは基本α・応用αを使わない（浮き足専用α）。`
- 検証: preview(3462) console 0・`new Function(src)` で app-04/05 とも構文OK。`EntryRecordForm` を3パターン実マウントして実測。
  | initial | 浮き足加算欄 | 説明文 |
  |---|---|---|
  | 新規（null） | **出ない** | 基本/応用＋RN |
  | 既存 `ukiUsed:true` | **出る** | 浮き足＋RN（⚠️付き） |
  | 既存 `ukiUsed:false` | 出ない | 基本/応用＋RN |
  - ゲート単体: `_elUkiInputVisible(_elUkiYes({}))`=false ／ `{ukiUsed:true}`=true ／ `{ukiUsed:false}`=false。
  - 読み取り無傷: `_elUkiAdd({ukiUsed:true,ukiVal:20,ukiPct:50})`=**10**（floor(20×50/100)）・`_elBaseLevelAlpha`=**0**・分析3関数とも健在。

### 2026-08-17B 「実現」チップ追加＋損益の用語を改名（app-02/04/05/06/08/09 / sw v434→v435）
- ユーザー質問「実現損益は出ないの？」→ 早見パネルには出ていたがチップには無かった。**5つ目のチップ「実現」**を `[損益][実現][取引][勝率][営業日]` の2番目に追加（主値＝100株換算・下段＝実額）。
  - スクショの実データで **取引2件／勝率20勝2敗**＝22件の記録のうちエントリーは2件。損益の大半が見送りの仮想損益で、実現との差が大きい月ほどこのチップが効く。
  - チップが5つになるので padding を `5px 10px`→`5px 8px`・minWidth 54→50 に詰めた。
- **用語の改名**（対応表は冒頭「全体の約束事」に常設）。ユーザー要望「最終損益→想定損益。実現損益との違いが分かりやすくなる」。
  - ⚠️ただし**「想定損益」は推奨α分析で既に別の意味で使用中**だった（推奨αを母数に一律適用したΣH1損益＝27箇所）。同じ画面に意味の違う同名が2つ並ぶため、ユーザー判断で**既存のほうを「試算損益」へ逃がす2段階改名**にした。
  - 順序: ①`想定損益`→`試算損益`（app-02/06・27件）→ ②`最終損益`→`想定損益`（app-02/04/05/06/08/09・319件）。**逆順だと二重置換**。
  - 巻き込み無しを実測: `損切り率(最終)`34 / `利確率(最終)`8 / `最終足`1 / `最終更新`1 / `最終月`15 / `最終同期`2 は全て残存。改名後 `最終損益` は全ファイル0件。
- ⚠️**sw の版数を上げる順序をしくじった**（v434を17Aのpush時点で上げてしまい、この17Bの修正が旧v434キャッシュに隠れて「直っていない」ように見えた）。CLAUDE.mdの警告どおりの事故。SWをunregister＋`sn-app-v434`を削除して再確認し、**最後にv435へ**。
- 検証: preview(3462) console 0。ホーム/記録帳とも `最終損益` の表示0件・`想定損益` へ置換済みを実測。チップ5つのDOM順も確認。

### 2026-08-17A ホームに当月の営業日数＋損益早見（app-05/08 / sw v433→v434）
- ユーザー要望「当月全体営業日数を表示したい（今日ボタンの左）」「同画面のどこかに損益を早見したい」。基準は**最終損益・100株換算**で合意。
- **見つかった食い違い**: ホームの損益チップ(`_mAgg`)とカレンダーの日次バッジ(`gradeByDate`)が、それぞれ独自に `signal.realizedPnl` **だけ**を集計していた。
  - `item.pnl`（取引テーブル側の損益）を拾わない＝正本の `_elRealPnlPair` と規約が違う。
  - 実現損益がほぼ未記録のこのデータでは、**過去月でもほぼ0円**で出ていた。日次バッジも「エントリーしたのに0円・グレードD」。
  - 日次バッジのグレードは実額スケール `_profitGradeFromPnlReal`（S=25001円〜）だったが、最終損益は100株換算なので**帯が10倍ずれる**。
- **対応**: app-05 に `_snDailyPnlMap` / `_snMonthPnlAgg` を新設し、**3か所（ホーム4チップ・カレンダー日次バッジ・📊早見パネル）を1つの関数に集約**。除外規約は app-06 `_elFinalPnlOf` と完全に同一。
- **足したUI**:
  - 月見出し行の `»` と `今日` の間に営業日数ピル。当月＝`10/20営業日`（経過/全体）、他の月＝`20営業日`。
  - 右のチップに4つ目「営業日」＋全チップを2段化（下段＝1日あたり／N勝N敗／残N日）。1日あたりの分母は**経過営業日**（当月は途中なので全体で割ると過少）。
  - カレンダー下の「日付にカーソルを合わせると…」だけだった死にスペースを **📊今月の損益パネル**へ（最終損益／1日あたり＋グレード／実現損益／勝率／最大DD＋累積スパークライン）。**ホバー時のCalendarPreviewは不変**。
- 営業日の判定は `_fmIsBizDay`＋`_buildHolidayDateSet`＝**カレンダーの祝日バッジと同じセット**なので表示が食い違いようがない。
- 検証: preview(3462) console 0。
  | 確認 | 結果 |
  |---|---|
  | 2026年9月の営業日 | **19日**（21敬老・22国民・23秋分を自動で除外＝紫バッジと一致） |
  | 2026年8月の営業日 | 全20日 / 経過10日（8/11 山の日を除外・8/17時点） |
  | Zバッジ（取引なしの営業日）の数 | **10個**＝`bizDone` と完全一致 |
  | 合成データ4件（+1200/−400/+2600/−900） | final **+2500** ・ win2/loss2 ・ maxDD **900**（cum 800→3400→2500）・best 8/5 ・ worst 8/12 |
  | 100株換算（200株/100株混在） | real **+3500** / realRaw **+11000**＝記録ごとに換算してから積算（合計を株数で割る誤りなし） |
  | ヘッダ行のDOM順 | `« ‹ 2026年8月 › » [10/20営業日] [今日]` |

### 2026-08-10A 指値同値を「最終損益に0円で算入」→**全列の母数から除外**へ（app-05/06 / sw v423→v424）
- ユーザー質問「表の最終損益の平均や勝ち負け平均に指値同値の0円算入は含まれてるの？」→ **列で割れていた**（平均/中央/Σ＝含む・勝ち/負け平均＝含まない）と回答 → 指示「**全部で含まないようにして**」。
- **変更は1行**（app-06 `_elH2EvalByFn`）: `{ fillEqN++; h2Cnt++; h2Vals.push(0); return; }` → **`{ fillEqN++; return; }`**。
  第4引数も `fillEqZero` → **`fillEqSkip`** に改名（名前が消した挙動そのものを指していて誤読を招くため。呼び出しは全部 positional の `true` なので**呼び出し側の変更は0**）。
  ※app-05:4501 の「内部識別子は据え置き」リストからも `fillEqZero` を外した。あれは表示名変更(2026-08-05u)の話で、今回は挙動を変えた上でのリネームなので別件。
- **数字への効き方**（合成データで実測・下の検証欄）:
  | | 旧(0円算入) | 新(全列除外) |
  |---|---|---|
  | h2Cnt(平均/中央/Σの母数) | 7 | **5** |
  | Σ最終損益 | 1,700 | 1,700（**不変**） |
  | 平均 | +243 | **+340**（分母が減るので上がる） |
  | 中央 | 0 | **+500**（0が抜ける） |
  | 勝ち/負け平均 | +700/−200 | +700/−200（**不変**） |
  | 到達率・E成立・利確・損切り | 同値は元から除外 | 不変 |
  - **`h2Cnt === takeN + lossN` が常に成立するようになった**のが副産物。おかげで `_elH2WinLossCell`(app-06:2507) の負け側ツールチップが自動的に正しくなった＝**旧は件数だけ `h2Cnt - takeN`（同値込み）で表示していて、実際の分母 `lossN` と食い違っていた**（今回の質問の調査で発見・2026-08-02n の注記追加時の取りこぼし）。文言も「0円含む」→「0円のトントンも負け側／指値同値は母数に入らない」に直した。
  - **★選定は基本的に動かない**。第1キーがΣ（不変）で、動きうるのは同点時の第2キー＝平均だけ。
- **適用範囲＝第4引数trueの呼び出し全部**（1箇所直したので自動的に揃う）: 基本α★選定(2086)・基本α詳細表(2644)・応用α詳細表(2132)・RNボード①EP位置(1739/1743)・③RN距離別(1803/1804)・RN閾値ボード(1899/1938)・浮き足%スイープ(3421)・浮き足α値スイープ(3491)。
  RN②寄与の内訳(`_pnlAt`)だけは元から `_elH2EvalByFn` を通らず「差額を見る表」なので0円扱いのまま＝今回も無変更。
- ⚠️**`_EL_ALPHA_OFFSET = 0` の根拠が半分崩れた**（app-06:1274〜1280）。2026-08-02kで0にした理由は ①同値を0円算入したので刺さりにくさは平均/Σに価格として入っている＝一律マージンは二重計上、②オフセット>0だと理想αと推奨αがズレる、の2つ。今回の全列除外で**①の前提は消えた**（平均/Σは「実際に約定した取引だけ」の値になり、刺さりにくさは同値列の件数にしか出ない）。②は残るので**値は0のまま据え置き＝復活させるかは数字を見てからのユーザー判断**。コメントにその旨を明記した。
- 画面文言（3か所）: 赤注記＝「前提損切り値15円で評価／**指値同値はどの列の母数にも入れない**（そのαでは取引していない扱い・件数は「同値」列のみ）」。基本α/応用αの長いnote2本も同文で差し替え。推奨α説明の「同値除外損益は各αの評価に0円算入済み＝…」も②の理由だけに書き換え。
- 検証: preview(3462)で console 0。`_elFillEqAt` を差し替えたハーネスで `_elH2EvalByFn` を直叩き。①同値のみ3件 → `h2Cnt:0 / avgH2:null / medH2:null / fillEqN:3`（旧なら `h2Cnt:3 / avgH2:0 / medH2:0`）。②勝ち3(+900/+700/+500)＋負け2(−300/−100)＋同値2 → 上の表のとおりで `h2Cnt(5) === takeN(3)+lossN(2)`。③第4引数を渡さない従来経路は `fillEqN:0`＝除外そのものをしない（不変）。

### 2026-08-07H 応用α詳細表の赤注記を2点に削減＋「指値同値＝合計不算入」の誤解を正す（app-05/06 / sw v419→v420）
- ユーザー指示「『推奨応用α2円』の下の赤文字は ①損切り値15円で計算 ②指値同値記録は合計不算入 以外消して」＋質問「指値同値記録の扱いはあってる？」。
- **【結論】②は事実と違う。「合計不算入」ではなく「最終損益に0円で算入」**。ユーザーの前提が誤っていたので、**言われたまま書かず実装に合わせた文言にした**。
  - 根拠3点: (1) `_elH2EvalByFn`（app-06:1667）が `fillEqN++; h2Cnt++; h2Vals.push(0); return;` ＝**母数(h2Cnt)に残したまま0円を積む**。
    (2) この表は `_elH2EvalByFn(pool, ai, …, true)`（app-06:2123）＝fillEqZero有効で回っており「表示値も理想/推奨もこのsweepが単一源」。
    (3) 表に元からある長いnote（app-06:2227）も「**最終損益だけ0円で母数に残す**」と書いてある。
  - 外れるのは **到達率・E成立・利確・損切り・勝ち/負け平均**のほう（`return` で以降の集計をスキップするため）。
  - 効き方の違い: Σ最終損益は0を足すだけなので不変だが、**平均最終損益は分母が増えるぶん下がる**（＝「そのαを置いた1機会あたりの期待値・刺さらなかった分も込み」2026-08-02e の設計）。合計不算入なら分母から消えて平均が上がる＝別物。
- **注記（app-06 `_elTotalAlphaSectionV2` の `_lbl`・2231付近）**: 旧＝0〜20円／淡色＝全条件未達／「理想」の全条件（到達率・損切り率・E成立・頻度・黒字）／★＝推奨＝理想／条件適合無し／前提損切り値／頻度の読み方、の7点。
  新＝**「前提損切り値15円で評価／指値同値は最終損益に0円で算入（到達率・E成立・利確・損切りからは除外）」の1行だけ**。
  - ⚠️**淡色行と★の凡例がこれで画面から消える**（表自体の淡色/★は残る）。意味は行ツールチップと表下の長いnoteには残っているが、赤注記だけ見ると読み解けない。戻すなら該当断片を足すだけ。
- **app-05:4512 の古いコメントに注意書きを追記**。「α総当たり/理想α系には付けない」は `_elFillRisk` 自身の配線の話なのに、**「α総当たり表は指値同値を無視している」と読めてしまう**（今回まさに読み違えかけた）。α詳細表は専用版 `_elFillEqAt`(app-06:1697) で2026-08-02eに評価へ昇格済み、と明記した。**コメントのみ・挙動は無改修**。
- 検証: app-06.js が構文OKで読み込め、`_elTotalAlphaSectionV2` が実行できることを確認。描かれる注記の動的部分は `_elAnaCutCur`(=15) だけなので確定文字列は
  「前提損切り値15円で評価／指値同値は最終損益に0円で算入（到達率・E成立・利確・損切りからは除外）」。ソース上、旧7点の断片は**コメント（履歴として引用）以外0件**、`_lbl("前提損切り値…` は1か所。
  ※`_elTotalAlphaSectionV2` はOS足データを持つ記録が要る＝合成データでは `pick.status==="none"` で早期returnし表本体まで描けない。**注記は pick に依存しない文字列**なので確定文字列＋ソース確認を到達点にした。

### 2026-08-07G シミュの「＋途中で変える」で足した行を「入力中」にして並びを固定（app-09 / sw v418→v419）
- ユーザー報告「＋途中で変えるでオプションを増やすと、欄が変なところに作られ、入力するたびに位置が変わる」。要望＝**足した行はまず一番下・入力中はオレンジ・「確定」で配置を決める**。
- **原因**: `_dtsOrderedRows`（app-09）の並び順キーが **trig と入力値そのもの**。表示は毎レンダーでこのキーでソートし直すので、
  「3000」を打つ途中の「3」「30」「300」で行が上下に飛ぶ。さらに `mkTmpl` は `trig` を引き継がない＝足した行は `trig:"ym"`（グループ0）になり、
  条件つき（`shares`/`capital`＝グループ1・2）の表では**いきなり一番上**に現れる＝「変なところに作られる」。
- **対処＝UI専用フラグ `_draft`**（行オブジェクトに持たせる）。
  - `_dtsOrderedRows`: `_draft` の行は**常に最下段**（複数あれば足した順）。確定して外れた時点で初めて通常ルールで並ぶ。
  - `_rowSty(dead, draft)`: 入力中はオレンジ（`#FFF7ED`／枠 `#F59E0B`）。**dead（重複＝赤）より優先**＝足した直後は前の行のコピーで必ず重複するので、両方出すと赤が常時点灯して意味を失う。
  - 行に「✎ 入力中」＋**「確定」ボタン**（`setRow(key,i,"_draft",null)`）。`⚠この行は使われません` は**確定後に判定**する。
  - `_addRowBtn` の足す行に `_draft:true`。⑧の空状態から足す「＋ 投入を追加」も同じ（＋の経路で見え方が変わらないように）。
  - **`_dtsForSave` で `_draft` を落とす**（`perDayRows`/`livingCost`/`drip`/`priceRows`/`injections`）。残すと (1) 次に開いてもオレンジが居座る (2)「確定」しただけで自動保存の署名が変わりFirebaseへ無駄書き。
- **影響範囲＝③1日あたり・④生活費・⑤積立・⑦株価・⑧外部資金の5表すべて**（`_rowsEditor` を共有しているので原因も直しも1か所）。
- 検証（ハーネスに app-09 を追加＝`vendor+app-01〜06+app-09`、`DaytradeProjection` を直接マウント）:
  - ⑤で ＋ を押す→**最下段・オレンジ枠(rgb(245,158,11))・「入力中」・「確定」あり**。条件を株数に変え「3」「30」「300」「3000」と1桁ずつ打っても**位置は2のまま不動**。確定で `入力中`が外れ、重複していれば赤の`使われません`に切り替わる。
  - ③④⑦でも同じ（最下段・オレンジ・確定あり）。⑧は空状態からの1本目・2本目とも「入力中」。
  - **`_dtsForSave` に `_draft` は残らない／確定の前後で保存署名が一致（無駄な保存が走らない）／`_draft` の有無でシミュ結果が変わらない**ことを実測。consoleエラー0。
- ⚠️**未対応（同種の残り）**: **確定済みの行の条件値を編集すると、今も打鍵のたびに並びが変わる**（実測: 3000→「1」で位置2→0へ移動）。
  今回の指示は「＋で足した行」だったのでそこに限定した。既存行にも同じ扱い（編集中は位置を固定→確定）を広げるなら `_draft` を付ける契機を増やすだけで足りる。

### 2026-08-07F 推奨α詳細データ表に「6/29以降のみ」トグル（app-04 / sw v417→v418）
- ユーザー要望「こういうのでも、6月29日以降のみのデータを見れるようにして。トグルで」（推奨応用α 詳細データのモーダル）。
- **`_ElDayAlphaPair` のモーダル（app-04）に「期間:」行を新設**。既存の「母数: 💴株価帯別／🏷銘柄別」の直下に、同じピル型で **[全期間]／[🗓 6/29以降のみ]**。
  **基本α・応用αの両モーダル共通**（同じ `_modalEl` なので片方だけということが無い）。このモーダルはEPナビだけでなく**銘柄別記録テーブル/取引テーブルの採用α欄からも開く**ので、そちらでも同じトグルが出る。
- **効き方**: `_pool` を1か所で絞るだけ。`_elBaseAlphaDetailV2`/`_elTotalAlphaSectionV2` は pool しか見ないので、**推奨値・全行・母数の内訳・スコアがまとめて追従する**。
  - **境界の正本は app-06 の `_EL_RULE_SINCE`(2026-06-29)/`_elIsOldRule`**。app-06はapp-04より後に読まれるが、モーダルは描画時（全script読込後）にしか評価されないので参照できる。
    **万一未定義なら期間行ごと出さない**（`_sinceOk`）＝app-04側に境界を二重定義しない。ラベルも `_EL_RULE_SINCE` から生成（"6/29以降のみ"）。
  - **`_bandSpan` にも絞込後の `_pool` を渡すよう変更**（旧: `_bandPool`）。頻度の分母を同じ期間で数えないと、**母数だけ減って頻度が据え置き＝頻度が過少に出る**。全期間時は `_pool === _bandPool` なので**従来の値と一致**。
  - 既定は **`false`＝全期間＝従来の見え方を1件も変えない**（記録帳の `sinceOnly` と同じ方針）。state はモーダルを閉じても保持、**再マウントで全期間に戻る**（永続化はしていない）。
- 検証: 6/29をまたぐ合成記録13件（旧5・新8）で、**表の描画関数が実際に受け取った pool を記録して確認** ＝ 全期間13件／6/29以降のみ**8件（2026-06-29〜2026-08-04・6/29ちょうどを含む＝`_elIsOldRule` の `<` と一致）**、戻すと13件。
  件数表記も「13件」→「集計ルール変更後だけ・8件（全期間なら13件）」→「13件」。基本α側モーダルにも同じピルが出ることを確認。consoleエラー0。
  ※合成データは α分析の必須フィールドを持たないため**表の行自体は0行**。行の描画は既存コードで pool しか変わらないので、**pool が正しく渡っていることを検証の到達点にした**。

### 2026-08-07E 早見カードの出所行を撤去＋推奨応用αを採用α入力欄の右へ（app-04 / sw v416→v417）
- ユーザー指定「（本日の採用α値）という表記は不要」「推奨応用α〇円は採用α値の入力欄の右に移動＋『推奨：〇円』に」。08-07Dの続きで**表示のみ**の変更。
- **出所行を非表示**（`_renderCard`・app-04）: 基本αの既定をどこから採ったかを出していた `e.src ? "（"+e.src+"）"` の1行を撤去。`src` の値は `本日の採用α値` / `銘柄全体` / `銘柄全体（仮）` / `autoPick.src`（シグナル別等）で、**保存データ側（`doSave` の `src: _baseSrc`）は無改修＝記録は残る**。出したくなればこの1行を戻すだけ。
  - ⚠️ついでに消えるのが **`銘柄全体（仮）`＝件数フロア未満の参考値だという警告**。必要なら「（仮）を含む時だけ出す」条件付きで復活させる。
- **推奨応用αを移設**（`_EpnAddSection`・app-04）: 独立行だった `推奨応用α 1円` を、応用α入力欄の行（input＋円＋▲▼）の**右端へ**。表記も **`推奨：1円`** へ短縮＝1列154pxでも同じ行に収まる（実測）。カードが1行ぶん低くなる。
  - 値がある時だけ `whiteSpace:"nowrap"`。理由書き（`推奨：ー（条件適合無し）` / `推奨：データ無し（手動入力）`）は長いので折返し可のまま＝狭い列で溢れない。
- 検証: ハーネスで「（本日の採用α値）」0件・「推奨応用α」0件・「推奨：1円」あり を実測。カード全文＝`1分応編集済×指標線底抜けEP 4568円9EMA起点4567＋α1（応1）採用α基本α応用α円▲▼推奨：1円RN加算○×自動`。1列154pxのスクリーンショットで入力欄と同じ行に出ることを確認。consoleエラー0。
  - 推奨応用αは履歴が要る＝合成データでは値が出ないので、**純関数 `_epnCascade`/`_epnSpecialRecoFrom` をページ側で差し替えて値の枝を踏ませた**（検証後に復元）。描画の確認だけが目的で、ロジックは無改修。

### 2026-08-07D EPナビの表示整理（早見カードのシグナル名を独立行に・不要な表記を撤去・基準分足を排他選択に）（app-04 / sw v415→v416）
ユーザーのスクリーンショット2枚（早見カード／計算フォーム）に対する指摘をまとめて反映。**全部が表示側の変更で、計算・保存・推奨の導出は無改修**。

- **早見カード `_renderCard`（app-04）**
  - **分足バッジが縦に割れていた**（狭い列で「1」「分」が2行）→ `whiteSpace:"nowrap"` ＋ `flexShrink:0` で必ず横一列。
  - **シグナル名を独立行へ**。旧: 1行目に［分足バッジ］［シグナル名］［応］＋右に［編集］［済］［×］を詰めていたため、狭い列で `textOverflow:ellipsis` が効いて「**指標…**」と切れ、何のシグナルか分からなかった。
    新: 1行目＝［分足バッジ］［応］…［編集］［済］［×］／**2行目＝シグナル名を全文**（`wordBreak:"break-all"` で長名は折返し）。
  - **推奨応用αの内訳を撤去**（`_EpnAddSection`）: 「推奨応用α 1円**（銘柄全体・n=55・手動変更可）**」→「推奨応用α 1円」。`byReason`/`fellBack`/通常の3分岐とも括弧を落とした。
    ⚠️**値が出ない時の理由書きは残す**（「ー（条件適合無し）」「データ無し（手動入力）」）＝消すと空欄の理由が画面から消えるため。
- **計算フォーム `_EpnCalcForm`（app-04）**
  - **①基準分足を排他選択に**: 旧は1と5の複数選択トグル（`p.indexOf>=0 ? 外す : 足す`）→ `setNMinBars([_mb])` ＝押した方だけ。**選択中を押しても外れない**＝常にどちらか1つ。説明文「分足（両方選択可・5分は早見で緑）」も撤去。
    ⚠️`minBars` は配列のまま（保存形式・早見の色分岐 `has5`/`has1` は無改修）。**過去に1と5の両方で保存したカードを開くと両方が選択表示になる**（次にどちらかを押した時点で1つに揃う）＝勝手な書き換えはしない。
  - **②シグナルの「＋追加」を撤去**: `_EpnChipMgr` に **`noAdd` prop** を新設（trueで追加ボタンを描かない）＋ `_mgmtHead(num,text,noAdd)` の案内文からも「＋追加・」を落とす。**②だけに適用**＝③底抜け・材料タグ（`_EpnChipMgr` の他の利用箇所）は従来どおり追加できる。`✎編集`（改名/削除/並替）は②でも残る。
  - **「推奨基本α」の灰色枠を撤去**（シグナル別/銘柄全体のn付き内訳＋★採用の行）。⚠️**表示だけ**＝`_epnCascade`/`autoPick` は無改修で、採用α欄の既定値・EP計算は従来どおり推奨基本αを使う。`_pickLine` は未使用になるが保持（無害）。
  - **文言**: 「予定EP」→「**EP**」／「予定損切りライン」→「**損切りライン**」（損切り枠の小書き「予定EP4568＋損切り15」も「EP4568＋…」へ追従）。
- 検証: ハーネスで **①説明文なし・②＋追加ボタン0個・案内文からも消滅・推奨基本α枠なし・「予定」の付く見出し0件・損切りライン表記あり** を実測。
  ①の排他は**実クリックで確認**（初期1／5を押す→5だけ／1を押す→1だけ／選択中の1を再度押しても1のまま＝空にならない）。
  早見カードは 分足バッジ横一列・「指標線底抜け」全文表示をスクリーンショットで確認。consoleエラー0。
  ※`Function.prototype.toString()` はコメントも含むので、`/手動変更可/.test(String(fn))` のような**関数ソースへのgrepは偽陽性になる**（今回引っかかった）。文言の確認は**描画後の textContent** で見ること。

### 2026-08-07C EPナビは横並びを優先（1列の下限200→140）＋1pxのニセ横スクロールバーを潰す（app-04 / sw v414→v415）
- ユーザー指定「横並びを優先して」（08-07Bで1024pxでも3+2に折り返していたため）。**`_EPN_COL_MIN` 200→140**。これで **iPad横(枠1002)・iPad縦(枠781)・768 のいずれも5列が横一列**になる（折り返すのはスマホ幅だけ）。
  - 枠幅は「ビューポート」ではなく**パネル内側の実幅**で効く（834px端末→枠781px）。iPad縦で5列に必要なのは `(781−gap32)/5 = 149.8px` ＝ **下限150では1列足りず3+2のまま**だった。実測して140に決めた（150や156では折り返す）。
- **【重要】`overflowX: "auto"` → `"hidden"`**。列は `minmax(0,1fr)`＋段組みなので**グリッドが枠より広くなることは構造的に無い**のに、
  ぴったり収まった時に**小数の丸めで `scrollWidth` が1px大きくなり、15pxの横スクロールバーが出て縦を食っていた**（1024pxで実測：`scrollWidth 1003 / clientWidth 1002`・`offsetHeight−clientHeight = 15`・実際に1pxスクロールできた）。
  - **はみ出しでは無いことを確認済み**＝段の右端を超える子孫要素は全幅で0件。だから hidden にしても何も隠れない（320〜1280pxの全幅で「はみ出し要素0」を実測）。
  - 200pxを下限にしていた頃は**本当に溢れ得たのでautoが正しかった**。段組み化した08-07Bの時点で `auto` は役目を終えており、その残りカスがこの1pxバー。
- **計算フォームの見出しを折返し可に**（app-04 `_EpnCalcForm` の見出し行に `flexWrap:"wrap"`）。列が狭いと「**計算：…**」と銘柄名が省略され、下段のフォームだけ見ても**どの列か分からなくなっていた**（上段の列見出しはスクロールで画面外に出る）。入らない時は `↺ リセット` が下の行へ回り、銘柄名は常に出る。
- 実測（5列・段組み / 1列幅 / 横スクロールバー高）: 1280→**5列** 245px 0px ／ 1024→**5列** 194px 0px ／ 834→**5列** 156px 0px ／ 768→**5列** 143px 0px ／ 430→2+2+2 200px 0px ／ 375→2+2+2 173px 0px ／ 320→2+2+2 145px 0px。**全幅でスクロールバー0・はみ出し0・見出しの省略0**。consoleエラー0。
- ⚠️トレードオフ: 768〜834pxでは1列143〜156pxとかなり狭い（早見カードのEP額と底抜けラインが2行になる・シグナル名が「下…」と省略される）。**広さを取り戻したければ `_EPN_COL_MIN`（app-04 `EpNaviPanel` 内の1箇所）を上げる**＝早く折り返す代わりに1列が広くなる。

### 2026-08-07B EPナビの列を段組みにして横スクロールを無くす（app-04 / sw v413→v414）
- ユーザー要望「横スクロールしなくて済むようにしたい」。08-07Aで5列（固定3＋日替わり2）になり、**1行に詰め込むと必要幅1032px**＝iPad縦(可視812)で220px・iPhone(353)で679pxの横スクロールが出ていた。
- **枠幅に入る列数で折り返す**（app-04 `EpNaviPanel`）。`gridTemplateColumns` を `repeat(_colN, minmax(200px,1fr))` 1本 → **段ごとに独立したグリッド**へ。1段＝上段(早見)＋下段(計算フォーム)の2行構成のままなので、**「フォームの上端が揃う」性質（2026-07-08 案A）は段の中で保たれる**。
  - 幅の実測: `_wrapRef` ＋ `ResizeObserver`（無ければ `window.resize`）で枠の `clientWidth` を state に。**初回描画（計測前）は `window.innerWidth-44` で概算**＝一瞬だけ違う段数が出るのを防ぐ。1px未満の揺れでは再描画しない。
  - 段数: `_fitPerRow = floor((幅+8)/(200+8))` → `_rowsN = ceil(_colN/_fitPerRow)` → **`_perRow = ceil(_colN/_rowsN)` で均等割り**（5列で4列しか入らない時 **4+1ではなく3+2**）。
  - 列は **`minmax(0,1fr)`**（旧 `minmax(200px,1fr)`）＝入る幅まで縮むので、どんな狭さでも横に溢れない。1列/段になれば全幅。
  - **最終段は上段側を空セルで `_perRow` まで埋める**。埋めないとグリッドの自動配置がズレて**フォームが上段の空きに回り込む**（3列の段に上2+下2を流すと 上上下/下 になる）。埋めることで列幅も上の段と揃う。
  - 段の区切りに `marginTop:10 / paddingTop:8 / borderTop:1px dashed #DBEAFE`。`overflowX:auto` は**残置**（枠の中の表など想定外の溢れを拾う保険。通常は発火しない）。
- 実測（ハーネス・5列）: **横スクロール量は 1280/1024/834/768/430/375/320px の全てで 0**。段組みは 1280→5／1024→3+2／834→3+2（列265px）／768→3+2（243px）／430→2+2+1（200px）／375・320→1列×5。
  **再マウント無しで枠を1024→375へ縮めても段が 3+2→1×5 に追従**（ResizeObserverが効いている）・戻すと復元。表示銘柄0＋日替わり0の**空状態は従来どおり案内文**（段は作らない）。console警告0。
- ⚠️1024（iPad横）でも**5列は横並びにならない**（5×200＋gap32＝1032 > 可視1002）＝仕様どおり3+2。1列の最小幅は `_EPN_COL_MIN`（200）の1箇所なので、横並びを優先したければここを下げる。

### 2026-08-07A EPナビの日替わり欄を2列に（app-04 / sw v412→v413）
- ユーザー要望「EPナビ、日替わり欄を2つに増やしたい」。固定表示（最大3・`custom.epnStocks`）の右に付く📅日替わり列を **1列→最大2列**へ。2列目も1列目と全く同じ中身＝▽の銘柄セレクタ・本日の採用α値（`_ElDayAlphaPair`）・保存EPカード・計算フォーム（`_EpnCalcForm`）。
- **保存（app-04 `_epnRotGet`/`_epnRotSet`）**: 端末ローカル・per-dateのまま（`scalping_epn_rot_v1`・Firebase同期しない）。第3引数 `slot` を追加し `_epnRotKey(date,slot)` でキーを作る。**slot=0は旧キー（日付そのもの）を維持**＝既存の選択が消えない／slot=1は `"日付#2"`。
- **既定（`_rotDefault2`）**: その日の指定銘柄（`_dailyStockList`・2026-08-06から複数可）のうち**1列目に出ていない先頭**→無ければ候補の1列目以外の先頭。指定を2つ入れた日は何もしなくても2銘柄が並ぶ。
- **2列目を出す条件**: `_hasRot2 = _hasRot && !!_rotSel2` ＝候補（`rotStocks`）が実質2件以上ある時だけ。候補1件の日は従来どおり1列（同じ銘柄を2列に並べない）。
- **同じ銘柄を2列に出せない**: 各▽の選択肢から**もう一方の列の銘柄を除外**（`_opts`）。`_formApisRef`（カード→フォームの編集読込/削除通知）と `_editingMap`（編集中）が**銘柄名キー**なので、同じ銘柄が2列に出ると編集・削除が片方の列に飛ぶ。選ばせない形で塞ぐのが最小。
- **片方を変えたらもう片方を固定**: もう一方が未選択（既定追従）のままだと、こちらを変えた拍子に既定の計算結果が動いて**一緒に銘柄が変わる**。▽の`onChange`で、もう一方のslotがLS未設定なら**いま出ている銘柄をそのslotへ書いて据え置く**（state・LS両方）。
- **描画**: `_rotTop`/`_rotForm` のベタ書きを `_rotColTop(slot,sel,setRaw,other,setOtherRaw)` / `_rotColForm(slot,sel)` に切り出して2回呼ぶ。keyは `epncrot0/1`・`epnfrot0_銘柄` とslot込み。`_colN = epnStocks.length + (_hasRot?1:0) + (_hasRot2?1:0)`（最大5列・グリッドは `minmax(200px,1fr)` のまま＝狭い端末は従来どおり横スクロール）。
- 検証: ハーネス（vendor+app-01〜06のみ読み込み・`EpNaviPanel`を直接マウント）で **候補3件→5列（3+2）／候補1件→4列／候補0件→3列**、既定が指定銘柄2つ（日替2・日替3）、旧LSキーが1列目に効く、slot1の復元、両列同じ銘柄を保存しても2列目が退避、失効銘柄のフォールバック、▽変更で**もう一方が動かない**こと・LSが `{"日付":"…","日付#2":"…"}` になること・再マウントで復元、下段に「計算：日替1／計算：日替2」が並ぶことを確認。**`save()` 呼出0**（描画だけでFirebaseに書かない）・console警告0（key重複なし）。

### 2026-08-06Y シミュの既定を変更（期間＝6/29以降・分類＝全記録・指値同値＝ON）（app-06 / sw v411→v412）
- ユーザー指定「対象期間はデフォで6月29日以降すべて／分類は全記録／指値同値は建てないにチェックがデフォ／その他は従来通り」。
- **期間ピッカーに「6/29以降」プリセットを新設**（`_elPSelSince()`）。年→月→週→日 のセット選択では 6/29〜6/30 という**部分月**を表現できないため、`sel` に `since` フラグを追加した。
  - 判定は `_elPSelMatch` に1行（`sel.since && _elIsOldRule(date)` で落とす）。**境界の正本は `_EL_RULE_SINCE`（"2026-06-29"）のまま**＝二重定義しない。
  - **下限ではなく初期値**（ユーザー決定）＝年行の [全て] や [2026] を押せば6月以前も見られる。年行は **[全て][6/29以降][2026] の三択**で、
    年チップ／年の「全て」を押したら `since` を必ず落とす（両方立つと三択に見えなくなる）。
  - `since` は月/週/日へ絞っても**維持**する（`_elPSelSet` が引き継ぐ）＝「6/29以降 ▸ 6月」で 6/29〜6/30 が正しく出る。
  - `_elPSelOpts`: 月/週/日のチップと件数は since 適用後で数える。⚠️**年チップだけは絞る前の件数**＝年は since と排他（押すと外れる）なので、
    絞った数字を出すと「2026 **7**」と書いてあるのに押したら10件、という食い違いになる。
  - `_elPSelSummary` は since中の先頭を「6/29以降」に（「全年」だと6月以前も入っているように読める）。`_elPSelSig` にも `S|` を付ける＝切り替えたら自動配分の再計算が要る。
  - `_elPSelAll()` / `_elPSelThisMonth()` にも `since:false` を明示。`_elPSelIsAll` は `!sel.since` も見る（＝since中は「クリア」ボタンが出る）。
- **既定3点**: `_uPd` = `_elPSelSince`（旧 `_elPSelThisMonth`）／`_uF` = `"all"`（旧 `"no"`）／`_uFq` = `true`（旧 `false`）。他（銘柄・株価帯・複数回×・浮き足除外ON・RN ON・手動ラダー）は不変。
  - ※分類「全記録」でも**浮き足〇は除外オプションが既定ONなので落ちたまま**＝全記録＝基本α＋応用α（浮き足〇抜き）。
  - ⚠️記録帳の外側「分析の母数：全期間／6/29以降のみ」トグル（`sinceOnly`・既定OFF）は**触っていない**。あれを既定ONにすると記録帳の全タブの見え方が変わるため。
- 検証: 全9ファイル構文OK。5/20〜8/5 の10件で 初期母数7・「全て」で10・「6/29以降」で7へ復帰・年チップが [全て][6/29以降 7][2026 **10**]・
  月チップが 6月3/7月1/8月3（5月は出ない・6月は6/29以降のみ）・「6/29以降 ▸ 6月」＝3件 を確認。
  `_elPSel*` の単体不変条件（全期間経路の非破壊・署名の相違・since維持・サマリー）と、モード3×複数回2×指値同値2×RN2×分類3×期間2＝**144通り**の描画で例外0。

#### ⚠️ ハーネスの罠（今回ハマった）
- **1つのページで `ReactDOM.render`／`unmountComponentAtNode` を何十回も回すと、そのうち何も描画されなくなる**（React 18・legacy root）。
  例外も console 出力も出ないので「実装が壊れた」ように見える。**イテレーションごとに新しいコンテナ div を作る**か、ページを読み直すこと。
- **`console.error` を差し替えたまま復元し損ねると Reactの警告/エラーが全部消える**。差し替えるなら try/finally で必ず戻す。
- 今回はこの2つが重なって「144通り全部が描画ほぼ空」という偽陽性を出した。**偽陽性を疑う前にクリーンなページで1回だけ描画してみる**のが最短。

### 2026-08-06X 内訳セルを「足し算」表記に＋建たなかった段に理由を出す（app-06 / sw v410→v411）
- ユーザー指定「複数回取引〇の場合、ちゃんと『〇（第1取引の損益）+〇（第2〃）＝〇』になる？ 指値同値になる場合『０（∵指値同値）+〇』みたいに。未達の場合も同様」。
- **区切りを `/` → `＋` に**（`_mtSimCell` の `_parts`）。内訳が足し算だと読めるように。**手動ラダーのマスター表とA/B比較表の両方**に効く（同じ関数）。
  - 2段目以降が**負の段は区切りを `−` にして値は絶対値**で出す＝`-600円＋-800円` ではなく **`-600円−800円＝-1,400円`**。先頭項は符号つきのまま＝合計と読み方が揃う。
- **建たなかった段に「0（∵理由）」を表示**。旧＝`—` だけで、なぜ0なのかは展開行(▼)を開かないと分からなかった。
  `0（∵指値同値）` / `0（∵未達）` / `0（∵×見送り）` / `0（∵α不明）` / `0（∵判定不可）`（`_SIM_SKIP_JA`・各々titleに説明）。
  段ごとの理由は `c.ev.skip`（`built && indet` は `"indet"`）を `items`→`merged` に載せて運ぶ。**同αの段は評価も同じなのでmergeしても理由は一致する**。
  - 下段（（）内＝参考額）は **`0` だけ**で理由は繰り返さない＝密度を上げない。
- 列見出し「最高OS」→ **「OS最高値」**（ユーザーの呼び方に合わせる）。列の並びは 日付／採用α／OS最高値／設定A／設定B／差額 で 2026-08-06V のまま。
- 検証: 全9ファイル構文OK・console 0。実マウントで
  `-1,000円＋0（∵指値同値）＝-1,000円` / `-1,000円＋0（∵未達）＝-1,000円` / `-1,000円−1,600円＝-2,600円` を確認。
  モード3×複数回2×指値同値2×RN2×分類3＝**72通り**で例外0・区切りの二重描画なし。

#### ⚠️ この回で踏んだ事故（再発防止）
- **行末コメントで引数リストを丸ごと殺した**: `_mtTh("OS最高値", "center"),   // コメント _mtTh("設定A"...), ... _mtTh("")))` と書いてしまい、
  `//` 以降が全部コメント化 → `React.createElement("tr", {...},` が閉じず **`missing ) after argument list`**。
  **1行に収まった引数リストの途中に `//` コメントを入れない**（このファイルは1行が長いので特に危ない）。コメントは行の上に置くこと。
- **壊れたJSは「古い定義が残る」形で現れる**: script が構文エラーで落ちると、前に読み込んだ `_elKabuLadderSimV2` が生き残るので、
  画面は動くのに**修正が反映されていないように見える**。「直したのに変わらない」ときは真っ先に構文チェックすること。
- **ハーネスの再読込はキャッシュバスター必須**。素の `app-06.js` はHTTPキャッシュで旧版が返る。`fetch(f+"?x="+Date.now(), {cache:"no-store"})` / `script.src=f+"?v="+Date.now()`。
- **編集のたびに構文チェックを回す**。今回は前の編集で1回通した後、`_mtSimCell` の編集後に回さずマウントへ進んで上記に嵌まった。

### 2026-08-06W 【バグ修正】推奨α−X／採用α−X がタイプで入力できなかった（app-06 / sw v409→v410）
- ユーザー依頼「シミュに不具合・バグは無いかチェックして。あらゆるオプション・複数回取引・自動配分などの選択肢をとってみて調べて」の全数検証で発見。
- **症状**: 手動ラダー／A/B比較の「推奨α±X」「採用α値±X」のオフセット欄に `-3` と打つと **`3` になる**＝符号が反転した設定で計算されていた。
  `ー２`（全角長音）も `2` になる。**▼ボタンで下げた場合は正しく −3 になる**ので、入力経路だけの不一致。
- **原因**: `_cfgStepField` の onChange が `_toHankakuNum`（app-05:6209）を通す。この関数は末尾で `.replace(/[^0-9]/g, "")` ＝**マイナスも捨てる**。
  2026-08-05x に全角数字対応で入れたときの巻き添え。`app-02.js:289` と `app-09.js:989` には同じ罠のコメントが既にあった（この欄だけ抜けていた）。
- **これがバグである根拠**（＝マイナスは正規の入力）: ①`stepOff`（▼）は `if (x.method === "abs" && c < 0) c = 0;` ＝**abs以外は負を許す** ②ラベル生成の `_negOff`（app-06:5632）が既にマイナス表示に対応済み ③方式名が「推奨α**±**X」「採用α値**±**X」 ④**自動配分の候補に `r-1`〜`r-5`・`a-1`〜`a-5` がある**＝「採用α−3が最適」と出ても手動で再現できなかった。
- **修正**: `_cfgStepField(val, onCh, inc, dec, **allowNeg**)` を追加。`allowNeg` のときだけ `_kbSanSigned`（先頭のマイナス1個だけ残す）を通す。
  - 呼び出しは off 欄のみ `m !== "abs"`＝**`stepOff` の0クランプ条件と同じ式**にした（▲▼とタイプで挙動が割れないように）。
  - **株数(cum)・損切り(stop) は従来どおり `_toHankakuNum`**＝数字だけ。`stepCum`/`stepStop` が0クランプなので負を通す理由がないし、損切りが負だと損切りラインがEPより下に行く。
  - `_kbSan` のマイナス文字クラスに **全角ハイフン `－`(U+FF0D)** を追加＝日本語IMEの全角で打つマイナスがこれ。既存の `ー−―‐` では拾えていなかった。全角数字の範囲 `[０-９]`(FF10〜FF19) とは重複しない。
  - ⚠️`_toHankakuNum` 自体は**触っていない**。app-02/04/05/06/07 の約30箇所で使われていて、大半は数字だけで正しい。直すならこの欄のように呼び出し側で分ける。
- **検証**: 修正後 `推奨α−3`（推奨α=8固定のスタブ）が **絶対値5と完全一致**（建玉6件・−5,400円）することを確認＝オフセットが符号どおり効いている。
  `ー２`→`-2`・`－５`→`-5` も通る。`絶対値` は従来どおりマイナス不可、`株数`に`-100`・`損切り`に`-15` を入れても弾かれることを確認。

#### この回の全数検証で「問題なし」を確認した範囲（ブラウザハーネス・console 0）
- **コア層**（`_elKabuLadderCalc` 直叩き・合成14件＋自動生成80件×ラダー形状8種×指値同値ON/OFF）:
  `sum`＝行の総和／`builtRecN`／`n`／**built と noBuild が排他かつ網羅**（＝銘柄別内訳の「対象＝建玉あり＋各理由」が閉じる）／`unreachedRecN`・`fillEqRecN` のカウンタ整合／
  **行の損益＝取引内訳セルの和**／**採用α±0 の段の損益＝記録の最終損益(`_elHoldFinalParts`)** ＝再現性の不変条件／
  指値同値ONは常にOFFの部分集合・**減り方が落とした段のぶんとちょうど一致**・fillEqの段は必ず `α＝round(_elOsMaxAll)`・実約定カーブアウトが効く。
- **UI層**（モード3×複数回2×浮き足除外2×指値同値2×RN2×分類3 ＝ **96通り × 母数2種**＋銘柄別/浮き足サブタブ）:
  例外0・console 0／**KPI通算損益＝マスター表合計**／**差額＝シミュ−従来**／**A/B比較でA=Bなら差額0**／**自動配分★の合計＝マスター表合計**。
- **個別ロジック**: 採用α±X は RN自動加算 ON/OFF で不変（RN込みの実績値が起点＝仕様どおり）／絶対値方式では RN が効く／複数回×と〇(第2取引が空)が同値／
  分類は 全記録＝基本α＋応用α で閉じる／浮き足除外で母数が減る／指値同値ONで**母数(件数)は変わらず建玉だけ減る**／**αを上げるほど建玉件数は単調減少**／
  推奨基本α値＝推奨α±0／取引の追加・🗑削除が元に戻る／「第1と同じ損切りライン」で例外なし／合計株数＝各取引の株数の総和／全角数字入力／
  自動配分は**オプションを変えると「計算する」ゲートが再度かかる**（`_autoSig` に指値同値の旗が入っている確認）・複数回×は即時計算。
- **未検証（データ要件を満たせず）**: 推奨α系の**α選定ヒューリスティクス本体**（`_elBaseAlphaPick` が合成データでは `status:"nomin"`＝件数/頻度/到達率ゲートに届かず null）。
  シミュ側の配線は `_elKabuRecoBaseFn` を固定値スタブに差し替えて検証済み（推奨α−3＝絶対値5 の一致など）。**実データでの推奨α選定は別途確認が必要**。

### 2026-08-06V A/B比較表に「最高OS」列＋設定セルの「実現最高／余裕」小書き（app-06 / sw v408→v409）
- ユーザー指摘「実際の記録の最高OS値（手じまいまで）が見えないから分からない」。A/B比較表(`_kbCmpTable`)の記録側の情報が**採用αしか無かった**のが原因
  （手動ラダーのマスター表には `_epOsChainCell` のOS連鎖列がある＝A/B表だけ落ちていた）。
- **「最高OS」列**を採用αの右に新設。中身は `_epOsMaxChainNode(s, 採用α)` をそのまま流用＝`実現最高（生の最高）` 形式（（）内は打ち切りより後に高い足があるときだけ）。
  - **採用α基準**にしたのは手動マスター表の `_epOsChainCell(s, m.a)`（`m.a`＝採用α）と揃えるため＝両表で同じ数字が出て突き合わせられる。
  - 列追加に伴い `colSpan` 2→3（合計行）・6→7（展開行）・`minWidth` 520→600 も更新。**列を足すときはこの3つを必ず一緒に直す。**
- **設定A/Bのセルに小書き**（`_cmpOsSub`）。建った行だけ・建たなかった行は従来どおりチップのみ（ユーザー指定「未達はそのままでいい」）。
  - **余裕＝OS1〜3の最高値 − その段の実効α**。`+6円`＝余裕あり／`0円`＝**指値同値**（緑）／`−4円`＝届かず（琥珀）。段が複数なら `/` 区切り。
  - ⚠️**余裕の基準は `_elOsMaxAll`（OS1〜3）で、`_epOsMaxRawAll`（OS1〜5）ではない**。`_epResolve` の到達判定が先頭3本しか見ない（`Math.min(3, legs.length)`）ので、
    αが届く天井はOS1〜3の最高値。ここを揃えたことで **余裕0円 ⟺ 指値同値** が厳密に一致する（オプション「指値同値は建てない」の判定母数と同じ）。
    実装中に一度 `_epOsMaxRawAll` で書いて、OS1〜3最高7円・採用α7円の記録が「余裕+3円」と出た（H足の10円を見ていた）＝**0円の意味が壊れる**ので必ずOS1〜3側を使うこと。
    左の「最高OS」列（実現最高・OS1〜5）とは基準が違うので**引き算では合わない**。titleに明記済み。
  - 実現最高は**αで変わる**（EP位置が動くと手じまい足も動く）ので設定ごとに出すが、採用α基準と同値なら出さない＝**差が出た設定だけ光る**。
- 検証（ブラウザハーネス・全9ファイル構文OK・console 0）: 合成3件＋設定B=採用α+1で、
  OS1〜3最高=採用αの記録2件が **余裕 0円（緑）** ＝注記の「同値除外損益2件」と件数一致・設定Bでは同じ2件が「未到達」。
  実現最高の出し分けも、採用α基準3円/設定B基準9円に割れる記録を作って `設定B: 実現最高 9・余裕 +4円` / `設定A: 余裕 +6円`（実現最高は非表示）を確認。
  - ⚠️**ハーネスでの再検証時はキャッシュバスターを付けること**。`app-06.js` を素のURLで読み直したら旧版が返り、直したはずの余裕が旧値(+3円)のままで一度誤判定した。

### 2026-08-06U 株数シミュに ⚙️オプションセクション新設＋「指値同値は建てない」（app-06 / sw v407→v408）
- ユーザー要望「オプションセクションを作成して。指値同値は合計から除外など。除外項目やRN自動加算もオプションセクション内に移植したほうがよさそう？」→ **移植した**。
- **⚙️オプションセクション**（`_optSection`・`_elKabuLadderSimV2` の `head` 内、分類ピルの直下）。折りたたみ式（state `optOpen`・既定=開）。
  中身は4行＝①除外(浮き足〇)②指値同値③時間かぶり(常時ON・情報のみ)④RN自動加算。**旧「除外:」行と「RN自動加算:」行はここへ移設**（挙動は不変）。
  - 分割の基準＝**上の絞り込みピル（期間/銘柄/株価帯/分類）＝「何を対象にするか」／オプション＝「どう建てるか」**。同じ高さで縦積みされていて読み分けられなかったのが動機。
  - ⚠️閉じたときは要約行（`_optSummary`＝「浮き足〇を除外（N件）・指値同値は建てない・時間かぶり除外N件・RN自動加算あり」）を出す。
    **既定ONの浮き足除外が畳んだ拍子に見えなくなると母数を誤読する**ので、要約は消さないこと。
  - 行の組み立ては `_optRow(key,label,color,...children)`（第4引数以降が可変長＝配列で渡さないので key 警告が出ない）＋ `_optChip`/`_optBadge`/`_optNote`。
- **オプション「指値同値は建てない」**（state `fillEqEx`・**既定OFF**＝従来の数字を勝手に変えない）。
  実効αが `round(_elOsMaxAll)` とちょうど一致する段を建てない＝予定EPに触れただけで指値が約定しなかった可能性を潰した保守的な合計。
  - ⚠️**掃引αで動的に判定する**（保存値の指値同値フラグではない）。RN自動加算と同じ思想で、これが本質。
    静的に母数から削ると、αを下げた掃引（採用α−3等）で「実際には刺さっていたはずの記録」まで消える＝**2026-07-20k で RN〇除外を撤去したときと同じ罠**を踏む。
    逆に αを上げた掃引では「OS高値ちょうどで到達扱いになる楽観」を潰せる＝シミュの上振れバイアス対策として効くのはこちら側。
  - 判定規則は注記の `_fillEqN` と**完全に同一**（`_touchAlphaOf` に一本化）: OS高値の最大が無い記録は対象外／
    その記録の採用αと一致しかつ実約定(`_elIsEntered`)なら「刺さった証拠あり」で対象外＝**採用α±0で記録どおりを再現する不変条件**を壊さない。
  - ⚠️母数（件数）は減らさない。減るのは建玉だけ＝記録の理由チップが「指値同値」になる（浮き足〇の除外＝母数から丸ごと外す、とは別物）。
- **配線（トップレベル4関数のシグネチャ変更・いずれも省略時は従来動作）**:
  `_elKabuTierEval(s,a,cut,**touchA**)`＝`touchA` 一致で `skip:"fillEq"`。**×見送り/未到達の判定より後に置く**＝本来なら建っていた段だけが fillEq になる（理由チップの情報量を落とさない）／
  `_elKabuAccumTiers`→`anyFillEq`／`_elKabuNoBuildReason` 優先順を `x > noalpha > **fillEq** > unreached` へ／`_elKabuLadderCalc(recs,aiOf,tiersOf,**touchOf**)`→`fillEqRecN`。
  呼び出し4か所（手動 `manCalc`・A/B `_mkCmpCfg`・自動配分の `_evAt`＋`_selCalc`）に `_touchOf` を通した。自動配分は `_touchAs` で記録ごと1回だけ算出（ホットループで `_elOsMaxAll` を引かない）＋ `_autoSig` に旗を追加。
- 表示: `_KB_NB` に `["fillEq","指値同値",…]`（色は明細行バッジ `_elFillRiskNode` と同じ緑）・`_mtTierNodes`/`_mtNoBuildChip`/`_nbCell` に分岐・注記 `_notesLine` は ON/OFF で文言を切替（件数の数え方 `_fillEqN` 自体は ON/OFF で不変＝該当記録数そのもの）。
- 検証（ブラウザハーネス・全9ファイル構文OK・console 0）: `_elKabuTierEval(s,10,15,10)`→`skip:"fillEq"`／同じ記録を α=5 で評価すると普通に建つ＝**動的判定を確認**。
  実マウント（合成3件）で オプション枠の描画・☐☑トグル・畳んだ要約行・RN OFF での再計算・銘柄別内訳が `未到達2 指値同値1` になること・注記が「オプションONにつきその段は建てていません」に切り替わることを確認。

### 2026-08-06T αの年月の助詞を「から」→「に」（sw v406→v407）
- ユーザー指摘「外部資金の投入は『◯年◯月から』でなく『に』のほうがいい。語弊を招く」。そのとおりで、③④⑤⑦は「◯月**から**その値が続く」だが、**αの投入はその月に1回だけ起きる出来事**なので「から」だと毎月入れ続けるように読める。
- `_dtsTrigCells` に `opts.ymLabel` を足し、αだけ「に」を渡す（条件行の「になったら」はそのまま）。表示は「2026年11月 **に** 70万円 投入」。
- ⚠️`_dtsTrigCells` は5つの表で共有しているので、助詞をベタ書きで変えると③④⑤⑦まで「に」になる。表ごとに差し替えられるようにしてから変えること。
- **同時に確認した「②の推奨株数が出ていない」報告**: ユーザーの入力値そのまま（取引資金135万・株価6,500円・率30%）で実マウントすると **「推奨株数：600株」は正しく描画された**。宣言順（`eff` は `inputPanel` より前・`_dtsRecShares` はトップレベル関数）にも問題なし＝**コードは正常で、端末が旧版のJSを掴んでいた**（sw の版数を上げたので再読込で解消）。

### 2026-08-06S ②の下に「推奨株数」を赤字で表示（sw v405→v406）
- ユーザー要望「②の基礎取引株数の下に、取引資金から計算される推奨株数を『推奨株数：〇株』と赤字で。余力使用率が90%以下の中で最大の株数」。
- **`_dtsRecShares(cfg, eff)`**（`_dtsSec` の直前）＝ `floor(0.90 × ②取引資金 ÷ (メイン株価 × 委託保証金率) ÷ 100) × 100`。
  - ⚠️株価・保証金率は **`eff`（実際に計算へ使った値）**から取る。`cfg` 直読みだとクランプ前の値で計算して画面の説明と月次表が食い違う（このファイルで何度も踏んでいる罠）。
  - ⚠️**90%はこの表示だけの固定値**（ユーザー指定）。⑥方式Bの「目標余力使用率」とは別物なので、目標を85%等にしてもここは90%のまま＝両方を見比べられる。混同しないようラベルにも「90%以下」と書く。
  - ⚠️計算できない時（②の資金が0／⑦の株価・保証金率が無い）は**赤字にせず灰色で理由を出す**。0株と赤で出すと「建てられない」の意味になってしまう。
- **検証**（手計算と突き合わせ）: 資金130万・株価6,500円・率30% → **600株**（その株数の余力使用率がちょうど90.0%・700株だと105%なので600が最大）／資金200万 → 900株（87.8%・1,000株だと97.5%）／株価8,000円 → 400株（73.8%）／率33% → 500株（82.5%）。実マウントで赤字 `#B91C1C` で「推奨株数：600株」＋根拠の小書きが出ること、株価なし・資金なしの2分岐が灰色で出ることを確認。コンソールエラーなし。

### 2026-08-06R αの「投入直後の株数」を廃止／⑥を「取引株数のルール」へ改名（sw v404→v405）
- ユーザー指定「直後の株数欄は不要で、通常どおり株数を増やすルールに従わせる方がいい」「⑥は株数を増やすルールというより取引株数ルール」。
- **`sharesAfter` を廃止**。αは資金を足すだけで、株数は⑥が資金から決める＝**株数を決める場所が⑥ただ1つ**になった。これで 2026-08-05B/C・2026-08-06B で積み上げた「ジャンプ時に段の基準株数を乗せ替える／すでに乗っている段を引いて二重計上を防ぐ」という分岐が丸ごと不要になり、投入月の処理は「資金を足す」＋「起点を投入額ぶん平行移動（⑥の起点が空欄のときだけ）」の2つだけになった。
  - ⚠️`base` の平行移動は**株数の判定が済んでから**。投入ブロックの中でやると当月の段が消える（実装中に一度やらかした）。
  - ⚠️旧データに残る `sharesAfter` は計算に一切使わないが、**黙って無視すると保存済みの前提の期末が理由なく変わる**ので⚠️欄で必ず知らせる。`_dtsForSave` が保存時に落とすので、次に何か入力すれば警告は消える（旧版端末向けの互換キー `injection.sharesAfter` にも 0 を書く＝旧版で開いてもジャンプしない＝新しい挙動と一致）。
  - 🔧調整案の「投入直後の株数」レバーと、inert 検査も削除。
- **⑥の見出しを「株数を増やすルール」→「取引株数のルール」**。方式B＋「資金が減ったら下げる」では株数が**減る**し、上限は増やす話ではない。さらに⑥が株数を決める唯一の場所になったので「増やす」は実体と合わない。
- ★**この変更でユーザーの保存済み前提は 756.9万 → 266.1万（期末2,500株→700株）に落ちる**。⑥が「起点210万・②600株・20万ごとに100株」＝*210万で600株*という非常に控えめなラダーで、1,000株への引き上げは `sharesAfter` が担っていたため。⑥だけで同じ意図を表す案（実測）:
  | 設定 | 期末総資産 | 期末株数 | 余力最大 |
  |---|---|---|---|
  | 起点210万・②600株（今のまま） | 266.1万 | 700株 | 90% |
  | **起点130万・②600株** | **667.7万** | 2,500株 | 94.2% |
  | ⑥方式B（余力90%） | 670.9万 | 2,400株 | 90% |
  | ⑥方式B（余力92.5%） | 728.2万 | 2,500株 | 91.8% |
  | 起点210万・②1,000株 | 855.7万 | 2,500株 | **150%・保証金不足2ヶ月** |
- **②の基礎取引株数は残す**（ユーザーの「②も不要では」への回答）。⚠️方式Aでは②は**ラダーの錨**（⑥の起点とセットで「資金がこの額のときこの株数」を定義する）で、②=400/600/800/1000 で期末が 129万/266万/601万/856万 と決定的に動く＝消せない。方式Bでは②は「初月の下限」としてしか効かない（②=400と600で結果が同じ・800以上だとラチェットで効く）。
- **検証**: 影響の実測（上表）／廃止警告が出ること／保存すると `sharesAfter` が落ちること／実マウントで⑧の行が「◯万円 投入」だけになり⑥の見出しが「取引株数のルール」になること。コンソールエラーなし。

### 2026-08-06Q ③の「実績を入れる」が①の月間営業日を上書きしないように（sw v403→v404）
- ユーザー指定「実績ボタンの日数は、既存の日数に合わせて。ここでは20日」。ボタンのラベルを **今①に入っている日数**（`eff.days`）で出し、押しても**①を書き換えない**（③の1日あたりだけ入れる）。押した結果と表示が一致する。
- ⚠️**これは 2026-08-06B に入れた「実績の記録日数を①へ入れる」挙動の撤回**。当時の理由は「実績の1日あたりは *記録のあった日数* で割った値なので、①が多いとその比率だけ月次が膨らむ（実測: 月2.5日しか記録が無いのに×20日で回っていた）」。①は「これから何日トレードするつもりか」の計画値なので、実績（過去に何日記録したか）で上書きすると計画を打ち直すたびにボタンが勝手に戻す、というのがユーザーの判断。
- ★**代わりに食い違いを注記で必ず見せる**。実績の月あたり記録日数と①が0.5日以上ずれていたら赤字で「実績は月あたり14.8日の記録から出した1日あたりですが、①は20日です。このまま回すと月次が実績ペースの約1.35倍になります」＋どうするかの選択肢。ほぼ同じなら緑で「ほぼ同じです」。**この注記が無いと 2026-08-06B で潰した問題が黙って戻る**ので、消さないこと。
- **検証**: ラベルが「2,712円/日 × 月20日」（①=20日のとき）／押すと 1日あたり 2000→2712 になり**月間営業日は20のまま**／月次換算が 54,240円/月/100株（2,712×20）／①を15日にするとラベルが「月15日」に変わり注記が緑の「ほぼ同じです」に切り替わること、を実マウントで確認。コンソールエラーなし。

### 2026-08-06P シミュ全体の精査（調整案の棚卸し・α表記の統一・③⑦の節目）（sw v402→v403）
- ユーザー指摘3点「投入の年月の提案は不要」「調整案が前提セクションに追いついていないかも」「入力しても何も変化しない問題が多発」。
- **精査のやり方**: 推測せず、**全入力を1つずつ動かして結果が動くかを総当たり**（42ケース）。署名に 期末総資産／取引資金／生活口座／株数／手取り／月次株数列 に加え **月次の余力使用率・株価・1日あたり・警告数**まで入れる。⚠️金額だけで比べると⑦のように「金額に効かない入力」を全部バグと誤判定する。
- **「入力しても変化しない」の正体（バグではなく見え方）**: ⑦のメイン株価・委託保証金率は、⑥が方式A（資金が◯円増えるごとに◯株）のとき**株数と損益を1円も動かさない**。株価は余力チェックの列にしか効かないため。実測で余力使用率は 90%→96.9% と動いていた。
  - → **⑦の注記に明記**した（方式A なら「株価を変えても株数と損益は動きません／追従させたいなら⑥の方式を余力ベースにするか上限を倍率に」、方式B・倍率のときは「株価を変えると株数・損益も動きます」と緑で出し分け）。
  - → **🚩節目に③⑦の切替を出すようにした**（「2027年4月 1日あたり 2,000 → 2,500円/100株」「2027年7月 メイン株価 6,500 → 8,000円」）。⚠️期間別テーブル化（2026-08-06M）で行を足せるようにしたのに**切り替わったことが画面のどこにも出ていなかった**＝「行を足しても何も変わらない」に見える最大の原因。生活費と同じ作法で出す。
  - 総当たりで残った「変化なし」は1件だけで、④の条件を「株数1,500以上」に変えたケース。株数が1,500に届くのが元の年月（2027-04）と同じ月なので**結果が同じになるのが正しい**（2,000株にすると変化する）。**入力が効かないバグは無かった**。
- **🔧調整案の棚卸し（前提セクションへの追随）**:
  - **⑧の「投入の年月」の提案を削除**（ユーザー指定）。外部資金をいつ入れられるかは資金繰りの都合で決まるので「1ヶ月早めれば＋◯万」と言われても実行できるとは限らない＝⑤の積立と同じで「決められる設定」ではない。
  - **⑥の上限は方式に合わせて振る対象を変える**: `maxMode==="multiple"` のとき従来は maxShares を100通り振っていたが engine が見ないので**必ず「提案なし」になる死んだ総当たり**だった。倍率方式では新レバー「上限の倍率」（1.0〜4.0倍）を振る。
  - ⚠️そのために **`eff` に `maxMode`/`maxMultiple` を載せた**。載せ忘れると `eff.maxMode` が undefined で常に株数側を振る＝元の死んだ総当たりに戻る。
  - **「効いていない設定」の誤断言を修正**: 倍率方式のときに maxShares を外す検査をすると、engine が見ないので必ず「変わらない」＝**使っていない設定を『効いていない』と断言**していた。方式ごとに実際に使われているほうだけ検査する。
- **α表記の統一**: ⑧のセクション見出しは 2026-08-05J にユーザー指定で**丸囲みα**（①〜⑦の連番と違い「使わなくてもいい追加の前提」を見た目で分ける）。ところが 2026-08-06M で警告文を「⑧の投入年月…」へ書き換えてしまい、**画面はα・警告文は⑧**という食い違いになっていた。警告8箇所と調整案の `sec` を α に戻して画面と一致させた。⚠️`_dtsAlphaMark` は旧称の名残ではなく意図的な意匠なので消さないこと。
- **検証**: 42ケースの総当たり（変化なしは上記の設計どおり1件のみ）／調整案の対象が 方式A=⑥上限株数・方式B=なし・倍率方式=⑥上限の倍率・⑧が2行=⑧を出さない・⑤が2行=参考を出さない と正しく切り替わること／提案を実際に適用すると予告した額に一致すること（3件ともOK）／節目に③⑦が出ること／⑦を変えると余力の列が動くこと／実マウントで⑦の注記と調整案が正しく描画され「投入の年月」が消えていること。コンソールエラーなし。

### 2026-08-06O 📉余力使用率の縦幅を広げ、縦軸を実データの範囲へズーム（sw v401→v402）
- ユーザー報告「もう少し縦幅を使っていい。90%と95%が近すぎてつぶれて見えない」。**実測で90/95の破線が8.6px しか離れていなかった**（描画域172px・縦軸0〜100%）。
- **高さ 230→300**（描画域 172→242px）。SVGは `viewBox`＋`width:100%` なので横幅は不変・スマホでも比率で縮む。
- **縦軸の下端を実データに合わせて切り上げ**（`bot`）: 余力使用率は 70〜95% の狭い所に固まるのに 0% から描いていたので、**画面の7割が誰も通らない空白**だった。`minU >= 55%` のときだけ「最小値の5ポイント下を10%刻みで切り捨てた値」を下端にする。データが低い所まで来る前提では従来どおり0から。
  - ⚠️**0から描いていない時は軸ラベルに「（縦軸は◯%から）」を必ず出す**＝黙ってゼロ基準でないグラフにしない。
  - ⚠️**下端より下の警戒ライン（70%など）は描かない**＝描くと軸の一番下に貼り付いて「70%が下端」と誤読させる。
- **目盛りの刻みを幅で切替**（span≤25%→5%／≤60%→10%／それ以上→25%）。⚠️**目盛りは刻みの倍数に揃える**（botから数え始めない）＝bot=80%・刻み25%だと **80/105/130/155…** という読めない端数になる（実測で踏んだ）。倍数に揃えれば 100/125/150/175/200。0%の線だけ濃くする処理も、下端を切り上げた時はゼロ線が無いので全部同じ薄さにする。
- **検証**（4パターンを実描画して計測）: ①実データ=縦軸70%から・目盛り70/80/90/100・**90-95が8.6px→40.3px**／②低い月あり(上限800株)=50%から・50〜100・24.2px／③100%超(株価8000円)=90%から・90/100/110/120・34.6px／④発散(1日0円で資金が尽きる)=80%から・100/125/150/175/200・10.1px（発散を見せる前提なので狭いのは妥当）。全ケースで点の数＝計算できた月数と一致。コンソールエラーなし。

### 2026-08-06N 📉余力使用率を🔧調整案の直前へ／🎯グレード感度を撤去（sw v400→v401）
- ユーザー指定「余力使用率を調整案セクションの上に移動」「グレード感度セクションは不要」。
- **移動**: `_dtsCharts` が2つのグラフを一緒に返していたので、📉余力使用率だけ `_dtsChartPowerBox(res)` に分けた。⚠️同居のままだと総資産グラフと必ず一緒に動くので、置き場所を変えるには分けるしかない。新しい並びは 📊総資産と株数 → 月次の表 → 🚩節目 → **📉余力使用率 → 🔧調整案**。提案は「余力95%未満」を安全条件に選んでいるので、根拠のグラフがすぐ上にあると読みがつながる。
- **撤去**: `_dtsSensTable` / `_dtsSensitivity` / `_dtsSensRisk` / `_DTS_SENS` / `_dtsReachTarget` / `_dtsSetPerDayAll` を**関数ごと削除**（呼び出しを消すだけにせず死コードを残さない）。🔧調整案が同じ「前提を振って比べる」役割を安全条件つきで担っているため役目が重複していた。
  - ⚠️`_dtsScalePerDay` は**残す**＝🔧調整案の頑健性（③が何%下振れすると調整の効果が消えるか）が使っている。一緒に消すと調整案の「※ただし③が◯%下振れすると…」が動かなくなる。
- **検証**: 実マウントで並び順が 📊→🚩→📉→🔧 になり🎯が消えていること、グラフのSVGが2つとも中身付きで描かれていること（要素76/47）、🔧調整案の頑健性の行が出ること、期末総資産が756.9万のまま（回帰）を確認。コンソールエラーなし。

### 2026-08-06M ③④⑦⑧⑥を期間別テーブル化＋自動保存（sw v399→v400）
- ユーザー要望「1〜5すべてやって」「入力された数値は保存される？ そもそも自動保存してほしい」。
- **自動保存**（`DaytradeProjection`）: 入力が止まって**1.2秒**で `data.custom.dtsCfg` へ書く。書き込み先は💾と同じなので保存・同期の経路は増えない。💾も残してある（即時保存したい時用）。
  - ⚠️**`var res = _dtsSimulate(cfg)` より後**に置くこと＝依存配列で `res.error` を読むので、前に置くと「Cannot read properties of undefined (reading 'error')」で画面ごと落ちる（実際にやらかした）。同時に `if (res.error) return` より**前**でもあること（フックは早期returnの後ろに置けない）。
  - ⚠️エラー中は保存しない（期間を空にした瞬間に壊れたcfgで上書きされ復元できない）。保存済みと同じ内容なら書かない（`setData→stSave→fbPut` を無駄に走らせない）。タイマーはアンマウントで捨てる。
- **期間別テーブル化**: ③1日あたり(`perDayRows`)／⑦メイン株価(`priceRows`)／⑧外部資金(`injections`＝**複数行**)。④生活費・⑤積立と同じ `trig`（年月／月初取引株数／月初取引資金）で条件を選べる。⑧だけ「月初取引資金が◯円**以下**」も選べる（追加入金用・他と向きが逆）。
  - ★**③に株数条件を入れると「逓減」がそのまま書ける**（「1,500株以上なら1,400円/日」）。前から指摘していた最大の穴がユーザー入力として表現できるようになった。
  - ⚠️③の活性化は**当月の株数が決まったあと**、⑦は**株数を決める前**（方式Bと「資金の◯倍」が株価を使うため）。順序を間違えると1ヶ月ズレる。
  - ⚠️⑧は「状態」ではなく**その月に1回だけ起きる出来事**なので、`_dtsPickActIdx`（最後の1行を選ぶ）ではなく**当月に発動した行を全部**実行する。同月に複数なら金額は合算・直後の株数は最大値。条件の判定は投入を足す**前**の資金で行う（「◯円以下になったら入れる」が入れた直後の資金で判定されて成立しなくなる自己矛盾を避ける）。
  - ⑥の上限に方式を追加: `maxMode` = `"shares"`（既定・◯株まで）／`"multiple"`（取引資金の◯倍まで＝月初資金で毎月動く）。
- **後方互換**: `_dtsNormCfg(cfg)` が読むたびに旧形式（スカラー `dailyPer100`/`mainPrice`・単数 `injection`）を配列へ寄せる。`_dtsSimulate` の先頭と `_dtsInitCfg` の末尾で必ず通す。保存は `_dtsForSave(cfg)` が**旧キーも先頭行から作って一緒に書く**＝まだ旧JSを掴んでいる端末が読んでも先頭行の値で従来どおり動く。**実測で旧形式cfgが1円も動かないことを確認**（756.9万/617.2万/139.7万/2500株/94.5%/831.9万）。
  - ⚠️**`cfg.dailyPer100` への代入はもう効かない**（`_dtsNormCfg` が `perDayRows` を優先する）。感度表・頑健性は `_dtsSetPerDayAll` / `_dtsScalePerDay` を通すこと。直さないと**グレード感度の5本が全部同じ数字**になる。
  - ⚠️🔧調整案の⑧の適用先も `injections[0]`（配列）へ変更。`cfg.injection` へ書くと適用しても何も変わらない。⑧の総当たりは**1行だけ・年月指定のとき**に限る（複数行や条件行では「年月をずらす」提案が成り立たない）。
- **UI の共通化**: `_dtsTrigCells(r, onSet, opts)`（方式セレクタ＋しきい値）と `_rowsEditor(key, opts, cells, mkTmpl)`（行の並べ替え・重複の赤表示・🗑・＋ボタン）で5つの表を1本のコードに。⚠️`setRow/delRow` は**元の添字**を使うので `_dtsOrderedRows` の `{r,i}` を崩さないこと。
- **警告の一般化**: `_chkUnused` が5表すべてで「条件が一度も成立しない行」「成立したが他の行に隠れて一度も使われない行」を出す。⑧の年月が期間外の検査も複数行対応。
- **検証**: 旧形式の回帰（実測一致）／新形式で同じ内容を書いても一致／③逓減3水準＋月次の株数・1日あたりの対応／③年月切替／⑦株価の期間別（月次の株価・余力）／⑧複数行＋「◯円以下」条件／④条件つき／⑥「資金の◯倍」4水準／警告7種／端3種／実マウントで全19欄にステッパ・5セクションの方式セレクタ描画・自動保存の往復（`perDayRows.amount` と旧 `dailyPer100` の両方が書かれる）・🔧調整案と🎯グレード感度が新形式で正しく動くこと。コンソールエラーなし。

### 2026-08-06L ⑤の行に発動条件の方式を追加＋全数値欄に▲▼（sw v398→v399）
- ユーザー要望「⑤で方式を選べるように。『月初取引株数が〇株以上になったら』という方式もほしい」「入力欄にはかならず↑↓を。株数については100単位」。
- **行の `trig`**: `"ym"`（既定・従来＝◯年◯月から）／`"shares"`（月初取引株数が◯株以上）／`"capital"`（月初取引資金が◯円以上）。⚠️`trig` が無い既存の行は必ず `"ym"` 扱い＝**保存済みの前提は1円も動かない**（実測一致を確認）。
- **判定のタイミング**（⚠️⑤の切替と違うので注意・UIにも明記した）:
  - 行の条件＝**その月の月初の値で判定して、その月から**効く。ユーザー指定が「**月初**取引株数が◯株以上になったら」なので当月から。
  - 切替(livingSwitch)＝**月末で判定して、翌月から**（従来どおり・変更なし）。
  - ⚠️`_dtsActivate` の呼び出しは**当月の `shares` が確定したあと**に置くこと。前に置くと「◯株以上になった月」が1ヶ月ズレる。
  - どちらも**一度成立したら戻さない**（株数が下がっても発動済みのまま）。
- **新ヘルパー（`_dtsNextFrom` の直前）**: `_dtsActivate(rows, act, idx, shares, capOpen)`／`_dtsPickActIdx(rows, act)`／`_dtsTrigLabel(r)`。
  - `act[i]` は発動した月index。⚠️**"ym" の行だけは idx ではなくその行の from の index** を入れる＝従来の `_dtsPickByYm`（いちばん遅い from が勝つ）と完全に同じ並びを保つため。
  - 効いている行＝発動済みのうちいちばん最近発動した行。同着なら配列で先に書いたほう（`_dtsPickByYm` と同じ規約）。
- ★**「成立したのに一度も使われない行」を警告に出す**（`dripUsed`）。⚠️これが無いと「条件を足したのに結果が1円も動かない」が黙って起きる。実測: 既存の「2026-11から」がある状態で「1,000株以上」を足すと、株数が1,000に届くのがちょうど2026-11なので**同着負けして無反応**になる。2026-08-06I で直した「押しても効かない」と同じ種類なので必ず出す。`_dtsShadowedRows`（画面の赤い行）は**同じ方式で完全に同じ条件**の行しか拾えないので、方式をまたぐ隠れはここでしか気づけない。
- **既存ヘルパーの一般化**: `_dtsOrderedRows` は 年月→株数→資金 のグループ順＋各グループ内はしきい値順。`_dtsShadowedRows` は**比較キーに方式を混ぜる**（混ぜないと「2026-11から」と「株数1,100以上」が数値で衝突して無関係な行を赤くする）。`_dtsNextFrom` は条件行を数えない。`_chkRows` は条件行を年月の検査に掛けない（掛けると「年月が空」が必ず出て狼少年になる）。
- **全数値欄に▲▼**（ユーザー指定）: 残っていた 税率（step 0.1%）と 委託保証金率（step 1%）に追加。⑤の新しい条件欄は 株数 step 100／資金 step 10万。実測で**数値欄19個すべてにステッパあり**を確認。`DtsNum` の頭のコメントを「step は必ず渡す」に変更。
  - ⚠️**pct の丸めを「刻み幅のグリッドに吸着」から「小数第6位で丸める」へ変更**（2026-08-06K で入れた吸着を撤回）。吸着だと税率20.315%で▲を押すと **20.4% に化けて打ち込んだ精度が消える**。実測: 20.315 →▲→ 20.415 →▼→ 20.315 で往復する。
- **検証**: 後方互換（trig無し＝実測一致）／株数トリガ5水準＋発動月の月次検算（1,500株なら2027年4月から15万に切替）／資金トリガ4水準／警告6種（空・届かない・0以下・fillで目標空・年月警告が出ないこと・同着で隠れる行）／並び順・重複判定・`_dtsNextFrom`／実マウントで方式を切り替えて 756.9万→795.2万 に動くこと・数値欄19個すべてにステッパ・税率の往復。コンソールエラーなし。

### 2026-08-06K ⑥の目標余力使用率に▲▼を付ける＋DtsNumにmax（sw v397→v398）
- ユーザー報告「％の入力欄に『↑』『↓』がないよ」。2026-08-06J で足した⑥の目標余力使用率に `step` を渡していなかった。
- **原因**: `DtsNum` は **`step` を省略すると▲▼を出さない**仕様（税率・委託保証金率のような「一度打ったら動かさない欄」向け）。すぐ上の委託保証金率の書き方をそのままコピーしたため落ちた。⚠️**エラーは出ず黙ってボタンが消えるだけ**なので、新しい数値欄を足したら「押して増減させる欄か」を必ず確認する（この注意を `DtsNum` の頭に書いた）。
- **修正**: `step: 1`（表示単位＝1%）＋ `min: 0.05` / `max: 1`。
  - `DtsNum` に **`max` を新設**（従来は `min` だけ）。⚠️`min`/`max` は**内部単位**（`unit:"pct"` なら 0.9 が90%）で、`step` は**表示単位**＝単位系が違うので注意。どちらも▲▼の行き先だけを縛り、直接打った値は縛らない（打ち込みの制限は `_dtsSimulate` のクランプ＋警告が担当）。
  - ⚠️**pct は内部単位の刻みで丸める**。`0.9 + 0.01` は `0.9099999999999999` になり、表示（`toDisp` が丸める）は「91」でも保存値に端数が残る。`Math.round(nv/istep)*istep` を入れて打った値と保存値を一致させた。実測: 100%で▲を押しても `_dtsSimulate` の「範囲外なので100%として計算」警告が出ない＝内部値がちょうど 1.0 になっている。
- **他の欄も点検**: `step` 無しは 税率 と 委託保証金率 の2つだけで、どちらも意図どおり（一度打ったら動かさない欄）。⑧の投入額・直後の株数は grep が `(cfg.injection || {})` で切れる誤検出で、実際は step 有り。
- **検証**: 実マウントで ▲▼ が出ること／90→91→92／▼で戻る／100で▲を押しても100のまま＆範囲外警告が出ない／6%から▼で5%に止まる、まで確認。⚠️1回のJSブロックで▲を連打するテストは**効かない**（`vRef.current` は再レンダーまで更新されないので全押下が同じ値を読む）＝1押下ずつ別ターンで確認すること。実クリックや長押しリピート（setInterval）は間に再レンダーが入るので問題ない。コンソールエラーなし。

### 2026-08-06J ⑥に方式スイッチ（余力使用率から逆算）を追加（sw v396→v397）
- ユーザー相談「⑥は妥当か。〇円増えたら、より『毎月の余力使用率が90%を超えない範囲で最大数』のほうがいいか」。**両方を持つ**形にした（置き換えない）。
- **測って分かったこと**: 従来方式（刻み20万/100株・株価6,500円・率30%）は **「余力使用率95%を上限に最大枚数」とビット単位で同じ結果**（756.9万・2,500株・余力最大94.5%）。つまり⑥は暗黙に95%を狙っていて、**画面の警戒ライン90%と食い違っていた**。
  - 算数: 100株の必要保証金 = 6,500×100×0.30 = 195,000円。余力を90%に保つには100株あたり 195,000÷0.90 = **216,667円** の資金が要る。刻み額200,000円はこれより16,667円少ないので、段を上げるたび余力が上がる。
- **`cfg.stepMode`**: `"amount"`（既定・従来）／`"power"`（新）。`cfg.targetUse`（既定0.90）・`cfg.stepDown`（既定false＝下げない）。
  - ⚠️**既定は必ず `"amount"`**。`_dtsSimulate` は `cfg.stepMode === "power"` 以外を全部 `"amount"` に倒すので、**stepModeを持たない保存済みcfgは1円も動かない**（検証で実測一致を確認）。
  - 方式Bの株数 = `floor(目標 × 月初資金 ÷ (株価×保証金率) ÷ 100) × 100`。⚠️判定は**月初資金(capOpen)**＝⑦の余力使用率と同じ分母（方式Aの `prevClose` とは基準が違うが、それぞれ正しい）。
  - ⚠️方式Bで株価が無いと逆算できない → **株数を据え置く**（0にすると損益まで消えて別の前提になる）＋警告。**警告に具体的な株数を書かない**こと＝⑧の「投入直後の株数」はこの分岐を通らず株数を置き換えるので、警告の数字と表の数字が食い違う（実測で警告600株・表1,000株）。
  - ⚠️方式Bでは刻み額・増える株数・段の起点を**engineが一切見ない**ので、それらの入力エラー警告は出さない（ノイズになる）。🔧調整案の総当たりからも外す。
  - ⚠️**目標超過の検出を `!stepDown` で囲まないこと**。「下げる」を選んでいても⑧の株数指定は目標を無視するので、囲むと⑧由来の超過が黙って通る（実測: 目標85%・下げる で余力92%なのに警告ゼロだった）。原因別に文言を出し分ける。
  - ★`targetUse` は🔧調整案の総当たりに**入れない**。⑤の積立と同じで**リスクの方針**であって最適化する変数ではない。安全条件が「95%未満」なので、入れると必ず「94%まで上げろ」＝安全条件を自分で緩める循環した助言になる。
- **⑥の注記**（`_stepNote`）: 方式Aでは「このまま段を上げ続けると余力使用率は◯%へ近づきます（この期間の最大は◯%）。到達点を90%で止めたいなら刻み額は◯円です」。
  - ⚠️`1段ぶんの必要保証金 ÷ 刻み額` は**資金が増え続けた先の漸近値**であって期間内の最大ではない（実測: 漸近97.5%・期間内最大94.5%）。**片方だけ書くと表の数字と食い違って見える**ので必ず両方出す。期間内の最大は `_dtsScore(res).maxUse` ＝月次表と同じ丸めで取る。
  - ⑦にあった「1段ごとのバッファの増え方」の説明は**⑥へ移した**（刻み額を打つ欄の真下で読めるべき）。⑦は「100株あたりの必要保証金と建てられる倍率」だけに絞る＝同じ話を2箇所に置かない。
- **測定値**（同じ前提・株数の決め方だけ違う）: A=756.9万/2,500株/94.5% ／ B95%=756.9万（Aと完全一致）／ B92.5%=728.2万 ／ B90%=670.9万/2,400株 ／ B85%=597.5万。**株価が動くと差が決定的**: 株価8,000円で A=保証金不足15ヶ月（株数が株価を見ていないため）に対し B90%=4ヶ月・1,300株へ自動で落とす。
- **検証**: 後方互換（stepMode無し＝旧保存が実測一致）・方式B 4水準×下げる/下げない・月次で目標超過0ヶ月・株価4水準でのA/B比較・端5種（株価なし／目標250%／目標0%／方式Bで刻み額不正／目標80%）・⑧由来の超過検出・🔧調整案の除外・実マウントで方式を切り替えて 756.9万/2,500株 → 670.9万/2,400株 に変わり入力欄と注記が入れ替わることまで確認。コンソールエラーなし。

### 2026-08-06I ④⑤の「＋途中で変える」が効かないバグを修正（sw v395→v396）
- ユーザー報告「⑤で『途中で変える』を適用しても何も変わらない気がする」。**再現した。実バグ。**
- **原因**: 足す行の年月が `from: cfg.startYm`＝**期間の開始月**だった（app-09 の ④870行・⑤886行あたり）。2通りに壊れる。
  1. **1行目がすでに開始月だと年月が重複**する。`_dtsPickByYm` は `fi > bestIdx` の厳密比較なので**先に書いた行しか採らない**＝足した行は金額を何に変えても一生効かない。既定の前提（`_dtsDefaultCfg` は ④⑤とも1行目が開始月）はまさにこの形なので、**新規ユーザーはほぼ必ず踏む**。
  2. 重複しない場合（ユーザーの実前提は⑤が2026-11・開始2026-09）でも、足した行が**期間の先頭**に入る＝「途中で変える」と言いながら**最初の2ヶ月**に効く。意図と真逆。
  - ⚠️`_chkRows` の警告（「行が2つ以上あります…無視されます」）は前から出ていた。が、⚠️欄は入力パネルのずっと下（サマリーの上）なので、入力中のユーザーの視界に入らない＝**警告があっても報告が上がってくる**。警告を足すだけでは対処にならない。
- **修正（app-09）**:
  - `_dtsNextFrom(rows, startYm, endYm)`＝**今ある行のうち最も遅い月の翌月**を返す。行が無ければ開始月。終了月まで埋まっていたら `null`。
  - `_dtsOrderedRows(rows)`＝表示だけ年月順に並べ替える。⚠️**`setRow`/`delRow` は元の添字を使う**ので `{r, i}` の組で持ち回ること（並べ替えた添字を渡すと別の行を書き換える）。同じ年月なら元の順＝実際に使われるほうが上、年月が空の行は末尾。
  - `_dtsShadowedRows(rows)`＝影になって一度も使われない行に true。**その行自体を赤くして「⚠ この行は使われません（年月が重複）」**を出す＝間違えた場所で気づける。
  - ボタンは**足す年月をラベルに出す**（「＋ 途中で変える（2027年5月〜）」）。空きが無い時は `disabled`＋理由を title に＝押せたのに何も起きない、を作らない。
  - **足す行は今efectiveな行の値を引き継ぐ**（年月だけ変える）。⚠️旧は生活費20万・積立5万の固定値で、今の設定と偶然一致すると押しても無反応・違えば押しただけで結果が飛ぶ＝どちらも押した結果が読めない。引き継ぎなら「押した直後は必ず変化なし → 変えた欄のぶんだけ動く」で挙動が一定になる。
- **検証**: 修正前に4ケースで再現（既定の前提で⑤④とも★変わらない・実前提では先頭2ヶ月に効く）→ 修正後に同じ4ケースが解消。`_dtsNextFrom`/`_dtsOrderedRows`/`_dtsShadowedRows` を7パターンで単体確認（空配列・順不同・終了月まで埋まり・終了より後の行・年月が空）。実コンポーネントをマウントして ボタン文言に足す月が出る → 押すと2026-12の行が5万/目標100万を引き継いで増える（総資産は据置）→ 額を20万にすると**その行だけ**変わり総資産756.9万→610.3万 → 年月を2026-11に戻すと**その行が赤くなり「使われません」**が出て総資産が756.9万へ戻る → 年月を終了月にするとボタンが無効化、まで確認。コンソールエラーなし。

### 2026-08-06H 損益推移シミュに「🔧 調整案」を新設（sw v394→v395）
- ユーザー要望「この前提であればここはこうしてここをこうするのが最もいい、みたいな機能も付けたい」。app-09 に `_dtsAdvice`/`_dtsAdviceBox` ほかを追加。💰損益タブ→🧮シミュ→📈損益推移シミュレーター、🚩節目と🎯グレード感度の間。
- **中身は総当たり**。入力を1つだけ動かして `_dtsSimulate` を回し直し、期末総資産を比べるだけ。新しい計算式は1つも足していない＝表・グラフと数字が食い違いようがない。
- **安全条件を必ず掛ける（`_DTS_SAFE_USE`=95）**: 保証金不足0ヶ月・余力使用率の最大95%未満（月次表の「危険」と同じ境界＝画面の色と提案の判断を一致させる）。
  - ⚠️**総資産だけで最大を採ると必ず限界レバレッジに寄る**。実測: 刻み額15万で+89.2万だが余力108.4%＝保証金不足5ヶ月＝現実には建てられない。だから条件つきを既定にし、条件を外した時の最大は行末に「危険を許せば◯◯で＋◯万（余力◯%・保証金不足◯ヶ月）」と**併記**する（隠さない）。
  - ⚠️**⑦のメイン株価が未入力なら提案を一切出さない**（`noMargin`）。`powerUse` が全月 null → 最大0% → 「危険0ヶ月・保証金不足0ヶ月」＝**何を勧めても安全と判定される**。株価を入れてくださいと出すだけにする。
- **提案は2種類に分ける**（混ぜると誤読する）。
  - **struct（構造・⑥⑥⑥⑥/⑧⑧）**: モデルの外に代償が無い設定＝素直に勧める。合わせ技の対象。
  - **alloc（配分・⑤の積立額/目標残高）**: 生活口座と取引資金のどちらに置くか。**このシミュには「現金がある安心」の価値が1円も入っていない**ので、モデルは必ず「積立を減らせ」と言う。最適化ではなくトレードオフの値段なので、合わせ技から外して「参考｜取っておく現金の値段（提案ではありません）」の別枠に置く。
  - **④生活費は総当たりの対象にすらしない**。減らせば増えるのが自明で情報量ゼロ、かつ生活の設計は最適化する変数ではない。**③の1日あたりも対象外**＝決められる設定ではなく現実についての仮定なので、下の頑健性で扱う。
- **合わせ技は足し算にしない**。相互作用があるので**入れるたびに回し直す**貪欲法（安全条件を保ち、かつ総資産が増える提案だけ採る）。実測: 上限株数を単体で足すと余力95.1%＝危険1ヶ月に振れる。採らなかった提案には「※合わせ技には未採用」を出す。
- **頑健性を同じ枠に必ず出す（`breakEven`）**: 合わせ技の増加分が消える③の下振れ率を二分探索で求める。ユーザーの実前提だと**わずか2%**＝「構造をいじって得られる幅より、③が当たるかどうかのほうが桁違いに大きい」。⚠️「+73万増える」だけ見せると前提が外れる可能性が視界から消えるので、この行を外さないこと。
- **「入れても結果が変わっていない設定」**（`inert`）: ⑤の切替・⑥の上限・⑧の直後株数を外して回し、**期末総資産・期末取引資金・期末株数の3つとも一致**した時だけ名指しする。⚠️総資産だけで判定すると、⑤の切替のように「総額は同じで取引資金と生活口座の内訳だけ変わる」設定を「効いていない」と誤断言する。
- **適用ボタン**: 各行の「適用」・合わせ技の「まとめて適用」。⚠️評価に使った `_dtsSetPath` を適用でも通す＝「押したら提案と違う結果になった」を作らない。
- ⚠️**`useMemo` は `if (res.error) return` より前**に置くこと（フックを早期returnの後ろに置くと期間を空にした瞬間に落ちる）。依存は `cfg` そのものではなく `JSON.stringify(cfg)`＝`setCfg` は毎回新しい参照を返すので、参照で比べると1文字打つたびに全部回し直しになる。**閉じている間は計算しない**（実測62ms）。
- ⚠️`adv` は閉じている間 null。`_dtsAdviceBox` で null 早期returnすると**見出しごと消えて二度と開けない**ので、見出しは先に組んで中身だけ出し分ける（`shell()`）。
- **検証**: ユーザーの実入力（16ヶ月・投入70万・上限2500株）を再現して期末756.9万／617.2万／139.7万／2500株／686.9万／831.9万が**画面の表示値と完全一致**することを確認したうえで、384通りの制約つき総当たり・提案の分類・合わせ技の検算（提案どおりの値を実際に適用して回すと combo と一致）・端（1日0円／投入なし／積立2行／株価未入力／期間エラー）・実コンポーネントのマウント＋「まとめて適用」で 756.9万→830.2万 に変わること・開閉の往復まで確認。コンソールエラーなし。

### 2026-08-06G 🏷銘柄別の損益割合＝日替わりの内訳を表の中で開く（sw v393→v394）
- ユーザー指摘「表内の『日替わり』に▲ボタンを付けてクリックで内訳。わざわざ別枠にしないでも」。表の下にあった `_SNCollapse`（"📅 日替わりの内訳（3銘柄・タップで展開）"）を廃止し、**同じ表の「📅 日替わり」行に ▶/▼** を付けて、開くと内訳行がその行の直下に差し込まれる（app-06 `_stkShareSection`）。
- 状態は `rotShareOpen`/`setRotShareOpen`（`EntryLogView` の `sinceOnly` の隣）。既定は閉。
- `cellsOf(label,color,a,indent,tgl)` に第5引数 `tgl={open,n,onClick}` を追加。**▶だけだと表の中では的が小さい**ので、onClickは銘柄名まで含んだラベルcellの`<span>`に付けている（見た目は▶＋「📅 日替わり」＋薄い「3銘柄」）。内訳行は従来と同じ `cellsOf(indent=true)` ＝**親行と同じ列・同じ集計関数**なので、内訳の合計が親行と食い違いようがない。行の背景は `#FAFAF9`。
- ⚠️内訳行は `shown.map(rowOf)` では作れない（行の途中に差し込むため）。`shown.forEach` で組み立てて最後に合計行を push する形に変えた。合計行は常に最後。
- **検証**: 合成データ（固定3＋日替わり3銘柄×3日=36件）で `EntryLogView` を実マウント。▶→内訳3行が直下に挿入（インデント10px・背景#FAFAF9）→▼で消える、合計行は常に末尾、内訳の件数6+6+6=18＝親行と一致、到達1+6+5=12＝親行と一致。旧の別枠ブロックが本文から消えていることも確認。

### 2026-08-06F 日替わりタブの1段目を「📅 日替わり（N）」に（sw v392→v393）
- ユーザー指定「複数選定したときは上段を 日替わり（選んだ数）に」。2026-08-06E で入れた `×N` の小バッジを廃し、見出し文字列そのものに全角括弧で数を付ける（`app-03:1266`）。1銘柄のときは従来どおり数なし。実測: 幅・高さとも 2026-08-06E から変化なし（37px維持）。

### 2026-08-06E 日替わり銘柄を1日に複数指定できるように（sw v391→v392）
- ユーザー要望「日替わり銘柄の選定は複数できるようにしたい。合計算入なども考えて」。`data.dailyStock[日付]` が **1銘柄＝文字列／2銘柄以上＝配列** の2形を取る。
- **保存形を1形に統一しなかった理由**: 常に配列にすると、まだ旧JSを掴んでいる端末（SW更新前）が `m[date]` を文字列比較する経路（`_isDataOnly`）で**全候補がデータのみに落ちて合計から消える**。1銘柄の日を文字列のまま書けば旧版でも従来どおり動く＝**壊れるのは旧版が表現できない「複数指定した日」だけ**に閉じ込められる。書き込みの正規化は `_dsWrite`（0件=キー削除／1件=文字列／2件以上=配列）1箇所だけ。
- **helpers（app-04・`_epnRotGet`の直前）**: `_dailyStockList(data,date)`＝**必ずここを通して配列に正規化**（文字列/配列/空を吸収・重複と空文字を除去）。`_dailyStockHas(data,date,stock)`＝**算入判定はこれ**。`_dailyStockGet`＝先頭1つ（表示の既定値専用に降格）。`_dailyStockLabel(list,max)`＝「A・B」／3つ以上は「A・B 他N」。`_dailyStockToggle(save,date,stock)`＝●の追加/削除。`_dailyStockSet(save,date,stocks)`＝文字列でも配列でも受ける。
  - ⚠️**生の `data.dailyStock[date]` を文字列比較しない**。配列の日が必ず不一致になり、指定した銘柄が丸ごと合計から消える。旧コードの比較箇所は全部潰した（app-05 `_isDataOnly`/`_indDataOnlyCand`・app-04 `_pbIsRotOut`）。
  - `_dailyStockList` は `data.dailyStock` のオブジェクト参照でキャッシュする（`_dsListCache`・`_pbBandPoolCache`と同じ方式）。`_isDataOnly` は記録ごとに呼ばれるので毎回配列を作らない。**返り値は共有なので呼び出し側で破壊的変更をしない**（`_dailyStockToggle` は `slice()` してから触る）。
- **合計算入の追従（新規）**: 記録フォーム（app-05:7607）は保存時に `signal.includeInTotal` を**必ず明示保存**する。つまり**後から2銘柄目を指定しても、その銘柄の既存記録は合計に入ってこない**（解除しても残る）。複数指定だと「先に記録→あとで指定」が普通に起きるので、●の切替時に食い違う記録を数えて確認ダイアログで揃える。
  - `_dsNeedsSync(s,on)`／`_dsSyncCount(data,date,stock,on)`／`_dailyStockSyncTotals(save,date,stock,on)`（app-04・`_dailyStockToggle`直後）。
  - 触るのは **ON時=`includeInTotal===false` ／ OFF時=`includeInTotal===true`** だけ。⚠️**未設定(null)の旧記録には明示falseを書かない**＝`_isDataOnly` の自動判定が指定に追従するので、書くと逆に追従を殺す。スルー(`passThrough`)・手動オーバーライド(`totalOverride`)・データ算入OFFの記録も対象外。
  - 対象0件なら**ダイアログを出さずに黙って切替**（指定してから記録する通常の流れでは今までどおり）。切替自体は先に確定し、ダイアログは記録を揃えるかだけを聞く＝キャンセルの意味が「指定は変わったが記録はそのまま」で読める。
- **UI（app-04 `_rotPickerBar`）**: `designated` が `dayStocks.indexOf(s)>=0` になり、●は**チップごとの独立トグル**（従来は単一ラジオ相当）。右端の注記は「● SUMCO・古河電工＝本日の取引銘柄（合計算入）／2銘柄」。
- **タブ（app-03 StockTabs）**: `rotDayStock` は親が作った**ラベル文字列**を受ける（意味が「銘柄名」→「表示ラベル」に変わった）。`rotDayCount`（新規prop）が2以上なら1段目を **「📅 日替わり（N）」**＝選んだ数（2026-08-06F・ユーザー指定。当初は `×N` の小バッジだった）。1銘柄のときは数を出さず「📅 日替わり」のまま。実測幅=1銘柄103px／2銘柄143px／3・4銘柄167px・**高さは37pxのまま**で他タブと揃う（2段目のほうが長いので（N）を足しても幅は変わらない）。
- **改名の追従（app-04 `handleRenameStock`）**: `dailyStock` の値が配列でも要素ごとに付け替え＋重複解消（同じ日に旧名と新名が両方入っていた場合に1つへ畳む）。1件に減ったら文字列へ戻す。
- **検証**: ブラウザハーネス（vendor+app-01〜06,09を読ませて直接叩く）で **43件全pass**＝正規化8／保存形8／キャッシュ3／ラベル4／`_isDataOnly`・`_elInclTotalAmt` 9（旧形式の文字列・未指定日・明示フラグ優先を含む）／追従8／改名3。StockTabsは実マウントして4パターンの描画と実測幅を確認。

### 2026-08-05y 実現損益の下段を「100株換算の1日平均＋グレードバッジ」に（sw v362→v363）
- ユーザー要望「実現損益は、損益額の下を1日平均額（100株換算）にしてグレードバッジを付けて」＋確認3点（上段は据置で**バッジ2つ並べる**／株数未入力は**共通部を触らず**警告のみ／🏷銘柄別の実現損益列は**実額のまま**）。
- **`totOf`/`totExOf` を `real:` → `realPair:` 経路へ**。`_elTotAccum`（app-05 L4550）が **`t.real`＝100株換算合計／`t.realRaw`＝実額合計／`t.realHasShares`** を同時に埋める。
  換算は**記録ごとに行ってから積算**なので、株数が違う記録が混ざっても正しい（合計を株数で割る誤りを構造的に回避済み）。**新しい計算は1行も書いていない**。
  - ⚠ **`t.real` の意味が「実額」→「100株換算」に変わる**。実額が要る所は `t.realRaw`。
  - ⚠ `_elRealPnlPair` は `item.pnl` を `signal.realizedPnl` より優先する＝両方あって違う記録では実額が動く（取引テーブル側と揃う方向）。
- **`realCell` を2段構成に**: 上段＝実額＋**実額スケール(10倍)**のバッジ（従来と同じ）／下段＝100株換算÷営業日数＋**通常スケール**のバッジ。
  **1000株ちょうどなら2つのランクは一致し、ズレたら「株数を張ったから金額が出ただけ」と読める**のが狙い。`days<=1` はラベルを「1日平均」→「100株」にして冗長さを回避。
- **株数未入力**: `_elTotAccum` は換算できない記録の実額をそのまま100株換算側に足す（＝下段が過大）。共通部は触らない方針なので、`_noShareN`（`totOf` と同じ除外条件）で数えて「株数未入力N件を含む」を琥珀で小書き。**除外条件を変えるときは両方直すこと**（コメント済み）。
- **🏷銘柄別の損益割合**（`totOf` 共有）は `a.tot.real` → `a.tot.realRaw` に差し替えて**見た目不変**。
- 検証: 全8ファイル構文OK・console 0。`EntryLogView` を実マウントし4ケース—
  **①500株**（実額+30,000/3営業日）: 上段 `C +30,000円`／下段 `B 1日平均+2,000`＝**ランクがズレる**（100株換算6,000÷3=2,000）。
  **②1000株ちょうど**: 上段 `C`／下段 `C`＝**一致**。
  **③株数未入力1件混在**: 下段が `S 1日平均+4,000` と過大になり **「株数未入力1件を含む」** が出る＝警告が歪みと連動している。
  **④日別(days=1)**: ラベルが `100株+2,000`＝「1日平均」にならない。🏷銘柄別の実現損益は `+30,000円`＝実額のまま。

### 2026-08-05x 最大DDに1日平均を併記＋DD期間の空欄バグ修正（sw v361→v362）
- ユーザー要望「DDについては1日平均も下に表示して」。`_elStreakDDSectionV2` に **第3引数 `data`** を追加し、
  `_ddDays = _elBizDaysOf(v2, data)`（この母数のスパンの営業日数）で割った1日平均をカード小書きの2行目に出す。
  **割る数は全体損益の`_bizDaysIn`・KPI「1日あたり損益」と同じ**＝同じ画面で分母が食い違わない。色は`_EL_SUBNOTE_COL`。
- **ついでに直した①: DD期間が空になるバグ**。`_ddOf` の `peakDate` 初期値が `null` だったため、**初手が負けで累積が一度も0を超えない**と
  peak=0(初期値)のままpeakDateがnull → **金額は出るのに from〜to だけ空**。読み取り文が「−8,400円**（）**」と空カッコになり、
  カード小書きも「実現損益の記録待ち」＝記録があるのに無いように見えていた。累積0のピークは「最初の記録の時点」なので
  `peakDate = seq[0].date` を初期値にした。ユーザーの画面（最大DD(実現) −8,400円 なのに小書きが「実現損益の記録待ち」）が実例。
- **ついでに直した②: DD=0のときの文言**。`from`がnullなだけで「実現損益の記録待ち」と出ていた。`realSeq`が空のときだけその文言にし、
  記録はあるがDD=0なら「ドローダウンなし」に。読み取り文もカッコが空なら丸ごと出さないようにした。
- 検証: 全8ファイル構文OK・console 0。`_elStreakDDSectionV2`を単体で実描画し3ケース—
  **①初手負け(-5000,-3400,+2000,+1500)**: 「−8,400円 / **07-06〜07-07** / **1日平均−420円**」＝-8400÷20営業日(7/6〜7/31)で一致、読み取り文の空カッコも解消。
  **②全勝**: 「0円 / **ドローダウンなし**」。**③実現損益なし**: 「— / 実現損益の記録待ち」＝この文言が正しい場合だけ出る。

### 2026-08-05w グレード凡例の直下に「※グレードはすべて1日換算」（sw v360→v361）
- ユーザー要望「右上のグレード表示のすぐ下に、『※グレードはすべて1日換算』と赤字で注記」＋質問「実現損益のグレードも1日あたり換算だっけ？」→ **答え: はい**。
- **根拠**: `_yenN`（app-06 L6037）の `var _gv = (days && days > 0) ? Math.round(v / days) : v;` は `isReal` の外側にあり、
  `isReal` は **しきい値表を `_profitGradeFromPnlReal`(10倍スケール)へ切り替えるだけ**。日数で割る処理は最終損益と共通。
  `realCell` も `_yenN(v, cnt, days, true)` と days を渡している。（）内の参考値も app-05 `_elHold2RefSuffix` で同じ規約。
  **＝この表のグレードバッジは全列とも「合計÷営業日数」判定**。実測: 実現+30,000円は1日判定なら`S`だが27日で割ると+1,111＝`C`（割っている証拠）。
- 実装: `_ovGradeLegend` を **column ラッパ**（`flexDirection:"column"` / `alignItems:"flex-end"`）で包み、凡例の下に赤注記を置いた。
  右端寄せ `marginLeft:"auto"` は凡例本体の opts からラッパへ移動（凡例と注記が同じ右端で揃う）。色 `#C0392B`・9px・700・nowrap。
  `title` にホバー説明（「表示額は合計なので合計額をグレード表に当てても一致しない」）。
- 検証: 全8ファイル構文OK・console 0。実マウントで注記の色 `rgb(192,57,43)`・凡例の**直下**・**右端差0px**（凡例454px / 注記112px が同じ right）を確認。

### 2026-08-05v 明細行の小バッジだけ「指値同値」に戻した（sw v359→v360）
- ユーザー判断「小バッジは従来通りでいいや」。2026-08-05uで一緒に改名した `_elFillRiskNode`（app-05）の表示文字だけ旧称へ復帰。
- **住み分けが確定**: 列見出し・`🎯`セクション見出し・KPI副文言・説明文の4系統＝**同値除外損益**／1記録に付く小バッジ＝**指値同値**（損益そのものではなく印なので短い旧称のまま）。定義箇所のコメントにこの対応を明記。
- 検証: `app-05.js`構文OK・`_elFillRiskNode`健在・実マウントで列見出しは `…｜最終損益｜**同値除外損益**｜実現損益` のまま・console 0。

### 2026-08-05u 補助行の文字色を濃く（1日平均が薄い）／「指値同値」→「同値除外損益」（sw v358→v359）
- **① 1日平均が薄い**（ユーザー指摘「アプリ全体の話として、1日平均に関する文字が薄いのが気になる」）。
  - 旧 `#94A3B8`（slate-400）は白背景でコントラスト比 **約2.9:1**。9pxの小さい字には足りていなかった。
  - **`_EL_SUBNOTE_COL = "#475569"`（slate-600・約7.4:1）を app-05 の `_GRADE_STYLE` の直前に新設＝単一源**。薄く戻すなら `#64748B`（slate-500・約4.8:1）へ。**ここ1か所で全箇所が変わる**。
  - 置換したのは**8か所**: app-06 `avgDayLine`／`avgCntLine`／`reachAvg2`／`_avgCntLine2`／期間集計表の到達・最終損益・実現損益の3つ、app-04 `_wkStack` のラベル列。
  - **app-04 の `_wkStack` ラベル列は「1日/平均」と「100株」の共用セル**。1日平均だけ濃くすると同じ列に濃淡が混ざるので両方まとめて濃くした。
  - app-04 は app-05 より**先に**読まれるが、`_wkStack` が走るのは描画時＝定数は既に定義済み。同ファイルは `_GRADE_STYLE`/`_elHoldGradeBadge` でも既に app-05 に依存しているので新しい依存ではない。
  - **対象外**: 到達列の「%」（1日平均ではない）・KPIカードのラベル(`#9A9186`＝全カード共通のタイトル色)。
- **② 「指値同値」→「同値除外損益」**（ユーザー指示）。**画面に出る文字だけ**を6か所置換:
  app-05 明細行バッジ、app-06 の α理想値の説明文・シミュの注記・全体損益（期間別）の列見出し・KPI「件数」カードの副文言・`🎯 同値除外損益（OS値＝α値）` セクション見出し。
  - **内部識別子は据え置き**（`_elFillRisk` / `_elFillRiskRec` / `_elFillRiskNode` / `_elFillRiskCountRecs` / `fillEqZero` / `_friskN` / `riskOpen`）＝リネームの巻き添えで挙動が変わる箇所を作らない。コード内の旧称コメント（app-05:5件・app-06:35件）は履歴として残置。定義箇所（app-05 `===== 同値除外損益 =====`）に対応表のコメントを追加。
- 検証: 全8ファイル構文OK・console 0。実マウントで列見出しが `週｜日数｜件数｜到達｜利確｜同値｜損切り/損失｜最終損益｜**同値除外損益**｜実現損益`、描画物から旧称「指値同値」が消えたこと、1日平均spanの実効色が `rgb(71,85,105)`＝#475569 になったこと、`🎯 同値除外損益` 見出しの表示を確認。

### 2026-08-05t 分析母数トグル「全期間／6/29以降のみ」を新設（sw v357→v358）
- ユーザー要望「シグナル分析についても6月29日以降のみで見れる機能もつけたい」＋設計確認3点（範囲＝分析タブだけ／既定＝OFF＝全期間／推奨αも追従）＋「シミュもそろえる」。
- **配線は実質1か所**: `_v2recsAllData`（app-06 L5948付近＝分析の根）に `_sinceCut` を挟むだけで、
  📡シグナル総合の全サブタブ・銘柄別の集計/α値/損切り/未達/深掘り/株価帯別・**シグナルピルの件数**・`_missCnt`・
  銘柄タブのシミュ（`_selSigRecs`経由）・**推奨α**まで一括で追随する。
- 追加物: state `sinceOnly`（既定`false`）＋ヘルパー `_sinceCut(rs)`＋トグルUI＋ON時の注記。
  - **`_elSinceRecs` は使えない**（定義がL6128付近＝`_v2recsAllData`より後ろの `var` 代入＝実行時undefined）。
    トップレベル関数宣言で巻き上げ済みの **`_elIsOldRule`** を`_sinceCut`内で直接使って定義順の問題を回避。境界の正本は`_EL_RULE_SINCE`のまま。
- **シミュ2種の扱い**: 銘柄タブのシミュは`_selSigRecs`経由で自動追随。**🧮全銘柄一括シミュだけは`_v2recsAll`（計算算入系）由来で根を通らない**ので明示的に`_sinceCut`。
  どちらも `baseRecs`（銘柄ごとの推奨α算出元＝`allRecs`直参照）も絞る＝「母数は6/29以降なのに推奨αは全期間」というちぐはぐを防ぐ。
- **トグルの表示条件は `_isSigTotal || !_isAllStock || view === "sim"`**。💰損益タブでは`_v2recsAllData`を使わない＝押しても何も変わらないので出さない。ただし全銘柄一括シミュは💰損益タブにあって絞る対象なのでシミュ時だけ出す。
- **対象外（意図的）**: 全体損益（期間別）・KPI早見・累積損益・銘柄ピルの件数・一覧・カレンダー。特に全体損益は旧ルール行を薄く残して比較できる仕様なので、根ごと落とすと競合する。ON時は注記でこの食い違いを明示。
- 検証: 全8ファイル構文OK・console 0。合成データ（旧ルール4件／新ルール3件）で実マウントし—
  **銘柄タブ**: OFF=底抜け(5)/反発(2) → ON=底抜け(2)/反発(1) → **OFFに戻すと(5)/(2)へ完全復元**（＝既定OFFなら従来と1件も変わらない）。銘柄ピルは(7)のまま＝設計どおり。
  **🧮全銘柄一括シミュ**: 母数 OFF=7件 → ON=3件 → 戻して7件。
  **トグル表示**: 💰損益(集計)=出ない／銘柄タブ=出る／📡シグナル総合=出る／💰損益+シミュ=出る。

### 2026-08-05s 銘柄別・グレード別の母数も6/29境界へ統一＝境界を1本に（sw v356→v357）
- ユーザー指示「揃えて」。**🏷銘柄別の損益割合**と**🎯グレード別の件数（月別）**だけが独自の月単位境界 `_EL_SINCE = "2026-07"` を持っていて、**6/29〜6/30の記録が丸ごと落ちていた**（ユーザー実データで実証: 全体損益の合計100件に対しこの2つは92件＝差の8件が6/29〜）。
- `_EL_SINCE` を廃止し、`_elSinceRecs` を **`!_elIsOldRule(r.date)`（＝`_EL_RULE_SINCE`＝2026-06-29・日単位）** に差し替え。これで**アプリ内の集計境界は`_EL_RULE_SINCE`の1本だけ**になった（旧 `_EL_SINCE` の参照は0）。
- ラベルも定数から自動生成に: `_EL_SINCE_LBL` は「2026年6月29日以降」＝バッジが「📅 2026年6月29日以降のみ」になる。
- **部分月の明示**: グレード別（月別）は境界をまたぐ月だけ行ラベルを **「2026/06（6/29〜）」** にした（`_elSinceYmLbl`）。ただの「2026/06」だと6月まるごとに見えてしまうため。全体損益（期間別）の月別分割と同じ書式。
- 見出しの説明文から「上の『全体損益（期間別）』は全期間なので**合計行は一致しません**」を削除＝**母数が同じ期間になったので嘘になった**。
- 検証: 合成データ（5/12・6/26＝旧／6/29・6/30・7/15・8/3＝新）で実マウント。**銘柄別=4件・グレード別の合計=4件・全体損益の合計=4件で三者一致**、グレード別の行は「2026/08 / 2026/07 / 2026/06（6/29〜）」＝旧ルール側（5/12・6/26）は入らず、部分月ラベルも出た。②日単位表も同じ並び。console 0。

### 2026-08-05r ×宣言の判定を次足期待度の正本へ統一＝E判定の食い違いを修正（sw v355→v356）
- **症状**: フォームが「E：×（∵次足期待度×）＝見送り」と表示している記録が、集計側では**E成立として到達に算入**されていた。ユーザーが「金額不明」の記録を調べていて発覚。
- **原因**: `_epResolve`(app-05 L3527)の×宣言判定だけが **レガシーの `os1Exp`/`os2Exp`（=`legs[j].exp`）** を見ていた。
  - `os1Exp`/`os2Exp` はフォーム保存時に **`_useOs2`/`_useOs3`＝保存時点のEP位置** でゲートされる（app-05 L7636/7641）。保存時EPがOS1/OS2だと手前足の×は `nextExpN` にしか残らない。
  - その後αが変わってEPが後ろへ動くと、EPより手前になった×を `_epResolve` だけが見落とす。**フォームのEバッジ(L7021)は `fNxs`＝次足期待度を見ている**ので、両者が食い違った。
  - 他の消費者（手じまい判定・TotParts系）は全て `_epNextExpAt` 経由に移行済みで、**`_epResolve` だけが2026-07-06の統一から取り残されていた**。
- **修正**: `legs[j].exp === "×"` → `_epNextExpAt(s, j) === "×"`。`_epNextExpAt` は ①`nextExp(j+1)` ②レガシー導出（待ち足は`legs[j].exp`）の順で読むので、**`nextExpN`を持たない旧記録は従来と完全に同値＝後方互換**。
- **影響**: E成立母数（到達）が動く＝利確率・損切り率・損益の集計が変わり得る。取り残されていた記録が正しく「×見送り＝ノートレード」へ移る方向。
- 検証: `app-05.js`構文OK。4パターンで判定を確認—
  「nextExp2=×・os2Exp未保存」＝**修正前judge:ok→修正後judge:x（到達から除外）**／「旧記録(nextExpN無し・os2Exp=×)」＝judge:x のまま／「×無し」＝judge:ok のまま／全パターンで `_epAsTraded`（×を無視した参考損益の経路）は judge:ok を維持＝壊れていない。`EntryLogView`実マウントも描画OK・console 0。

### 2026-08-05q 「旧ルール」バッジを撤去（sw v354→v355）
- ユーザー指示「旧ルールという表記は不要」。2026-08-05oで付けた行頭バッジ（`_old ? …「旧ルール」`）を削除。
- **薄さ（opacity .42）と合計除外はそのまま**＝挙動は不変。理由の説明は見出しの説明文と合計行の「※6/29〜のみ」（title付き）に残るので、情報の行き先は確保されている。
- 検証: 実マウントで行の薄さ0.42・合計「※6/29〜のみ 13日 4件」が不変、描画物から「旧ルール」の文字列が消えたことを確認（console 0）。

### 2026-08-05p 累積損益・連勝連敗DDの母数も6/29境界へ統一（sw v353→v354）
- ユーザー指示「揃えて」＝2026-08-05oで残していた既知の非一致（期間別表の合計は6/29境界・累積損益と連勝連敗DDは4月のみ除外）を解消。
- **境界をトップレベルの単一源へ**: `_EL_RULE_SINCE = "2026-06-29"` と `_elIsOldRule(ds)` を app-06 の `_elIsEmaRefPeriod` の隣に新設。
  `_ovPnlTbl` のローカル `_RULE_SINCE`/`_isOldRec` はこれを指すだけにした＝**境界を動かすなら1か所**。
- `_v2recsNonRef`（4月のみ除外）→ **`_v2recsNewRule`（`!_elIsOldRule(r.date)`）にリネームして中身も差し替え**。名前が「NonRef＝参考期間以外」のままだと意味とズレるため改名（参照5か所とも更新済み・旧名の残りは0）。
  - これで `_v2recsNewRule` ＝ `_ovPnlTbl` の `rsInc`（合計行の母数）と**定義上ぴったり一致**する。
- 見出しを戻した/直した: 📈累積損益は「**上の期間別表の合計行と同一基準**（6/29より前＝旧ルール期間は除外）」＝2026-08-05oで外した記述が再び正しくなった。📉連勝連敗も「4月＝参考期間は除外」→「6/29より前＝旧ルール期間は除外」。
- 検証: `app-06.js`構文OK・旧名`_v2recsNonRef`の残存0。合成データで実マウントし、**合計行「※6/29〜のみ 13日 4件」に対し累積損益の起算日候補が 2026-06-29 / 06-30 / 07-15 / 08-03 の4件**＝母数一致を確認（5月・6月前半が消えている）。連勝連敗DDも描画OK・console 0。

### 2026-08-05o 旧ルール期間（〜6/28）を薄く＋合計から除外／期間集計の小書きも撤去（sw v352→v353）
- ユーザー指示「揃えて」＋「4月～6月は薄くして、合計行にも算入しないで。日別・週別についても同様。※以上の件について、6/29～は除く」。
- **① 揃えた**: 📆期間集計（app-06 `_thPSub`）の小書きも撤去＝2026-08-05nの全体損益（期間別）と同じ「見出しだけ」に統一。`_thPSub`は定義ごと削除。
- **② 旧ルール期間の扱い（`_ovPnlTbl`のみ）**: 境界 `_RULE_SINCE = "2026-06-29"` を新設。**これより前の記録は行を薄く（opacity .42）＋「旧ルール」バッジ＋合計・平均から除外**。
  - **除外判定の正本は記録の日付（`_isOldRec`）**。`_RULE_SINCE`が**月曜**なので日別・週別は境界がそのまま行の切れ目になる（週キーは月曜日付）。
  - **月別だけ2026年6月が境界をまたぐ**ので、キーに `#1`(〜6/28) / `#2`(6/29〜) を付けて**1か月を2行に割る**（ユーザー選択）。`#1<#2` にしてあるので降順ソート後に「6/29〜」が上・「〜6/28」が下＝新しい方が上、が崩れない。
  - `_bizDaysIn` は割った側の営業日だけ数える＝**20日＋2日=22日**で元の6月と一致。`labelOf`は「2026/06（〜6/28）」「2026/06（6/29〜）」を生成（境界の定数から自動生成＝日付を変えれば追随）。
  - **分割キーは`_ovPnlTbl`専用**。共用の `_granKeyOf` / `_granLabelOf` は触っていない（指値同値など他の表に波及させないため）。
  - 旧 `_isRefKey`（4月＝`_elIsEmaRefPeriod`）を置換。**新境界は旧境界を内包する**ので4月・5月も従来どおり除外される。
- **注意（既知の非一致）**: 📈累積損益・📉連勝連敗DDの母数 `_v2recsNonRef` は**従来どおり4月のみ除外**＝期間別表の合計と母数が違う。指示の対象が期間別表だけだったのでデータは触らず、見出しの「**合計行と同一基準**」という記述だけ外した（そのままだと嘘になるため）。揃えるなら `_v2recsNonRef` を `_RULE_SINCE` 基準にする。
- **前提**: 2026年4月は `_anaRecs`(app-06 L5930) で**記録帳全体から既に除外済み**＝そもそも4月の行は出ない。今回の「薄く」が実際に効くのは5月〜6/28。
- 検証: `app-06.js`構文OK。`EntryLogView`を合成データ（5/12・5/13・6/10・6/26・6/29・6/30・7/15・8/3）で実マウントし、
  **週別**＝6/29〜7/3は通常・6/22〜6/26と6/8〜6/12と5/11〜5/15はopacity 0.42＋「旧ルール」、合計「※6/29〜のみ 13日 4件」。
  **月別**＝2026/06が「（6/29〜）2日2件・通常」と「（〜6/28）20日2件・薄い」の2行に分離、合計「28日 4件」＝**週別と件数が一致**。
  ドリルダウンも確認（「（6/29〜）」→6/29〜7/3のみ／「（〜6/28）」→6/22・6/8の薄い週）。console 0。

### 2026-08-05n 全体損益（期間別）のヘッダ小書きを全撤去（sw v351→v352）
- ユーザー指示「到達や利確などの直下の注記はすべて不要」（対象は💰全体損益（期間別）＝`_ovPnlTbl`の`_headTr`）。
- **`_othSub`（ヘッダ小書きのspan生成）と、その6か所の呼び出しを削除**＝到達／利確／同値／損切り・損失／最終損益／指値同値は見出しの1行だけになった。
  - 消えた文言: 「EPに乗った＝E成立」「利益で手じまい」「±0で手じまい」「上=ライン起因／下=その他」「○途切れで手じまい ()=△」「上=件数／下=除外後」。
  - **説明は各列の`title`（ホバー）に残っているので情報は失われない**。ただし「損切り/損失」だけは上下段の対応が小書きにしか無かったので、`title`側に「（上段）」「（下段）」を書き足した。
- **同じ小書きは📆期間集計（`_thPSub`・app-06 L7590付近）にも残っている**＝今回の指示は添付画像の全体損益（期間別）が対象なので手を付けていない。揃えたくなったらそちらも同じ手順で消せる。
- 2026-07-30bの「小書きが列幅を押し広げる」問題は、これで元から断たれた（小書きが無い＝`maxWidth:74`の折り返し調整も不要）。
- 検証: `app-06.js`をブラウザで`new Function(src)`＝構文OK（720,943バイト）、SW/キャッシュを消して実マウントしconsoleエラー0。残る`_othSub`はコメント2件のみ＝コード参照なし。

### 2026-08-05m 凡例のラベル短縮と列の縦ぞろえ（sw v350→v351）
- ユーザー指示「実現損益の（10倍）という表記は不要」「最終・指値同値についても『最終損益』で足りる」「きれいに縦ぞろえして。今ずれてるでしょ」。
- ラベルを **「最終損益」「実現損益」** に短縮（指値同値列は最終損益と同じスケールなので上段に含まれる）。
- **`_gradeLegendNode` → `_gradeLegendGrid(rows, opts)` に作り直した**。旧実装は1段＝1つのflexで、段ごとに独立して並べていたため、**桁数の違い（`2501~` と `25001~`）でA以降のバッジが右へずれていく**。「ラベル＋9段」を**1つのgrid**（`gridTemplateColumns: "auto repeat(9, auto)"`）に入れると、各段が同じ列に入り列幅は広い方（実現損益）に自動で合う。
- **注意**: `display:inline-grid` を指定しても、`_granSeg`の`display:flex`の子になるとblockify されて computed は `grid` になる（挙動は同じ）。DOM検査するときに `inline-grid` で探すと見つからない。
- 検証: 全8ファイル構文OK。`EntryLogView`を実描画し、**上段/下段の全10列のleftが完全一致**（0 / 46 / 98 / 150 / 201.9 / 233.9 / 260.9 / 296 / 351.1 / 406.2px）、バッジ位置も一致。凡例454×28px。

### 2026-08-05l 全体損益（期間別）の右上にグレード凡例（sw v349→v350）
- ユーザー要望「ここにもグレードバッジの基準が表示されるようにして。右上らへんが空いてるでしょ」。
- **新設: `_gradeLegendNode(real, opts)`（app-05・グローバル）**。既存の凡例は app-02 の `_renderGradeLegend2Row`（ローカル・他ファイルから使えない）＋しきい値のベタ書きだったので、**`_GRADE_DESC` / `_GRADE_DESC_REAL` から生成する**方式にした＝**境界を変えてもこの凡例は自動追随する**（ベタ書き6か所への追随は従来どおり必要）。
  - `opts.lowerOnly`＝「2001~2500円」「2501円~」どちらの書式でも下限だけ残して幅を詰める（`円`は落とす）。狭い場所向け。レンジ全文は`title`に入るのでホバーで読める。
  - `opts.label`＝行頭のラベル、`opts.style`＝コンテナへの追加スタイル。
- **`_granSeg(cur, setFn, keyPfx, trailing)` に第4引数を追加**。未指定なら従来どおりなので他への影響なし（実際の呼び出しは全体損益の1か所だけ。「指値同値と共用」というコメントは2026-07-20cの統合で実態と合わなくなっていた）。右端寄せは`marginLeft:auto`。
- **この表は列でスケールが違う**（最終損益・指値同値＝損益スケール／実現損益＝10倍）ため、**2段で併記**する。片方だけ出すと実現損益列の読み違いを招く。
- 検証: 全8ファイル構文OK。`EntryLogView`を実描画し、セグメントが0..166px・凡例が560..1038pxで右端に寄り、行高34px（2段）で折り返し無しを確認。

### 2026-08-05k 利益側A/B/Cを1段ずつ薄く（sw v348→v349）
- ユーザー指示「ABCももう少しづつ薄くできる？Aが少し濃すぎるかも」。明るさ **A=39→50／B=67→74／C=86→89**（`#F8A5A5`／`#FFD5D5`／`#FFEFEF`。枠も追随）。
- **これが薄くできる限界**。もう一段薄い案（A=58/B=78/C=91）も試したが、**Cが札の地色`#f8f7f4`との色差4.6まで落ちて実質見えなくなる**（今回の案でも5.8）。C側の余白が無いので、A/Bだけ薄くするとA/BのΔEが14まで縮む。3段まとめて等間隔に薄くするのが最善だった。
- 結果: 隣接ΔE **S/A=53.5・A/B=21.8・B/C=12.1・C/D=8.9**（最小8.9）。**文字コントラストはむしろ改善**（A 5.1→6.3・B 5.1→5.5・C 5.0→5.1）＝背景が明るくなり暗い文字との差が開いたため。
- **限界の目安として残す**: 淡い側は「隣接ΔE」だけでなく**札の地色との色差**も見ること。バッジ同士が区別できても、地に埋もれたら意味がない。

### 2026-08-05j Sの金色を薄く調整（sw v347→v348）
- ユーザー指示「Sはもう少し薄く」。`#F5C518`→**`#FADD78`**（明るさ59→73／文字`#5A3F00`・枠`#D2A421`）。
- 薄くしすぎると2026-08-05i以前の`#FBEBB5`（明るさ83）に戻り「金色に見えない・C/Dと近づく」ので、**明るさ73で止めた**。この時点でC/Dとの背景ΔEは50以上あり混同しない。
- 他8段は変更なし。**隣接ΔEの最小9.4・文字コントラスト比の最小4.6は維持**（Sのコントラストは7.3）。

### 2026-08-05i グレードバッジの配色を総入れ替え（sw v346→v347）
- ユーザー指摘「もっときれいな金色がいいな」「AとBの色の違いが分かりづらい」「ほかにもわかりづらいところはない？」。
- **旧配色を実測したら、指摘以外にも潰れている組み合わせがあった**（ΔE=CIE76。**2.3未満は人間には判別不能**）:

  | 組 | 旧背景ΔE | 判定 |
  |---|---|---|
  | A / B | **2.8** | ほぼ同色（ユーザー指摘どおり） |
  | E / F | **2.9** | 同じ問題が損失側にもあった |
  | B / C | **3.9** | かなり近い |
  | D / Z | **2.1** | 「±0」と「取引なし」が同じ見た目 |

  文字コントラスト比も C=3.9・E=3.8 で **WCAG AA(4.5)未達**だった。
- **原因**: 利益側3段・損失側2段がどれも同じくらいの淡さで、背景の明るさが単調に並んでいなかった。個々の色はきれいでも隣同士が潰れる。
- **対処**: `C→B→A`・`E→F→G-→G+` が段階的に濃くなる並びへ作り直し。Sは彩度の高い金(`#F5C518`)にして色相ごと別格に。D(±0)は少し濃い灰にしてZ(取引なし)から離した。
- **実測（新）**: 隣接背景ΔEの最小 **2.8→9.4**／文字コントラスト比の最小 **3.8→4.6**（全段AA達成）／D vs Z **2.1→7.6**。背景の明るさは S=59・A=39・B=67・C=86・D=74・E=87・F=71・G-=52・G+=35 で、利益側も損失側も単調に濃くなる。
- **⚠️ 色を変えるときは必ず「隣接ΔE」と「文字コントラスト比」の両方を測ること。** 淡い色を並べると個々はきれいでも隣が潰れる（旧配色がまさにこれ）。`_GRADE_STYLE`（app-05）の1か所を直せば全画面に効く。

### 2026-08-05h 最上位を A+→S（金色）・A-→A に改名（sw v345→v346）
- ユーザー指示。**しきい値は2026-08-05gのまま**で、呼び名と色だけ変えた（S=2501円〜/25001円〜、A=2001〜2500/20001〜25000）。
- **Sは金色**: `bg:#FBEBB5 / color:#6B4E00 / border:#C9971B`。他は赤系（利益）・緑系（損失）なので、最上位だけ色相を変えて別格にする狙い。
- **`A-`は`_GRADE_STYLE`から削除した**。下の方にあった legacy な`A`キーと**配色が完全に一致**していたため、キーを消して`A`に寄せるだけで済んだ（新規追加は`S`のみ）。
- **9段の並びは S / A / B / C / D / E / F / G- / G+**。±が付くのはG-/G+だけになり上下非対称だが、Sを別格として際立たせる意図なのでこれで正しい。
- **グレード文字列は永続化されていない**（毎回 pnl から計算）ので、**データ移行は不要**。改名で触るのは表示側だけ。
- 変更箇所（2026-08-05gの「6か所ベタ書き」に**並び順の配列2つ**が加わる）: 判定2関数と`_GRADE_STYLE`/`_GRADE_DESC`/`_GRADE_DESC_REAL`（app-05）・凡例2つ（app-02）・`_trLegendPairs`と`var grades`（app-04:5909/6850）・グレード基準表2行（app-04:6866/6867）・`_EL_GRADES`（app-06:6230）・グレード別件数の説明文（app-06:7320）。
- 検証: 全8ファイル構文OK。境界16点で2500→A／2501→S／25000→A／25001→Sを確認、**実現が通常のちょうど10倍**もズレ0。9段すべてに固有スタイルがある（Zフォールバックに落ちていない）ことと、旧キー`A+`/`A-`が消えたことを確認。DayViewを実描画し、Sバッジが金色（`rgb(251,235,181)`）で出ることを確認。

### 2026-08-05g グレード境界を1円ずらす＋実現損益スケールの食い違いを解消（sw v344→v345）
- **(1) 境界を1円ずらした**（ユーザー指示「A+は2501または25001円〜にして、それに合わせて全部ずらす」）。キリのいい額（2500/2000/1000とその負数）が**下のグレードに入る**形へ統一し、0を挟んでプラス側とマイナス側が対称になるようにした（A+が2501〜ならG+は-2501〜）。

  | | 通常スケール | 実現スケール(10倍) |
  |---|---|---|
  | A+ | 2501円〜 | 25001円〜 |
  | A- | 2001〜2500 | 20001〜25000 |
  | B | 1001〜2000 | 10001〜20000 |
  | C | 1〜1000 | 1〜10000 |
  | D | 0 | 0 |
  | E | -1〜-1000 | -1〜-10000 |
  | F | -1001〜-2000 | -10001〜-20000 |
  | G- | -2001〜-2500 | -20001〜-25000 |
  | G+ | -2501円〜 | -25001円〜 |

- **判定本体は app-05 の`_profitGradeFromPnl`/`_profitGradeFromPnlReal`の2つだけ**だが、**しきい値の文字列が別に6か所ベタ書き**されているので同時に直した: `_GRADE_DESC`/`_GRADE_DESC_REAL`（app-05）・凡例2つ（app-02:4499実現/4547通常）・`_trLegendPairs`（app-04:5909）・グレード基準表の2行（app-04:6866実現/6867通常）・グレード別件数の説明文（app-06:7316）。**しきい値を動かすときはこの6か所も必ず追随させること**（コード側だけ直すと凡例と食い違う）。
- **(2) 実現損益スケールの食い違いを解消**。同じ -6,000円 が今週の損益データでは`E`（実額スケール）なのに全体損益（期間別）では`G+`（通常スケール）になっていた。原因は app-06 の`_yenN`が最終損益と実現損益で共用されていて、通常スケール固定だったこと。**`_yenN(v, cnt, days, isReal)`** に引数を足し、実現損益の呼び出し5か所（`realCell`／`_td(t.real…)`／KPIカード2つ／📆期間集計）に`true`を渡す。最終損益側（`_yenNR`経由）は通常スケールのまま。記録1件ごとの実現損益（app-06:3691/6548）は元から実額スケールだったので、集計側がそちらに揃った形。
- **目標額2500は据置＝ユーザー確定事項（2026-08-05）**: `_elIdealAlphaV2`の目標額（app-05・既定2500）と`_EL_DAY_TARGET_YEN`（app-06・2500）は**グレード境界ではなく目標利益の定数**。境界を2501にずらした際に「揃えますか」と確認し、**「目標は2500のままでいい」と明示的に回答をもらっている**。
  - つまり「目標達成(2500円)＝A+」ではなくなり、ちょうど2500円だと**目標は達成だがバッジはA-**になる。これは**不整合ではなく仕様**。
  - 動かすと推奨αの値と過去の達成率が変わるため、**気を利かせて2501に揃えないこと**。変更が要るなら必ずユーザーに確認する。
- 検証: 全8ファイル構文OK。境界24点を総当たり（2500→A-／2501→A+／2000→B／2001→A-／1000→C／1001→B／0→D／-1000→E／-1001→F／-2000→F／-2001→G-／-2500→G-／-2501→G+）。**実現スケールが通常のちょうど10倍であることをズレ0で確認**。件数0→Zも維持。`EntryLogView`を実描画し、実現損益-6,000円が`E`になったことを確認。

### 2026-08-05f 日別の行から「1日平均」を消した（sw v343→v344）
- ユーザー指摘「日別での1日平均額の表示は不要では？」。日別は各行＝1日なので**1日平均＝その行の額**で、同じ数字が2つ縦に並んでいた。
- **粒度(`g==="day"`)ではなく日数(`days<=1`)で判定**したのが要点。これで3つが同時に成立する: ①日別の各行は消える ②休場続きで1営業日しかない週/月の行も消える ③**合計行は日別表示中でも残る**（`_ovTotDays`＝全期間の営業日数なので平均が意味を持つ）。粒度で切ると③まで消えてしまう。
- 対象2か所（どちらも日別/週別/月別トグルを持つ表）:
  - app-06 `_ovPnlTbl`（**💰全体損益（期間別）**）の`avgDayLine`＝最終損益列・指値同値の除外後列・実現損益列に効く。
  - app-06 **📆期間集計**の表（7613/7614行）＝`(dn && …)`→`(dn > 1 && …)`。同じ表の件数側(`_avgCntLine2`)と到達側は2026-07-19/07-24から既に日別で非表示にしており、金額側だけ取り残されていた。
- 既存の`avgCntLine`（件数の「（1日平均〇件）」）は`(gg||g)==="day"`のままにした＝挙動を変えないため。**金額側だけ日数判定**という不揃いは残るが、件数側は合計行でも非表示という既存仕様なので触っていない。
- 検証: 全8ファイル構文OK。`EntryLogView`を合成データ（`scheme:3`でv2判定を通す＋`_elHoldFinalParts`差し替え）で実描画し3モードを確認。**日別**＝各行に1日平均なし・合計行(4日)は`1日平均+2,850`あり。**週別**＝`3日 … 1日平均+3,367`あり。**月別**＝`3日 … 1日平均+3,367`あり。

### 2026-08-05e （）も含めて縦ぞろえ＝括弧を独立した列に（sw v342→v343）
- ユーザー要望「（）内の金額などもきれいに縦ぞろえがいいな。（）自体の位置なども」。
- **原因**: （）は`_elHold2RefSuffix`が作る1つのノードで、それを額セルの**後ろに直付け**していた。額の桁数が違うと（の開始位置がずれる（例: `+10,100円 （…` と `+3,367円 （…`）。
- **対処**: 括弧・参考バッジ・参考額・閉じ括弧を**それぞれ独立したgrid列**にした。列 = `ラベル / バッジ / 額 / （ / 参考バッジ / 参考額 / ）`。**額と参考額は`justifySelf:"end"`で右寄せ**＝桁数が違っても右端が揃う。参考額を持つ行が1つも無い場合は3列に落として余分な余白を作らない。
- **対象2か所**: app-04 `_wkStack`（最終損益・実現損益）と **app-05 `_elDetailPnlStackNode`（詳細損益のEP/H1/最終の3行）**。後者は今週の損益データ・本日の損益データ・単一銘柄パネルの**4呼び出し全部**に効く。
- `_wkStack`のrowは`ref`(ノード)を捨てて**`refAmount`(素の数値)**を持つ形に変更。`_wkRefNode`は不要になったので削除。`_elHold2RefSuffix`は他所（取引テーブル等）でまだ使うので残置。
- **H１行の上下罫線が途切れないよう`columnGap:0`**にし、余白はセル内のpaddingで作った（gapだと罫線に隙間が空く）。
- 検証: 全8ファイルを`new Function()`で構文OK。DayViewを実描画し取引タブまで到達。**最終損益**＝バッジ左548・額右端618・（左618・参考バッジ左631・参考額右端688・）左688が2行とも一致。**詳細損益**＝EP/H1/最終の3行とも額右端110・（左110・参考額右端179・）左179が一致（参考なしのEP行も列を崩さない）。

### 2026-08-05d 【緊急修正】app-04.jsの構文エラーで日別ページが真っ白（sw v341→v342）
- 症状: 日別ページで「画面の描画でエラーが発生しました / **DayView is not defined**」。app-04.js全体がパースに失敗し、同ファイルの全関数が未定義になっていた。
- 原因: 2026-08-05cで最終損益セルのタグチップを撤去した際、`var _pnlNode = (function() {` の**開きだけ残して閉じ（`})();`＋後続のreturn）を消した**。タグチップの後処理が無くなり内側IIFEは不要になっていたので、開きごと削除するのが正解だった。
- **見落とした理由（次回の教訓）**: 検証をホーム画面のconsoleだけで済ませた。ホームは`DayView`を描画しないので**エラーが出ない**。しかもパースエラーはerrorsのみのフィルタに乗らず「console 0」に見えていた。
  - 対策1: 構文チェックは `fetch('/app-0N.js').then(t=>new Function(t))` を全8ファイルに回す（node不要でパースエラーを確実に検出）。
  - 対策2: 触ったコンポーネントは必ず**実際に描画して**確認する（DayViewは`{date,data,save,onBack,onSelectDate,cfg,initialTab,onOpenEntryLog}`の8propsだけで単独描画できる）。
  - 対策3: 金額が要る経路は`window._elHoldFinalParts`を一時差し替えすれば、v2シグナルを合成せずに通せる。
- 併せて実表で検証済み: 週合計＝`A+ +10,100円（A+ +9,400円）`／`1日 平均 A+ +3,367円（A+ +3,133円）`、日別行に平均行なし、ヘッダ`確損`/`損切`・タグ列なし、**バッジ左端549px・額左端573pxが2行とも一致**。

### 2026-08-05c 損益表の整理（1日平均の並び・タグ列撤去・列名短縮）＋ニュース「＋」枠の高さ（sw v340→v341）
- ユーザー要望6件をまとめて対応。
- **最終損益欄の「ノーシグナル／有効シグナルなし」チップを撤去**（app-04 `_wkRow`）。`_wkRow`の第6引数`tradeTags`と、集約元の`_wdTradeTags`（`chartShapeTags`から「取引:」を拾う処理）ごと削除。
- **補助行を`[ラベル][バッジ][額]`の3列gridへ**（app-04 `_wkStack`／app-02 `_wkPnlCell`）。旧は`[バッジ][ラベル][額]`のinline-flexで、行ごとにラベル幅が違うためバッジも額も揃っていなかった。gridにして**バッジ列・額列が縦ぞろい**（実測: バッジ左端31px・額左端55pxが2行とも一致）。「1日平均」は`_wkAvgLabel`で**「1日」「平均」の2行**（`<br>`）。
- **1日平均にも（）の参考額を追加**（ユーザー指摘「1日平均についても（）の金額は表示されないの？△の記録の件」）。本行の（）は`_elHold2RefSuffix`＝`main+ref`の**合計**を出すので平均行には流用できず、`_wkRefNode(Math.round((_h2Tot+_h2Ref)/_wkRowDays))`を新設した。
- **実現損益欄も同様**。`_wkPnlCell(grade, sum, sub, avg, avgGrade)`に引数追加＝`100株`行に加えて`1日平均`行を出す。この列のバッジも`_profitGradeFromPnlReal(総額÷_wkRowDays,…)`＝**1日平均で判定**しているので、最終損益と同じ理由で平均額を見せる。
- **タグ列を撤去**（app-04 `_wkRow`＋header／app-02 `_sumRow`＋header）。`_wkTags`は両ファイルとも呼び出し元が無くなったので削除。ついでに未使用化した`_wkAmt`も両方削除。**本日の損益データ(app-04 `_pbTh`)のタグ列は据置**（週/月の表だけという指示のため）。
- **列名を短縮**: 「確定損」→**「確損」**・「損切り」→**「損切」**（元の語はtitle属性に残す）。対象＝app-04（今週:件数列／本日の損益データ:件数列／取引テーブル`_trTh`／明細`_rTh`）・app-02（今週:件数列／`_esTh`／`_rTh`）・app-06（記録一覧`_th`）。**`損切り率`や`推奨損切り`など別の意味の列と、説明文・tooltipの本文は変更していない**。
- **月間データについて**: タグ列を持つ表を全ファイルで探したが、該当は今週の損益データ2つと本日の損益データだけで、**月間の表にタグ列は存在しなかった**（app-06の「全体損益（期間別）」の月別にもタグ列なし）＝月間側は変更なし。
- **ニュース「＋」枠の高さ**（app-03）: グリッドが`alignItems:"start"`なので＋枠だけ短かった。`alignSelf:"stretch"`＋内側`alignItems:"stretch"`で**同じ行の一番高い札に合わせて伸びる**（実測 120px→298px＝隣の札と一致）。＋が単独で行を占める場合は従来どおり`minHeight:120`。
- 検証: console 0。グリッドの縦ぞろいは同一CSSを再現して実測。＋枠は`NewsTab`を合成データで単独描画して高さ一致を確認。**今週の損益データ本体は合成データでの再現が重い（signalスキーマ依存）ため未描画＝実データでの確認が必要**。

### 2026-08-05b ニュース札の「タグ付け／記事を保存」を上段の帯へ移動（sw v339→v340）
- ユーザー要望「タグ付けボタンと記事を保存ボタンを上の三本線ボタンなどの行内に移動して。元の行に合うようにサイズも小さく」。
- **帯をflex1行に組み直した（app-03 `NewsTab`のカード・旧2026-08-03qの絶対配置を置換）**: 旧は☰/📅/🔗/✕をそれぞれ`position:absolute`（left4／right30／right56／right4）で置いていた。間の空きに可変幅のボタンを差すと**🔗クローンバッジ（件数で幅が変わる）と重なる**ため、`absolute`の親1つ＋中身flexへ変更し重なりを構造的に無くした。並びは`☰ / 🏷️タグ付け / 🔖記事を保存 / 🔗 / 📅 / ✕`（🏷️と🔖が`flex:1`、他は`flexShrink:0`）。カード側の`paddingTop:28`は据置。
- **サイズ**: 帯の22pxに合わせ`height:22 / fontSize:11 / padding:"0 6px"`。旧は`fontSize:12 / minHeight:IS_TOUCH?38:30`でカード下端に大きく2つ並んでいた。長い保存ラベルは`overflow:hidden`＋`textOverflow:ellipsis`で省略（全文はtitle属性）。
- **TagPickerに3つのoptional propを追加（app-02）**: `hideTrigger`＝開くボタン(と`trailing`)を出さない／`tagOpen`・`onTagOpenChange`＝開閉を親に持たせる。**3つとも未指定なら従来どおり内部stateだけで動く**ので他3か所の呼び出し（app-02:6110／app-07:1864／app-07:5051）は不変。
- **なぜ分離したか**: TagPickerは「選択済みタグのチップ」も描くが、チップは可変高で22pxの帯に入らない。そこでTagPicker本体は本文側に残してチップ表示とシート本体だけ担当させ、**開くボタンだけを帯に置いた**。開閉は`NewsTab`の新state`tagSheetNiId`（開いている札のid）で制御。旧2026-08-03iの`trailing`で横並びにする方式は廃止。
- 検証: `NewsTab`を合成データ（通常札＋保存済み札）で単独描画。帯は`☰ / 🏷️タグ付け / 🔖記事を保存 / 📅 / ✕`で**全項目22px・はみ出しなし・横スクロールなし**（カード幅242pxの狭い条件でも）。タグシートは開閉とも動作し**同時に開くのは1枚だけ**、保存シートも従来どおり起動。console 0。

### 2026-08-05 📅日替わりタブの2段表示＋週合計に「1日平均」（sw v337→v339）
- ユーザー要望2件。
- **(1) 日替わりタブ（app-03 `StockTabs`）**: 銘柄を指定するとラベルが「📅 日替わり」から「📅 SUMCO」へ丸ごと置き換わり、どのタブか分からなくなっていた。見出しを残したまま銘柄名を2段目に出す**新prop`rotDayStock`**を追加（app-03:1237-1268／受け渡しapp-04:5630）。`rotLabel`は常に「📅 日替わり」を渡す方式へ変更＝銘柄名は`rotDayStock`に分離。空/未定義なら従来の1行にフォールバック。**文字サイズは両段13pxで同一**（初版は見出し10pxにしたがユーザー指示で揃えた）。2段時はpadding上下8→2pxで**他タブと同じ37px**。prop名は既存`rotStocks`（候補プール・複数形）と紛らわしいため`rotDayStock`。
- **(2) 週合計の1日平均（app-04 `_wkRow`の最終損益セル）**: この表のグレードバッジは元々`_profitGradeFromPnl(総額÷_wkRowDays, 件数)`＝**1日平均で判定**しているのに表示は総額だけで、根拠が見えなかった（例: 総額+9,400円にA+だが判定の実体は3営業日で+3,133円）。最終損益額の下に`[バッジ] 1日平均 +3,133円`を追加。割る数はバッジ判定と必ず同じ`_wkRowDays`を使う。
- **`_wkRowDays`＝`_elBizDaysOf`＝記録の初日〜最終日の営業日数**（休場除く。取引が無かった中日も数える＝「記録のある日数」ではない）。ツールチップにも明記した。
- **出す条件**: `isTotal && _h2Cnt>0 && _wkRowDays>1`。日別行と単日週は平均＝総額で同じ数字が2行並ぶだけなので出さない。
- 検証: ローカルHTTPサーバでconsole 0。タブは未選択/未定義/選択中を実測（37/37/37px・両段13px）。グレードは画面の実データと突合し一致（月+5,600→A+／火+2,800→A+／水+1,000→B／週の平均3,133→A+）。

### 2026-08-03 🏷 銘柄別の損益割合を新設（全銘柄合算「📊集計」・sw v312→v313）
- ユーザー要望「エントリー記録帳で、銘柄別での損益割合分析も欲しい（JX金属／フジクラ／SBG／日替わり銘柄＝まとめて一つ）」→ 構想を詰めてから実装。
- **既存概念に乗せた**: 調べると日替わりは既に一級概念だった（`custom.rotatingStocks`＝候補プール・設定モーダルapp-04:2568／日別ページは「📅日替わり」タブ1つ／`data.dailyStock[日付]`＝その日の指定銘柄）。固定銘柄も`custom.epnStocks`（EPナビ⚙表示銘柄・最大3）がある。**銘柄名はハードコードせずこの2設定から導出**＝設定を変えれば分析も追従する（2026-07-23に古河電工を日替わりへ足したような変更が実際に起きている）。
- **日経平均株価は固定バケツの導出から必ず除外**: `epnStocks`未設定時の既定は「マスターの先頭3」（app-04:4508）だが、マスターの先頭が日経平均株価なので外さないと固定3枠が1つ潰れてSBG等が押し出される（app-04側の既定計算はこの除外を持っていない＝日替わり列の方だけが`s !== "日経平均株価"`を持っていた）。ただし母数に日経の記録が残っていたら「その他」で数える＝**どの銘柄も必ずどこかのバケツに入る**。
- **母数は`_v2recsAmt`＝上の「全体損益（期間別）」と同一**。そのため**合計行が必ず一致する**（実測でも純損益+1,000円・実現損益+1,900円が期間別表の合計と一致）。行は固定順（損益順に並べ替えない＝毎回同じ位置で読める）。
- **「割合」は利益と損失を分ける**（ユーザー決定）: 純損益の構成比にすると、マイナス銘柄があるとき負の%や100%超が出て積み上げ棒にできず読めない（例: +50,000/+30,000/−20,000/+10,000 → 71%/43%/−29%/14%）。そこで**トレード単位で符号を分け**「全体の総利益に占める割合」「全体の総損失に占める割合」を別々に出す＝どちらも0〜100%で閉じ、横積み棒2本がそのまま描ける。「利益の6割はJX・損失の6割はSBG」という銘柄を絞る判断に直結する読み方になる。
- **集計の単一源化**: `totOf`/`totExOf`/`stopsOf`/`winTakeOf` を `_ovPnlTbl` の中から EntryLogView スコープへ**引き上げ**（中身は不変・位置だけ移動）。銘柄別が同じクロージャを呼ぶので、期間別表と銘柄別表で除外条件がずれようがない。`keyOf`/`labelOf`/`_holiSet`/`_bizDaysIn` は `g` 依存なので `_ovPnlTbl` の中に残置。
- 新規トップレベル相当（EntryLogViewスコープ）: `_EL_IDX_STOCK`／`_STK_SHARE_FROM`／`_STK_SHARE_FROM_LBL`／`_stkShareRecsOf(rs)`／`_stkShareBuckets()`／`_stkShareAgg(x)`／`_STK_SHARE_COLORS`／`_stkShareSection(rs)`。列＝銘柄/件数/到達/勝率/総利益(内訳)/総損失(内訳)/純損益(PF)/1件平均/実現損益。総利益・総損失は`totOf`と**同じ除外規約**（時間かぶり除外・×見送り・main非null）で符号分け＝ Σ利益＋Σ損失＝純損益(hold2) が必ず成立。件数系は`stopsOf`/`winTakeOf`をそのまま使用＝期間別表の同名列と同じ数字。日替わり行は`_SNCollapse`で銘柄別内訳を展開。
- **母数を2026年7月以降に限定**（2026-08-03b ユーザー要望「今年の7月以降のみのデータにして」／08-03c に🎯グレード別の件数と共用するため `_EL_SINCE` / `_EL_SINCE_LBL` / `_elSinceRecs(rs)` / `_elSinceBadge()` へ改名・EntryLogViewスコープ先頭へ引き上げ）: `_EL_SINCE="2026-07"` で `_elSinceRecs` が `r.date.slice(0,7) >= ` で絞る。理由＝7月に集計ルール自体が変わっている（07-09 EP/H1損益を廃し「最終損益」1列へ集約・07-27 損切りの平均額を理想値→終値撤退の実額へ）ため、6月以前を混ぜると別基準の記録の寄せ集めになり割合として読めない。境界は`_elIsEmaRefPeriod`（4月＝EMA参考期間を外す）と同じく**定数で固定**（`今年`を動的に出すと年明けに母数が勝手に消える）。**この絞り込みでⓘ下記検証①の「合計行＝期間別表と一致」は意図的に成立しなくなった**（上の「全体損益（期間別）」は全期間のまま）。見出し右に`_secH`の第3引数でバッジ「📅 2026年7月以降のみ」を出して明示。呼び出し側の出し分けも`_sinceRecs.length`（絞り込み後）で判定＝7月以降が0件ならセクションごと出ない。
- 検証: 合成11記録（JX3/フジクラ2/SBG3/古河電工1/INPEX1/IHI1・`epnStocks`=JX,フジクラ,SBG・`rotatingStocks`=古河電工,INPEX）をlocalStorageへ注入し実ブラウザで実測。**①合計行＝期間別表と一致**（純損益+1,000円・実現損益+1,900円）**②Σ利益(+1,500/3件)＋Σ損失(−500/5件)＝純損益(+1,000/8件)** ③バケツ分けが設計どおり（IHI＝その他・古河電工/INPEX＝日替わり）④日替わり内訳の展開が動作 ⑤PF表示（0.00／5.00／∞）⑥console errors 0。※金額8件に対し件数11件なのは合成データの時刻を全件09:20にして時間かぶり除外が効いたため＝**件数系は除外前・金額系は除外後**という既存の期間別表と同じ挙動（この表だけの仕様ではない）。

### 2026-08-03c 🎯 グレード別の件数（月別）を新設（app-06.js・エントリー記録帳「損益→📊集計」・全銘柄時のみ）

ユーザー要望「1か月あたりの各グレードの件数が知りたい。A+何件、A-何件みたいな感じ」。🏷銘柄別の損益割合の直下に追加。

- 新規トップレベル相当（EntryLogViewスコープ）: `_EL_GRADES`（A+〜G+の9段・表示順）／`_gradeMonSection(rs)`。共通小物として `_elFinalPnlOf(r)` を新設。
- **`_elFinalPnlOf(r)` が除外規約の単一源**: 「時間かぶり除外(`_elCollExcluded`)・×見送り(`_epIsXSkip`)・`_elHoldFinalParts().main`非null」を1箇所に集約し、`_stkShareAgg` もこれを呼ぶよう置き換え（**判定内容は不変・位置だけの移動**）。おかげで「🏷銘柄別の 総利益件数＋総損失件数＋D(同値)」と「🎯グレード別の合計件数」が食い違いようがない。
- **表は2つ**（ユーザー選択「両方」＝「良いトレードが何件あったか」と「良い日が何日あったか」は別の話）:
  - **①トレード単位** … 記録1件の最終損益を `_profitGradeFromPnl`（**損益スケール** A+=2500円〜／D=0円／G+=−2500円〜）で判定 → 月別に件数。
  - **②日単位** … その日の最終損益**合計**を同スケールで判定 → 月に何日がA+だったか。単日は days=1 なので合計そのまま＝既存の「複数日は1日平均・単日は合計」規約（app-06の`pnlCell`・app-05:4811）と同じ。母数は**記録があった日だけ**（ノーシグナル日・全除外日は数えない）＝合計＝その月の稼働日数。
- **実現損益スケール（`_profitGradeFromPnlReal`＝カレンダーの日付バッジ `gradeByDate` app-05:99）は使わない**（ユーザー選択）: `realizedPnl` がほぼ未記録（全期間202件中フジクラの+1,200円のみ）で分布が作れないため。**カレンダーのバッジとは基準もスケール（10倍）も違うので数字は一致しない**＝見出し説明に明記済み。
- 表の形: 行=月（新しい月が上＝「全体損益（期間別）」と同じ並び）、列=A+〜G+の9列＋合計。セルは件数＋構成比%。セル背景に `_GRADE_STYLE[g].bg`（A側=赤系／G側=緑系）を敷き、**0件は白のまま**残すので分布の形がそのまま見える。ヘッダは `_elHoldGradeBadge` の丸バッジ＋`_GRADE_DESC` のしきい値＝凡例なしで読める。
- 母数は🏷と共通の `_elSinceRecs`（2026年7月以降）＝見出し右に同じ `_elSinceBadge()`。
- 検証: ①`_profitGradeFromPnl` の**しきい値17ケース**（3000/2500/2499/2000/1999/1000/999/1/0/−1/−999/−1000/−1999/−2000/−2499/−2500/−9999）が全て期待どおり、かつ**全出力が`_EL_GRADES`に含まれる**（Z は enteredCount=0 のときだけ＝本セクションは常に1以上を渡すので発生しない＝列漏れなし）。②`_gradeMonSection` の集計部を**同一コードのまま**合成9記録（6月1件＋7月5件＋8月3件）に適用し、`recM`/`dayM` が手計算と完全一致（7月=A+1/B1/C1/D1/F1・日別=A+1/F1/D1、8月=A+1/G+2・日別=D1/G+1）。**6月が期間フィルタで落ちる・新しい月が上・記録合計=母数8・日合計=実日数5・dayMの月⊆recMの月**の5不変条件が全てtrue。③console errors 0。
- ユーザー質問「KPIカードは最新の状態が反映されてる？」→ **数字の土俵はすべて追従していた**が、たどる過程で**別件の配線漏れ**を発見。
- **追従の確認（変更なし）**: 件数＝`_addFilOf`の母数／E到達数＝`_epResolve`のjudge／**一番引っ張った損益＝`_elTotAccum`→`_elHoldFinalParts`**（app-05:4537・2026-08-02nの終値撤退修正がそのまま入る）／**損切り件数＝`_elStopStatsV2`→`_elIsStopFinal`**（app-06:336・2026-07-25eで配線済み）／**推奨基本α・推奨応用α＝`_elBaseAlphaA`→`_elBaseAlphaPick`/`_elSpecialAlphaPick`**（Σ最大・オフセット0が自動反映）。集計タブの「最終損益」KPI早見も同じ`_elTotAccum`経由。KPIカードは独自計算を持たず全部が単一源を通るので取り残しは無い。
- **バグ（2026-07-22j以来の配線漏れ）**: 株価帯別モードでは詳細表にだけ帯基準の頻度分母(`bandSpan`=`_pbBandBizDays`)を渡していて、**KPIカード側の`_elBaseAlphaA(baRs, _ai)`は第3引数なし**＝記録全体のスパンで頻度ゲートを判定していた（分子も`_elEnteredDays`⇔`_elEnteredCells`で単位違い）。頻度ゲート`< _EL_FREQ_MAX`の通り方が変わるため、**同じ画面でKPIカードの「推奨基本α 8円」と詳細表の★が別の円**になり得た。`bandSpan`は`_groupPanel`の引数で同じスコープに居たのに未使用だった。
- **修正**: `_elBaseAlphaA(baRs, _ai, bandSpan)` の1行。`_elBaseAlphaA`は第3引数を`_elBaseAlphaPick`と`_elSpecialAlphaPick`の両方へ流すので、KPIカードの推奨基本α・推奨応用αが同時に詳細表と同じ土俵になる。銘柄別/詳細タグ別モードは`bandSpan`未指定＝`undefined`で、受け側が`spanOverride != null`で分岐するため**従来と完全に同一**。
- 検証: SW解除＋caches削除のうえ実ブラウザで、`_elBaseAlphaPick`/`_elSpecialAlphaPick`をスタブして`_elBaseAlphaA`の引数伝播を実測。**帯基準42を渡すと両pickへ42が伝播／未指定ならundefined（従来の記録スパン経路）**。arity=3・mounted・console errors 0。

### 2026-08-02n 最終損益の3段目以降の損切りを終値撤退方式へ追従（sw v310→v311）
- ユーザー質問「ここでの負け平均などの損失額分析は、最新の損切り概念に従ってる？」→ **1か所だけ従っていなかった**。
- **前提の確認（ユーザー要請「損切り件数は損切り値に達した件数という解釈？そこをまず確認して」）**: 違う。`_elIsStopFinal`＝`_elRideVals().stoppedLoss`＝**①手じまい足までに損切り値に達した ②かつその足の終値も損側** のAND（2026-07-27 終値撤退方式）。実測＝高値25でライン到達でも終値が建値より益側に戻っていれば**損切りに数えない**／ライン未達も当然数えない／2026-07-25dの修正で**期待度×で降りた後の足での接触は無視**／終値が無い記録だけ「達した事実」を優先して損切り側に倒す。app-05/06の26か所すべてがこの単一源を見ている。
- **バグ**: 金額側の正本`_elHoldFinalParts`の**3段目以降のループだけ旧規約**（`if (この足で損切り) break;`＝×と同一視して1段下の値のまま確定）が残っていた。ヘルパー`_elDynHoldAt`は2026-07-27に終値撤退へ直っていたのに、それを呼ぶ側のbreakが追従漏れ。結果、**「損切（H3）」と表示され損切り件数にも計上される記録の最終損益が前の足の値**になり、負け平均から抜けて勝ち平均に入っていた（実測: 損切りなのに+400円）。
- **修正**: breakの位置を変え、**その足も保有した扱いで`_elDynHoldAt(s,α,cut,d)`（＝その足の終値ベース）を採ってからループを抜ける**。main/refの振り分けは非損切りの足と同一規約のまま＝`d<=2`側(`_elHold2TotPartsFixed`→`_elHold1TotParts`)の挙動に完全一致させた。**△でチェーンが切れている記録は（）外が1段下のままなのも`d<=2`と同じ**（△規約は今回の対象外＝据え置き）。
- 併せて**勝ち/負け平均の母数の注記を実態へ**（ユーザー決定）: 2026-08-02eの同値0円算入以降、同値は`takeN`/`lossN`に入らない（`_elH2EvalByFn`が早期return）ので、**平均/中央/Σの母数(h2Cnt)より勝ち/負け平均の母数(takeN+lossN)がfillEqN件少ない**。計算は妥当なので変えず、基本α表・応用α表のnote2か所と`_elH2EvalByFn`のコメントに明記。
- 検証: SW解除＋caches削除のうえ実ブラウザで合成v2記録4本を実測（EP=OS1・α5・前提損切り15・4本目で判定）。**A**ライン到達＋終値損側→損切り計上・金額**−100円**（修正前+400）／**B**ライン到達だが終値益側→損切りに数えず・撤退はその足で**+300円**（修正前+400）／**C**ライン未達→最後の足まで伸びて**+500円**（修正前と同値＝回帰なし）／**D**△でチェーン切れ＋損切り→mainは1段下+400・refに−500の差（△規約どおり）。console errors 0。

### 2026-08-02m α詳細表の列整理＝「未達」撤去・利確/損切りを「件数＋率」の横並びへ（sw v309→v310）
- ユーザー要望（応用α詳細表のスクショを見ながら）「一番右の未達欄は不要」「利確率欄の名前を『利確』にして、利確件数・利確率が横並びで表示されるように」「損切り率欄も同様に」。**適用範囲＝α詳細表3つすべて**（ユーザー決定＝応用α・基本α・全記録の一律α。コードが「列構成は基本α詳細表と同一」を意図的に維持しているため、片方だけ変えると並べたときにバグに見える）。
- **新規トップレベル `_elCntRateCell(n, rateNode)`（app-06.js・共通セル節の先頭）**: 件数を9px薄字で左に、既存の率セル（`_elPctCell`/`_elStopRateCell`の色分けはそのまま）を右に置く`inline-flex`。**率セルの実装には一切触らない**＝色の閾値や"—"の扱いが2表で食い違う余地を作らない。件数は`_elH2EvalByFn`が元から返している`takeN`/`stopN`（新規集計なし・率と同じ分母＝E成立）。
- ヘッダ: 「利確率(最終)」→**「利確」**／「損切り率(最終)」→**「損切り」**／「未達」列は**削除**。基本α表側の先頭列は2026-08-02lの`poolAll`で「基本α/一律α」が切り替わるのを維持。
- **「未達」の情報は捨てずに行のtitle（ホバーのツールチップ）へ移設**: `_ng`（落ちたゲートの配列）は淡色判定`pass`に元から使っているので算出はそのまま、`<tr title="未達: 到達率が下限70%未満 / …">`として出す。読み取り欄の文言も「未達列＝…」→「淡色の行は…どの条件で落ちたかは行にカーソルを合わせると出る」＋「利確・損切りの各列は『件数 率』の並び（率の分母＝E成立）」へ追従（基本α表・応用α表の2か所）。
- `_elGateBadges`は**未配線として残置**（呼出0件・定義とコメントのみ）。列を戻すなら各表の`_cells`末尾に`_elv2Td(_elGateBadges(_ng))`とヘッダ"未達"を足すだけ、と関数の直上に明記した（`_elAddAlphaDetailV2`と同じ残置の作法）。
- 検証: SW解除＋caches削除のうえ実ブラウザで、`_elBaseAlphaPick`/`_elSpecialAlphaPick`をスタブして両表を実描画し**thead/tbodyを直接読み出して実測**。①ヘッダ＝`[…,"利確","損切り","最終損益(平均/中央/Σ)","勝ち/負け平均","スコア"]`で**2表とも完全一致・"未達"なし** ②応用α表の1行目セル＝**「8件 72%」「2件 18%」**（件数＋率の横並び・E成立11件と整合）③行title＝「未達: 頻度が5営業日/回以上（低頻度すぎ）」④console errors 0。

### 2026-08-02l 分類「全記録」の詳細データ表を“基本・応用まとめ”へ（sw v308→v309）
- ユーザー指摘「分類を全記録にした際の詳細データ表、違ってない？分類を全記録にしている以上、基本・応用関係なくまとめた表にすべきでは？」→**そのとおりだった**。分類トグル(`osDistFil`)は3択（全記録/基本α/応用α）で、KPI・OS分布・損切り・未達・記録一覧は`_addFilOf`で母数が切り替わるのに、**詳細データ表だけは`_baRecs`（トグル非適用の固定母数）＋表の内部で`_elIsBaseAlphaPoolRec`（応用〇・浮き足〇・RN〇を除外）**が掛かっていた。基本α→◯／応用α→応用α表が出る◯／**全記録→基本α表しか出ない✕**＝3択で全記録だけ母数がズレる唯一の分岐だった。
- 方針＝**基本α表はトグル連動にしない**: `_baRecs`固定は「推奨基本αはフォーム/EPナビ/シミュへ流れる値だからタブや母数トグルでブレさせない」という設計意図（app-06:6745のコメント）で、これ自体は正しい。連動させると**フォームに流れる推奨がトグル操作で動く**。そこで**全記録のときだけ“一律α表”へ差し替える**（ユーザー決定＝差し替え／★は出す／母数は文字どおり全記録）。応用α分岐が基本α表を畳んで応用α表を出すのと対称。
- 実装は**表を二重定義せず、母数フィルタを外すフラグ1本**: `_elBaseAlphaPick(recs, aiOf, spanOverride, poolAll)`＝`poolAll`で`_elIsBaseAlphaPoolRec`の絞り込みをスキップ。`_elBaseAlphaDetailV2(..., spanOverride, poolAll)`＝`_baseRecs`も同様に無絞り込み。`_elBaseAlphaA`（応用αの併記）と`_elBaseAlphaPickScore`（旧基準チップ）は**呼ばない**＝素の記録が母数の値と土俵が違い、並べると別物同士の比較に見えるため。列・ゲート・★選定ロジックは基本α表と完全に同一（母数だけが違う）。
- 表示差分（poolAll時のみ）: 結論バー「推奨基本α」→**「全記録の一律α」＋“参考・この母数だけ”バッジ**／表の先頭列「基本α」→**「一律α」**／読み取り「採用α」→「★の一律α」／noteに「加算あり(浮き足〇/RN〇)の記録も一律αに置き換わる＝**加算ルールを使わず一律αだけで通していたら**の答え。★はこの母数だけの参考値で、フォーム/EPナビ/シミュへ流れる推奨基本αは分類『基本α』の値＝ここでは変わらない」を明記。
- **死にコードの再生**: `_exAddN/_exUkiN/_exRnN`（2026-07-13「⑤透明化」で母数内訳を出すために作られたが、どこにも描画されないまま残っていた）を使い、全記録モードで**「母数の内訳: 全記録 N件（うち応用〇 x件・浮き足〇 y件・RN〇 z件）」**を表の上に出す。何が混ざっているかが読み取りの前提になるため。
- 配線: 集計パネル(`_groupPanel`)の分岐に`osDistFil === "all"`を追加（`!_floatMode`条件は応用α分岐と同じ＝前足浮きタブは従来どおり基本α表）。α値タブ(app-06:7195)は基本α/応用αのゾーン構成で「全記録」の概念が無いため対象外。
- 検証: **SWを解除しcachesを削除してから**実ブラウザ実測（前タスクでsw v308に上げた直後だったため、そのままでは旧app-06.jsが配信され arity が古いままだった＝**版数を上げた後に編集を続けたら再検証前にSW解除**）。①arity 4/7 ②`_elH2EvalByFn`を差し替えて母数実測＝**通常2件（素の記録のみ）/ poolAll 5件（全記録）** ③`_elBaseAlphaPick`をスタブして全描画パスを通し、見出し「全記録の一律α」・参考バッジ・内訳行「全記録 5件（うち応用〇1件・浮き足〇1件・RN〇1件）」・「★の一律α」を実測 ④**従来モードの回帰なし**（見出し「推奨基本α」・一律α表記/バッジ/内訳行なし・「採用α」）⑤console errors 0。

### 2026-08-02k 理想αを「累計重視」へ＋指値同値マージン(推奨＝理想−1)を撤廃（sw v307→v308）
- ユーザー「指値同値を排除した以上、推奨値を理想値からー１するのはもう不要かな？」＋「理想値の基準を変えたい。これまでより累計額を重視したい」。**選択＝オフセット0／Σ最大（同点は平均）／全スイープ統一**（AskUserQuestionで3点確認）。
- **Ⓐ`_EL_ALPHA_OFFSET` 1→0（app-06.js）**: 2026-08-02eで同値を**全掃引の評価に0円算入**した時点で「刺さりにくさ」は各αの平均/Σに価格として入っており、そこへ一律−1円を引くのは**二重計上**。さらにオフセット>0だと**「最良と判定したα(理想)」と「実際に置くα(推奨)」がズレる**（`_finish`は`recA=理想−off`の統計を返す）＝最適だと判定した値を使っていない状態だった。0で推奨＝理想。**計算経路（`max(0,理想−_EL_ALPHA_OFFSET)`）は温存＝定数を戻せば復活**。
- **Ⓑ理想αの選定基準を平均最大→Σ最終損益（累計）最大へ（`_elBordaBest`本体1行）**: 比較順を`(平均→Σ→α小)`から**`(Σ→平均→α小)`**へ入れ替え。ゲート（黒字・到達率≥下限・損切り率(最終)≤上限・E成立≥`_EL_BASE_MIN_N`・頻度<`_EL_FREQ_MAX`）は不変＝**候補集合は同じで順位付けだけ変更**。Σと平均は連動しない（**未到達は`h2Cnt`から落ちる**＝高αほど件数が減る）ので、Σ主軸の理想αは平均主軸より**低め＝件数を取る方向**に出る。旧＝平均最大(2026-07-15f)／その前＝順位和(2026-07-15e)。
- **適用範囲＝全スイープ統一（ユーザー決定）**: `_elBordaBest`を共有する**基本α・応用α・追加α・浮き足%・浮き足円版**に加え、独自のインライン★選定を持っていた**RN加算ボード(`_elRnBoardV2`)・RN閾値スイープ(`_elRnThresholdBoardV2`)**の`_gated.sort`も同じ並び（Σ→平均）に揃えた＝どのボードでも★の意味が「累計最大」で一致。
- **新規トップレベル `_elAlphaOffTxt(unit)`（app-06.js・`_EL_ALPHA_OFFSET`直後）**: 「推奨＝理想−N円」注記の断片を返す純関数。**オフセット0なら空文字**＝「−0円」という無意味表示を出さずに済み、1以上に戻せば全文言が自動で復活する。表示文言5か所（🎯到達率ピル説明・応用α表note/ラベル・期間別note・α詳細表ラベル）に配線。`(ideal !== a)`でガード済みの「（理想 8円 −1）」バッジ3か所は**0で自動的に消える**ので無改修。
- 文言の追従（app-06.js 14か所＋app-04.js 1か所）: 「平均最終損益（1件あたり）が最大」→「Σ最終損益（累計）が最大」。KPIカードのバッジ`"平均最終損益 最大"`→`"Σ最終損益 最大"`。応用αの結論インサイトに**Σ最終損益を追記**（選定基準の値が画面に出ていなかったため／平均も併記のまま）。app-04.jsはフォーム/EPナビ側の推奨α説明。
- 検証: ローカルHTTP(3457)＋実ブラウザ。**console errors 0・mounted OK**。実関数`_elBordaBest`に合成候補`[{α3,Σ1000,平均50},{α8,Σ900,平均90},{α5,Σ1000,平均70},{α0,Σ1000,平均70}]`→**α0を返す**（Σ最大3件→同点は平均大(70)→さらに同点はα小）＝Σ主／平均タイブレーク／α小の3段が期待どおり。`_EL_ALPHA_OFFSET===0`・`_elAlphaOffTxt("円")===""`も実測。※この端末のlocalStorageに記録が無いため、理想αが実データで何円動くかはユーザー環境で確認。

### 2026-08-02j 🧮シミュの母数を「株価帯」でも絞れるように（sw v306→v307）
- ユーザー「ここ（シミュの対象）を株価帯・銘柄から選べるようにして」。既存は`対象銘柄:`ピルだけだったので、**`対象株価帯:`ピル行を新設**（app-06 `_elKabuLadderSimV2`）。
- **銘柄フィルタとは独立のAND**にした（軸の排他切替にしなかった理由＝ANDなら「銘柄=全て＋帯を選ぶ」で軸切替と同じ使い方ができる上位互換で、かつ既存UI（分類/除外/RN自動加算の行が縦に積まれる形）に素直に収まるため）。両方「全て」なら従来と完全に同じ母数。
- 実装: 新state`bandFil`（既定`__all__`）。帯判定は`_pbDayBandOf(data, stock, date)`＝💴株価帯別タブ・浮き足%の帯ピルと**同一源**（手動選択＞前日終値の自動）。キーは`b0..bN`/`mat`(⚡固有材料日)/`unk`(帯不明)で`_pbSplitByBand`と同じ規約。(stock|date)でメモ化。
- 絞り込みは**既存の`_stkRecs`に乗せた**＝下流（pool・_stkN・_origPnl・_kbStockTable・時間かぶり除外・自動配分）に一律で効く。`_autoSig`（自動配分メモの署名）にも`bandFil`を追加＝帯を切り替えたら再計算される。
- UIは**帯が2種類以上あるときだけ表示**（1種類なら絞る意味がない）。**銘柄別モードでも出す**＝同じ銘柄でも日によって帯が変わるため。ピルには件数を併記。
- 検証: 合成24記録（JX金属14＋フジクラ10・帯を`dayPriceBand`で明示＋⚡材料あり日2件）で実ブラウザ実測。①帯ピルの件数＝〜4000(8)/4001〜5000(9)/5001〜(5)/⚡材料あり(2)＝**投入分布と一致**（計24）。②絞り込み＝帯〜4000→8件・帯4001〜5000→9件。③**銘柄とのAND**＝〜4000×JX金属→5件・4001〜5000×フジクラ→5件。④銘柄別モード（JX金属タブ）でも帯行が出て 5/4/3/2 の内訳・5001〜→3件。⑤⚡材料あり×フジクラ＝**0件**の組み合わせも既存の「この母数に該当する記録がありません」で受け止め、ピルは選択可能なまま＝復帰できる。console 0。

### 2026-08-02i α値欄に「RN補正」バッジ（応用αの根拠がRN補正の記録／sw v305→v306）
- ユーザー「こういう表のα値欄、応用αの根拠がRN補正の場合はα値の下に『RN補正』と表示されるようにして」。
- **app-05に`_EL_RN_ADJ_REASON="RN補正"`と`_elIsRnAdjReason(s)`を新設**（`_DEF_SPECIAL_REASONS`の直後）。判定＝`_elSpecialUsed(s)`かつ`s.specialReasons`（ユーザー定義の根拠名・配列/null）に該当名を含む。**応用α〇の記録だけが対象**＝基本α・浮き足〇には出さない。
- 描画は**`_elAlphaTypeCell`（app-05.js）1箇所**に追加＝この関数はapp-02(2表)/app-04(2表)/app-06(3箇所)の**計6〜7の記録表で共用**なので、全表に一度で入る。位置は値（＋RN内訳）の下・「併存」バッジの上。色はRN内訳と同じ青系（#1D4ED8/#EFF6FF）で系統を揃えた。
- **RN加算(`_elRnAdd`)とは別概念**＝加算そのものではなく「そのαにした理由がRN補正だった」ことの表示。両方ある記録は「計8円（応5 ＋RN3）」の下に「RN補正」が付く。
- ⚠️ **既知の弱点**: 根拠マスターで「RN補正」を改名すると記録側の`specialReasons`は追従する（app-04 `_rsnRename`）が**この定数は追従しない**ので、改名時はここも直す必要がある。コメントに明記済み。
- 検証: 合成5記録（①応用α×RN補正 ②応用α×指標線支え ③基本α ④応用α×RN補正＋RN加算 ⑤浮き足〇×RN補正）で実ブラウザ実測。記録一覧のα値セルが ①「応用/8円/**RN補正**」②「応用/8円」③「基本/8円」④「計/8円/（応5 ＋RN3）/**RN補正**」。⑤は`_elIsRnAdjReason`=false＝**浮き足〇には出ない**ことを述語直呼びで確認。console 0。

### 2026-08-02h 浮き足%・RN加算ボードにも指値同値を配線（適用範囲を全スイープ系へ拡大／sw v304→v305）
- ユーザー「揃えたい」＝08-02e〜gで α詳細表2つだけに入れた同値の扱いを、**浮き足%スイープ／浮き足α値スイープ／RN加算ボード／RN閾値ボード**にも広げる。モデルは同一（同値＝そのαなら取引していない→到達/E成立/損切り/利確から外し、損益だけ0円で母数に残す）。
- **配線（すべて`_elH2EvalByFn`の第4引数true＋`_elEnteredDays`の第3引数aiOf）**:
  - RN加算ボード①EP位置スイープ・③RN距離別／RN閾値ボード①閾値スイープ・②距離別の限界寄与（**両側そろえる＝相互検算が崩れない**）。
  - RN②寄与の内訳は`_elH2EvalByFn`を通らない専用ヘルパー`_pnlAt`なので、そこに`_elFillEqAt`→**nullを返す**分岐を追加＝呼び出し側が未到達/未決着と同じく「そのαでは建っていない」として cfOnly/realOnly に振り分け、差額は`(pr||0)-(pc||0)`で0円算入になる（既存のnull規約にそのまま乗る）。
  - 浮き足%スイープ`_elUkiPctSweep`・浮き足α値スイープ`_elUkiValSweep`。**★推奨（best/runnerUp）もこの評価から選ぶので、フォーム/EPナビへ流れる推奨浮き足加算率(`_elUkiRecoPcts`)も同値を踏まえた値になる**。
- **「同値」列を4つの表すべてに追加**（RN①EP位置＝E成立の右／RN閾値①＝E成立の右／浮き足%・円版＝到達率の右）。描画コアは`_elUkiSweepNodeCore`が%版と円版で共通なので1箇所の追加で両方に出る。
- **今回も対象外**: `_elAddAlphaDetailV2`（未配線のデッドコード・app-06.js:2592のコメント参照）と集計KPI早見の頻度（app-06.js:6392）。KPI早見は実績表示で、頻度だけ同値を外すと同じカード群のE到達数と食い違うため据置。
- 検証: 合成34記録（RN〇16件＋浮き足〇18件）で実ブラウザ実測。
  - **RN①EP位置スイープ**: 「RNちょうど（現行）」が**同値5件で最多**（投入した osMax=10 × 5件＝採用α10と一致）・E成立8件/到達率50%、★が RN−1（同値1件）へ。**RNはEPをキリ番ちょうどに置く運用なので同値が集中する**という現象がそのまま列に出た。
  - **浮き足%スイープ**: 実効α=floor(6×P/100)=0〜6 に対し **P=50/60(α=3)→4件・P=90(α=5)→3件・P=100(α=6)→2件・P=40(α=2)→1件・P=70/80(α=4)→1件** ＝投入分布と完全一致。頻度も0.8→1.1→1.6→2と連動。
  - ※途中、浮き足%表の同値が全行「—」になったが**実装ではなくテストデータ側の問題**だった: 浮き足〇記録は`migrateData`で`alphaVal=浮き足加算+RN`（土台α=0・app-05.js:3231の仕様）に正規化されるため実効αが0〜6円になり、OS値を8〜15で作っていた初版データでは同値が発生しえなかった。OS値を0〜6帯に作り直して確認。
  - 表幅: 列追加後の自然幅は EP位置584px／閾値583px／浮き足%538px／浮き足α値532px（表示枠1042px）で全表とも余裕あり・横スクロール0。console 0。

### 2026-08-02g スコア列を最終基準へ（旧H1基準を撤去・これでα詳細表の全列が同じ土俵に／sw v303→v304）
- ユーザー「スコア列の、旧H1基準とは？」→説明のうえ「直して」。**旧スコアは`_elBaseAlphaEval`（=`_elAlphaEvalByFn`の固定α版）の`score`**で、式は同じ`0.7×(1−損切り率)+0.3×勝率`ながら中身の定義が2つとも古かった:
  1. **見る範囲がEP足とH1足まで**（`_elDynHold`/`_elPlanIsStop`/`_elHoldIsStop`）。他の列は手じまいまで（○が続く限りOS5まで）。
  2. **ラインに高値が触れたら損切り**（`_elHoldIsStop`＝`(h−α)>=cutLine`）。他の列は終値撤退方式の「損で撤退したか」（`_elIsStopFinal`→`_elRideVals().stoppedLoss`・2026-07-27移行）。
- **修正**: 基本α表は`e.score`→`_h2r.score`、応用α表は`_h1.score`→`e.score`（応用表は主スイープ自体が`_elH2EvalByFn`）。どちらも`_elH2EvalByFn`の`score`＝`0.7×(1−損切り率(最終))+0.3×利確率(最終)`。**★選定はスコアを使っていない**（★＝全条件を満たすαのうち平均最終損益が最大）ので**推奨α・理想αは動かない**＝行の優劣の見え方だけが正しくなる。
- 応用α表の`_h1ByA`（`_elBaseAlphaEval`を全α分だけ並走させていた）は**唯一の利用者が消えたので撤去**＝α総当たり1本ぶんの計算が丸ごと減る。`_aiAna`は頻度列の同値除外（08-02f）で引き続き使うので残す。
- **これでα詳細表2つの全列が最終損益（手じまい・終値撤退）基準で揃った**。08-02b以来の「スコアだけ旧基準」は解消。
- 検証: 合成46記録（素28件＋応用〇18件）で実ブラウザ実測。①基本α表の全17行で表示スコア＝`0.7×(1−損切り率(最終))+0.3×利確率(最終)`と一致（1円行だけ検算が71・表示72とズレたが、これは**検算側が表示済みの丸め%を使ったため**で、生値0.7179→72が正しいことを評価関数を直接叩いて確認）。②応用α表は全行で`_elH2EvalByFn(...,true).score`と完全一致（不一致0件）。③E成立0件の行はスコア「—」。console 0。

### 2026-08-02f 頻度列・頻度ゲートからも指値同値を外す（08-02eの積み残し／sw v302→v303）
- ユーザー「頻度列らへんも修正して」。08-02eで到達/E成立/損益からは同値を外したが、**頻度の分子（到達実日数）だけ同値を除いていなかった**＝同値だけの日も「到達した日」に数えて頻度が高頻度側に出ていた。
- **`_elEnteredDays(recs, alphaOf, fillEqAiOf)` / `_elEnteredCells(...)` に第3引数を追加**（opt-in・未指定＝従来どおり）。渡すと`_elFillEqAt`で同値記録を到達から外す。**同値だけの日はどの記録も到達しないので日付キーが立たない＝分子から正しく落ちる**。
- **渡すのは4箇所だけ**: `_elBaseAlphaPick._freqOk`／`_elSpecialAlphaPick._freqOk`（★の頻度ゲート）／基本α詳細表の`_ed`／応用α詳細表の`_ed`（頻度列の表示）。**RN加算ボード(1708/1865)・`_elAddAlphaDetailV2`(2234/2694)・浮き足%スイープ(3335/3404)・集計KPI早見(6379)は未指定＝従来どおり**（適用範囲はα詳細表2つ・08-02eと同じ線引き）。
- これで**表の頻度列と★の頻度ゲートが同じ値**になり、E成立・到達率・損益・頻度がすべて「同値＝取引していない」で揃った。残る旧基準はスコア列のみ（08-02b以来ユーザー決定で据置）。
- 検証: 「同値だけの日」を意図的に作った合成15記録（1日1記録・α=10で同値のみの日×5＋通常到達日×10）で実測。①`_elEnteredDays`/`_elEnteredCells`とも α=8: 15→15（同値0件）／**α=10: 15→10**（同値5件ぶん減）／**α=15: 10→0**（全10日が同値）＝`fillEqN`と過不足なく一致。②表の頻度列も α≤9行=0.7・**α=10行=1.1**（活動11営業日÷到達10日）・α=15行=「—」。③α=15行の未達バッジが「到件頻損赤」＝**頻ゲートも正しく落ちる**。console 0。

### 2026-08-02e 指値同値を損益・理想・推奨にも配線（0円算入・α詳細表2つ／sw v301→v302）
- ユーザー「ここでは指値同値を踏まえた損益額・スコア・理想・推奨になってる？」→ **なっていなかった**（08-02bは表示専用の独立列にとどめた方針）。AskUserQuestionで**「0円で算入して繋ぐ」＋「到達・E成立には数えない」**を確定。
- **モデル**: 同値＝「そのαなら指値が刺さらず取引していない」。**到達(entered)・E成立(decided)・損切り率・利確率からは外し、最終損益だけ0円で母数(h2Cnt/h2Vals)に残す**＝🔁応用α換算の「無エントリー0円算入」と同規約。結果、平均最終損益＝**「そのαを置いた1機会あたりの期待値（刺さらなかった分も含む）」**になり、これが理想α選定の土俵になる。
- **実装**: `_elFillEqCountAt`（08-02bの件数関数）を**単一記録の述語`_elFillEqAt(s,item,a,adoptA)`へ置換**＝評価と表示の単一源。`_elH2EvalByFn`に**第4引数`fillEqZero`**を追加し、trueのとき同値記録を`fillEqN++; h2Cnt++; h2Vals.push(0); return;`で早期returnする。返り値に`fillEqN`を追加＝**同値列は評価が数えた件数をそのまま表示**（二重計算しない）。
- **trueを渡すのは3箇所だけ**: `_elBaseAlphaPick`のfull（★選定・基本α）／`_elSpecialAlphaPick`のsweep（★選定＋応用α表の表示・同一オブジェクト）／基本α詳細表の`_h2ByA`（表示）。**浮き足%スイープ・RN加算ボード・`_elAddAlphaDetailV2`は未指定＝従来どおり**（適用範囲はα詳細表2つ・ユーザー決定）。
- 基本α表の**到達率列を`e.eRate`（H1評価）→`_h2r.eRate`へ**＝★ゲートと同じ評価源に統一。配線前は両者一致していたので、この変更単体では見え方は変わらない。
- **既知の未対応**: 頻度列と頻度ゲートの分母（`_elEnteredDays`/`_elEnteredCells`）は同値を除いていない＝同値だけの日もまだ到達側に数える。`_elEnteredDays`は他所でも使う共有関数なので今回は触らず。スコア列は08-02bから引き続き旧H1基準のまま（ユーザー決定）。
- 検証: 合成46記録（素28件＋応用〇18件・OS最大を意図的に偏らせた分布）で実ブラウザ実測。
  - **評価関数の直接比較**（同一プールでfillEqZero false/true）: α=8/10/12/14 の各点で ①`fillEqN`＝手計算の同値件数と一致（6/6/4/2）②`entered`・`decided`が同値件数ぶんちょうど減る（24→18/16→10/9→5/4→2）③`h2Sum`が同値記録の実損益ぶんちょうど減る（−4,200/−4,200/−2,800/−1,400）④**`h2Cnt`は不変**＝0円で母数に残っている、を全点で確認。
  - **表の描画**: 基本α表のE成立・到達率・同値・平均/Σが上の評価値と完全一致。E成立0件/同値1件の行（16円）も0円表示で破綻なし。応用α表も同値列が投入分布と一致（9円5件・11円3件・13円3件・7円2件）。
  - **★の移動**: 同じ母数で理想αを新旧両方式で計算 → **旧8円（到達86%・平均+429円）→ 新7円**。8円は同値6件を外して到達率64%＝下限70%割れで脱落。推奨は理想−1で7円→6円。応用αも理想8円・推奨7円。console 0。

### 2026-08-02d 記録帳のヘッダーに「📊 銘柄別記録」導線を新設（sw v300→v301）
- ユーザー「記録帳から入れるようにして」＝08-02cでホームのボタンを撤去し入口がニュース一覧1本になったので、記録帳側に入口を作る。
- **app-06 `EntryLogView`で`onSelectStock`を受け取るようにした**（`_ref_elv2.onSelectStock`・従来はapp-08から渡っていたのに未destructureで死にpropだった）。ヘッダー行の右端（＋新規の左）に青系ボタンを追加。
- **銘柄タブを選んでいるときだけ表示**（`onSelectStock && !_isAllStock && !_isSigTotal && _selStock`）＝💰損益／📡シグナル総合では銘柄が定まらないので非表示。色はホームにあった旧ボタンと同じ`#EFF6FF`/`#BFDBFE`/`#1565C0`＝同じ行き先だと分かるように。
- 動線: 押す→app-08の`onSelectStock(銘柄)`が`sn_shv_stock_v1`に銘柄を控えて`setShowEntryLog(false)`＋`setShowStockHistory(true)`→`StockHistoryView`が**mount時のuseState初期化子**（app-07.js:3992）でそのキーを読んで選択銘柄に合わせる。
- **既知の制限（未対応）**: app-07.js:3992は`allStocks.indexOf(v) >= 0`で弾くので、**マスター(custom.stocks)に無い銘柄**（記録帳のticker listは記録側にしか無い銘柄も`extras`として拾う）でジャンプすると`allStocks[0]`にフォールバックする。通常運用の銘柄はマスターにあるので実害は想定薄。
- 検証: 実ブラウザ（合成16記録・JX金属8件/フジクラ8件）。①💰損益タブと📡シグナル総合ではボタン非表示・銘柄タブでのみ表示を確認。②フジクラ→押す→`StockHistoryView`が開き`sn_shv_stock_v1`="フジクラ"。③JX金属で再実行→ビューの銘柄`<select>`の値が"JX金属"＝**選択銘柄が引き継がれる**。④ブラウザの戻るで記録帳へ復帰。console 0。

### 2026-08-02c ホームの「📊 銘柄別記録」ボタンを撤去（sw v299→v300）
- ユーザー「ここの銘柄別記録ボタンは不要」。app-08 `App` のホーム見出し行から該当ボタン（`setShowStockHistory(true)`）だけを削除。state・`StockHistoryView`本体・履歴トークン`stockhistory`はすべて残す。
- **撤去後の入口は「ニュース一覧の記事内・銘柄チップ」1本だけ**（app-07 `NewsHistoryView` の`onJumpToStock`→app-08.js:1199で`setShowStockHistory(true)`）。
  - **`onSelectStock`（app-08.js:1162でEntryLogViewへ渡している）は死にprop**＝app-06のEntryLogView側が一度も読んでいない（grep済み）ので入口にならない。「記録帳の銘柄タップから入れる」は誤り。
  - 履歴トークン`"stockhistory"`は`applyHistoryToken`（pushStateのstate駆動）で、URLハッシュからは開けない＝戻る/進むでの復元専用。
  - app-04.js:5475の`onJumpToStock`は日別ページ内の銘柄チャートタブ切替で別物。
- 検証: 実ブラウザでホームのボタン列が［今日／📖エントリー記録帳／📰ニュース一覧／📝メモ・アイディア一覧／＋予定／🔍／⚙️］になり銘柄別記録が消えたことを確認。console 0。

### 2026-08-02b α詳細表に「同値」列（指値同値）を新設＋推奨αマージンを 理想−2 → 理想−1（sw v298→v299）
- ユーザー「こういうデータについて、指値同値を考慮するようにしたい」「あと、損切りの概念も以前変えたから、そこについても考慮したい」。AskUserQuestionで4点確定。
- **損切りの棚卸し（結論＝スコア列以外は移行済み・今回は触らない）**: 損切り率(最終)・利確率(最終)・最終損益・★/理想の判定は`_elH2EvalByFn`→`_elIsStopFinal`→`_elRideVals().stoppedLoss`＝**終値撤退方式（2026-07-27）に移行済み**。**スコア列だけ`_elBaseAlphaEval`（H1まで・ライン接触で負け＝旧概念）**のままで同じ行の他の列と土俵が違う。実測: 損切り6%/利確71%の行は最終基準なら87だが表示88、損切り17%/利確67%の行は最終基準78に対し表示71＝**行の優劣（3円と5円）まで入れ替わる**。`_elH2EvalByFn`は最終基準scoreを既に返している（app-06.js:1633）が表は`e.score`（app-06.js:2554）を出している＝直すなら参照の付け替えだけ。**ユーザー決定＝今回はスコア列に触らない**（★選定にスコアは不使用なので実害は表示のみ）。→ 直す場合の未処理項目としてここに記録。
- **指値同値（新規）**: 判定の正本`_elFillRisk`(app-05)は「その記録の採用α」基準で、α総当たり系には意図的に非配線（同関数のコメントで明文化）。掃引αごとに判定が変わるので**新関数`_elFillEqCountAt(recs, aiOf, alphaOf)`＋セル`_elFillEqCell(n)`をapp-06に新設**（`_elH2EvalByFn`の直後）。判定＝`_elOsMaxAll(s)`（OS1〜3高値の最大・アウトカム盲目）が掃引αとちょうど一致＝予定EPに触れただけで一度も上抜けていない。株数シミュの`_fillEqN`と同規約で「採用αと掃引αが一致し、かつ実約定済み(`_elIsEntered`)」は約定の証拠につき数えない。
- **配線＝到達率の右に独立列「同値」**（ユーザー決定＝「同値除く」で既存の数字を書き換えるのではなく素の件数を出す）。基本α詳細表`_elBaseAlphaDetailV2`・応用α詳細表`_elTotalAlphaSectionV2`の2つ（列構成が同一なので両方）。**到達率・E成立・損益・★選定には非配線＝推奨αのロジックは不変**。0件は薄いダッシュ・1件以上は指値同値バッジ(`_elFillRiskNode`)と同じ緑。※浮き足%スイープ・RN加算ボードは同じ列立てだが今回の適用範囲外（ユーザー決定）＝列構成がここだけ1列多くなる。
- **`_EL_ALPHA_OFFSET` 2→1**（ユーザー決定）: 推奨α＝理想α−1。同値リスクをαごとに数字で読めるようになったので一律マージンを薄くする。※このオフセットは**αを下げてフィルしやすくする**マージンなので、値を小さくすると推奨αは理想αに近づく＝**同値リスクは増える方向（保守化ではない）**。この向きを確認したうえでのユーザー決定。表示文言はすべて`_EL_ALPHA_OFFSET`を参照しているので「（理想 8円 −1）」等は自動追従。推奨αはフォーム/EPナビ/本日採用α/シミュへ流れるため、実際に置く指値が1円上がる。
- 検証: 合成40記録（素24件＋応用〇16件・OS最大を意図的に偏らせた分布）で実ブラウザ実測。基本α表の同値列＝5円1/6円2/7円1/8円5/9円2/10円4/11円1/12円3/13円1/14円2/15円1/16円1件＝**投入分布と完全一致**（0〜4円は該当なしで「—」）。応用α表も6円1/7円2/8円1/9円4/10円1/11円2/12円1/13円3/14円1件で一致。推奨表示は「推奨基本α 7円（理想 8円 −1）」「推奨応用α 8円（理想 9円 −1）」＝オフセット1が効いている。**理想行の同値が最多（基本8円=5件・応用9円=4件）で推奨行は1件**＝オフセットの狙いが列で可視化できている。表幅＝自然幅649px（表示枠1042px）で余裕あり・ページの横スクロール0。console 0。

### 2026-08-02 📡シグナル総合に各シグナルのタブを新設（RN加算の右／sw v297→v298）
- ユーザー要望「シグナル総合タブの中、RN加算より右に各シグナルタブも欲しい。各シグナルの中で株価帯別でこれまでと同様の分析内容が見れる感じ」。AskUserQuestionで4点確定＝**①フラット＋区切り線 ②帯ピル先頭に「すべて」 ③全シグナルを件数降順 ④選択帯(bandSel)は💴株価帯別タブと共有**。
- **タブ生成（app-06 EntryLogView）**: `_SIG_TAB_DIV`（センチネル`"__sigdiv__"`）と`_sigTotTabs`を`_sigAxisGroups`直後に新設＝`_SIG_TABS`＋区切り＋`_sigGroupsAll.map(g => ["sig:"+g.key, g.label, g.recs.length, true])`（件数降順は`_buildSigGroups`の並びのまま）。タブバーの`_isSigTotal?_SIG_TABS:_tabs`を`_isSigTotal?_sigTotTabs:_tabs`へ。区切りは幅1pxの`<div>`（`alignSelf:stretch`）で、mapの先頭で早期returnして描く。4要素目`true`＝シグナルタブの印で、**絵文字剥がし（先頭スペース区切りのslice）を通さない**＝シグナル名にスペースが入っても切れない。件数バッジ付き・`_EL_BASE_MIN_N`(10)未満は「参考」＋淡色（銘柄別のシグナルピルと同じ扱い）。
- **中身**: `sigSub.indexOf("sig:")===0`分岐で`_bandAxisBody(_stGrp.recs, true, {withAll:true, sigLabel:_stGrp.label})`＝💴株価帯別と**同じ関数を再利用**（帯ピル→`_groupPanel`）＝分析内容が二重管理にならない。シグナルが見つからない（改名/削除で消えた）ときは空メッセージ。
- **`_bandAxisBody(pool, cross, opts)`に第3引数optsを追加**: `withAll`＝帯ピルの先頭に`{key:"all", label:"すべて", recs:pool}`を足す／`sigLabel`＝グループ見出しに`🎯 シグナル名 ・ `を前置。「すべて」は必ず最大件数になるので**bandSel=null時の「件数最多へフォールバック」がそのまま既定として効く**＝分岐の追加が要らない。帯基準頻度`_bandSpanSel`は`/^b\d+$/`判定なので"all"では自動的にundefined（記録スパン）＝正しい。空メッセージも"all"のときだけ「記録がありません」に切替（「この帯の」は不適当なため）。
- 母数は`_sigGroupsAll`＝`_v2recsAllData`（データ算入・全銘柄・期間ドロップダウン準拠）由来で💴株価帯別と同一。**複数タグの記録は各タグに算入**＝タブの件数を足すと総件数を超えうる（`_buildSigGroups`の既存仕様どおり）。
- 検証: ローカルHTTP＋合成36記録（4シグナル×3帯×3銘柄）で実ブラウザ確認。タブ行＝[株価帯別/損切り/浮き足%/RN加算/|1px区切り/底つきライン(14)/指標線底抜け(10)/寄り足下値(9)参考/レアシグナル(3)参考]。シグナルタブ→帯ピル[すべて(14)/💴〜4000(5)/💴4001〜5000(4)/💴5001〜(5)]・見出し「🎯 底つきライン ・ すべて（14件・銘柄3種・銘柄横断）」・分析セクション（推奨基本α詳細/記録一覧等）描画。**帯共有**＝4001〜5000を選択→別シグナルタブ→💴株価帯別タブ→さらに別シグナルタブまで保持を実測。データ0件時もエラー無し（区切り・シグナルタブとも非表示）。console 0。

### 2026-08-04 各シグナルタブに「① 底抜けの選択肢別」ピルを追加（帯ピルの下・sw v329→v330）
- ユーザー質問「シグナル総合の各シグナルで、底抜けの選択肢ごとのデータは見れる？」→**見られなかった**。各シグナルタブの中身は`_bandAxisBody`＝株価帯でしか割れず、`_groupPanel`も`useDet=false`呼びなので「詳細:」プルダウンすら出ない。底抜けで割れるのは①銘柄別タブの🏷詳細タグ別（銘柄内・全シグナル横断）②シグナル別集計の「詳細:」プルダウン（**名前ベースでb/k/fを区別しない**）だけで、「全銘柄横断×シグナル別×底抜け選択肢別」は存在しなかった。AskUserQuestionで**帯ピルの下に底抜けピルを足しAND絞込**に決定（切替トグル／置き換えは不採用）。
- **実装（app-06 EntryLogView）**: `_bandAxisBody(pool, cross, opts)`のoptsに**`bSigKey`**を追加。渡したときだけ帯ピルの下に`_subTabBar`をもう1段描く。`sigBSel`state（`"__all__"`/`"d:名前"`/`"__none__"`）を新設。読み取りは正本の`_elSigDetailSec(r.signal, bSigKey).b`（app-05）。
  - **選択肢の作り方**: マスター`custom.sigDetails2[シグナル].b` ∪ そのシグナルの全記録に実在する`.b`（設定から消した過去の選択肢も拾う）。**pool全体から作るので帯を切り替えてもピルの並びが動かない**（件数だけ変わる・0件も出す＝その帯に無いこと自体が情報）。`.b`が空の記録が1件でもあれば末尾に「未選択」。
  - **底抜けは単一選択**（`_EL_SIG_SECS`の`b`は`multi:false`）＝1記録は1バケットにしか入らず、**件数の合計が母数を超えない**（🏷詳細タグ別の重複算入とは違う）。
  - シグナルを切替えて選択中の底抜けがそのシグナルに無ければ`"__all__"`へ自動フォールバック。見出しは`🎯 シグナル ・ 帯 ・ ① 底抜け名`、銘柄種数も絞込後で数え直す。**頻度の分母`_bandSpanSel`は帯のまま据え置き**＝「この帯で、この底抜けは何営業日に1回か」を見たいため。
  - `bSigKey`未指定なら従来どおり＝**💴株価帯別タブは不変**（底抜けピルも出ない＝実測で確認）。
- 検証: ローカルHTTP＋合成4記録（底抜けA×2／底抜けB×1／未選択×1）で実ブラウザ確認。ピル行＝[すべて(4)/わかりやすい底抜け(2)/だましの底抜け(1)/未選択(1)]＝**2+1+1=4で重複なし**。「わかりやすい底抜け」を押す→見出し「🎯 底つきライン ・ すべて ・ ① わかりやすい底抜け（2件・銘柄1種・銘柄横断）」＝母数が2件に絞られる。💴株価帯別タブに底抜けピルが出ないことも確認。console 0。

### 2026-08-05b 保有足の数え方＋実現損益欄の表示整理（sw v336→v337）
- **保有時間の off-by-one 修正**（ユーザー指摘「OS1で撤退したら1分、OS2で撤退したら2分では？」）。`_elRideVals.exitD`は**EP足からの“距離”**（EP足で手じまい＝0）なので、`_elHoldMinNode`がそのまま出すと1本ぶん少なかった。**表示だけ`exitD + 1`**にして「建てた足も1本と数える」に。⚠️`exitD`自体は時間かぶり判定など他のロジックが使うので触っていない。
  - 数え方は**建てた足から数える**（EP=OS2・H1で手じまい→OS2とOS3の2本＝2分）。「撤退したOSの番号＝分数」ではない＝建玉より前の足は保有していないため。EP=OS1のときは両者一致する。
- **採用α値(`tradeAlpha`)を実現損益欄→α値欄へ移設**。旧: 実現損益の左に小さな「α13」チップ(`_tradeAlphaChip`)。新: α値欄の既存2行表記（種別ラベル＋値）の下に破線区切りで**「採用 / 〇円」**を同じ書式で追加（`_elAlphaTypeCell` app-05）。計画αと実際に建てたαが同じ欄に縦に並ぶ。チップの呼び出しは表4箇所（app-02 EntrySignalSection/WeeklyPnlPanel明細・app-04 取引テーブル/本日の損益データ・app-06 記録一覧）から撤去。`_tradeAlphaChip`本体とEntryLogCard(app-05:9280)での使用は残置。
- **100株換算の下段を「通常の文字」に＋グレードバッジ追加**。旧: 9px・#94A3B8の薄い1行。新: 金額は主表示と同じサイズ・`_elPnlColor`の色、単位の「100株」だけ9pxグレー。**バッジは通常スケール`_profitGradeFromPnl`（A+=2500円）**で判定＝実額側の`_profitGradeFromPnlReal`（10倍）とは別物なので、同じ取引でも上下で文字が変わる（例 実額-8,400円=Ⓔ／100株-1,400円=Ⓕ）。これは画面の2本の凡例どおりで正しい。`_elRPnlDispW`(app-05)・`_wkPnlCell`(app-02/app-04)・`_amtCell`(app-02)・実エントリー記録フッター(app-04)に反映。
- **既存バッジの検算**（ユーザー「2枚目の表のグレードバッジはすべてあってるか確認して」）: EP/H1/H2＋合計＋実現損益の全13箇所を凡例と突き合わせて**全部正しい**ことを確認（EP+700=Ⓒ／H1 1,600=Ⓑ／H2 0=Ⓓ／-900=Ⓔ／2,100=Ⓐ-／合計H2 2,800=Ⓐ+／実現-8,400=Ⓔ・+2,400=Ⓒ・合計-6,000=Ⓔ）。修正なし。
- 検証: 合成2記録で実ブラウザ確認。α値欄=`基本13円 採用14円`／`基本13円 採用0円`・実現損益欄=`Ⓔ -8,400円 / Ⓕ 100株 -1,400円`（αチップは消滅）・フッター=`損益合計 -6,000円 Ⓔ / Ⓕ 100株 -1,000円`・保有=`exitD:1`に対し表示`2分`（+1が効いている）。console 0。

### 2026-08-05 実エントリー欄のE-OSを「入(Entry足)／出(Exit足)」の2段に（sw v335→v336）
- ユーザー要望「撤退足がOS何かも入力できるようにしたい。OS1〜5からEntry足・Exit足をそれぞれ選択する形」。UI4案（A:2段ボタン／B:1本のバーで範囲選択／C:入＋保有本数／D:足ブロック側で指定）から**A**を選択。
- **実装（app-05 EntryRecordForm）**: 従来の`E-OS [1][2][3]`（`entryOsNo`）を **`入 [1][2][3][4][5]` / `出 [1][2][3][4][5]` の2段**へ。**入も1〜3→1〜5に拡張**（OS4=H1・OS5=H2。実際の建玉が計算上のEPより後ろになることがあるため）。新フィールド **`signal.exitOsNo`**（1〜5・未選択null）。
  - **出は入より前を選べない**（`disabled`＋淡色）。入を後ろへ動かして出が前になったら**出を自動で外す**。
  - `<label>`ではなく`<div>`で組んでいる＝labelの中のbuttonがクリックを二重に拾うのを避けるため。
- ⚠️ **保存するだけで、まだどこにも使っていない**。保有時間(`_elHoldMinNode`←`_elRideVals`)と「うち損切り」(`_elHoldIsStop`)は**従来どおり計算上の手じまい位置**から出している。実データ基準への切替は別途（切り替えると過去記録＝`exitOsNo`未入力の扱いを決める必要がある）。
- 検証: 実ブラウザで新規フォームを開き `E-OS | 入 1 2 3 4 5 | 出 1 2 3 4 5` の2段描画を確認。操作テスト＝**入=3→出の1,2が無効／出=4を選択→青枠で選択／入=5に変更→出1〜4が無効になり選択済みの出=4が自動解除**。console 0。
  - なお保存の往復（`exitOsNo`が書かれて読み戻る）は**フォームの必須入力バリデーションに阻まれ端から端までは通していない**。読み書きの行は直上の`entryOsNo`と同じ式で、`entryOsNo`は種データから「実E」マーカーが描画されることを実測して確認済み。

### 2026-08-04e 利確/同値/損失の件数を「実現損益の符号」で数えるよう修正（sw v334→v335）
- ユーザー指摘「明らかに損失1件なのに0とされているのはなぜ？ 実現損益では次足期待度関係ないよ」。**そのとおりで判定基準の取り違えだった**。
- **原因**: 2026-08-04cで入れた件数は`_elWinBucket`基準＝**計算上の手じまい位置**で判定していた。`_elWinBucket`はEP足から`_epNextExpAt`（次足期待度）を見て「×/損切り済/未設定＝ここで降りる」と辿るため、**実現損益が-8,400円でも計算上は利が乗った所で降りた扱い→「利確」**になっていた。損益合計（実現損益）と数え方の基準が食い違っていた。
- **修正**: 利確=実現損益>0／同値=実現損益===0／損失=実現損益<0。**実現損益が未記録の記録はどれにも数えない**（損益合計にも入っていないため）。集計は`_elRealPnlPair`(app-05)の`real`を使う＝損益合計と同じ単一源。
  - **「うち損切り」は`_elHoldIsStop`**で判定＝「値が損切り値ぶん逆行したか」という**価格の事実だけ**を見る（`_epResolve`の到達位置と損切り値の比較で、期待度は一切見ない＝ユーザーの指摘に反しない）。損失の**内数**なので、表示側の`_cL`は`cLoss`そのまま（旧`cLoss+cStop`は二重計上だったので同時に修正）。
  - `cTri`（△バケット）は実現損益ベースでは意味が無いので削除。
- ⚠️ 週間表・記録帳の「利確/△/確定損/損切り」列は**従来どおり`_elWinBucket`（計算上）のまま**＝EP/H1/H2損益と同じ土俵で比べる列なので変えていない。**実現損益ベースなのは実エントリー記録フッターのこの1行だけ**。
- 検証: 合成3記録（-8,400円／+2,400円／0円）で実ブラウザ確認。**「利確 1件 / 同値 1件 / 損失 1件」**（修正前は「利確 2件 / 損失 0件」）・損益合計-6,000円と整合。`_elHoldIsStop`はEP足が採用αから15円逆行したケースでのみtrueを返すことも直接評価で確認。console 0。

### 2026-08-04d 選外銘柄を独立カードから本日の損益データの表の中へ（sw v333→v334）
- ユーザー「選外銘柄、本日の損益データと別枠に見えすぎ。いい案ない？」→ 3案（A:同じ表に差し込む／B:カードだけ1枚に／C:折りたたみ）から**A**を選択。
- そもそも**主表と選外表は`_pbHeadTr()`（列見出し）と`_pbRow()`（行）を既に共有**していた＝別枠に見えていたのはカード・見出し・注記・列ヘッダーを二重に出していたから。
- **実装（app-04 DayView）**: `_pbOutEl`（独立Card）を廃止し、`_pbMainEl`のtbody末尾へ **区切り行`__outsep__`（colSpan13・上罫線`2px #C7D2FE`＋地色`#F8FAFF`＋注記）→ 参考合計 → 選外銘柄行** を差し込む。`_pbOutStatOf`/`_pbRealRawOf`/`_pbEntRawOf`/`_pbOutRowOf`の定義を`_pbMainEl`の**前**へ移動（中身は不変）。行キー（`__out__`+銘柄／`__outtotal__`）も従来どおりなので**明細展開は主表と連動しない**。
  - 合計との混同対策は区切り行に集約＝「上の合計には足さないでください」を太字で残し、行ラベル色は従来の藍色`#4338CA`のまま。
  - 主表が0件のときのメッセージは「（下の「選外銘柄」の行を参照）」に微修正。
- 結果: **カード1枚・列ヘッダー1組**になり、選外の数字が主表と同じ列の下に縦に揃う。見出し/注記/列ヘッダーの重複ぶん縦も詰まる。
- 検証: 合成3記録（フジクラ=本日の取引銘柄／IHI・川崎重工=候補プールだが未選択・`includeInTotal:false`）で実ブラウザ確認。**選外を含む表は1つだけ**・thead 13列が1組・tbody行順＝`フジクラ → [区切り行] → 参考合計 → IHI → 川崎重工`。旧カード見出し`📅 選外銘柄`は消滅。console 0。

### 2026-08-04c 実エントリー記録フッターの損益合計を実額へ＋勝敗表記を件数内訳に（sw v332→v333）
- **バグ修正（ユーザー指摘「損益合計の計算違ってない？」）**: すぐ上の合計行は実額（-6,000円）なのにフッターの損益合計は**100株換算（-1,000円）**を出していた。2026-08-04の実額化で`_trEntryAgg.realSum`（app-04:5207で`÷株数×100`していた）を直し漏れていた。
  - `_trEntryAgg`に**`realSumRaw`（実額）/`realHasSh`**を追加し、集計は`_elRealPnlPair`(app-05)に委譲＝表の合計行と同じ単一源に。フッターは**実額を主表示＋下に小さく「100株 −1,000円」**、ランク`_profitGradeFromPnlReal`にも実額を渡す（実額スケール＝A+25000円と整合）。
- **「成功/失敗 N勝N敗」→「利確N件 / 同値N件 / 損失N件（うち損切りN件）」**（ユーザー指定の表記）。**同値は0件なら出さない・損切りも0件なら括弧を出さない**。位置は損益合計の**下**へ（フッターを横並び→縦積みに変更）。
  - 判定は**`_elWinBucket`基準**＝週間表の「利確/△/確定損/損切り」列と同じ（利確=win+tri／同値=even／損失=loss+stop／うち損切り=stop）。**実現損益の符号ではなく計算上の損益（値幅・損切りルール適用後）で数える**点に注意＝損益合計（実現損益）とは別基準。旧「N勝N敗」も`_elDynResult`＝計算上基準だったので、そこは変えていない。
  - `_trSuccessCount`/`_trFailCount`は撤去（`_trEntryAgg`の`ok`/`ng`は残置）。
- 検証: 合成2記録（600株で-8,400円／600株で+2,400円）で実ブラウザ確認。フッター**損益合計 -6,000円／100株 -1,000円**が表の合計行と一致（修正前は-1,000円と食い違い）。件数は「利確 2件 / 損失 0件」＝**同値0・損切り0は非表示**。表示式の分岐は`利確2/同値2/損失4（うち損切り1）`・`利確0/損失4（うち損切り2）`も直接評価して確認。console 0。

### 2026-08-04b 実エントリー欄のOS自動入力＋取引タブの欄の整理（sw v331→v332）
- **Entry-OS値/Exit-OS値を自動入力に**（app-05 EntryRecordForm）。ユーザーは一度「OS欄は不要」と言ったあと「やっぱり不要ではない。自動入力にできる？」に変更＝**撤去はせず自動化**。`useEffect([fPriceIn, fPriceOut, fLevelPrice, fEntered])`で**OS＝価格−水準線値**（符号は水準線比＝上なら↑/下なら↓/同値は符号なし）。実現損益の`⚡自動計算`(価格×株数)と同じ作り・同じ位置に置いた。
  - 手入力の`<input>`＋符号トグルは廃止し、**読み取り専用の表示**（`⚡自動`バッジ付き）に。**価格か水準線が空のときは何もしない**＝手入力時代の保存値がそのまま出る（消さない）。保存は従来どおり`entryOsVal`/`entryOsSign`/`exitOsVal`/`exitOsSign`なので、app-06の規律遵守分析（建玉ズレ／実Exit-OS）は**むしろ入力漏れが減って母数が増える**。
  - 価格（入り）・価格（出）は**横並び＋各132px**に縮小し、それぞれの右隣にOSを置いた（入り→Entry-OS／出→Exit-OS）。
- **取引タブ（app-04 DayView）の整理**（すべてユーザー指示）:
  - 見出し「エントリー記録」→**「実エントリー記録」**（app-04:5679。※銘柄別記録タブ側の「🎯 エントリー記録」(app-02:4452)は別物なので**変えていない**）。
  - **「α値シミュレーション」欄を撤去**（`VirtualAlphaCalc`の呼び出しと`_trVirtByStk`の組み立てごと削除）。部品(app-05 `VirtualAlphaCalc`)は残置。
  - **「🎯 本日の推奨基本α値（簡略・銘柄別）」欄を撤去**（`_simpleAlphaEl`と`_alphaBoardStks`等の組み立てごと削除＝毎レンダーの計算も走らない）。部品`_elBaseAlphaSimpleBoardV2`(app-06)は残置＝記録帳側は不変。
  - **並び替え**: `_pbMainEl(本日の損益データ) → _pbOutEl(選外) → _wkMainEl(今週の損益データ) → _soukatsuEl(本日の総括)`。今週を本日の直後へ、総括を一番下へ。選外は本日の損益データの続きの表なので本日側に付けたまま（＝今週は「本日の一式の真下」）。記録0件時の早期returnも`_wkMainEl, _soukatsuEl`へ揃えた。
- 検証: 実ブラウザ。フォーム＝水準線4487・価格4501/4515で **Entry-OS `⚡自動 ↑14`／Exit-OS `⚡自動 ↑28`**（元の手入力値と一致）・実現損益−8,400円・価格2欄は同じ行(y一致)で各132px。取引タブ＝`実エントリー記録`あり／`α値シミュレーション`と`本日の推奨基本α値（簡略`は**本文から消滅(indexOf=-1)**／並びは本日の損益データ→今週の損益データ→本日の総括の順を実測。console 0。
- ⚠️ また Service Worker のキャッシュで旧app-04.jsが出続けた。`unregister()`＋`caches.delete`のあと**クエリ付きURLで開き直す**まで反映されなかった（`location.reload()`だけでは足りない場面がある）。

### 2026-08-04 実現損益を「実額」主・「100株換算」を下段へ（ランクのスケール不一致も修正／sw v330→v331）
- ユーザー「実際では100株以外での取引が多く、実際の損益額も見たい。100株換算はこれまで通りほしい」。データは既に全部あり（`signal.realizedPnl`+`realizedPnlSign`／取引紐付けなら`item.pnl`・株数`signal.shares`）で、**表示のときに`÷株数×100`していただけ**だった＝入力の追加は不要。
- **バグだった点**: 実現損益のランクは専用の`_profitGradeFromPnlReal`（**実額スケール＝通常グレードの10倍・A+=25000円/E=-1〜-9999円**・画面の凡例もこれ）なのに、**エントリー記録・取引テーブル・今週の損益データは100株換算値を渡していた**＝凡例と1桁ずれたランクが出ていた（例: 実額-7000/500株→表示-1400にEが付く）。一方で上部の「💰実現損益」バッジ・本日の損益データ・記録帳一覧は実額を渡しており、**同じ列名で基準が混在**していた。実額主に統一してこれを解消。
- **共通部品（app-05）**: `_elPer100Of(v, s)`＝100株換算（株数未入力は**null**＝換算しようがないので下段を出さない＝換算済みのフリをしない）。`_elRealPnlPair(s, item)`→`{real, per100, shares}`。`_elRPnlDispW(v, grade, valW, showZ, sub)`に**第5引数sub**を追加（下段に小さく「100株 -1,400円」・null/未指定なら従来どおり1段＝実現損益以外の欄は不変）。`_elTotAccum`のgetに**`realPair`**を追加＝`t.realRaw`(実額合計)/`t.realHasShares`も埋まる（従来の`t.real`=100株換算合計はそのまま）。`_elCalcStats`に**`sumPnlRaw`/`realHasShares`**を追加（`sumPnl`=100株換算は不変＝既存の読者に影響なし）。
- **直した表（同じ列を持つもの全部）**: エントリー記録`EntrySignalSection`の行と合計（app-02）・今週の損益データ`WeeklyPnlPanel`の日別/週合計`_sumRow`と明細フッター`_detailTotRowFor`（app-02）・取引テーブルの行と合計（app-04）・本日の損益データの行/合計/銘柄合計（app-04・元から実額なので下段の追加のみ）・記録帳一覧（app-06）。`_wkPnlCell`/`_amtCell`にもsub引数を追加。
- **あえて変えていない**: 週間サマリー（app-06 `_elWeeklySummary`系の`_get.real`）はEP/H1/H2（100株ベースの動的値）と目標額を横並びで比べる表なので、**実現損益も100株換算のまま**にしている（実額を混ぜると比較が壊れる）。
- 検証: 合成3記録（500株で-7,000円／200株で+800円／株数なしで+300円）で実ブラウザ確認。行＝`E -7,000円/100株 -1,400円`・`C +800円/100株 +400円`・`C +300円`（**株数なしは下段なし**）。合計＝`E -5,900円/100株 -700円`が **エントリー記録・今週の損益データ（週合計/日別/明細フッター）・取引タブ・本日の損益データで全部一致**。console 0。
- ⚠️ 検証中の落とし穴: Service Workerが**途中版のapp-05.jsを掴んだまま**で、`_elCalcStats`の新フィールドだけ古いという状態になった（行の下段は出るのに合計だけ旧値）。`getRegistrations().unregister()`＋`caches.delete`してから再読込で解消。sw版数は最後に上げる運用のままで正しい。

### 2026-07-30d 他の表も横幅を点検＆詰め（期間集計表・本日の損益データ・記録一覧／sw v296→v297）
- ユーザー「他にも同様にすべき表がないか、アプリ内をチェックして。冗長な余白があるところ」。実ブラウザ（viewport 1100・合成84記録）で**全画面の`<table>`を自然幅（`width:max-content`）で実測**し、表示枠と突き合わせて棚卸し。
- **直した3つ**:
  - **期間集計表（記録帳📆期間タブ／銘柄タブ→期間）**＝全体損益と同じ長い小書きが残っていた → `_thPSub`（折り返し＋maxWidth 74px）＋文言短縮＋padding 5→4px。**761→636px（−125px）**。
  - **本日の損益データ（日別ビュー→取引・app-04）**＝最終損益列の小書き「○途切れで手じまい・( )=△含む」がnowrapで列を押し広げていた → 折り返し可＋「○途切れで手じまい ()=△」へ。**889→868px**（残りは`_pbTh`の明示width＝銘柄120/詳細損益150/タグ120で決まっており余白ではない）。
  - **記録一覧テーブル `_recTable`（アプリ内で最も横長）**＝14列前後あるのに左右padding 6px → 4pxへ。**925→854px（−71px）**。
- **問題なしと確認**: 株価帯別(603)・EP位置スイープ(559)・曜日別(556)・週間サマリー(587)・シグナル総合の各ボードは表示枠1022pxに対し十分な余裕。ホーム/日別ビューの他タブは表なし。
- **既知（無害と確認・未変更）**: 明細カード内のH1/H2ミニ表（`_elHoldStackInner`）は`tableLayout:fixed; width:241px`に対し内容が251px＝10px分だけセル内で溢れるが、祖先にスクロールは発生せず（実測 over 0）。桁揃えのための固定幅なので触らない。
- 検証: 上記の実測値はすべて修正前後で同一データ・同一viewportで測定。console 0。

### 2026-07-30c 全体損益（期間別）の横スクロール解消＝表幅を約4割圧縮（sw v295→v296）
- ユーザー指摘「横スクロールしないで済むように幅を詰めれるのでは？」。**幅を決めていたのは中身ではなくヘッダの小書き**だった: `oth`が`whiteSpace:nowrap`なので「○が途切れた所で手じまい・( )=△含む」等が1行のまま列幅を押し広げていた（実測: 到達109/利確125/同値121/損切り156/最終損益168/指値同値120px）。
- **`_othSub(txt)` を新設**（app-06 `_ovPnlTbl`内）＝小書き用の共通span: `whiteSpace:normal` ＋ `maxWidth:74px` ＋ `margin:0 auto` で**2行に折り返す**（thのnowrapは主見出しにだけ効かせる）。
- **小書きを短縮**（詳細は各列のtitleツールチップに残す・利確にもtitleを新設）: EPに乗った件数＝E成立→「EPに乗った＝E成立」／利益で手じまい・E成立母数→「利益で手じまい」／±0で手じまい・E成立母数→「±0で手じまい」／上=ライン起因／下=それ以外の負け→「上=ライン起因／下=その他」／○が途切れた所で手じまい・( )=△含む→「○途切れで手じまい ()=△」／上=件数／下=除外後の損益→「上=件数／下=除外後」。
- **左右paddingを6→4px**（`oth`/`otd`）。列の削除・値の丸め・計算式の変更は一切なし＝**表示情報は不変**。ドリルダウンの入れ子テーブルも同じ`_headTr`を使うので同時に細くなる。
- 検証: 実ブラウザで同一データの自然幅（`width:max-content`）を測定＝**941px → 593px（−348px・−37%）**。ユーザー実データ相当の長い金額（「（A+ +153,600円）」「C +1,206,000円」「差額-19,900」等）を流し込んでも**635px**。viewport 820px（箱742px）でも横スクロール無しを確認・console 0。`_HScrollBox`は狭い画面用にそのまま残置。

### 2026-07-30b 全体損益（期間別）の行展開をドリルダウン（マトリョーシカ）化（sw v294→v295）
- ユーザー要望「週別で週をタップ→まず日別、そこから日をタップ→その日の記録。月別なら 月→週→日→記録」。従来はどの粒度でも1タップで取引記録に飛んでいた。
- **`_lvlRows(gg, xs, exs, pfx)` 再帰**（app-06 `_ovPnlTbl`内）: 段の粒度`gg`で記録をグループ化し行を作る→展開時、次の段があれば**同じ列構成の入れ子テーブル**（`_NEXT_GRAN` = month→week→day）を出し、最小段（日）で従来の取引記録テーブル`_recTable`を出す。日別トグルは日→記録で従来と同じ。
- **段の粒度を渡す形に**: `_bizDaysIn(k, gg)` / `avgCntLine(cnt, days, gg)` / `reachAvg2(rn, days, gg)` / `cntCell(..., gg)` / `reachCell(..., gg)`（省略時は表の粒度＝従来の呼び出しと互換）。ヘッダ行は `_headTr(gg)` に切り出して外側と入れ子で共用（先頭列の見出しだけ日/週/月で変わる）。
- **展開状態 `ovExp` を単一キー→パスのマップへ**（`"2026-07"` / `"2026-07>2026-07-27"` / `"…>2026-07-30"`）＝親を開いたまま子・孫を開ける。`_recTable`のkeyPfxもパス単位にして衝突を防止。
- **不変**: 合計行（tfoot）・母数・各セルの計算式・`_aggKeys`由来の日数/※参考除外。入れ子は表示だけの話で数字の出所は同じ関数。
- 検証: 実ブラウザで合成6記録（7/30×2・7/28・7/22×2・6/15）— **月別**: 2026/07→週別(7/27〜7/31・7/20〜7/24)→7/27〜7/31→日別(07-30・07-28)→07-30→取引記録2件、**週別**: 週→日別→記録、**日別**: 日→記録（従来どおり）。合計行は6件/4日で不変・console 0。

### 2026-07-30a EPナビ早見カードもRN加算を自動判定（採用α切替などでEPを組み直したとき）（sw v293→v294）
- ユーザー質問「EPナビ、早見でも自動でRN加算してくれる？たとえば早見で基本αを応用αに切り替えたときなど」→ **していなかった**。早見カードのインライン編集は `rn` を据え置いたままEPを組み直すため、切替後の予定EPが…41〜49／…91〜99でもRNが乗らず（逆に対象外になっても乗ったまま）、計算フォームの自動判定と食い違っていた。
- **新helper `_epnApplyRnAuto(item)`（app-04・`_epnComputeEp`の直後）**: RN“前”EP（水準線＋base-levelα＋浮き足）で `_elRnAutoFrom`(app-05・記録フォーム/計算フォームと同じ単一源)を引き、rn/rnUsed/epを差し替えて返す。`rnAuto === false`（手動）・水準線≤0・判定不可(null)・変化なしは元のitemをそのまま返す＝無駄な保存をしない。
- **適用先＝αが動く早見カードのインライン編集**: 採用α切替(`onSetSpecialUsed`)・基本α値(`onSetBase`)・応用α値(`onSetSpecial`)・③起点(`onEditK`)・④その他(`onToggleF`)・ライン併存(`onSetLineCoexist`)。
- **手動規約を計算フォームと統一**: カードで〇×/数値に触ると `rnAuto:false`（自動停止）。RN欄の右のラベルが「自動」⇄「↺自動」に切り替わり、**どちらもタップで即再判定**（「自動」タップは本変更より前に作った既存カードを乗せ直す用）。
- **計算フォームの読込も `e.rnAuto === true` → `!== false`**＝rnAuto未設定の旧カードを✎で開くと自動判定が効く（エントリー記録の`_migRnAutoOn`と同じ「未設定＝自動」）。
- **開いただけでは書き換えない**（描画時の自動保存はしない）＝既存カードは編集か「自動」タップで乗る。
- 検証: 実ブラウザで実カード操作（水準線5201・基本α5・本日の採用応用α値40）— ①基本α→応用α切替で**RN9が自動で乗りEP5241→5250** ②基本αへ戻すとRNが自動で外れEP5206 ③RN〇を手動で押すとrnAuto:false・rn5・ラベル「↺自動」 ④手動のままα切替してもrn5据え置き（EP5246）⑤「↺自動」でrn9・EP5250へ復帰 ⑥rnAuto未設定の旧カードを✎で読込→計算フォームが「自動判定中」＋9円 ⑦「自動」ラベルのタップで旧カードが5241→5250。console 0。

### 2026-07-29f 記録帳📆期間タブの期間集計表にも「同値」列（sw v292→v293）
- ユーザー「よろしく」＝2026-07-29eで見送った期間集計表にも同じ列を入れる。**利確の右**に同値（件数＋対E成立%・グレー、金額不明があれば小書き）＝全体損益（期間別）と同じ位置・同じ中身。
- **`_ratesOf` に even / unk を追加**（`stopsOf` の evenN/unkN と**同じ判定・同じ優先順**＝2表で必ず同じ数になる）: even＝decided かつ 非損切り かつ `main===0`／unk＝decided かつ 非損切り かつ `main==null`。既存の take/stop/soft/win は不変。展開行の `colSpan: 9→10`。
- 検証: 同じ合成5記録（利確/損切/損失(見切り)/同値/金額不明）で**両表が同一値**（利確1件・20%／同値1件・20%＋金額不明1件／損切り率20%／見切り率20%）・列数10・展開行colSpan=10・console 0。

### 2026-07-29e 全体損益（期間別）に「同値」列を新設＝到達と件数が閉じるように（sw v291→v292）
- ユーザー指摘「到達件数と、利確・損切り/損失件数の合計が合わなくない？」。調査結果＝**第4のバケツ「同値（最終損益ちょうど±0）」がどの列にも出ていなかった**（`stopsOf`のコメント自身が「E成立母数＝利確＋損切＋損失＋同値」と書いていたが表示先が無かった）。ユーザー提示画面で 7月54−(44+3+5)=**2件**／6月45−44=**1件**／5月35−34=**1件**／合計134−130=**4件** が全て同値。2026-07-29cで到達＝E成立を表に出したことで初めて可視化された差。
- **利確の右に「同値」列を新設**（ユーザー指定の位置・app-06 `evenCell`）: 件数＋率（対E成立・グレー）。0件は「—」。
- **`stopsOf` に evenN / unkN を追加**: evenN＝`main===0`／unkN＝**損切り以外で撤退足の終値が未入力＝金額を出せない記録**（従来どこにも出ず、これも差の一因になり得た）。unkN>0のときだけ同値セルに「金額不明◯件」を小書き（tooltipで「終値を入れれば該当バケツに入る」と明記）。これで **到達＝利確＋損切＋損失＋同値＋金額不明** が必ず閉じる。
- 展開行の `colSpan: 9→10`。ヘッダtooltipにも4バケツの関係を明記。記録帳📆期間タブの期間集計表は列構成が率主体（損切り率/見切り率）で件数の足し算が見えないため対象外。
- 検証: 実ブラウザに5記録（利確+900／損切−1,000／損失−400／同値0／金額不明＝EP足のみで後続足なし）を投入 → 到達5件に対し **利確1・同値1（金額不明1件）・損切1・損失1** で一致・合計行も同じ・展開行 colSpan=10・console 0。同値と金額不明の判定は実ロジック（`_elHoldFinalParts`/`_elIsStopFinal`）で個別に実測して確認。

### 2026-07-29d 記録フォームの損益計算を終値撤退方式へ追従（EP損益・想定値幅・内部勝敗／sw v290→v291）
- ユーザー指摘「新規エントリー記録画面の損益計算が最新じゃないかも。損切り額の概念」。同じ画面でEPチップは **-900円**（終値基準・2026-07-29に修正済み）なのに、下の**EP損益（100株換算）欄は -1,600円**（旧式 -(高値−α)×100＝ラインで約定する前提）を出していた＝保存後の表・集計（撤退足の終値ベース）とも食い違い。
- **原因は3つの取り残し（すべてEntryRecordForm・app-05）**:
  1. 予定損益/想定値幅effect（v2分岐）が `高値−α ≥ 損切り値` で旧式に分岐 → **終値(epConf)基準に一本化**。終値未入力のときだけ旧式を保守的フォールバックとして残す（EPチップ`_epPnlChip`・`_elRideVals`と同じ倒し方）。
  2. 旧記録用の「OS1高値＋想定値幅→予定損益」effectが**v2フォームでも走って**いた → `if (isV2Form) return;`。①EP=OS1で旧式の額に上書き（＝今回の-1,600円の直接原因・②のeffectが後勝ち）②EP=OS2/3ではOS1高値<αのため予定損益を0で上書き、の二重の壊し方をしていた。
  3. 内部勝敗fResultのeffectが**ラインに触れた時点で無条件ng** → `_elDynResult`(app-05:3682)と同じ判定順（終値優先・終値不明のときだけライン接触でng）へ。
- **EP損益欄の条件も `epIdx>0`→`epIdx>=0`**＝v2は常にEP足から直接計算（EP=OS1だけがfPlan経由＝effectの実行順に依存していた）。
- 影響: 表示だけでなく**保存値 plannedPnl も正しい額になる**（`_elDynPlanned`は終値がある限り保存値を使わないので既存記録の集計は元から正・フォームの見た目だけがズレていた）。旧記録（非v2）の計算は`_elDynPlanned`の旧記録パスが旧式のままなので**あえて変更なし**（正本と揃える）。
- 検証: 実ブラウザで新規フォームに指摘のケース（水準線5201・α5・損切り15・OS1高値21・確定値14）を投入 → チップとEP損益欄が**どちらも-900円**で一致（修正前は欄だけ-1,600円）。派生ケースも実測 = ①終値0（触れたが利益側）→**+500円・「（損切り）」ラベルなし** ②EP=OS2（OS1未達・OS2高値21/確定値14）→-900円 ③終値未入力→-1,600円（保守的フォールバック）。console 0。

### 2026-07-29c 期間表の「到達」を【EPに乗った件数＝E成立母数】へ（sw v289→v290）
- ユーザー確認「EPに乗った分でいい」。同日の 2026-07-29「有効な到達」（③到達足の次足期待度が×/損切り済/未設定を除く）を**撤回**＝乗ってはいる記録なので数える。7月＝46件→**54件**（＝画面に併記していたE成立と同数）。
- **全体損益（期間別）`_ovPnlTbl`（app-06）**: 専用集計 `reachOf` を廃止し、到達セルへ **`stopsOf(x).wn`（＝右隣の利確/損切り/損失の分母 E成立母数）をそのまま渡す**＝分母が構造的に食い違わない。`reachCell` の第5引数 `eN`（「E成立◯件」小書き）は常に同数＝冗長になったので撤去。
- **記録帳📆期間タブ 期間集計表（app-06）**: `_reach` を `_elIsValidReach` フィルタ → **`rr.ok + rr.ng + rr.draw`**（同じ行の利確率・損切り率・見切り率が使う `_ratesOf` の母数そのもの）。
- **`_elIsValidReach`（app-05・2026-07-29に新設）は削除**＝利用者が0になったため。単純到達 `_epReachedAt`（×見送りも数える・成立率/時間帯別など9箇所）は従来どおり不変。
- ヘッダ小書き「有効なEP到達件数」→ **「EPに乗った件数＝E成立」**、titleも①②のみの定義へ（両表）。到達率の分母は従来どおり件数（全記録）。
- 検証: 実ブラウザに合成4記録を投入（①乗って勝ち ②×見送り後に到達 ③未達 ④乗ったが到達足の次足期待度×）→ エンジンで judge/decided を実測（②③のみ除外）し、**両表とも到達＝2件**（旧・有効到達なら1件／単純到達なら3件）・E成立小書きは消滅・KPI「E成立2件」と一致・console 0。

### 2026-07-29a 既存記録もRN加算を自動判定に＋「RNまたぎ加算」→「RN加算」へ改名（sw v288→v289）
- ユーザー指示「既存のエントリー記録でRN加算が自動になっていないものは自動に」「名前はRN加算へ」。
- **移行 `_migRnAutoOn`（app-01 migrateData末尾・returnの直前）**: 全記録 `charts[*].signals` の `signal.rnAuto` を **true** に。一回性フラグで**この移行より後に手動へ倒した記録（rnAuto:false）は二度と踏まない**。フラグ後も **rnAuto未設定**（2026-07-20b以前の記録が旧端末から後から同期された分）は毎回true補完＝条件ベースで冪等。**rnUsed/rnVal/alphaVal/ep は書き換えない**＝開いて保存し直すまで過去の損益・分析は不変。
- **記録フォーム（app-05 `_useStateRNA`）**: 初期値を `isEdit ? (rnAuto===true) : (rnAuto!==false)` → **`initSig.rnAuto !== false`（未設定＝自動）** に一本化。2026-07-20bの「既存記録は自動を止める」決定は撤回。明示的なfalseだけ手動を維持（従来どおり〇×/数値に触ると自動OFF・「↺自動」で復帰）。
- **改名**: app-04/05/06 の「RNまたぎ加算」「RNまたぎ」→ **「RN加算」**（UIラベル・ツールチップ・📡シグナル総合のサブタブ「🔢 RN加算」・候補一覧見出し・コメント計49箇所）。FILEMAP索引も追随（変更ログの過去記述は履歴なので据え置き）。関数名（`_elRnAdd`/`_elRnAutoAt`等）とデータキー（rnUsed/rnVal/rnAuto）は不変。
- **対象外**: EPナビ早見カード（app-04 `e.rnAuto === true`）は従来どおり保存済みカードを開いても自動が効かない＝指示は「エントリー記録」のため据え置き。
- 検証: 実ブラウザ（127.0.0.1:3457・SW解除して最新ファイルを読ませた上で）で**migrateData実測** — 未設定/false/true の3記録が全てtrue・rnUsed/rnVal不変・再実行で「移行後の手動false」は維持し「未設定」だけ補完・空データでも例外なし・実マウントconsole 0。

### 2026-07-23o 1日平均グレードの分母を「営業日」に統一（取引実日数→_elBizDaysOf・sw v254→v255）
- ユーザー「営業日ベースに寄せて」。2026-07-23nの分母 `_elActiveDays`（取引実日数）を **`_elBizDaysOf(recs, data)`（記録スパンの営業日数＝`_elBizSpanDays`・全体損益`_bizDaysIn`の営業日ベースと統一）** に差し替え。`_elActiveDays`(app-01)は削除。
- **全9呼び出し更新**: app-02（`_totDays`/`_rowDays`）・app-04（`_pbTotDays`/`_wkRowDays`）・app-06（`_frDays`/`_pkDays`/分析パネル`_osFilRecs`／集計KPIは旧`_entDays`→`_elBizDaysOf(rs,data)`）。holiSetは`_buildHolidayDateSet(data.trades,(data.custom||{}).eventCategories)`で内製。**単日=1で不変・スパン0時は合計にフォールバック**（判定側の`days>0?…:合計`）。
- 検証: app-01/02/04/06 V8 parse OK＋`_elBizDaysOf`単体（月〜金=**5**・単日=1・空=0・木〜翌木=**6**[土日除外]）＋`_elActiveDays`残存0＋実マウント（console 0）。実データの見た目はユーザー実機。

### 2026-07-23n 複数日合計のグレードを全表で「1日平均」に統一（記録帳KPI・今週の週合計・共有関数）（sw v253→v254）
- ユーザー「エントリー記録帳などアプリ全体でもチェックして」。監査（専任エージェント＋精査）でper-day目盛りのグレードを複数日合計に当てている箇所を**17＋共有関数1**特定→全て1日平均化。
- **新helper `_elActiveDays(recs)`（app-01・`stripHtml`直後）**＝集計対象記録の異なる取引日数（単日/1記録は1→不変で安全）。これを除数に `Math.round(合計/日数)` でグレード判定（**表示は合計のまま**）。
- **共有 `_elDetailPnlStackNode`（app-05）**に`days`引数追加（詳細損益EP/H1/H2の合計グレードの元・内部の`_elHold2RefSuffix`へもdays伝播）。
- **今週の損益データ 週合計**（app-02 `WeeklyPnlPanel`の`_sumRow`/`_detailTotRowFor._amtCell`／app-04 `_wkRow`＋`_pnlDetailTableEl` totRow[`expRecs`基準]）＝最終/実現/詳細損益を`_elActiveDays`で1日平均化（**単日行・本日の株価帯単日展開はdays=1で不変**）。
- **記録帳KPI（app-06 EntryLogView）**＝集計タブ(既存`_entDays`)・期間タブ(`_pkDays`)・指値同値(`_frDays`)・分析パネル(`_elActiveDays(_osFilRecs)`)の最終/実現損益カードに`days`を渡す。
- **不変**: 全体損益(期間別・2026-07-23m済)・本日/取引/カレンダーの単日・1記録・死コード`_grpTable`(未配線)。
- 検証: 5ファイルV8 parse OK＋`_elActiveDays`単体（空/null→0・重複→1・3日→3）＋`_elDetailPnlStackNode`6引数＋実マウント（console 0）＋差分レビュー（`expRecs`はL5955 `var expRecs=(records||[]).slice()...`で実在＝記録配列と確認）。分母は「取引実日数」（全体損益の営業日ベースとは僅差・粗いグレードでは実害なし・厳密統一も可）。実データの見た目はユーザー実機。

### 2026-07-23m 全体損益（期間別）の複数日合計行はグレードを「1日平均」で判定（sw v252→v253）
- ユーザー指摘「A〜G+は1日あたりの目盛りなので、複数日の合計にそのまま当てると常にA+化して無意味」。AskUserQuestionで「1日平均で判定」を選択。
- **days（除数）を引数化**（後方互換＝未指定なら従来の合計判定）: app-05 `_elHold2RefSuffix(mainSum,refSum,refCnt,days)`／app-06 `_yenN(v,cnt,days)`・`_yenNR(v,cnt,ref,refCnt,days)`。days>0のとき **`Math.round(合計/days)`（＝1日平均）をグレード判定に使う（表示は合計額のまま・（）内参考も同基準）**。
- **配線（app-06 `_ovPnlTbl`＋別の期間別テーブル）**: `pnlCell`(最終損益)・`realCell`(実現損益)・`friskCell`(指値同値除外後) が持つ `days`（=`_bizDaysIn`／`avgDayLine`と同じ営業日数）を `_yenN`/`_yenNR` へ。別テーブル(6904/6905)は `dn`。**日別行は days=1 で従来と同値**。**KPIカード・per-signal行（1日平均を出さない箇所）は対象外＝合計判定のまま**（1記録の実現損益グレード6006も不変）。
- 検証: app-05/06 V8 parse OK＋days配線8箇所を実ソースで確認＋グレード妥当性（合計+128,200/56日＝+2,289→**A−**／2026-07=A+／2026-05=B・旧合計額ならA+）＋実マウント（console 0・`_elHold2RefSuffix`4引数）。実データの見た目はユーザー実機。

### 2026-07-23l グレードを9段(A+〜G+)に細分化＋Q→Z統合＋ノーシグナル=DNF/有効シグナルなし=Z（sw v251→v252）
- **9段グレード（ユーザー設計）**: 損益/実現損益のグレードを A〜G の7段から **A+/A−/B/C/D/E/F/G−/G+ の9段**へ（D=0中心に対称・両端A/Gのみ±分割）。`_profitGradeFromPnl`（損益: A+≥2500 / A−2000〜2499 / B1000〜1999 / C1〜999 / D0 / E−1〜−999 / F−1000〜−1999 / G−−2000〜−2499 / G+≤−2500）と`_profitGradeFromPnlReal`（実現損益＝10倍スケール: A+≥25000…G+≤−25000）を書換（app-05）。`_GRADE_STYLE`/`_GRADE_DESC`/`_GRADE_DESC_REAL`にA+/A−/G−/G+追加（旧A/Gはエイリアス保持）＝赤(利益)→グレー(0)→緑(損失)ランプ。
- **Q→Z統合**: 「E基準未達で損益なし(Q)」を **Z（取引なし）に統合**。`_qZeroCell`＝「Q ー円」→「Z ー円」、app-04 `_pbBadge("Q")`→`_pbBadge("Z")`。全凡例からQ削除（app-02×2 `_renderGradeLegend2Row`／app-04 `_trLegendPairs`＋`grades`配列＋mkRow）。
- **ノーシグナル=DNF / 有効シグナルなし=Z**: 早見表(app-04:3299)の最終損益欄のタグ日を、旧タグ名バッジ→**`_elTradeTagMarker(c)`**（ノーシグナル→グレー「DNF」ピル`_dnfBadge`／それ以外の取引:タグ→Z丸バッジ・タグ名はtooltip）。共用関数`_dnfBadge`/`_elTradeTagMarker`はapp-05（`_qZeroCell`直後・hoistでapp-04から呼出）。**今週の損益データ（per-day集約）はタグ名維持**（複数銘柄混在のため今回は据置）。**別系統の手動評価セレクタ`GRADES`(app-01:80)は不変**。
- 検証: app-02/04/05 V8 parse OK（SW unregister＋caches消し＋fetch reload）＋**グレード2関数の全境界スモーク全pass**（A+〜G+/Z・損益/実現損益 各18ケース）＋実マウント（root描画・console 0・`_GRADE_STYLE["A+"]/["DNF"]`存在・`_elGradeBadge18("A+")`描画）。**DNFは丸凡例に3文字入らないためピル専用＝凡例には非掲載（セルのtooltipで表現）**。実データの見た目はユーザー実機。

### 2026-07-24 全体損益（期間別）/期間集計の到達列に「1日平均〇件」を2行で追加（sw v260→v261）
ユーザー要望「到達欄にも1日平均を（欄が狭いので『1日平均』『〇件』の2行で）」。**app-06.js の2つの期間集計表**。①**`_ovPnlTbl`「💰全体損益（期間別）」の`reachCell`**＝引数に`days`追加＋新ヘルパー`reachAvg2(rn,days)`（到達÷営業日数・`Math.round(rn/days*10)/10`＝件数列`avgCntLine`と同丸め・整数は整数表示・日別`g==="day"`と0件は非表示）を到達件数/率の下に2行（「1日平均」「〇件」）で追加。呼出2箇所に`days`を渡す（日別行=`dn`・合計行=`_ovTotDays`＝旧3引数目のstyleを4引数目へずらす）。②**「📆期間集計」表(6903)**も同型2行を到達セルにインライン追加（`dn`/`gran`/`_reach`）。件数列は元々1日平均あり＝到達列も揃えた。検証=V8 parse OK＋表示式実測（46/17→2.7・64/22→2.9・39/18→2.2・合計149/57→2.6・60/20→"3"整数・日別/0件→非表示）。

### 2026-07-24 今週の損益データ（日ごと集約）の取引タグは「全銘柄が取引なしの日」だけ表示（sw v259→v260）
ユーザー指摘「最終損益欄のノーシグナル等は全銘柄がそうである場合のみ表示すべき（集約表なのに1銘柄でも取引があると誤解）」。**app-04.js `_wkMainEl` の日別行のみ**（v246で追加した`_wdTradeTags`集約・[[2026-07-23f]]）。`_wdTradeTags`の収集を **`if (_wkEntCnt(_wkByDay[_wd]) === 0)` でゲート**＝その日エントリーした銘柄が1つも無い（＝全銘柄が取引なし）ときだけ「取引:」タグを集約表示、1銘柄でもエントリー有りなら非表示（旧＝いずれかの銘柄にタグがあれば表示）。表示は全銘柄のタグの和集合（例「有効シグナルなし・ノーシグナル」）。`_wkEntCnt`=`_elIsEntered`ベース＝ノーシグナル銘柄はrecs無し(0)・有効シグナルなし等の未エントリー記録も0。週合計行は元々tradeTags非渡し（不変）。バッジtitleも更新。ユーザー選択＝AskUserQuestion 3案（全銘柄取引なしの日だけ[採用]／全銘柄同一タグの日だけ／集約表からは撤去）。検証=V8 parse OK＋`_elIsEntered`実測（entered:true→true/false→false）＋ゲート再現（記録なし→0=表示・エントリー混在→1=非表示・全未エントリー→0=表示）。

### 2026-07-24 本日の取引銘柄チップを銘柄コード昇順で自動整列（sw v258→v259）
ユーザー要望「左から銘柄コードが早い順に（SUMCO→古河電工→安川電機）」。**app-04 `_rotPickerBar`（本日の取引銘柄バー・app-04:5238付近）のみ**。`rotStocks.map` を **`_rotSorted.map` に変更**＝`_rotCodeOf(stk)`=`custom.stockCodes[銘柄名]` を数値化（`parseInt(String(c).replace(/\D/g,""),10)`・未登録は`Infinity`）→`rotStocks.slice().sort()` で**コード昇順・同/無コードは名前順**。表示順のみ整列（rotStocks本体・_rotView/dailyStock等のロジックは不変）。**コードは設定→銘柄管理で登録した`custom.stockCodes`（名前キー）が前提＝未登録銘柄は末尾**。EPナビ側の日替わり`<select>`(app-04:4719・別rotStocks)は今回対象外。検証=V8 parse OK＋比較関数をユーザー銘柄コード(3436/5801/6506)で実行＝任意入力順→[SUMCO,古河電工,安川電機]・コード無しは末尾。

### 2026-07-23k 不算入行の文字濃度を0.65に＋本日の取引銘柄チップにノーシグナル銘柄（0）表示（sw v250→v251）
- **不算入行の濃さ（app-05 `_elNotInclRowStyle`）**: 不算入(includeInTotal===false)行の opacity 0.62→**0.65**（α詳細表の参考行と同じ・ユーザー要望「詳細データ表と同じ」）。スルーは0.6据置。全記録テーブル共通の行スタイルなので銘柄別記録/取引テーブル等すべてに反映。
- **本日の取引銘柄チップ（app-04 `_rotPickerBar`）**: `_rotHasTradeTag(stk)`＝`charts[銘柄_日付].chartShapeTags`に「取引:」カテゴリ（ノーシグナル/有効シグナルなし等）があるか。記録0件でもこのタグが付いた銘柄はチップに**（0）**表示（記録ありは従来どおり（件数））。
- **実現損益0円のグレード表示は「Zのまま（現状維持）」＝変更なし**（AskUserQuestionでユーザー選択。審議/見送り/不算入は無エントリー＝Z＝取引なし）。
- 検証: app-04/05 V8 parse OK（fetch cache:reload）＋opacity0.65/スルー0.6据置＋チップ（0）分岐を実ファイルで確認。実データの見た目はユーザー実機。
- **未了（相談中）**: ノーシグナル「取引:」バッジを損益データ表（📊本日の損益データ/銘柄ページ/記録帳💰損益）へ展開＝これらは記録のある銘柄しか行に出さない（`_pbStks=Object.keys(_pbByStk)`）ため、ノーシグナル銘柄を行として追加する必要があり別途方針確認。

### 2026-07-23j 候補（日替わり）銘柄は「本日の取引銘柄」未指定日でも既定でデータのみ（合計除外）に（sw v249→v250）
- ユーザー報告「古河電工が日替わり銘柄になったのに合計算入が既定ON」。原因＝2026-07-22iで入れた**未指定日カーブアウト**（その日にdailyStockを指定していないと候補も既定ON）。AskUserQuestionで「候補は常にデータのみ＋集計も揃える（B案）」を選択。
- **撤回した2箇所（app-05）**: `_isDataOnly`（集計側・3140付近）の `if (!_ds) return false;` と `_indDataOnlyCand`（記録フォーム既定・6516付近）の `if (!_dsInd) return false;` を削除。以後どちらも `stock !== dailyStock[date]`（未指定日は dailyStock=="" なので候補は全てデータのみ＝合計除外）。**指定銘柄本人のみ算入**。手動override(totalOverride in/out)＞明示includeInTotal＞自動判定 の優先順位は不変。
- **影響**: グランド/銘柄横断の合計（`_elInclTotalAmt`経由＝カレンダー日次・ホーム月次・損益ダッシュボード・今週・被り母数等）で、**未指定日の候補記録（includeInTotal未設定の旧記録も含む）が合計から外れる**＝合計損益が変わりうる（ユーザー選択B）。分析母数（`_elInclData`/`_elInclTotal`）は不変＝α等の分析には残る。残る不変条件は『候補プール空なら現行一致』のみ（『未指定日一致』は意図的に撤回）。
- 検証: app-05 V8 parse OK＋新版ソースから`_isDataOnly`を抽出し9シナリオ単体テスト全pass（非候補=算入／候補・未指定日=データのみ[新]／候補=指定銘柄本人=算入／候補・別指定=データのみ／明示includeInTotal=ON=算入／override in・out／空プール=不変）。実データの合計はユーザー実機。

### 2026-07-23i α詳細表の「条件を満たさない参考行」の薄字を濃く（opacity 0.4/0.45→0.65・sw v248→v249）
- ユーザー指摘「前提条件を満たさない行の文字が薄すぎて見づらい・もう少し濃く」。α詳細表の総当たり行は前提条件（到達率/E成立/頻度/損切り率/黒字）を満たさない行を`opacity: pass ? 1 : X`で淡色表示していたが、X=0.4（一部0.45）は薄すぎた。show_widgetで0.4/0.55/0.65/0.75を並べて提示→**0.65**を採用（★行=opacity 1との区別は残す・未達バッジで「どの条件で落ちたか」は元々分かるので濃くしても意味は崩れない）。
- **変更（app-06.js・3箇所＝表示中のα詳細表すべて）**: `_elBaseAlphaDetailV2`(2615・基本α)／`_elTotalAlphaSectionV2`(2195・応用α)／`_elBaseAlphaSummary`(2499・🎯推奨基本α値の期間まとめ)の `opacity: pass ? 1 : 0.4`（2499は0.45）→ **0.65**。共有テーブルなので株価帯別/銘柄別/シグナル別の全モーダル（EPナビ・記録フォーム・記録帳・app-04 `_PbDayBandReco`帯別）に一括反映。**未配線の`_elAddAlphaDetailV2`(2695/2713)は画面に出ないため据置**（0.4のまま）。
- 検証: app-06 V8 parse OK（**SW unregister＋caches全消し＋fetch cache:reload**で確実に新版取得＝preview初回のSWがstale-while-revalidateで旧版を返すため）＋opacity 0.65が3件・0.45残0・誤変換0.655なしを実ファイルで確認。実データ（参考行だらけの表）の見た目はユーザー実機。

### 2026-07-23h 記録フォームのα値📊詳細表に「株価帯別／銘柄別」トグルを追加（sw v247→v248）
- ユーザー指摘「この詳細表は株価帯別とその銘柄だけの両方がトグルで見れるのでは？」。記録フォーム(EntryRecordForm・app-05)のα値セクションの📊詳細表（基本α/応用α共通モーダル`_modalEl`）は従来「全体／この記録のシグナル」の2択のみ＝どちらも**この銘柄だけ**で、株価帯別が無かった（帯別トグルは「本日の採用α値」の`表を参照`=`_ElDayAlphaPair`だけに存在＝2026-07-22i）。AskUserQuestionで「帯別/銘柄別トグル＋銘柄別の中に既存の全体/シグナルのサブトグルを残す」案を採用。
- **実装（app-05のみ）**: 新state `_alTblPool`（"band"=株価帯別/"stock"=銘柄別・既定band・📊ボタン(`_tblBtn`/応用αインライン)を開くたび`_setAlTblPool("band")`でリセット）。モーダルの母数行に最上段トグル`_alPoolToggle`（💴 株価帯別（帯ラベル）／🏷 銘柄別（銘柄名））を追加＋`_scopeToggle`（全体/この記録のシグナル）は`!_alUseBand`＝銘柄別のときだけ表示。株価帯別プールは`表を参照`と同一ロジック＝`_pbDayBandOf(data,fStock,fDate)`→`_pbBandPoolFor(data,idx,fDate)`（銘柄横断・前日まで・データ算入・材料日除外）。頻度分母は`_pbBandBizDays`を`_elBaseAlphaDetailV2`/`_elTotalAlphaSectionV2`の第6引数spanOverrideへ渡す（銘柄別時はundefined＝記録スパン）。帯不明/材料日/帯0件は株価帯別ボタンdisabled＋自動で銘柄別へフォールバック（注記「株価帯が未判定/材料日…」等）。**共有モーダルなので基本α・応用αの両方の詳細表に反映**。閲覧のみ（行タップ取込なし＝onPick/curSel引数は渡さない）。**app-05からapp-04のトップレベル`_pb*`ヘルパーをグローバル参照**（連結・load順で解決）。
- 検証: 全8ファイルV8 parse OK（fetch cache:reload＝SW回避）＋実マウント（root描画44KB・console 0・依存グローバル`_pbDayBandOf`/`_pbBandPoolFor`/`_pbBandBizDays`/`_pbBandLabel`/`IS_TOUCH`/detail関数を解決）＋帯計算スモーク（前日終値なし=idx null→銘柄別フォールバック／手動帯idx=1→ラベル「4001〜5000」・プール/頻度算出・例外なし）。実データ（帯をまたぐ実記録の見た目・件数）はユーザー実機。

### 2026-07-23g 古河電工を日替わり銘柄(rotatingStocks)に組み込む＋EPナビ固定表示の古河電工ハードコード除外を一般化（sw v246→v247）
ユーザー指示「コードで自動組み込み」。**①app-01.js `migrateData` に一回性移行 `_migFurukawaRotating`**＝`custom.stocks`に古河電工が実在すれば`custom.rotatingStocks`へ追加＋`custom.epnStocks`(EPナビ固定表示)から除去・フラグ`d._migFurukawaRotating`で冪等（ユーザーが後で設定UIから外せる）・in-place。**②app-04.js `EpNaviPanel` の epnStocks既定(4491-4495)の`s!=="古河電工"`ハードコード除外を`rotatingStocks`参照(`_epnRot.indexOf(s)<0`)に一般化**＝日替わり銘柄は固定表示の既定から自動除外（`rotStocks`の日替わり列へ回る）。日替わり銘柄は日別ページで個別タブを作らず「📅日替わり」タブに集約（既存2026-07-22・設定→📊データ・銘柄→📅日替わり銘柄でトグル`custom.rotatingStocks`）。検証=app-01/04 V8 parse OK＋`migrateData`合成でrotatingStocks追加/epnStocks除去/冪等/未実在はスキップ/既存は重複追加せず。

### 2026-07-23f 予定EP計算もその日の採用α値ベースに＋早見表・今週の損益データに「取引」タグ（ノーシグナル/有効シグナルなし）バッジ（sw v245→v246）
2つの続き実装（ユーザー指示）。**①予定EP計算も その日の採用α値ベースに**（app-05.js `EntryRecordForm`）＝`_fBaseAInput`(6598)/`_fSpecialA`(6599) の推奨α`_autoBaseA`/`_refSpecialA`フォールバックを廃止＝新規は その日の採用α値のみ・無ければ基本α0／応用αは基本α入力＝入力欄デフォルトと一致（v245で入力欄だけ変えたのを予定EPにも波及）。**②早見表＋今週の損益データの最終損益欄に「取引」カテゴリタグ（ノーシグナル/有効シグナルなし等）を淡いグレーバッジ表示**（app-04.js）。判定＝`chartShapeTags` の `取引:` プレフィックス（v244で「ノーシグナル」を`取引`カテゴリへ移動済み・カテゴリ全体対応で将来のタグも自動）。**早見表 `StockQuickRefTable`(3298)** ＝銘柄別（`c2.chartShapeTags`）を最終損益欄冒頭で判定→バッジ。**今週 `_wkMainEl`** ＝日別行で全銘柄集約（`_wdTradeTags`・**ノーシグナルの銘柄はsignals無しで`_wkByDay`(recs)に含まれないため`_pbCharts`直参照**）→`_wkRow`に`tradeTags`引数追加＋最終損益ノードを`_pnlNode`に wrap してバッジ併記（`_pbMainEl`の同型セルと2箇所マッチするので`_wkRecsM`詳細損益をcontextに含めて限定）。検証=app-04/05 V8 parse OK＋`StockQuickRefTable`実マウント(ノーシグナル/有効シグナルなし各2＝最終損益欄＋既存タグ欄)＋`DayView`実マウント(今週の損益データ日別行 各1)。

### 2026-07-23e 記録フォームのα入力欄デフォルトを「その日の採用α値」のみに＋推奨α値の右にその日の採用α値を表示（sw v244→v245）
ユーザー指示。**app-05.js `EntryRecordForm` の基本α/応用α**。①`_baDefault`/`_spDefault` を `epNaviDayAlpha`/`epNaviDaySpecialAlpha`（＝その日の採用α値・`_epnDayAlphaGet`/`_epnDaySpecialAlphaGet`）**のみ**に（推奨α`_autoBaseA`/`_refSpecialA`フォールバックを廃止）＝入力欄デフォルトはその日の採用α値のみ・未設定なら空（placeholder「推奨基本α/応用α」→「ー」）②基本α/応用α入力欄の value の推奨αフォールバックを空文字に③推奨基本α値/推奨応用α値サマリーの右に「その日の採用α値 N円 or ー」バッジを追加（青#E0F2FE/茶#FFEDD5）。**予定EP計算 `_fBaseAInput`/`_fSpecialA` は既存維持**（欄が空のとき従来どおり推奨α/基本αで値を出す＝EPプレビューは変えない）。自動入力useEffectは`_baDefault`経由で連動＝その日の採用α値が無ければ自動入力なし（欄空・手入力）。検証=`EntryRecordForm`実マウントで その日の採用α値3→基本α入力欄value="3"・「その日の採用α値 3円」表示／未設定→「その日の採用α値 ー」（対称の応用αも同コード）。

### 2026-07-23d チャート形状タグ「ノーシグナル」を「チャート形状」→「取引」カテゴリへ移動＋既存記録を一括移行（sw v243→v244）
ユーザー指示。**app-01.js `migrateData` に一回性移行 `_migShapeNoSignalToTrade` を追加**（`return d` 直前）＝①マスター `custom.chartShapeCats` の「チャート形状」配列から「ノーシグナル」を除去し「取引」へ追加 ②全記録 `charts[ck].chartShapeTags` の `"チャート形状:ノーシグナル"→"取引:ノーシグナル"` を付け替え。タグは「カテゴリ:名前」形式・区切りは半角`:`（`stripCat`＝`/^[^:]+:/`と同じ）。**条件ベース冪等**（「チャート形状」に「ノーシグナル」が無ければ no-op）・「取引」カテゴリが無ければ作成・in-place mutate（`_migLineCoexist`と同型）。タグ管理は `makeShapeTagPoolHandlers`(app-02)＝`chartShapeCats`{cat:[names]}＋loose `chartShapeTags`。検証=`migrateData` 合成データで カテゴリ移動／記録付替（他タグ不変）／冪等／取引カテゴリ新規作成 を確認。※早見表・今週の損益データへの「ノーシグナル」バッジ表示は別途（前回決定=淡いバッジ・早見表＋今週）。

### 2026-07-23c DayView（取引テーブル）の今週の損益データ欄より下＝「α比較・深掘り」＋「本日のデータ分析」を削除（sw v242→v243）
ユーザー要望「取引テーブルの今週の損益データ欄より下の、深堀り欄以下のセクションはすべて不要」。**app-04.js `DayView` から2セクションを削除**＝①「📊 α比較・深掘り」（`_benchEl`＝定義＋Fragmentから除去）②「📊 本日のデータ分析」IIFE（📍EP位置別／📈EP→OS5ホールド検証／📊銘柄別OS値分析／🔗OS連鎖分析）。今週の損益データ欄（`_wkMainEl`）までは残す＝Fragmentは `_pbMainEl, _simpleAlphaEl, _soukatsuEl, _wkMainEl` に。取引フォームのモーダル（`EntryRecordForm`・showForm時）は不変。IIFE（約120行）はPythonで行削除（CRLF保持・境界assert）、`_benchEl` はEditで処理。未使用化する `_elDayStockBenchV2`/`_elEpPosSectionV2`/`_elOsChainSection` 等は他ファイル定義なので無害。検証=app-04.js V8 parse OK（442KB→430KB）＋`DayView`(initialTab:"trades")実マウントで 今週=残存・深掘り/本日のデータ分析/ホールド検証/OS連鎖/α比較=全消滅・クラッシュ無し。

### 2026-07-23b 早見カード（保存済みEP）の基本α/応用α選択時のデフォルト値を「本日の採用α値」優先に（sw v241→v242）
ユーザー要望「早見カードで基本α・応用αを選択したときのデフォ数値を本日の採用α値にして」。**app-04.js `EpNaviPanel` の `onSetSpecialUsed`（早見カードの採用αセグメント切替ハンドラ・4546）を修正**＝応用α選択時は `_epnDaySpecialAlphaGet`（本日の採用応用α値）を最優先→無ければ推奨応用α→基本α／基本α選択時は `_epnDayAlphaGet`（本日の採用α値）を最優先→無ければ既存の基本α値、で `special`/`base`＋EPを再計算。計算フォーム `_EpnCalcForm` は元々本日の採用α値ベース（dayAlpha/daySpecialAlpha優先）＝早見カードをそれに揃えた。本日の採用α値が未設定なら従来フォールバック（後方互換）。検証=実マウントで epNaviDayAlpha=1/epNaviDaySpecialAlpha=4 を設定→応用αボタン click→special=4/ep=1004・基本αボタン click→base=1/ep=1001（本日の採用α値がセット）を確認。

### 2026-07-23 EPナビ（計算フォーム＋早見カード）から ③底抜け・詳細（③起点/④特徴）・応用αの根拠欄 を削除（sw v240→v241）
ユーザー要望「EPナビの応用α根拠欄は不要（早見も同様）／②底抜け・詳細（特徴含む）も不要」。**app-04.js の `_EpnCalcForm`（計算フォーム）と早見カード `_renderCard`＋`_EpnAddSection` のレンダーのみ削除**＝state/保存（`doSave` の b/k/f/specialReasons）/推奨カスケード（`autoPick` は `det` 空でも `sig→stk` へフォールバック）は無改修＝過去記録データも保持。
- **計算フォーム**: ②シグナル直下の③底抜け欄・「▷詳細を入力（③起点〜⑤）」トグル＋③起点/④その他チップ・推奨基本αの「詳細別」行・応用α入力下の「根拠（選ぶと…）」見出し＋根拠チップ を削除。推奨応用α値の表示は残置（根拠なし＝銘柄全体推奨へ自動フォールバック）。案内文言「シグナル・詳細を選ぶと…」→「シグナルを選ぶと…」。
- **早見カード**: EP価格右の③底抜け値・詳細要約(底:/起:/特:)・インライン編集の起点select/特徴チップ・`_EpnAddSection` 内の応用α根拠チップ を削除＝カードは EP値・α内訳・(推奨元)・採用α(基本/応用)・RN・済/編集のみ。
- 未使用化した定義（nSelB/nSelK/nSelF/detOpen/cands/_detAdd系/onEditK/onToggleF/_candK/_candF）は無害につき残置。検証=app-04.js V8 parse OK＋`EpNaviPanel` 合成データ実マウントで KEEP(推奨基本α/水準線/採用α/RN/予定EP/早見EP)=全live・DEL(底抜け名/詳細を入力/その他複数可/根拠選ぶと/起点名/特徴名)=全消滅・クラッシュ無し。

### 2026-07-24 ③底抜け欄「だけ」を復活（計算フォーム＋早見カード・sw v255→v256）
ユーザー要望「EPナビ、底抜けライン欄だけ復活させて。早見表でも」。上記2026-07-23削除の逆適用のうち**③底抜けのみ**を戻す（詳細トグル/③起点/④特徴/応用α根拠/推奨基本αの「詳細別」行/早見カードの起点select・特徴チップ・detTxt要約は復活させない）。残置していた state/ヘルパー（nSelB/setNSelB/cands.b/_detAdd/_detRename/_detDelete/_detReorder）と loadForEdit(e.b)/doSave(b) がそのまま生きているためレンダー2行の復元のみ。
- **計算フォーム**（`_EpnCalcForm`・②シグナル `_lrow` の直下）: `nTag ? _lrow(_mgmtHead("③","底抜け"), _EpnChipMgr{items:cands.b,…}) : null` を復元。
- **早見カード**（`EpNaviPanel` の EP価格行）: `e.b ? <span 16px #475569>e.b</span> : null` を EP価格の右に復元。
- 検証=node --check OK＋`EpNaviPanel` 合成データ実マウント（早見カードに「EP 1234円→前日安値」／②シグナル選択後に③底抜け候補チップ「前日終値」が出現）＝pass。

### 2026-07-24 早見カードの配色を2チャンネル化＝面色は分足・EP数字色は採用α（sw v256→v257）
ユーザー要望「1分足はオレンジ・5分足は黄緑、基本αはEP文字を青・応用αは赤」（show_widgetモック提示→承認）。**app-04.js `EpNaviPanel._renderCard`（4652付近）のみ**。①**5分パレット `C`（has5）を緑→黄緑(lime)** に（bd #86EFAC→#A3E635・bg #F0FDF4→#F7FEE7・bbg #DCFCE7→#ECFCCB・bc #166534→#3F6212・sub #16A34A→#65A30D・main #15803D→#4D7C0F）。1分オレンジ/済グレーは不変。②**EP数字色 `epColor` を採用αで決定**＝`isDone ? C.main : (_applied ? "#B91C1C"(赤) : "#1D4ED8"(青))`。`_applied` = 浮き足カードは `e.ukiSpecial===true`（浮応）・通常カードは `e.specialUsed===true`。旧は「応用αのみ赤・他は分足色」。③**起点サブ行 `subColor` は分足色のまま**（`C.sub`固定・旧の応用α時#DC2626を撤去）＝色でαを示すのはEP数字だけ（ユーザー選択）。面色（枠/背景/分足バッジ）は従来どおり分足駆動。検証=V8 parse OK＋実マウントで computed color 実測（1分=bg#FFF7ED/5分=bg#F7FEE7・基本α=EP rgb(29,78,216)青/応用α=rgb(185,28,28)赤/済=rgb(148,163,184)灰）全一致。

### 2026-07-22k 監査の残課題をユーザー決定で解消（既定サブタブ/帯頻度再計算/死コード削除/残stale文言）（sw v238→v239）
- 2026-07-22jの「未修正（ユーザー判断待ち）」3点をAskUserQuestionで確定し実装。
- **①シグナル総合の既定サブタブ "uki"→"band"**（app-06 `sigSub` useState）＝移設先の株価帯別を前面に（ユーザー決定）。実マウントで📡シグナル総合クリック→帯本体が既定表示を確認。
- **②帯コンテキストの頻度を帯基準に再計算**（ユーザー決定＝注記でなく再計算）: `_elBaseAlphaPick`/`_elSpecialAlphaPick`/`_elBaseAlphaA`/`_elBaseAlphaDetailV2`/`_elTotalAlphaSectionV2` に**任意引数 `spanOverride`** を追加＝頻度ゲート(`_fspan`)＋表示頻度列(`_baseSpan`/`_span`)の分母を外部指定に。`_groupPanel` に `bandSpan` 引数を追加し `_bandAxisBody` が実帯グループ("bN")で `_pbBandBizDays`（その帯だった営業日）を計算して渡す。app-04の `_PbDayBandReco`（`_elBaseAlphaA(pool,aiOf,span)`＋モーダル）と `_ElDayAlphaPair` 帯モーダル（`_bandSpan=_pbBandBizDays`）も渡す。**帯ピルとα詳細表の頻度が同一分母に統一**（旧＝ピル帯基準/表は記録スパンで乖離）。**後方互換＝spanOverride未指定は`_elBizSpanDays`（従来）で非帯呼び出しはバイト等価**（arity pick3/A3/detail6/total6/special4＋source確認・V8＋実マウントconsole0）。⚠️新たに帯コンテキストでα詳細表を出す時は`spanOverride`/`bandSpan`を渡す。**【同日修正 sw v240】頻度の分母も帯基準に統一**＝初版は分子(span)だけ`_pbBandBizDays`（銘柄×営業日セル）にして分母が`_elEnteredDays`（distinct日付）のままで**単位不一致**だった（ユーザー指摘「頻度の解釈あってる？」）。**`_elEnteredCells`（銘柄×日付セル・ピルの`_entSeen`と同一(stock\|date)キー）を新設**し、`spanOverride`時は`_freqOk`ゲート（基本/応用pick）＋表示頻度列（詳細表/合計α表）の**分母もセル基準に切替**＝ピルと同単位（セル÷セル）。単体テスト＝同日別銘柄2件で`_elEnteredCells`=2/`_elEnteredDays`=1を確認。
- **③死コード削除（ユーザー選択）**: app-06 `_sigGroups`(死変数)/`_sumStockContent`(未使用関数)削除。app-04 `_EpnDayAlphaField`(未マウント関数・_ElDayAlphaPairへ差替済)削除／`_spModal`(応用α詳細ポップアップ)・`_tableModal`(表参照ポップアップ)のIIFE本体を削除しnull化＋`showSpTable`/`tableStock` state撤去（いずれもsetX(true/stock)呼出無し＝到達不能を確認済）。**表参照は_ElDayAlphaPairに集約**。EpNaviPanel実マウントで無破綻を確認。**EPナビ日替わり列の「表示」ラベルはユーザー選択せず＝見送り**。
- **③残stale文言（ユーザー選択）**: app-06 合成スコア→平均最終損益（2731/3921）・追加α損切り率20/30%→40%＋na=頻度ゲート解除（2240-2241/2666）のコメント修正。**app-05:8595の日付タグ(g→h)は\uエスケープ保存でEdit不能につき見送り（非表示コメント）**。

### 2026-07-22j 当日変更(v228〜v237)の横断整合性監査＝5観点並列＋実コード検証で確定バグ/不整合/stale文言を修正（sw v237→v238）
- **監査方法**: 観点別5エージェント（A記録帳UI/B算入母数/C定数文言/D日替わり改名/E帯推奨α）並列＋各指摘を実コードReadで検証＋V8構文＋実マウント再テスト。**確定分のみ修正**（設計判断はユーザーへ別途）。
- **[BUG・今日の回帰] `setDetTagMode(false)`×4 → `"sig"`**（app-06:6985/6989/6995/7015）: v229でdetTagModeをboolean→3値文字列化した際、リセット4箇所が旧`false`残存＝銘柄タップ等で切替後に**銘柄別「集計」の分析軸トグル(🎯/🏷/💴)が全部無ハイライト**（中身はsig・選択状態と乖離）。実マウントで🎯シグナル別が`rgb(154,52,18)`ハイライト復活を確認。
- **[BUG・データ消失の穴・今日拡大] 銘柄改名の重複ガード**（app-03:1325）: `stocks.indexOf(nn)`は固定タブ銘柄のみ照合＝**日替わり候補(rotStocks・今日v231でタブから除外)/非表示(hiddenStocks)と同名に改名すると素通り**→`custom.stocks`重複＋`charts`同名日付キー上書き（データ消失）。`(stocks∪rotStocks∪hiddenStocks)`照合に修正（両propはStockTabsに既存app-03:1107/1114）。
- **[不整合] `_indDataOnlyCand`（app-05:6518）に未指定日カーブアウト追加**: `_isDataOnly`(app-05:3140 `if(!_ds)return false`)と非対称＝取引銘柄**未指定日**でも候補の新規記録が既定【合計算入OFF】になり、同条件の旧記録(includeInTotal未設定→_isDataOnlyで算入)と算入が逆転。`if(!_dsInd)return false`追加で対称化（v232不変条件「未指定日は現行一致」に整合）。
- **[不整合・ユーザー表示] α選定条件の説明文が実ゲートと乖離（今日の定数変更で拡大）→定数補間化**: app-06:2624「理想−2円…1円下げた」矛盾（offset1→2の残骸）→「少し下げた」／app-06:2917・2955（ChartSection＋DayViewの推奨α説明）「到達率50%以上・損切り率20%以下・損切り30%緩和・応用到達50%/損切り20%」（実=70%/40%・フォールバック到達率50%）→`_EL_ANA_REACH_DEF/_EL_BASE_MAX_STOPRATE/_EL_ANA_REACH_FLOOR2`等へ補間／app-06:2483 noteSubの到達率が誤定数`_EL_BASE_MIN_ERATE`(50%)→`pick.reachFloor`(70%)＋フォールバック文言修正／app-04:6486 週次表の説明が「合成スコア・到達率50%」（実=平均最終損益・70%）→補間で全面更新。実マウントで「到達率70%」表示・旧「50%以上」消滅を確認。
- **[stale文言修正] コメント**: app-06:2078「理想−1」→`_EL_ALPHA_OFFSET`／5669 detTagMode「全銘柄側は銘柄横断」→「銘柄別タブ専用＝横断はシグナル総合へ」／5672 sigSubにband追記／2058「na緩和全廃」→到達率50%フォールバックは復活済(2065)と整合。**v237のコメント日付タグ`2026-07-22g`→`2026-07-22i`**（g=到達率60→70の別変更・app-04/06計8箇所）。
- **[v237 UX] `_ElDayAlphaPair`**: インライン推奨に「（銘柄別）」明記（同画面の`_PbDayBandReco`帯推奨と混同回避）／空帯フォールバック文言を「帯未判定/材料日」と「帯判定済み・記録0件」で分離。
- **未修正（ユーザー判断待ち・別途提示）**: ①sigSub既定を"uki"→"band"にするか（最左bandだが既定uki）②帯コンテキストの頻度不一致＝帯ピル(新`_pbBandBizDays`)とα詳細表の頻度列(旧`_elBizSpanDays`＝帯外日含む)が同ラベルで乖離（app-04:3708 vs app-06:2568）③EPナビ▽と📅●の絵文字被り＝タッチで紛らわしい。**低優先の残stale文言**（app-06:2240-2241/2666/2731/3921 損切り率/合成スコアのコメント・app-05:8595 date tag[\u escape で編集困難]）。**死コード**（`_EpnDayAlphaField`/`_spModal`/`_tableModal`/`_sigGroups`(6229)/`_sumStockContent`(6149)）。

### 2026-07-22i 株価帯別をシグナル総合へ移設＋EPナビ日替わり列＋α詳細表の株価帯別トグル（sw v236→v237）
- ユーザー要望3件（AskUserQuestion＋show_widgetモックで確定）。**A: 株価帯別分析をシグナル総合の先頭サブタブへ**（app-06）＝`_SIG_TABS`に`["band","💴 株価帯別"]`を浮き足%の左（先頭）へ追加＋`sigSub==="band"`分岐で`_bandAxisBody(_v2recsAllData,true)`（全銘柄横断＝帯共通αの検証）。**全銘柄「集計」の分析軸トグル（💰全体/💴株価帯別＝`_allAxisToggle`）は撤去**＝損益ダッシュボード専念（**銘柄別タブの株価帯別軸`_axisBtns`は存続**・detTagMode共用）。sigSub既定はuki据置（左に足すだけ）。
- **B: EPナビ右端に日替わり列**（app-04 `EpNaviPanel`）＝`custom.rotatingStocks`（実在・日経・固定表示銘柄を除外＝二重表示回避）を候補プールに、見出しの`<select>▽`で1銘柄を選び固定3銘柄の右に1列追加（本日採用α値/早見カード/計算フォームが固定銘柄と同じに動く）。**表示のみ＝指定dailyStock/合計算入は変えない**（ユーザー確定）。既定表示＝その日の指定銘柄（`_dailyStockGet`）→無ければ候補先頭。選択は端末ローカル`localStorage scalping_epn_rot_v1`（per-date・Firebase非同期）＝**新関数`_epnRotGet`/`_epnRotSet`（app-04・_dailyStockSet直後）**。grid列数`_colN=epnStocks.length+(_hasRot?1:0)`・`_rotSel`は失効時_rotDefaultにフォールバック・列key`epncrot_/epnfrot_`は固定列と別prefix（衝突回避）・stock変化でkeyが変わり_EpnCalcFormはリマウントされてフォームstateがリセットされる。
- **C: 「本日の採用α値」表を参照に`[💴株価帯別|🏷銘柄別]`トグル**（app-04 `_ElDayAlphaPair`・**既定=株価帯別**）＝共有部品なのでEPナビ・日別ページ(銘柄タブ)・記録帳の取引/銘柄別記録の**4箇所すべて**に反映。株価帯別＝この銘柄の本日の帯と同じ帯だった全記録（`_pbDayBandOf`→`_pbBandPoolFor`・銘柄横断・前日まで・データ算入＝`_PbDayBandReco`と同じプール）。帯不明/材料日は帯プール空→**銘柄別へ自動フォールバック**（`💴株価帯別`ボタンdisabled＋注記「株価帯が未判定/材料日のため銘柄別で表示」）。取込先(onPick)は常にこの銘柄の本日採用α値（`_epnDayAlphaSet`/`_epnDaySpecialAlphaSet`）。state`tblScope`（既定"band"）。
- 検証: 全9ファイルV8構文OK（`new Function`）＋実マウント（別ポート3468別オリジン・空データ→合成データ）。A=EntryLogViewでシグナル総合クリック→サブタブ順`["株価帯別","浮き足%","RNまたぎ"]`・帯本体描画（「帯＝日×銘柄で判定」）・全銘柄集計に💴株価帯別トグル無し（分析軸ラベルも消滅）。B=EpNaviPanelで▽既定＝指定銘柄(安川電機)・候補2件（件数付き「安川電機（1）」）・列描画。C=_ElDayAlphaPairで表を参照→既定株価帯別で「同じ帯だった全銘柄・3件」（帯プール=銘柄横断・SUMCO/JX金属）・帯不明時は銘柄別フォールバック注記。console 0。実データ/見た目はユーザー実機。

### 2026-07-22h スルー選択で算入チェックを自動オフ（sw v235→v236）
- ユーザー要望。記録フォームの実エントリー4択（あり/見送り/スルー/要審議・app-05:8593 onClick）で**スルー選択→「合計算入」「データ算入」を自動でOFF**（`setFIncl(false)`/`setFInclData(false)`）＝スルーは合計・分析とも常に不算入（`_elInclTotal`/`_elInclData`がpassThroughでfalse）なので見た目のチェックも外す。**スルーから他状態へ戻すときは既定へ復帰**（`else if (fThru)`＝候補なら合計OFF/データON、それ以外はON/ON）＝あり記録を誤って除外したまま保存しないため。実マウントで initial=✓✓ / スルー=外れる / あり=✓✓に復帰 を確認。⚠️検証時のstaleキャッシュ注意（app-05だけHTTPキャッシュで旧版配信＝`fetch(cache:'reload')`で全app-*.jsをprime後にreloadが確実・reference_scalping_verify参照）。

### 2026-07-22g α推奨の到達率下限 60%→70%（sw v234→v235）
- ユーザー要望「推奨条件に到達率70%以上を加えて」。`_EL_ANA_REACH_DEF` 60→70（app-06:1485）＝基本α★(_elBaseAlphaPick)・応用α★(_elSpecialAlphaPick)の全条件ゲート`_confAt(reachFloor)`が到達率≥70%を要求（両方が共有`reachFloor`を使用）。ステッパー(`_ElAnaReachCtl`/custom.anaReachFloor・10刻み)の既定も70%。フォールバック`_EL_ANA_REACH_FLOOR2`(50%・目標未達時に参考=青★を出す安全網)は据置＝70%を満たすαが無ければ従来通り50%まで下げて参考表示。⚠️ステッパーを過去に手動調整して`custom.anaReachFloor`を保存済みならその値が優先（過去の60/50/60変更は定数だったので通常は未保存＝70%が効く）。

### 2026-07-22f 計算/データ算入の分離＋第2弾（株価帯の推奨α表示・帯カスケード・頻度再定義）（sw v232→v233）
- **計算/データ算入の分離（Req1）**: 記録フォーム最下部の「計算・データ算入」1チェック→「**計算算入（合計損益に算入＝_elInclTotal）／データ算入（分析に算入＝_elInclData）**」の2チェックに分割。`_elInclData(s)`（app-05・_elInclTotal直後）＝passThrough→false／includeInData明示があればそれ／未設定は includeInTotal に追従（**移行不要**＝既存チェックの入切をそのまま2軸に引き継ぐ）。`_elFilterData` も追加。
  - **分析母数を_elInclDataへ（約35箇所）**: 推奨α全経路（_epnCascade/_saByStock/_elStockRecsBefore/最良αbadge/期間窓_okR）・OS分析・今週α表_wkGroups・シグナル別勝率_sigStats・浮き足/RN/追加α pool・詳細タグ母数・ホームダッシュボード。**合計損益（計算算入）は_elInclTotalのまま据置**。
  - **記録帳(app-06)の共有母数を分割**: `_v2recsAllData = filtered.filter(_epIsV2 && _elInclData)` を新設し、**分析パネルを再ルート**（6228 `_sigGroupsAll`→銘柄別軸[集計/α値/損切り/未達/深掘り/詳細タグ別/株価帯別]＋_selSigRecs(Scoped)が一括／浮き足RNボード／band）。**合計損益ダッシュボード（_ovPnlTbl/KPI早見_sumMonthRecs2/期間タブ_perRecs/累積/連勝連敗/指値同値）は_v2recsAll/v2recs系のまま**。設計＝「分析パネルに同居する金額（一番引っ張った損益等）はデータ側、合計ダッシュボードに同居する率（到達率等）は合計側」の主目的振り分け（関数内二重化は回避）。
  - **不変条件（検証済）**: includeInData未設定なら `_elInclData ≡ _elInclTotal` → `_v2recsAllData ≡ _v2recsAll` → 分割前と一致。V8で全ケースpass。
  - **データ算入の既定（ユーザー要望）**: 「本日の取引銘柄」に選ばれていない候補銘柄（rotatingStocksに属しdailyStock[日]でない＝データのみ）の記録は、計算算入の状態に関わらず**データ算入を既定ON**（分析には残す）。フォーム`fInclData`の初期化で判定（`_indDataOnlyCand`・fStock/fDate基準）。
- **株価帯の推奨α（第2弾/Req2＋Req4）**: 
  - **helpers（app-04・_dailyStockSet直後）**: `_pbBandPoolFor(data,bandIdx,beforeDate)`＝同じ株価帯だった全記録（銘柄横断・前日まで・データ算入・材料日除外・各(stock,date)の帯は_pbDayBandOfで動的判定・chartsごとにメモ化）／`_pbBandBizDays(data,bandIdx,pool,holiSet)`＝頻度の分母＝プール各銘柄のプール日付範囲の営業日のうち「その帯だった日数」の合計（(銘柄×営業日)セル数）。
  - **本日の推奨α表示（Req2）**: `_PbDayBandReco`（app-04・`_PbDayBandBar`内の固有材料の下にマウント）＝その銘柄の本日の株価帯と同じ帯の推奨**基本α/応用α**（_elBaseAlphaAを帯プールに適用）＋**頻度**（Req3＝帯営業日/EP到達日で「N日に1回」）＋📊帯別α詳細表ボタン（_elBaseAlphaDetailV2/_elTotalAlphaSectionV2を帯プールで開く）。材料日/帯不明は非表示。
  - **帯カスケード（Req4）**: `_epnCascade`に**帯フォールバックleg**を追加＝銘柄全体が確信推奨を出せない（!stk.ok）ときだけ帯プールから推奨基本αを計算（perf: 通常は計算しない・lazy）。カスケードを**詳細→シグナル→銘柄→帯**の順に（3つの梯子builder `_epnRecalcBase`/`_epnBaseLevelKey`/autoPick`_autoBase`＋`_bp`キーマップ）。**帯は純フォールバック＝既存推奨は不変**（V8で stkWinsOverBand/bandPicked 検証済）。
- **頻度の再定義（Req3）**: 「その株価帯であった営業日の中でEP到達が何日に1回か」＝分母 `_pbBandBizDays`（その帯だった(銘柄×営業日)セル数）÷分子（EP到達した(銘柄×日)セル数）。**株価帯コンテキスト（本日の推奨α表示）でのみ適用**。記録帳の株価帯別パネルは`_kpiOs`（頻度カード無し）・非帯の頻度（シグナル総合RN/浮き足・_kpiBlockOf）は従来どおり`_elBizSpanDays`（記録スパン）＝帯スコープでないため不変。
- **フォームUI確定（ユーザー確定）**: 記録フォームの算入UIを「**合計算入／データ算入**」の2チェック横並びに統一。**②の「合計算入(本日の取引銘柄): 自動/入れる/外す」セレクタは廃止**（fTotOv/totalOverride保存も削除）。
- **候補銘柄の既定（ユーザー確定 2026-07-22f）**: 「本日の取引銘柄」でない候補銘柄の**新規記録は既定で【合計算入OFF・データ算入ON】**＝合計から外れ分析に残るのが見た目で分かる（`_indDataOnlyCand`をfIncl/fInclData両方の初期化に使用・fIncl既定を`候補?false:true`に）。**`_isDataOnly`を整合化**＝`signal.includeInTotal`が明示設定済み(true/false)ならチェックが制御（自動判定は上書きしない）＝候補でも合計算入ONにすれば合計に入る／未設定(null)の旧記録だけ動的自動判定にフォールバック（遡及・後方互換）。V8で候補OFF=除外/候補ON=算入/未設定=動的除外/空プール≡不変 全pass。
- **敵対レビュー(find→verify 2エージェント)修正3件**: (1)🐛`_pbBandPoolFor`のcacheが`priceBandBounds`（境界）変更でstale＝chartsのみkey化だった→boundsシグネチャをcacheキーに追加。(2)🐛頻度の分母(銘柄×営業日セル)と分子(旧`_elEnteredDays`＝日付のみ)の単位不一致→分子を(銘柄×日)セルに統一。(3)銘柄別🧮シミュが分析根(`_v2recsAllData`)由来で損益what-ifに計算off/データon記録が混入→SIM母数を`_elInclTotal`（money）でフィルタ。**コア（不変条件/分類/配線/カスケード安全性）は全PASS**。

### 2026-07-22e ②データのみ除外（候補銘柄でその日の指定でない記録をグランド合計から除外・分析は残す・sw v231→v232）
- **コア（app-05・_elInclTotal直後）**: `_isDataOnly(data,r)`＝手動override（`signal.totalOverride` "in"=常に算入/"out"=常に除外）＞自動（`r.stock`が候補プール`custom.rotatingStocks`所属 かつ その日`data.dailyStock[date]`が**指定済み** かつ `r.stock!==指定銘柄`）。**ガード＝指定日のみ発動**（未指定日は候補も算入＝不変条件「プール空 or dailyStock未指定なら現行と一致」を満たす・ユーザー確定）。dailyStook参照はインライン（app-04依存を避ける）。`_elInclTotalAmt(data,r)=_elInclTotal(r.signal)&&!_isDataOnly(data,r)`＝**グランド/銘柄横断の合計消費側だけ**で使う金額版。
- **方針**: 分類監査で全`_elInclTotal`（6ファイル）を (G)グランド合計=`_elInclTotalAmt`へ差替／(S)銘柄別の自行・自タブ=`_elInclTotal`据置／(P)分析母数=据置 に分けた。**分析母数（α/OS/推奨α/浮き足/RN/株価帯別プール・`_v2recsAll`）は一切緩めない**＝データのみ記録もα分析には残る。
- **(G)差替え箇所**: app-04＝`_enteredSigsT`（検索日カード）・`_trEntryAgg`（取引集計 realSum/ok/ng/totRecords）・`_pnlDetailTableEl`（展開P&Lの`_inclTpb`/`_pbAllMiss`を新引数**`amtScope`**でグランド時のみ除外）・`_wkRow`（今週の週合計/日別行＝全銘柄横断）・`_pbAllRecsT`＋`_pbAllReal`/`_pbAllEnt`（本日「合計」行＝per-recordで再計算・銘柄別スカラー`_pbRealByStk`は据置）・最終損益合計バッジ（`rowKey==="__total__"`時のみ）。app-05:111（カレンダー日次）。app-08:1015（ホーム月次）。app-06＝全体タブ集計（`_ovPnlTbl`/`_fillRiskSection`/KPI月`_sumMonthRecs2`/累積・連勝連敗`_v2recsNonRef`は`_v2recsAmt`から）＋期間タブ（`_perRecs=_isAllStock?データのみ除外:v2recs`＝全体タブのみ除外・銘柄別タブは据置）。
- **`amtScope`（app-04 `_pnlDetailTableEl` 第8引数）**: 既定falsy＝銘柄別展開は据置。グランド展開（`_pbExpRow("__total__")`）と今週展開（`_wkExpRow`）でのみtrue＝共有関数を壊さず両立。
- **(S)/(P)据置（変更なし）**: app-04 `_skT`（銘柄別行）・本日データ分析/OS別/`_epnCascade`（推奨α）。app-02 ChartSection全て（`_recsForTot`/`_detailTotRowFor`/`_sumRow`/α表・per-stock）。app-05 `_hdRecentRecords`/被り除外母数/早見表stats共有関数/詳細タグ母数。app-06 `_v2recsAll`/`_sigGroups`/分析プール。app-01 `_saByStock`（推奨α）。
- **記録フォーム（app-05 EntryRecordForm）**: 「計算・データ算入」欄の下に「**合計算入（本日の取引銘柄）: 自動／入れる／外す**」セグメント新設（`fTotOv`/`setFTotOv`・既定auto・保存`totalOverride`=auto時null）。分析母数は不変の注記つき。
- **敵対レビュー修正2件（find→verify 2エージェント）**: (1)**`handleRenameStock`（app-04:4976）が`dailyStock`を改名追従していなかった**＝`dailyStock[date]`は値が銘柄名なので、指定銘柄を改名すると記録が「候補で未指定」＝データのみ扱いに落ちて全グランド合計から静かに消える（指定●も外れる）→`rotatingStocks`追従の直後に値remap（oldName→newName）を追加。**⚠️銘柄名を値/キーに持つ永続データを新設したら`handleRenameStock`に追加**（signalTags等と同方針）。(2)**全銘柄横断（scope=null）の時間かぶり母数`_elCollisionExcludedSet`（app-05:4218）はデータのみを外す**＝参考トレードは実トレード枠を占有しない→指定/固定銘柄の記録を被りで落とさない。母数gateを`scopeStock?_elInclTotal:_elInclTotalAmt`に・memoキーに`dailyStock`/`rotatingStocks`identity追加（銘柄別scopeは_elInclTotalのまま＝自タブは自記録で被り判定）。
- **検証**: V8で`_isDataOnly`/`_elInclTotalAmt`を直接11ケース単体テスト全pass（指定日=データのみ/未指定日=ガードで算入/override in・out/固定銘柄/プール空でAmt≡Incl＝不変条件）＋改名migration再現テスト（rename後に指定銘柄が算入に戻る）＋衝突集合no-throw。実マウント無エラー。push済(dd9e6ab)。

### 2026-07-22d 日替わりを「本日の取引銘柄」per-day化＋タブを外国市場の右に固定（①・sw v230→v231）
- **概念変更**: 「日替わり銘柄」＝1日1つ実際に取引する銘柄を指定（`data.dailyStock[日付]`・trades/foreignMarkets同型のtop-levelマップ＝汎用マージで同期）。`custom.rotatingStocks` は「候補プール」に役割変更。以前の集約チップ切替（v229）を置換。
- **helpers（app-04・_PbDayBandBar直前）**: `_dailyStockGet(data,date)`／`_dailyStockSet(save,date,stock)`。→**2026-08-06E に複数指定へ拡張**（`_dailyStockList`/`_dailyStockHas`/`_dailyStockToggle` 等。下の変更ログ参照）。
- **タブ配置（app-03 StockTabs）**: 📅日替わりタブを**外国市場ボタンの右に固定**（旧位置＝銘柄マップの後から移動）。`onRotSelect` があれば常時表示。ラベルは`rotLabel`（常に「📅 日替わり」）＋**`rotDayStock`（2026-08-05追加）**。`rotDayStock`が非空なら**2段表示**（1段目=見出し「📅 日替わり」・2段目=銘柄名。**文字サイズは両段とも13pxで同一**＝2026-08-05のユーザー指示。太さのみ600/700で差をつける）、空なら`rotLabel`の1行のみ。旧仕様は`rotLabel`自体を「📅 銘柄名」に差し替えていたため見出しが消え、どのタブか分からなくなっていた（app-03:1237-1268 / 受け渡しはapp-04:5630）。2段時はpadding上下を8→2pxに詰めて**他タブと同じ37px**に揃う（border1px×2込みで実測調整）。
- **DayView（app-04）**: `rotTabActive`（fmActiveと並列の明示state）＋`rotViewStock`（タブ内の表示銘柄・指定とは別）。`dayStock=_dailyStockGet`、`dispStock=rotTabActive?_rotView:activeStock`（フル表示に渡す銘柄）。`activeStock` は候補プールを除いた固定銘柄優先に。旧`_rotChipBar`→**`_rotPickerBar`**（「📅 本日の取引銘柄」バー＝候補を「銘柄名（件数）」で並べ、名前タップ=表示/記録切替 setRotViewStock、各チップの**指定●**=dailyStock[date]に指定（赤●・合計算入）、＋でその場追加）。
- **中身**: rotTabActive時は`_rotPickerBar`＋**固定銘柄と同じフル表示**（_PbDayBandBar/早見表/日足/ChartSection/bench を`dispStock`で描画）。StockTabsの`active`は(fmActive||rotTabActive)で空、onSelectでrotTabActive解除。
- **記録件数**: `_rotRecCount(stk)=charts[stk_date].signals.length`。候補チップに（件数）表示。
- **注意**: 損益/分析の母数は**未変更**（②データのみ除外は別コミット予定）。指定＝表示ではない（安川電機を表示・記録しても指定＝合計算入にはならない＝②で「未指定候補はデータのみ」に）。実マウント検証済み（タブ固定位置・件数・指定●・表示≠指定・フル表示）。

### 2026-07-22c 株価帯バーの前日終値を早見表と一致（バグ修正）＋材料あり→固有材料〇×＋材料タグ管理（sw v229→v230）
- **前日終値バグ修正（app-04 `_pbPrevClose`）**: 旧実装は日足CSV（sn_dc_csv_v1_*）を独立に読み、早見表(StockQuickRefTable)と食い違った（JX金属で前日終値4,653と誤表示・正は早見表7/21終値3,665）。真因＝早見表は `charts[銘柄_日付].dayClose`（CAツールの当日1分足終値・開くたび自動取得）を読むのに株価帯バーだけ別フィードのCSVを読んでいた。→ `_pbPrevClose(data,stock,date)` を **dayClose走査**（date未満の最大日付のdayClose・`Math.round`＝早見表と同一源同一丸め）に置換。`_pbBarsOf`/`_pbCsvCache` 削除。`_pbDayBandOf` は `_pbPrevClose(data,...)` を呼ぶよう変更。移行不要・早見表が新鮮化されれば即追従。CAツール未取得日は前日終値null＝「未設定」（早見表が「—」の日と整合）。
- **固有材料UI（app-04 `_PbDayBandBar` 縦2段化）**: 「⚡材料あり」トグルを廃し、バーを上段（本日の株価帯）＋下段（固有材料）に分離。下段＝「⚡固有材料」ラベル＋〇×セグメント（既定×＝`dayMaterial` false）。〇のとき材料タグ選択UI（`_EpnChipMgr` 流用＝タップで選択・✎編集で改名/削除・ドラッグ並替・＋追加）。マスター＝`custom.materialTags`、選択＝`charts[ck].dayMaterialTags`（名前ベース）。ハンドラは `_PbDayBandBar` 内インライン（`_matAdd`/`_matDelete`/`_matReorder`/`_matToggle`）＋改名cascade `_matRenameData`（トップレベル）。
- **改名cascade `_matRenameData`（app-04）**: `custom.materialTags` の改名＋`charts[*].dayMaterialTags` の旧名も追従（重複排除・既存名への統合可）。**孤児（マスター削除済みだが過去日に選択残存）の改名も効くよう、chartsカスケードは無条件・マスター更新は `oi>=0` 時のみ**（`_elSignalRenameData` と同型・敵対レビュー指摘の修正）。削除は候補からのみ（過去の選択は残す＝signalTags同方針）。
- **同期（app-01 `_LOCAL_WINS_KEYS`）**: `materialTags` を追加（マスター配列の端末間LWWマージ保護＝signalTags等と同列）。`charts[ck].dayMaterialTags` はcharts差分同期に乗るため追加不要。
- 保存する新データ: `charts[ck].dayMaterialTags`（選択タグ名配列）／`custom.materialTags`（材料タグマスター）。`dayMaterial`(bool)は〇×として流用（株価帯別分析の「⚡材料あり」グループは従来どおり `dayMaterial` bool でグループ化）。

### 2026-07-22b 「本日の株価帯」＋記録帳「株価帯別」分析軸＋📅日替わり集約タブを新設（sw v228→v229）
- **株価帯エンジン（app-04・_epnDaySpecialAlphaSet直後）**: `_PB_DEF_BOUNDS`[4000,5000]／`_pbBoundsOf(custom)`＝custom.priceBandBounds正規化（昇順・重複除去・空なら既定）／`_pbBandIdx(price,bounds)`／`_pbBandLabel(idx,bounds)`（〜4000/4001〜5000/5001〜）／`_pbBarsOf(code)`＝sn_dc_csv_v1_*を_parseDailyCsvしdates/closes化（3秒メモリキャッシュ＋uploadedAt変化で無効化）／`_pbPrevClose(custom,stock,date)`＝対象日より前の直近close（二分探索・証券コードは_caGetStockInfo）／`_pbDayBandOf(data,stock,date)`＝**日×銘柄の帯解決の単一源**（手動charts[ck].dayPriceBand＞前日終値自動＞null。{idx,src,prevClose,material,bounds}を返す）／`_pbDayBandSet`／`_pbDayMaterialSet`（_epnDayAlphaSetと同じsaveパターン）。
- **DayView（app-04）**: `_PbDayBandBar`＝銘柄タブ直下の常時バー（帯チップ＝タップで手動保存・手動中の同帯再タップ/↺で自動へ・自動時は「前日終値N円」注記・⚡材料ありトグル＝charts[ck].dayMaterial）。chartsタブの銘柄コンテンツFragment先頭にマウント。
- **設定「📊データ・銘柄」（app-04）**: 「💴 株価帯の境界」＝カンマ区切りFastInput→custom.priceBandBounds（動的判定なので過去分も即追従・現在の帯プレビュー付き）＋「📅 日替わり銘柄」＝銘柄チップでcustom.rotatingStocksをトグル。チャート分析ツール連携とシグナル管理の間に2セクション追加。
- **記録帳（app-06）**: detTagModeをboolean→**文字列3値**（"sig"/"det"/"band"）化・bandSel state追加（選択帯キー・nullは件数最多帯へ）。銘柄側の分析軸トグルを常時表示化＋「💴 株価帯別」追加（詳細タグ別ボタンだけ_hasDetTags条件）、全銘柄側（💰損益・集計）にも「💰全体/💴株価帯別」トグル新設（state共用・band以外は全体扱い）。`_bandAxisBody(pool,cross)`＝帯グルーピング（(stock,date)メモ化・⚡材料あり日は帯から外し独立グループ・判定不能は「帯不明」・帯は0件でも表示）→_subTabBarピル→`_groupPanel(recs,null,recs)`＝詳細タグ別と同型（KPI/OS分布/推奨基本α・応用α/α詳細表が既存パネルのまま帯プール＝銘柄横断で出る）。文脈カード非表示条件も3値対応。
- **📅日替わり集約タブ（app-03/app-04）**: StockTabsに追加プロップ`rotStocks/rotActive/onRotSelect/rotHasData`（＋ボタンの前に「📅 日替わり（N）」インディゴタブ・rotStocks空なら非表示＝従来と同一）。DayView側: rotStocks＝custom.rotatingStocksの実在フィルタ・常設タブ列から日替わり分を除外・onReorderは**渡していない銘柄（日経平均/日替わり）を末尾保持**しマスター消失防止・`_rotChipBar`＝タブ内銘柄チップ列（本日データあり赤点・選択はscalping_rot_cs_v1に記憶・「＋」でマスター＋日替わり属性へ同時追加）・handleRenameStockでrotatingStocksも改名追従。
- 保存する新データ: charts[ck].dayPriceBand（帯idx・手動上書きのみ）／charts[ck].dayMaterial／custom.priceBandBounds／custom.rotatingStocks。帯の自動判定結果は保存しない（動的計算）。

### 2026-07-21d 日別ページに「本日の採用α」欄＋記録フォームα既定のdayAlpha化＋EPナビ応用α対称化＋浮き足応用%の下限（sw v223→v224）
ユーザー要望3件＋敵対的レビュー修正。(1)要望1: 取引タブ「エントリー記録」見出し直下に既存部品 _ElDayAlphaPair(基本α+応用α本日採用値・stock=activeStock) を配置・📖記録帳ボタン削除(他タブ5135/5215に導線残る・app-04:5250/5243)。(2)要望2: 記録フォーム(EntryRecordForm)の基本α/応用α既定を「本日の採用α値(charts[stock_date].epNaviDayAlpha/epNaviDaySpecialAlpha)→無ければ従来推奨」に(_baDefault/_spDefault・新規のみ!isEditゲート・見出しの推奨表示は_autoBaseAのまま=履歴推奨・dayAlpha採用時は欄に出所ラベル)。(3)要望3: 浮き足応用の推奨%を必ず基本%より大きく(同値不可・10%刻み→基本+10以上へクランプ・_elUkiPctPickScopedのspecialでbasicを再帰取得しfloor=basic+10・runnerUp重複はnull・app-06:3494)。
- **レビュー修正(Workflow4観点→10 confirmed・誤検出1棄却)**: A[回帰]dayAlpha時に基本α母数スコープ切替(_applyBaScope)が自動useEffectで巻き戻りデッドコントロール化→ _baTouchedRef.current=(_dayBaseA!=null) で手動上書き扱い(app-05:6427)。B[要望連携の核心]＋追加の初期銘柄がallStocks[0](日経=指数)で見出し下α欄(activeStock)と食い違う→ activeStock優先(app-04:6497)。E[副作用]編集時にdayAlphaが既定に混入し得る→ _fBaseAInput/_fSpecialA/入力value を!isEditゲート(app-05)。C[非対称→対称化]EPナビ計算フォームが応用day-alphaを無視していた→ daySpecialAlpha配線(app-04:4396)＋_EpnCalcForm内daySpecialAlpha(3851直後)＋specialVフォールバックに手入力＞本日応用α＞推奨＞baseVで優先(3862)。D[二重表示]EPナビ版(各銘柄カラム)と見出し下版(activeStock)のα欄同居=値連動・意図通り・据置。F[UX]見出し履歴推奨と欄dayAlphaの食い違い→ dayAlpha採用時に「本日の採用α値/応用α値」出所ラベル(app-05・青/茶)。
**📥 本日の採用α値の前営業日引き継ぎ 2026-08-24**: `_epnDaySeeded` / `_epnDayAlphaPrev(data,stock,date,field)` / `_epnDayShouldSeed` / `_epnDaySeedFromPrev(save,stock,date)`（app-04・`_epnDaySpecialAlphaSet` の直後）＋ `_ElDayAlphaPair` に `useEffect(...,[stock,date])` を1つ。印は **`charts[銘柄_日付].epNaviDaySeed=1`**（`_epnDayAlphaSet`/`_epnDaySpecialAlphaSet` も立てる）。詳細は変更ログ 2026-08-24 を参照。

- データ: charts[stock_date].epNaviDayAlpha(基本)/epNaviDaySpecialAlpha(応用)・get/set=_epnDayAlphaGet/Set・_epnDaySpecialAlphaGet/Set(app-04:3381-3407)。共通部品_ElDayAlphaPair(app-04:3410)。記録フォームはdayAlphaを読むだけ(編集は_ElDayAlphaPairのみ)。
- 検証: 全ファイル構文OK・EntryRecordForm新規で基本α17/応用α22＋出所ラベル・_elUkiPctPickScoped特殊クランプ(基本30→応用生20が40・生70は据置・runnerUp重複null)を実マウント/関数で確認。A/B/C(EPナビ応用α)は構文＋コード＋mount(実データはユーザー実機)。sw v223→**v224**。

### 2026-07-21b 浮き足加算の入力を「浮き値の直接入力」→「底抜け前足−底抜けライン＝差額を自動計算」へ（sw v221→v222）
ユーザー要望「浮き足加算の数値を、浮き値ではなく『底抜け前足』『底抜けライン』の2価格を入力して差額を自動計算、そこから加算値も自動に」。AskUserQuestionで確定＝**①底抜けライン＝既存の水準線を流用（相互反映・浮き足欄でも上書き可）②％は既存の加算率のまま（差額×率＝加算値／新しい乖離率指標は作らない）③レイアウト案B（前足・ライン2欄＋「浮きN円」差額バッジ）**。
- **データ（下流無改修）**: 浮き値`signal.ukiVal`は差額の保持役として存続＝`差額=max(0, 前足−ライン)`をuseEffectで`ukiVal`へ書込み。加算(`_elUkiAdd`)・EP・損益・分析・シミュは`ukiVal`駆動で不変。前足価格は内訳として新フィールド`signal.ukiPrevBar`に保存。**過去記録は移行せず**、前足が空なら保存済み`ukiVal`を据え置き（前足を入れ直せば再計算）。前足がライン以下なら浮き0。
- **記録フォーム（app-05 `EntryRecordForm`）**: `fUkiPrev` state新設＋差額useEffect（依存`[fUkiPrev,fLevelPrice,fUkiUsed]`）。ライン欄＝`_lvPriceBox`に第2引数`_label`を追加して流用（`_lvPriceBox("lv_uki","底抜けライン")`＝水準線`fLevelPrice`と同一state＝分足右/OS右の水準線欄と相互反映）。UI＝浮き値input廃止→底抜け前足input（緑・小数±1）＋「−」＋ラインボックス＋差額バッジ。doSaveに`ukiPrevBar`追加。
- **EPナビ（app-04 `_EpnCalcForm`）**: `nUkiPrev` state新設＋差額useEffect＋浮き足欄のライン欄＝`nLevel`流用（上の水準線欄と相互反映）。ラベル「浮き足加算（前足−ライン）」。`_resetForm`/`doSave`/`loadForEdit`に`nUkiPrev`/`ukiPrevBar`追加。
- **早見カード**: 保存済み実効加算`e.uki`の表示のみ（インライン編集は追加α根拠/RN/ライン併存だけ）＝浮き足の前足入力は対象外・無改修。
- 検証: node無し→preview(:3457)でSW/旧キャッシュ削除→リロード→`new Function`パース全8ファイルOK・console 0。両フォーム隔離レンダー＝`_EpnCalcForm`/`EntryRecordForm`で浮き足〇→前足4250・ライン4230→差額「浮き20円」・加算「＋10円」(floor(20×50%))・前足<ライン(4220)→「浮き0円」(0クランプ)・浮き足欄のライン入力がOS欄の水準線欄へ相互反映(4230)を確認。実データ確認はユーザー。sw.js APP_CACHE v221→**v222**。
- **2026-07-21c 追補**: EPナビ(app-04 `_EpnCalcForm`)の浮き足欄ラベルを記録フォームに合わせ「前足／線」→「底抜け前足／底抜けライン」にフル表記統一（早見サイドバーは列が狭いがflexWrapで折返し）。計算・保存は不変。sw v222→**v223**。

### 2026-07-21a シミュのRN自動加算を「乗せる」トグル化＝既定ONで復活（sw v220→v221）
2026-07-20kで「絶対値方式だけRN自動加算を常時OFF」にしたが、ユーザーが「やっぱりRN自動加算はありにしたい（既定ON）」と判断。**トグル化して撤回**した。

- **`rnAuto` state（既定true）＋UIトグル「RN自動加算: ☑乗せる」**（除外行の下）: 全方式一律に効く。ONで予定EP下二桁41-49/91-99を…50/…00へ自動加算（記録フォーム/EPナビと同じキリ番調整）／OFFで入力αがそのまま効く（下二桁に依らず判定が安定＝07-20kの「絶対値OFF」と同じ効果をトグルで得られる）。
- **配線**: `_manTiersOf` の `_rnD = rnAuto ? _simRnAt(r, _pre) : 0`（07-20kの `(rw.method === "abs") ? 0 :` を撤回）／自動配分 `_candEffAlpha` の `pre + (rnAuto ? _simRnAt(r, pre) : 0)`／`_autoSig` に `rnAuto` を追加＝トグルで全銘柄自動配分のゲートが再武装。
- **採用α±X系は対象外**＝RNが採用αに内包済み（`_manTiersOf`/`_candEffAlpha` とも adopt は early return で別処理）。
- **水準線未入力バッジ**は `rnAuto` OFF 時は非表示（RN自体を乗せないため無意味）。
- **建たない理由チップ（07-20k）は維持**＝ON時に下二桁で未到達になる記録は「未到達」チップで見える。
- **検証**: 実UIで既定=☑乗せる／水準線1043・OS高値5・絶対値3円で **ON=建玉あり1件(未到達2)・OFF=建玉あり3件** に切り替わる（実効7円⇔3円）／全銘柄自動配分で複数回の取引〇＋RNトグル切替でゲートが再武装／全タブ巡回で consoleエラー0。Firebase同期なし・投入データ削除済み。

### 2026-07-20k シミュ検算：絶対値方式のRN自動加算を撤去＋建たない理由を記録ごとに表示＋除外チェックを浮き足だけに（sw v219→v220）
ユーザー報告「オプション通りならエントリーできているはずの記録が建たないことになり、従来欄との差額が出ている」を検算。**4つの原因を実コードで再現**し、うち1つを修正・3つを可視化した。

- **🐛【原因①・修正】絶対値方式にRNまたぎ自動加算が乗っていた**: `_manTiersOf`(app-06.js:5041)が実効α＝`基底α＋浮き足＋_simRnAt(掃引α)`で組み立てるため、「絶対値3円」と入力しても予定EPの下二桁が41-49/91-99なら**最大+9円**が乗る。**実測: 水準線1043・OS高値5円・指定3円 → 予定EP1046（下二桁46）→ RN+4 → 実効7円 → 未到達で建たない**。同条件でも水準線1010なら建つ＝**OS高値が同じでも水準線の下二桁だけで結果が変わっていた**。→ `(rw.method === "abs") ? 0 : _simRnAt(...)` で絶対値のみ除外。自動配分側も`_candEffAlpha`(5085)で`cand.kind === "abs"`を同様に除外＝手動と挙動を揃えた。推奨α系(reco/recobase)は実運用の建値を模すので**従来どおり再判定する**（設計は変えない）。
- **【原因②・可視化】×フリップ**: αを上げるとEP足が後ろにずれ、`xBefore`(app-05.js:3457-3458)が手前の足の×を拾って`judge:"x"`＝見送りに反転する。**実測: legs=[OS1 高値5・次足×][OS2 高値9][OS3 高値12] で α=3→EP=OS1・ok・建つ／α=7→EP=OS2・judge=x・建たない**。仕様どおりだが画面から追えなかった。
- **【原因③・仕様】未到達は「0」ではなく「まるごとマイナス」**: 従来列`_kbConvSums`は建たなかった記録も全件加算するため、採用α5で従来800円の記録が掃引α7で未到達になると**差額が800円まるごと悪化**する。1件あたり従来額ぶん一方的にシミュ不利へ振れる。
- **【原因④・片側計上】採用α未入力**: 「採用α値±X」は`_adoptOf`(app-06.js:5006)が`s.alphaVal`直読みでnull→建てないが、従来列は`_elAlphaInfo`が`_gradeAlpha`（難度既定10円）へフォールバックして**金額を出す**（実測1300円）。※監査が挙げた「非v2の旧記録でも同じ片側計上」は母数が`_v2recsAll`由来で`_epIsV2`済みのため**この経路では発生しない**＝誤りとして除外。
- **【表示】建たなかった理由を記録ごとに**: `_mtNoBuildChip`＋`mrecs`に`row.noBuild`を追加し、マスター表のシミュ列を「—」から**未到達／×見送り／α不明／取引なし**のチップへ。銘柄別内訳(`_kbStockTable`)と同じ`_elKabuNoBuildReason`の分類を記録単位でも見せる。α列は元から「（浮N+RN M込）」の内訳を出しているので、修正後の絶対値方式では素の値だけが並ぶ。
- **【縮小】除外チェックを「浮き足〇」だけに**（ユーザー決定）: **RN〇の除外は意味を失っていた**＝保存値`rnUsed`の記録を母数から外すだけで動的再判定は止まらず、RNを使っていない記録にも加算が乗るので誤解を招くだけだった。**ライン併存**は概念として使わなくなったため撤去。`exFlags`は`{uki:true}`のみ・`_autoSig`からも該当項目を削除。
- **検証**: 実関数で 絶対値3円→旧実効7円「建たない」／新実効3円「**建つ**」を確認。実UIで 除外チェックが「☑ 浮き足〇」1つだけ・浮き足〇1件を除外して対象4件／**絶対値3円で4件中4件すべて建つ**（修正前は水準線1043の記録が未到達）／絶対値7円で建玉1件・注記「EP未到達2件・×見送りのみ1件」・マスター表に理由チップ・銘柄別内訳「未到達2 ×見送り1」で 1+2+1=4 が整合／列順は従来Σ→シミュΣ→差額／全タブ巡回（自動配分の総当たり含む）で**consoleエラー0**。Firebase同期なし・投入データ削除済み。

### 2026-07-20i 期間の指定を「年→月→週→日」のカスケード複数選択へ全面置換＋「今週」の金曜落ちバグを解消（sw v217→v218）
「直近1ヶ月」のようなローリング窓をやめ、**◯年◯月◯週◯日を選ぶ絶対指定**にした（ユーザー要望）。記録帳の外側バーとシミュの対象期間の**両方**を同じ部品に統一。

- **エンジン（app-06.js・`_elBucketLabel`の直後・全てトップレベル）**: 選択値 `sel = {y,m,w,d}`（各階層 `null`＝「全て」／配列＝明示選択・**全階層nullなら全期間**）。`_elPSelAll`／`_elPSelThisMonth`／`_elPSelSet`（**上位を変えたら下位をリセット**）／`_elPSelToggle`（全て状態から1つ選ぶ＝そのキーだけ・空になったら全てへ戻す）／`_elPSelMatch`／`_elPSelFilter`／`_elPSelSig`（`_autoSig`用）／`_elPSelOpts`（選択肢＋件数の列挙）／`_elPSelSummary`／`_ElPeriodPicker`（UI・案B＝折りたたみサマリー＋変更▾）。
- **週は`_elBucketKey`/`_elBucketLabel`を再利用**＝月曜始まり・「7/13〜7/17」（月〜金）。週の所属判定を自前で書かない。
- **`_elIsEmaRefPeriod`をEntryLogView内のローカル定義からトップレベルへ移動**＝ピッカーの選択肢足切りと既存の「※参考」表示が同じ単一源を見る。これにより**2026年1〜4月は選択肢に出ない**（年のハードコード不要・境界2026-05-01を1箇所で管理）。
- **選択肢のルール**: 年＝2026〜今年／月＝1月〜今月（未来は出さない）／週＝選択中の月に1日でも重なる月曜週（月をまたぐ週は両方に出す）／日＝選択中の週（無ければ月）の**平日のみ・今日まで**（土日は市場休みで記録が存在しないため出さない）。**空の期間も件数付きで並べ、0件は薄字**（ユーザー選択）。
- **既定はスコープで違える**（ユーザー選択）: 外側バー＝**全階層「全て」＝全期間**（開いた時の見え方を従来から変えない）／シミュ＝**今月のみ**（週日は全て）。
- **撤去**: 外側の`<select>`（全期間/今週/1ヶ月/3ヶ月/6ヶ月/1年）・`🗓期間指定`バー（`_rngISty`/`_rngBtn`/`_rngBar`と`rngFrom`/`rngTo`）・シミュの対象期間ピル（本日/1週間/…）と今日起点ローリングの`_periodRecs` IIFE。自由レンジは無くなるが年月週日の複数選択でカバーする。
- **🐛【実バグ解消】「今週」で金曜が落ちていた**: `_elFilterPeriod`（app-05.js:5554）がローカル深夜0時のDateに`toISOString()`をかけるため、JST(UTC+9)では窓が丸ごと1日前へずれる。**実測（2026-07-20 月・JST）で境界が 月7/20〜金7/24 のつもりで 日7/19〜木7/23 になり、金曜の記録が全タブから消えていた**（日曜は誤って混入）。`"1m"`以降は`cutoff`に深夜0時でなく「現在時刻」を入れているため、朝9時前に開くと境界が1日手前へずれる（開いた時刻で母数が変わる）。新経路は`_elBucketKey`（ローカルgetter）だけを使うので同じ穴を踏まない。
- **`_elFilterPeriod`/`_elPnlPeriodFilter`は呼び出し元ゼロになった**（後者は元から0）。削除はせず**使用禁止＋バグ内容を明記したコメント**を付けた（再利用を防ぐため）。新規に期間で絞るときは`_elPSelFilter`を使う。
- **ラベル**: ピッカーのリセットは「全期間」ではなく**「クリア」**（すぐ隣の母数トグルに「全期間」があり同じ文言が2つ並ぶため）。
- **検証**: esprima全ファイルOK／実関数で16項目のエンジンテスト全パス（**7/20週に金曜7/24が入ることを含む**・4月と未来月が選択肢に出ない・週ラベル形式・矛盾する選択は空・カスケードのリセット・空選択で全てへ復帰）／実UIで 外側の既定=全期間14件→7月6件→クリアで14件復帰・月2つ選択で9件・週で3件・日チップの件数(7/15,7/16が0件)・上位変更で下位リセット・シミュ既定=今月6件で外側と独立・「全期間」ボタンの重複解消／全タブ巡回（集計/期間/シミュ/α値/損切り/未達/深掘り/シグナル総合/RNまたぎ/閾値/日別週別月別）で**consoleエラー0**。Firebase同期なし・投入データ削除済み。

### 2026-07-20h 当日3コミット（e/f/g）の全体監査 → 実バグ8件を修正（sw v216→v217）
4系統の並列監査（RN閾値／全銘柄シミュ／複数回の取引／横断整合）＋自作の実機検証で出た指摘を、**実コードで再現できたものだけ**修正。損益計算のロジックは1つも変えていない（不変条件で確認）。

- **【実バグ】💰損益ピルが🧮シミュへ戻れない**（app-06.js:6758）: `if (view !== "sum" && view !== "period") setView("sum")`。07-20fで`_tabs`に`sim`を足した際にこのガードを更新し忘れ、銘柄タブでシミュを開いてから💰損益を押すと📊集計へ飛ばされ、新タブに入れなかった。→ `&& view !== "sim"` を追加。
- **【実バグ】手動モードで「推奨α不明」が「取引なし」と誤表示**（app-06.js:4875）: `_manTiersOf` の `.filter(t => t != null && t.a != null)` がα不明のtierを`_elKabuTierEval`へ渡す前に捨てていたため、`skip:"noalpha"`→`anyNoBase`が**構造的に立たず**、①注記「推奨α不明N件」が手動では一度も出ず、②銘柄別内訳の理由が「取引なし（株数0・方式未選択）」という誤ったツールチップ付きで出ていた（自動配分は捨てないので手動だけの非対称）。→ `t.a != null` を撤回（消費側`_kbMasterTable`の`_sa`/`_tMax`/`_perTx`は全て`c.t.a != null`でガード済＝自動と同じ形なので安全）。nullは末尾ソート。**合計・損益は不変**（skipのtierは積算されない）＝採用α±0で差額0円を再確認。
- **【誤った表示】「銘柄別タブのシミュを合算した値と一致します」は偽**（app-06.js:6681）: 母数の定義が3点で違う＝①時間かぶり除外のスコープ（全銘柄=null＝銘柄横断／銘柄別=同一銘柄内）②銘柄別シミュの母数は**選択中シグナルのみ**③floatModeで浮き足〇の除外が反転。→ 画面文言とコメントを訂正。**同一シグナル1本・被り無し・浮き足無しなら結果的に一致するが一般には一致しない**（当初の実測が一致したのは合成データがその条件を満たしていたため）。
- **【実バグ】〇の再クリックで消したはずの第2取引が復活**（app-06.js:5400）: トグルに同値ガードが無く、🗑で第2取引を消した直後に〇を押すと空行が復活し、開いていた展開（autoExp/mtExp）まで畳まれた。→ `if (multiTrade === kv[0]) return;`。
- **【不整合】閾値タブのバッジが段別トグルを無視**（app-06.js:6312）: `"all"`固定で、「…50の段」選択時にバッジ48件／ボード24件と食い違い。→ `rnTier`を渡す。あわせて`rnSub === "thr"`の時だけ算出（他サブタブでは捨てるだけの重い`aiOf`全走査だった）＝他タブでは「—」表示。
- **【誤誘導】閾値ボードの空状態**（app-06.js:1689）: 段別トグルで0件になっても「水準線値を入れてください」と表示し、既に入力済みのユーザーを誤誘導。→ `offTier>0`なら「この段に該当する記録がありません（他の段にN件）」に出し分け。`_tierName`を注記と共用。
- **【矛盾】①★（平均基準）と②脚注「1つ手前が最適T」（Σ基準）が別のTを指す**: Tを上げるほどEPが深くなり到達が減る＝残った少数の強い記録で平均が上がる（選抜バイアス）ため★は深いTへ寄る。→ ②脚注に両者の違いと使い分けを明記。
- **【データ不整合の除外】採用α < RN加算 の記録**（app-06.js:1671）: ボードは実効αを`Math.max(0,…)`でクランプする一方、距離は未クランプEPから測るため、残すと「クランプ後のαではキリ番に乗らない」矛盾した反実仮想を出す。→ `_elRnThrPool`で除外し件数を注記に表示（`badPre`）。あわせて`_epIsV2`ガードとNaN判定も追加。
- **【軽微】** ×（単一取引）の自動配分は25通り＝〇の約1/49なのにゲートを挟んでいた → 即時実行に戻す／`_kbStockTable`のヘッダが`_elv2Th(h,i)`でkeyを渡せずReact key警告 → 直接`createElement`／`_elKabuLadderSimV2`のprops説明が`data`/`scopeStock`/`allStock`を欠いていた → 追記。
- **修正しなかった指摘（既存・別件）**: `autoRes`が毎レンダー再計算（ゲートは初回だけ抑止＝ランキング展開のたびに再探索。07-20f以前からの挙動）／`recoSig`が毎レンダーO(allRecs)で再構築／取引ごと追加αのUI（`_addSel`）が組み立てられるが未マウント＝2026-07-13の応用α化で`_addA: null`固定になった名残／`_elRnBoardV2`③と新②の提示上の重複／CLAUDE.mdの「コメントは除去済み」「連結でバイト一致」が実態と乖離。
- **検証**: esprima全ファイルOK／実UIで①💰損益→シミュ復帰②誤文言の消失③手動で「推奨α不明32件」が初表示・理由が「α不明」に是正（対象20＝建った8＋未到達2＋α不明10 の算術一致）④**採用α±0・100株で差額0円＝損益ロジック不変**⑤銘柄別内訳の行合計＝フッター＝KPI⑥〇連打・削除後再クリックで行が増えない⑦バッジが段別追従・他サブタブは「—」⑧空状態の出し分け⑨×はゲート無し25通り／〇はゲート有り⑩新規タブで全タブ巡回し**consoleエラー0・警告0**。

### 2026-07-20g シミュに「複数回の取引 〇×」を新設＝分割するかを最初に選ぶ（sw v215→v216）
株数シミュの入口に **「複数回の取引 〇×」トグル**（既定×＝1回だけ建てる）を追加。〇にすると第1取引・第2取引…と増やせる。手動/自動の両モードに効く大前提なので、手動⇄自動トグルの**上**に置く（全銘柄タブ・銘柄別タブ共通）。

- **state**: `multiTrade`（既定false）／`effRows = multiTrade ? rows : rows.slice(0,1)`。**計算・プレビュー・株数合計・行描画は全部effRowsを見る**（`rows`直参照を残すと×なのに第2取引が効く）。effRowsは`rows`の**先頭からの部分列**なので`_upd`/`_stepCum`/`_stepOff`のindexはそのまま通用する。
- **×に戻しても第2取引以降は消さない**（ユーザー選択）＝`rows`は保持し表示と計算から外すだけ。〇に戻すとそのまま復活。隠れ行に**中身がある時だけ**「第2取引以降は保持中」バッジ（空行を保持しているだけの初期状態で出すと意味が無いため）。
- **初期`rows`を2行→1行に変更**（既定×で1枚表示のため）。〇に切り替えた時に`rows.length < 2`なら空行を1つ足す＝〇にすると従来と同じ2枚になる。
- **自動配分も連動**（ユーザー選択）: ×＝`for (_s1 = totalN; ...)`の1周だけ＝**全株を1方式に寄せる25通り**（`_s2=0`で`_c2s=[null]`）／〇＝従来の100株刻み2分割＝1,225通り。`_autoSig`に`multiTrade`を追加＝〇×を切り替えるとゲートが再武装。**自動配分は2取引まで**（3取引は約33万通りで破綻するため手動ラダー専用）＝説明文に明記。
- **〇の探索は×の上位集合**（第1取引に全株を寄せた配分＝単一取引も列挙される）。だから〇にしておけば★が単一取引になることで「分割不要」と読める＝×側に「分割した方が良かった」ヒントは出さない（ユーザー選択）。実測でも×の★と〇の★が同じ「採用α+3で500株」で一致した。
- **表記**: 行見出しは`multiTrade ? "第N取引" : "取引"`／🗑は〇かつ2行以上／「＋取引を追加」は〇のみ／プレビューの「＝合計N株」は2取引以上のときだけ／自動ランキングの列見出しは`配分（α方式×株数）`⇄`α方式（全株）`／ゲートの注記も切替。
- **検証**: esprima OK／3銘柄66件で実UI操作。①既定×＝行見出し「取引」1枚・＋追加/🗑/バッジ無し②×で採用α±0・100株・損切りオフセット空→**差額0円**（不変条件維持）③〇で第1/第2の2枚に増え「＋取引を追加」「🗑」出現④第2取引を設定すると合計500株・+111,300円⑤×に戻すと**計算が単一の+25,300円/差額0に戻り**「保持中」バッジ表示⑥〇に戻すと+111,300円が完全復活⑦自動配分は×=25通り「α方式（全株）」・〇=1,225通り「配分（α方式×株数）」でゲートも再武装⑧銘柄別タブもトグルは効くが**ゲート無しの即時計算のまま**（挙動不変）⑨新規タブで全タブ巡回しconsoleエラー0。Firebase同期なし・投入データ削除済み。
- ⚠️**検証時の教訓**: SWキャッシュを消さずにリロードして旧コードを掴み「バッジが消えない」と誤診しかけた（`getRegistrations()→unregister()`＋`caches.delete`＋`fetch(cache:"reload")`が必須）。また入力欄を`innerText`の近傍テキストで探すと行をまたいで誤爆する→**行カードのコンテナを特定してからその中のinput/selectを探す**こと。

### 2026-07-20f 💰損益タブに「🧮 シミュ」＝全銘柄一括の株数シミュを新設（sw v214→v215）
記録帳の💰損益タブ（全銘柄）に、期間の右へ3つ目のサブタブ「🧮 シミュ」を追加。銘柄を問わず全記録に同じラダーを当てる。設計はユーザー選択（推奨αは銘柄ごと／株数は全銘柄同じ／銘柄別内訳あり／自動配分はボタン式／建たなかった理由は銘柄別に出す）。

- **フォークせず`_elKabuLadderSimV2`を拡張**（`allStock` prop）＝前セッションの整合修正4件のような「片方だけ直る」事故を防ぐため。最新仕様（最終損益基準・時間かぶり除外・RN動的再判定・採用α±X）が自動的に効く。
- **⚠️推奨αは銘柄ごと**: `recoRef.current.fnByStock`（銘柄別`_elKabuRecoBaseFn`）＋`pickByStock`（本日時点の表示用）。入口は`_recoOfRec(r)`に一本化。全銘柄を1本のrecoFnに混ぜるとαの意味が壊れる（株価水準の違う銘柄をまたいだ平均になる）。絶対値・採用α±Xは元から銘柄非依存。
- **`_recoOfRec`への差し替え漏れが事故になる**: `_manTiersOf`/`_recoAs`/`_autoTiersOfFor`のほか**`_simCutOf`（損切りオフセット）・`_simCutInfo`・マスター表の`recoA`**も対象。allStockでは`recoOf`がnullなので直呼びすると即クラッシュ（実際に最初の実装で3箇所取りこぼし→検出して修正）。
- **銘柄別内訳`_kbStockTable`**: 銘柄/対象/建った/建たなかった理由/シミュΣ/従来Σ/差額。合計行はKPI「通算損益」と一致。同じ「16/21件」でもEP未到達なら“αが高すぎる＝下げれば拾える”、推奨α不明なら“記録が薄いだけ＝ラダーの問題ではない”と**打ち手が正反対**になるため理由を出す。
- **EP未到達をシミュ全体で可視化**（銘柄別シミュにも効く既存の穴を修正）: `_elKabuAccumTiers`に`anyUnreached`・`_elKabuLadderCalc`に`unreachedRecN`・`_notesLine`の先頭に追加。従来はフラグ自体が無く、**「対象−建玉あり」の一番大きい塊が注記に出ていなかった**。理由は`_elKabuNoBuildReason`で1記録1つに排他化（×見送り＞α不明＞未到達）＝銘柄別内訳が 対象＝建った＋各理由 でぴったり合う。
- **自動配分はボタン式**（全銘柄のみ）: `autoRunSig`／`_autoSig`。株数・期間・除外・分類を変えると再武装。銘柄別タブは従来どおり即時（挙動を変えない）。
- **時間かぶり除外は銘柄横断**（`scopeStock:null`）＝💰損益タブの他の集計と同じ線引き。
- **検証**: esprima OK／5銘柄90件の合成データを投入し実UI操作。**①採用α±0・100株・損切りオフセット空で差額0円＝記録どおり再現**（全銘柄・銘柄別の全行でdiff=0）②銘柄別内訳の各列が合計行と一致・合計＝KPI通算損益③理由の件数＝対象−建った（全銘柄でEP未到達7件＝90−83）④**推奨αが銘柄ごとに違う値**（STK-A 9円/B 17円/C 5円/D 11円・注入した値幅スケール1.0/1.8/0.6/1.2に比例。混ぜていれば全部同じ値になる）⑤記録2件のSTK-Eは「データ不足」で推奨α系を建てない⑥**全銘柄の銘柄別行＝各銘柄タブ単独シミュと5銘柄すべて完全一致**（10,900+1,900+8,700+5,200+0＝26,700＝全銘柄通算）⑦自動配分1,225通り×90件が215ms・ゲートが株数/除外変更で再武装⑧新規タブで全タブ巡回してconsoleエラー0（銘柄別シミュ・閾値タブの回帰込み）。Firebase同期は発生していないことをネットワークで確認・投入データは削除済み。

### 2026-07-20e RNまたぎ「何円手前から〇にすべきか」閾値スイープ分析を新設（sw v213→v214）
📡シグナル総合 → 🔢RNまたぎ に**4つ目のサブタブ「閾値」**を追加。既存の③RN距離別(`_elRnBoardV2`)は`_elRnAdd`で分ける**実績の内訳**で母数が「実際に〇にした記録」に偏るため、**RN×も含む全記録の反実仮想**として「RNまでの距離≤T円なら〇」のTをスイープする別分析を新設した。設計はユーザー選択（T範囲=0〜12／段は合算主＋トグル／4つ目のサブタブ／主表＋距離別の2表）。

- **エンジン（app-05・`_elRnAutoOfRec`の直後）**: `_elRnPreEpOfRec`（RN加算“前”EP＝水準線＋(採用α−`_elRnAdd`)）／`_elRnDistAt`（直近キリ番までの距離1〜49・0=ちょうど・null=判定不可）／`_elRnTierAt`（"50"/"00"）／`_elRnAddAtT(epPre,T)`（閾値Tでの加算額）。**`_EL_RN_BANDS`と運用の自動判定は一切変更なし**＝この4関数は分析専用で記録フォーム/EPナビ/シミュの挙動に影響しない。
- **既存の重複を解消**: `_elRnAutoOfRec`を`_elRnAutoAt(_elRnPreEpOfRec(s,alpha))`へ委譲＝「RN前EP」の算出式を単一源化（結果は従来と同一・**旧実装との差分テスト936通りでpass**）。
- **ボード（app-06・`_elRnBoardV2`の直後）**: `_EL_RN_T_MAX`(=12)／`_rnTierToggle`／`_elRnThrPool`（母数の仕分け＝ボードとタブ件数バッジの単一源）／`_elRnThresholdBoardV2`。①閾値スイープ表(T=0〜12・10列)＋②距離別の限界寄与表(6列)。
- **設計上の要点**: RNの間隔は50円＝**Tを1上げても該当は全体の約2%ずつしか増えず**、母数の大半が不変なのでΣ最終損益の差が埋もれる。そのため主表に「該当」「**T=0比**」列を、下に距離別の限界寄与表（**符号が反転した距離**をマーク）を置き、そこで判断させる。
- **検算不変条件**: ②の「累計差(距離d)」≡ ①の「T=0比(T=d)」。距離dの記録はT=dでちょうど〇になるため数学的に恒等＝**ズレていたら実装バグ**。
- **★の選定**: ①EP位置スイープと同じ軽いゲート（E成立≥`_EL_BASE_MIN_N`かつΣ黒字で平均最終損益 最大）。推奨基本αの4条件フルゲートは**使わない**＝全T行が同じ母数・ほぼ同じ到達率/頻度になりゲートが効かず「条件適合無し」しか出ないため。T=0が★なら「そもそもまたぎ不要」のサイン。
- **T≥10は「現行バンド外」グレー表示**＝…40/…90を外した2026-07-20cの判断を、この表の実データで再検証できるようにするため。
- **母数**: 水準線値入り かつ RN前EPが…50/…00ちょうどでない記録。除外は理由別に件数表示（水準線未入力N件／ちょうどN件／他の段N件）＝薄いときにユーザーが判断を保留できる。`levelPrice`は2026-06-22再導入の任意欄なので**当面は母数が薄い可能性あり**。
- **検証**: esprima全8ファイルOK →実ブラウザで実関数テスト（T=9≡現行バンド 1000通り／`_elRnAutoOfRec`差分936通り／距離・段・加算額の恒等式 1300通り）→合成84記録をReactDOMで実マウントし**検算不変条件0違反**→localStorageに52記録を投入して**実UI経路**（記録帳→シグナル総合→RNまたぎ→閾値）で13行/12行・検算0違反・段別トグル48→24/24を確認→**新規タブでconsoleエラー0**。Firebaseへの同期は発生していないことをネットワークで確認済み・投入データは削除済み。

### 2026-07-20d シミュ整合監査の未対応②③④を消化（sw v212→v213）
2026-07-20bの監査で残していた未対応4件のうち、ユーザー選択で②③④を実施（①4月「※参考」バッジは引き続き保留）。
- **②（唯一の実害）`_simBaseLevel` の null 伝播**: 候補αが無い（未選択／絶対値の空欄／その日の推奨α不明）ときでも、**浮き足〇は0・応用〇は応用αを返して建ってしまっていた**＝「未選択は建てない」の不変条件違反。先頭に `if (candidateBase == null) return null;` を追加。**同じ族の残り2件も同時に修正**＝`_ladderPrev`（絶対値でα欄が空の行を「α0円で100株」と嘘表示していた）と `_manTot`（同じ行を合計株数に数えるため従来列の按分株数だけ膨らみ差額が食い違っていた）から当該行を除外。
- **③ floatModeの見出し**: 「浮き足加算（**浮き値÷2切捨て**）を上乗せ」＝加算率可変化(2026-07-12)で**古い**うえ「候補α＋浮き足」と読めて誤解を招いた。→「浮き足〇は土台α無し＝実効α＝浮き足加算（採用加算率）＋RN自動加算のみ。**絶対値／推奨α±X／推奨基本α値を選んでも実効αは変わりません**（土台αが常に0のため）。αを掃引したいときは『採用α±X』方式を」に書き換え＋琥珀の注意ボックス化。
- **④ 指値同値とα掃引**: `_elFillRisk`(app-05)は「α総当たり系には配線しない」方針が明記済みなので**損益からは除外せず、件数だけ可視化**。`_fillEqN(calc)` 新設（`_notesLine`内）＝**掃引αがその記録の`_elOsMaxAll`とちょうど一致**した記録を数える（＝`高値 >= α`で「刺さった」扱いになる楽観側の可視化）。ただし「採用αと一致しかつ実際に約定済み(`_elIsEntered`)」は約定の証拠があるので除外。注記行に「指値同値N件（…損益からは除外していません）」を追加。
- 検証: preview(自前:3464)＋**SWキャッシュを明示クリア**（unregister＋caches.delete＋`fetch(cache:"reload")`→リロード→新文字列で鮮度確認。※1回目のリロードは stale-while-revalidate で旧コードが返り「修正が効いていない」と誤診しかけた）。②＝浮き足〇の記録が方式abs・α欄空で**シミュα「—」＝建てない**（修正前は α=0+浮き足10 で建っていた）・プレビュー「有効な取引がありません」・KPI「通算÷**0株**」で`_manTot`も整合。④＝シミュα18円＝`_elOsMaxAll`18とちょうど一致する記録で「**指値同値1件**」の注記、浮き足〇の10円は非該当。③＝floatMode実マウントで新しい注意文を確認。console例外0。sw v212→**v213**。

### 2026-07-20c RNまたぎ自動判定（エンジン＋記録フォーム＋EPナビ＋シミュ）＋分足欄の右に水準線値欄（sw v211→v212）
ユーザー構想「予定EPの下二桁が範囲内なら自動でRNまたぎ〇にし50/00になるよう加算・外れたら×」を全面実装。設計は事前に全項目確定（範囲/計算順序/シミュ動的/フォーム自動＋手動上書き/過去記録は移行しない/水準線未入力の扱い）。
- **A. 判定エンジン（app-05・`_elRnAdd`直後／新規トップレベル）**: `_EL_RN_BANDS`＝`[{from:41,to:49,target:50},{from:91,to:99,target:100}]`（**40・90は含めない**＝距離10はバンド内で最も高い授業料なのに得るものは同じ「RNちょうど」1個・…40/…90自体が10円刻みのキリ番＝費用対効果が最悪。ユーザー決定。後から③RN距離別データで調整できるよう定数外出し）／`_elRnAutoAt(epPre)`＝予定EP価格→加算額（**null=判定不可／0=対象外(自動×)／>0=加算額**）／`_elRnAutoFrom(levelPrice, preAlpha)`／`_elRnAutoOfRec(s, alpha)`（採用αからRN分を引き戻して「RN前α」にするのでRN〇/×どちらの記録でも使える）。
- **⚠️計算順序（循環回避の唯一の読み方）**: 予定EP＝水準線＋採用α で**採用αにRNが含まれる**ため、判定は必ず**RN加算“前”のEP**（水準線＋基底α＋浮き足加算）に対して行う。RN込みEPで判定すると循環する。
- **既存の重複を解消**: 2026-07-19に入った「🎯RNまたぎ候補の記録一覧」(app-06 `_rnCandRecs`)が**自前の下2桁判定（40〜49/90〜99）を持っていた**→`_elRnAutoOfRec`へ寄せて**単一源化＋範囲を41-49/91-99へ統一**（見出し文も更新）。ユーザー選択＝両方を41-49/91-99に統一。
- **B. 記録フォーム（app-05）**: `fRnAuto` state（**新規=true／既存記録(isEdit)=`initSig.rnAuto===true`＝既定false**＝過去記録を開いただけでRNが書き換わらない＝「過去記録は移行しない」の保護）。`_fRnPre`/`_fRnAutoAdd`＋useEffectで自動セット（`_fBaseLevel`/`_fUkiAdd`の定義後に置くこと＝前に置くとundefinedを掴む）。〇×/数値/▲▼に触ると`_offAuto()`で自動停止→「**↺ 自動に戻す（手動中）**」ボタンで復帰。自動中はバッジ（水準線未入力は「水準線値を入力すると効きます」）。doSaveに`rnAuto`。
- **C. EPナビ（app-04 `_EpnCalcForm`）**: 同じ挙動＝`nRnAuto` state・`_nRnPre`/`_nRnAutoAdd`＋useEffect・○×/入力/▲▼で`setNRnAuto(false)`・「↺ 自動に戻す」・doSaveに`rnAuto`・`_resetForm`で`setNRnAuto(true)`・保存カードを開くときは`e.rnAuto===true`（既定false＝過去の値を自動で書き換えない）。
- **D. シミュ（app-06）＝αごとに動的再判定**: `_simRnAt(r, preAlpha)`＝掃引αでのRN加算額（**記録の保存値`_elRnAdd`は使わない**＝αが動けばEPも下二桁も動くため）。`_manTiersOf`は`_pre=_bl+_uki`→`_rnD=_simRnAt(r,_pre)`→`a=_pre+_rnD`。`_candEffAlpha`も非adopt系は同じ流れ。**adopt系（採用α±X）はRN再判定しない**＝採用αがRN込みの実績値なので二重加算になり、かつ「採用α±0＝記録どおりを再現（差額0円）」という検証用の不変条件を壊すため。水準線未入力＝**RN無し(0)で建てる**＋`_noLvN`件数バッジ（ユーザー指示「未入力の記録が分かるように」）。注記も更新。
- **E. 分足欄の右に水準線値欄（app-05・ユーザー要望）**: 既存のOS見出し右の欄と**完全に同じもの**を共通部品`_lvPriceBox(_k)`に括り出し、「分足」行の右とOS見出しの右の2箇所で呼ぶ。**同じstate(`fLevelPrice`)を見るので相互に自動反映**（同期処理は不要）。RN自動判定は水準線が要るので早い段階で入力できるのが狙い。
- 検証: preview(自前:3463)でparse＋App mount(root 42932・console例外0)＋**エンジン単体13ケース全PASS**（40→0/41→+9/49→+1/50→0/90→0/91→+9/99→+1/00→0・水準線未入力→null）＋**シミュ実マウント**＝水準線3936の記録で 基底α3→3円(下二桁39=対象外)／基底α5→**14円「（RN9込）」**／基底α7→**14円「（RN7込）」**＝**どちらもEP3950へ収束**＝またぎの意図どおり・水準線なしの記録は5円/7円のまま・「水準線未入力 1件」バッジ表示 ＋**記録フォーム実マウント**＝水準線値欄が**2つ**・**双方向で相互反映**（片方に3936→両方3936／もう片方に3949→両方3949）・水準線3949で**RN+1→暫定EP3950**「自動判定中」・RN行の×を手動クリック→「↺ 自動に戻す（手動中）」に変わり**水準線3941へ変えても×のまま**（自動に上書きされない）・↺で復帰し**RN+9→EP3950**。sw v211→**v212**。
- ⚠️検証メモ: フォームには「×不要」ボタンが**2つ**ある（浮き足行とRN行）。`innerText`で最初の1つを掴むと別行を押してしまい「手動上書きが効かない」と誤診する。**RN行のコンテナを特定してからその中のbuttonを探すこと**。

### 2026-07-20b 🧮シミュを現行の損益基準・母数ルールに合わせる整合修正4件（sw v210→v211）
ユーザー指示「そもそも現行のシミュレーションが、最新の取引記録や損益計算方法と合致しているかチェックして」→3並列エージェント監査＋一次コード検証。**シミュはH1基準の孤島になっていた**（アプリ全体は2026-07-09〜07-13で最終損益へ移行済み）。ユーザー選択＝①最終損益へ全面切替／②時間かぶり除外を配線／④RN加算を実効αに（③4月※参考バッジは今回見送り）。
- **① 損益基準 H1→最終損益（H2）**: `_elKabuTierEval`(app-06:4553)と`_kbConvParts`(app-06:4844)の`_elHold1TotParts`→**`_elHold2TotParts`**。これで「従来」列＝記録表の「最終損益」列と**同じ記録・同じαで同じ数字**になる。推奨α選定(`_elBaseAlphaPick`=`_elH2EvalByFn`)も最終損益基準なので、**αを最終損益で選んでH1で採点していた構造的ねじれ**を解消。★最適配分も最終損益で最大化されるようになる。`_elHold2TotParts`は内部で`_epResolve(s,alpha)`を引くのでα可変でも正しい（`_elH2EvalByFn`と同じ使い方）。
- **② 時間かぶり除外を配線**: 呼び出し元(app-06:6349)に`data`/`scopeStock`(=`_collScope`)を渡し、コンポーネント先頭で`_simData`/`_simCollScope`を受けて**pool を直接絞る**（`_elCollExcluded`）。poolを絞るのでシミュ損益・従来列・`_origPnl`・対象取引リストに一律で効く。除外件数バッジ`_collN`（グレー・常時ONの明示）。旧＝`_elKabuLadderCalc`に`excluded`フックが無く`data`も渡っていないため構造的に未適用＝**被り記録を二重計上**していた。
- **④ RN加算を実効αに**: `_simAddOf`＝`_elUkiAdd(s)`→**`_elUkiAdd(s) + _elRnAdd(s)`**（採用α＝base-levelα＋浮き足＋RN・app-05:3141と成分一致）。`_manTiersOf`も`_uki`に加え`_rn`を持ち`_bl + _uki + _rn`。tierに`_rn`を添付し、マスター表の内訳注記を「（浮N+RN M込）」に（`_tMax`ヘルパーで`_uki`/`_rn`の最大を取る・採用α±X方式のtierは両方0＝内包済み）。旧＝RN〇を母数に入れると実効α＝**採用α−RN値**になり、EP位置も損切り判定もズレていた（既定除外のため普段は不可視）。
- **⚠️バグ修正（2026-07-20で入れた`_adoptOf`の欠陥）**: `aiOf(r).alpha`は`_elAlphaInfo`(app-05:3318)が`alphaVal`未入力時に**`_gradeAlpha`（難度既定10）へフォールバック**するため決してnullにならず、「採用α未入力の記録は建てない」が**実アプリで効いていなかった**（前回の検証はaiOfを自前スタブにしていたため通ってしまった＝スタブを検証していた）。`_adoptOf`を**`signal.alphaVal`直読み**に修正＝仕様どおり建てなくなった。
- 注記の是正: シミュ脚注(app-06:5098)の「手仕舞い＝実際のH1」「従来列＝損益データ欄と同じ…」→最終損益基準の記述＋時間かぶり除外の明記。`_mtSimCell`のtooltip「（）内＝…H1まで保有した場合の参考額」→期待度ベースの表現に。`_elKabuTierEval`の先頭コメントも更新（cut既定10が他所の15と違う点も注記＝実際には到達しない）。
- 検証: preview(自前:3462)でparse＋App mount(root 42932・console例外0)＋**実`aiOf`(`_elAlphaInfo`)で合成3記録を実マウント**＝①通常記録の従来が **H1 300円→最終損益 200円** に変わりシミュとも一致 ②RN〇記録(基3+RN8=採用α11)のシミュαが **3円→11円**（旧は`_elKabuTierEval(B,3,15)`＝**損切り-1,500円**、新は`(B,11,15)`＝**+600円**＝損切り判定まで歪んでいた実証）③採用α未入力の記録がシミュα「—」＝**実際に建てない**（`aiOf`は10を返すのに建てない＝修正が効いている）④**採用α±0で差額0円が通常記録・RN記録の両方で成立**＝α再現とP&L基準の相互検証 ⑤自動配分も全1,225通り・★採用α+5で 11→16円/7→12円・未入力は候補から除外。sw v210→**v211**。
- **未対応（監査で判明・要判断）**: (a)③4月「※参考」＝シミュは除外しない（母数トグル「5月〜」で回避可・警告バッジ無し。`_elIsEmaRefPeriod`が`EntryLogView`内のvarなのでモジュールスコープへ出す必要あり） (b)`_simBaseLevel`が候補null時も浮き足〇/応用〇では0/応用αを返し**建ってしまう**（「未選択は建てない」の不変条件と不整合・`_manTot`は数えないので従来列とのスケールがズレる） (c)floatModeでは絶対値/推奨α系の掃引が全記録で無効（α＝浮き足加算固定）なのに見出しは「候補＋浮き足」と読める＝採用α±Xだけが掃引可能である旨の明記が要る (d)指値同値(`_elFillRisk`)はα総当たり系に付けない方針が明記済みだが、シミュの到達判定は`h >= alpha`＝掃引αがOS高値ちょうどでも「刺さった」扱い。

### 2026-07-20 🧮シミュに「採用α値±X」方式を追加（手動ラダー＋自動配分の候補・sw v209→v210）
ユーザー要望「シミュのオプションを増やしたい。各取引の採用α値±X を導入する」。AskUserQuestion3問で確定＝**①起点＝実際の採用α（合計α・浮き足/RN込み）②手動＋自動配分の候補にも追加③採用α未入力の記録は建てない**。
- **意味**: 他方式（絶対値／推奨α±X／推奨基本α値）は「基底α部分」を差し替えて `実効α＝基底α＋浮き足加算` と積み上げるが、**採用α±Xだけは例外で `実効α＝記録のalphaVal＋X` をそのまま**使う（浮き足を重ねない＝二重加算回避）。副産物として、`_simBaseLevel` が基底αを固定してしまう **浮き足〇（基底0）・応用〇（応用α固定）の記録もこの方式なら初めてα掃引の対象になる**。
- **新規（すべて `_elKabuLadderSimV2` 内＝トップレベル定義の追加なし）**: `_adoptOf(r)`＝`aiOf(r).alpha`（採用α・未入力はnull）。`_candEffAlpha(cand, r, rb, ex, ad)`＝**候補方式→実効αの単一源**（adopt系は`ad+x`を0クランプ／abs・reco系は従来どおり`_simBaseLevel`＋浮き足加算・null＝建てない）。ランキング`_rankEvalOf`とマスター表`_autoTiersOfFor`が**この1関数を共有＝両者の一致を構造的に保証**（旧: 各自で`_candBaseFromReco`＋`_simBaseLevel`を組み立て）。
- **手動ラダー**: `_METHODS`に`adopt`（short「採用α±X」）。`_manTiersOf`はadoptを先頭で分岐＝`_simBaseLevel`も`_uki`も通さず`{a: max(0, 採用α+off), _uki: 0}`を返す。`_ladderPrev`／`_rowInputs`（ラベル「採用α」＋注記）／`_manTot`／行の入力表示条件にadoptを追加。
- **自動配分**: `_AUTO_CANDS`に採用α±0〜±5の11種を追加＝**14→25種**（`a0`/`a±1`〜`a±5`・`_candLabel`「採用α」「採用α+2」等）。総当たり数は500株で **378→1,225通り**。`_adoptAs`（記録ごとの採用α配列）と`_noAdoptN`（採用α未入力件数の注記）を追加。
- **表示の追随**: マスター表の`_exU`（シミュα列の「（浮N込）」注記）を`_elUkiAdd(s)`直読みから**tierの`_uki`最大値**に変更＝採用α方式のtier（`_uki:0`）では「浮N込」を出さない。`_autoTiersOfFor`もtierに`_uki`を付与。`_addAs`のelse分岐は`_exU`と切り離し（採用α方式で浮き足を「追N」に誤表示しない）。`_mtTierNodes`の`skip:"noalpha"`文言を「推奨α不明（取引対象外）」→「**α不明（取引対象外）**」（推奨α不明／採用α未入力の両方を指すため）。注記4か所を更新。
- 検証: preview(自前:3461)でparse＋App mount(root 42932・console例外0)＋**合成3記録で実マウント**＝①方式セレクタに「採用α±X」4択目 ②**採用α+2 → 通常(採用α7)=9円／浮き足〇(採用α13・浮き足加算10)=15円**（旧経路なら10円・二重加算なら25円＝どちらでもない）③**採用α±0 → シミュ＝従来で差額0円**（浮き足〇の記録も一致＝二重加算も土台取り違えも無い決定的証拠）④絶対値5円に戻すと従来どおり 通常5円／浮き足〇10円「（浮10込）」＝既存挙動不変 ⑤採用α未入力の記録はシミュα「—」＝建てない ⑥自動配分＝全1,225通り・★「採用α+5で500株」・マスター表 13+5=18円/7+5=12円・**ランキング★合計 +11,000円＝マスター表合計 +11,000円で一致**。sw v209→**v210**。

### 2026-07-24 記録表「ライン」列に「水準」（EPの上）と「実現到達」（損切の下）を追加（sw v257→v258）
ユーザー要望「EP行の上に水準・損切行の下に実現到達を縦積みで（EPと同じ体裁）」。**`_elLineInner`(app-05:4992・共通ヘルパー)のみ**＝4行(EP/額/損切/額)→**6行(水準/額・EP/額・損切/額・実現到達/額)**。①**水準**＝`s.levelPrice`(水準線値・色#64748B薄スレート)を先頭に。②**実現到達**＝`levelPrice + _elRideVals(s,α,cut).mx`(mx=決済サマリーの「最高↑○」＝EP足〜手じまい足の最高値・水準線比↑正)＝**手じまいまでに到達した最高値の実価格**(色#475569スレート・案C)。OS値ではなく実価格（水準線比の最高値を水準線に足して円換算）。E成立(v2)以外・α未達・水準線未入力は「—」。EPラベルにmarginTop:1を追加(水準との間隔)。6記録表すべて(`_elLineInner`/`_elLineCell`経由・app-02/04/06)に自動反映。**「最高値」は決済サマリーの最高(`_elRideVals.mx`)＝ユーザー定義に厳密一致(OS欄の`_elOsMaxCapped`とは通常同値だが手じまいがH1/H2まで伸びた時に差得る・AskUserQuestionで前者選択)**。検証=V8 parse OK＋実マウント（level3727/α2/cut15/mx6→「水準3727 EP3729 損切3744 実現到達3733」・水準線未入力＋非v2→全て「—」）。

### 2026-07-18h RNまたぎ〇の記録はライン列EP行を「EP（RN）〇」表記（紫・sw v194→v195）
ユーザー要望「RNまたぎ〇の記録のライン列は『EP（RN）〇』と表記」（EPがRN＝キリ番に乗っている明示）。`_elLineInner`(app-05・EP行ラベル)を `_elRnYes(s) ? "EP（RN）〇" : "EP"` に分岐＝RN〇(`signal.rnUsed`)は紫#7C3AED・whiteSpace:nowrap。値(予定EP額)・損切行ラベルは不変。6記録表すべて(共通ヘルパー)に自動反映。
- 検証: preview→app-05.js `new Function`パースOK・合成レンダー＝{rnUsed:true,levelPrice5940,α10,損切15}→「EP（RN）〇5950 損切5965」(ラベル紫rgb(124,58,237))・RN無し→「EP5950 損切5965」・例外0。sw v194→**v195**。

### 2026-07-18g 要審議記録を合計・累積に算入（見送りと同じ）＋記録一覧に「要審議のみ」絞り込み（sw v193→v194）
ユーザー要望「要審議記録はデータに算入されるように（合計算入なども）＋各銘柄で要審議記録の一覧を表示・直接編集」。要審議(`signal.review`)は2026-07-14cで「分析算入・合計不算入」だったが、合計にも算入（＝見送りと同じ無エントリー扱い＝×宣言が無ければ仮想損益で（）内）へ変更。審バッジ・ピンク・審議メモは維持。
- **合計除外の撤回（9箇所の`!_elIsReview`/`if(_elIsReview)return`を削除）**: `_elTotAccum`(app-05:4236)・`_elCalcChartGrades`(app-05:5291)・`_elCumPnlSectionV2`(app-06:1200)・手集計ループ`_recsForTot`(app-02:3972)/`_recsM`(app-02:5114)/`_inclTpb`(app-04:5627)/`_wkRecsM`(app-04:5912)/`_pbRecsM`(app-04:6103)/最終損益バッジ`_recs`(app-04:6221)。`_elIsReview`自体は残す（審バッジ表示app-02:4655/4698・app-04:5319・app-06:5355＝現状維持）。
- **フォーム説明更新（app-05）**: `_elIsReview`定義コメント(3166)・4択コメント(8378)・要審議ボタンtitle(8390)・要審議選択時の説明文(8417)を「合計損益・データ分析ともに算入（見送りと同じ・無エントリーなので仮想損益）」へ。
- **記録一覧に「要審議のみ」絞り込みトグル（app-06 `_groupPanel`記録一覧）**: state`reviewOnly`(5082)新設。「被り除外のみ」ボタンの隣に「要審議のみ（N件）」ボタン（ピンク#DB2777・要審議0件なら非表示）。ONで`_fr.filter(_elIsReview)`＝その銘柄・そのビューの要審議だけ表示、行タップで明細→編集(既存`_recTable`/`EntryLogCard`のonEdit)。collOnlyと独立トグル・両方AND可。集計/KPIは不変（表示のみ）。
- 検証: node無し→preview(:3457)でSW/旧キャッシュ削除→リロード→app-02/04/05/06 `new Function`パースOK・App/Calendar/EntryLogView定義・カレンダー正常表示・`_elTotAccum`/`_elCalcChartGrades`/`_elCumPnlSectionV2`のソースに`_elIsReview(`呼び出し無し(除外撤回)・`_elIsReview(`残数=app-02:2/app-04:1/app-06:3(審バッジ+トグルのみ)・合成recsで要審議フィルタ1件。※リロード一過性CalendarクラッシュはSWレースで無関係(最終描画正常)。実データはユーザー実機。sw v193→**v194**。

### 2026-07-18f 記録表「ライン」列を実価格に修正（EP水準比→予定EP額/予定損切りライン額・解釈違いの訂正・sw v192→v193）
ユーザー指摘「EPは実際の予定EP額でしょ。損切もそう。損切りラインが何円か（損切り値とは違う）」。2026-07-18dで追加したライン列(`_elLineInner`・app-05:4872)がEP足高値の水準線比(↑11/↑26)を出していた＝解釈違い。EPナビ/フォームの「予定EP」「予定損切りライン」欄(app-04:3506正本式/4124・app-05:8088/8099)と同じ実価格（円）へ修正。
- **`_elLineInner`(app-05)**: EP行＝予定EP額`round((levelPrice+合計α)*100)/100`（app-04:3506の正本式と同一）／損切行＝予定損切りライン額`予定EP+損切り値`（向きは常にEP＋・2026-07-18d確定）。水準線値(`signal.levelPrice`)未入力 or α未確定は「—」。旧の符号↑↓＋絶対値表示は廃止＝実価格そのまま。6記録表すべて(共通ヘルパー`_elLineInner`/`_elLineCell`経由)に自動反映。
- **`_elEpHighVal`(app-05:4857)**: ライン列が唯一の利用先だったため未使用化（コメントに明記・関数は残置＝EP水準値が再び要れば流用可）。
- 検証: node無し→preview(:3457)でSW/旧キャッシュ削除→リロード→app-05.js `new Function`パースOK(len514283)・`_elLineInner`合成レンダー＝levelPrice5750/α3/損切15→「EP5753 損切5768」(画像の予定EP/予定損切りラインと一致)・水準線orα未入力→「EP— 損切—」・小数保持(5753.5/5768.5)。※リロード時にCalendar未定義の一過性クラッシュがconsoleに出るが最終描画は正常(`typeof Calendar==="function"`・カレンダー表示確認)＝SW stale-while-revalidateのレースで本変更と無関係。sw v192→**v193**。

### 2026-07-18e 浮き足分析に「浮き足α値（円）」の詳細表を追加＝%表と併記（基本α詳細表と同形式・sw v191→v192）
ユーザー要望「浮き足を%でなく『浮き足α値＝何円』として、基本α値の詳細データ表と同じ形式で見たい」。既存の浮き足加算率(%)スイープ表(`_elUkiPctSweepNode`)はそのまま残し、その下に円版を併記（AskUserQuestion＝「円版を追加（両方表示）」「%表がある全箇所に」）。
- **描画コア共通化（app-06）**: `_elUkiPctSweepNode`の中身を汎用`_elUkiSweepNodeCore(sweep,cfg)`へ分離（`cfg.keyOf`=行→P/X・`unit`="%"/"円"・`head`=第1列見出し・`recoWord`=推奨バー語・`noneTail`=推奨無し時の末尾）。%版`_elUkiPctSweepNode`は薄いラッパに（列/スタイル/ロジックは完全等価＝見た目不変）。
- **円版スイープ`_elUkiValSweep(pool,aiOf,holiSet)`（app-06）**: 加算率%でなく浮き足α値=固定X円(0〜20・1円刻み＝基本α詳細表と同レンジ)を全記録に上乗せ＝実効α=`(採用α−_elUkiAdd(s))+X`（%版`_elUkiPctSweep`の`uv*P/100`をXへ置換）。母数/評価(`_elH2EvalByFn`)/★選定(`_elBordaBest`=平均最終損益最大・qual=E成立≥`_EL_BASE_MIN_N`&Σ黒字)は%版と同一。円版ノード`_elUkiValSweepNode`＋併記ブロック`_elUkiValBoardBlock(pool,aiOf,holiSet)`（見出し「⚡浮き足α値（円）で見る＝基本αと同じ土俵」＋緑説明＋表）。
- **呼出3関数＝4画面に反映**: `_elUkiPctBoardV2`（📡シグナル総合タブ）・`_elUkiPctBoardScoped`（記録フォーム📊 app-05:7567／EPナビ📊 app-04:4076）・`_elFloatReasonSectionV2`（各シグナルの浮き足分析欄）の%表ノード直後に`_elUkiValBoardBlock(pool,…)`を追加＝%と同じpoolで母数一致。app-04/05は`_elUkiPctBoardScoped`経由で自動反映（両ファイル無改修＝編集はapp-06.js＋sw.jsのみ）。
- **検証**: node無し→preview(:3457別オリジン)でSW/旧キャッシュ削除→リロード→`new Function`パースOK(len581396)・新関数5つ`typeof=function`・`_elUkiValSweep`合成poolでrows21(X=0〜20)・`_elUkiValBoardBlock`を`ReactDOM.render`例外0(本文に「浮き足α値」「円」)・console 0。実データの数値/見た目はユーザー実機。sw v191→**v192**。

### 2026-07-18d 記録表に「ライン」列を追加（損切り列の右・EP水準値／損切ライン=EP＋損切り値／sw v189→v190）
ユーザー要望「損切り欄の右に『ライン』列を追加。EP（円不要）と損切（EPに損切り値を足した数値）の計4行構成（EP／値／損切／値）」。損切ラインの向きは「常に EP＋損切り値」（ロング/ショートで符号は変えない）で確定。数値の左右余白は最小（2px）。
- **共有ヘルパー新設（app-05・`_elCutValNode`直後）**: `_elEpHighVal(s,alpha,cutLine)`＝記録のEP水準値（高値＝OS・損益詳細の「EP ↑○」の○。v2は`_epResolve(s,alpha).ep.h`／旧記録は`Number(s.osVal)`。α未達(`_elDynResult==="miss"` or v2 judge==="miss")・EP未成立はnull）。`_elLineInner(s,alpha,cutLine)`＝4行縦積みノード（`EP`／符号つき`↑/↓`値／`損切`／`EP＋損切り値`。EP未成立は「—」・EP色#334155/損切色#B45309）。`_elLineCell(s,alpha,cutLine,border)`＝`_elLineInner`をtd(padding "1px 2px"・borderBottom/borderRight=border)で包む。
- **適用＝同レイアウト（EP/OS・損益詳細を持つ）記録表6つすべて**（`_elDetailFlowStack`描画表）: ①ChartSection銘柄別シグナル表`_esTh`(app-02・画像の表・`_elLineCell(s,_avH,_cutLH,...)`)②WeeklyPnlPanel週次明細`_detailTableFor`(app-02)③DayView取引表`_trTh`(app-04)④DayView銘柄別サブ表`_rTh`(app-04・α/損切りシミュ表)⑤OS分析クリック明細`_elOsTradeMini`(app-06)⑥記録帳一覧`_recTable` full(app-06・`_elLineInner`を`_td`で包む)。各表で「損切り」ヘッダーthの右にライン列thを追加＋本体の`_elCutValNode`セルの右に挿入。
- **colSpan整合**: 各表の合計行の「合計」or空セルのcolSpanを+1／行展開カード(EntryLogCard)のcolSpanを+1／`_recTable`の`colN`を13→14。EntryLogCard自体（app-05:8721=縦カード・列表でない）は対象外。
- 検証: nodeなし→preview_start scalping＋SW古キャッシュ削除後リロードで`_elEpHighVal/_elLineInner/_elLineCell`定義確認＋合成記録でEP確立→`EP ↑20/損切 ↑35`（20+15）・α未達→`EP —/損切 —`を確認。表描画（実データ）はユーザー実機。

### 2026-07-18c 銘柄別記録タブのα詳細表を「その日に取引記録が無くても」既定表示（sw v184→v185）
ユーザー要望「銘柄別記録テーブルのα値の詳細表などは、その日に取引記録がなくてもデフォルトで表示して。現状表示されていない」。
- **原因**: ChartSection（app-02・DayViewの「銘柄別記録」タブ`tab==="charts"`で描画）の「α 推奨α値（{stock}）」ブロック（`_elBaseAlphaPeriodBlockV2`＝本日の採用α値`_ElDayAlphaPair`＋α詳細データ表`_ElRecoAlphaDetail`／母数は前日まで全期間）が `if (!_iaSigs.length) return null;`（＝その日の`cd.signals`が空なら非表示）で当日エントリーの有無に依存して隠れていた。DayViewの`_elBaseAlphaDayBlockV2`は「前日まで or 本日」ガードで既に無記録日でも表示していたので非対称だった。
- **修正**（app-02:6060付近）: ガードを `if (!_elStockRecsBefore(data, stock, date).length && !_iaSigs.length) return null;` に変更＝前日まで全期間の履歴（v2・算入）があれば当日エントリー0でも表示。履歴ゼロ（前日まで・当日とも記録なし）の銘柄だけ非表示（空ブロック回避）。日経(hideSignals=true)は従来どおり対象外。
- **検証**: preview(:3457・データ空)で実マウント console 0。合成12記録＋無記録閲覧日で `_elStockRecsBefore`=12→`guardShows=true`（表示）、履歴ゼロ銘柄=`guardShows=false`（非表示）、`_elBaseAlphaPeriodBlockV2`をReactDOM renderし例外0・見出し「α 推奨α値（TEST）」＋本日の採用α値欄＋α詳細data表(table)presenceを確認。

### 2026-07-18b 📡シグナル総合タブにKPI早見（8枚＋頻度）＋浮き足/RN表をα詳細表スタイルへ刷新（sw v183→v184）
ユーザー要望「分析を充実させたい・KPI（勝率/平均損益/頻度）を出す・既存表もα詳細表を参照して刷新」。母数=サブタブごと（浮き足%→浮き足〇[浮き値あり]／RN→RN〇）。
- **KPI早見**: `_kpiBlockOf(rs, _freqHoli)`（app-06）に第2引数を追加＝holiSetを渡すと頻度カードを差し込み8枚(4×2)→9枚(3×3)。未指定（集計タブの既存2呼出）は従来の8枚(4×2)のまま不変。頻度＝`_elBizSpanDays`(活動営業日)÷`_elEnteredDays`(採用αでEP到達した実日数)。シグナル総合タブ本体（app-06 `_isSigTotal`分岐）で`_sigHoliSet`/`_sigUkiPool`/`_sigRnPool`を作り、集計タブと同様に見出しの前へKPI見出し＋`_kpiBlockOf(pool,_sigHoliSet)`を置く（カード外にそのまま並ぶ）。
- **浮き足加算率表の刷新**: `_elUkiPctSweep(pool, aiOf, holiSet)`に第3引数追加＝`span`(`_elBizSpanDays`)を返し各行に`entDays`(`_elEnteredDays`)を持たせる。`_elUkiPctSweepNode`の列を α詳細表(`_elBaseAlphaDetailV2`)と同じ「浮き足%/E成立/到達率/**頻度**/利確率/損切り率/**最終損益(平均/中央/Σ)**/**勝ち/負け平均**/スコア」へ（共通セル`_elFreqCell`/`_elH2AmtCell`/`_elH2WinLossCell`/`_elScoreCell`を流用）。旧列「件数/平均最終/想定損益(計)」は最終損益セルに集約。★推奨/次点/推奨バーは不変。`_elUkiPctBoardV2`/`_elUkiPctBoardScoped`にholiSet引数を追加し透過。銘柄別グループ内の`_elFloatReasonSectionV2`のスイープ表もholiSetを渡し同刷新。
- **RN①EP位置スイープ表**: `_elRnBoardV2(recs, aiOf, holiSet)`に第3引数追加＝各行に`af`(αオフセット関数)を持たせ`_span`＋「**頻度**」列（E成立の隣）を追加。②寄与内訳・③RN距離別は不変。
- **呼出更新**: シグナル総合（app-06 5762/5759相当）＋記録フォーム📊詳細表（app-05）＋EPナビ📊詳細表（app-04）の`_elUkiPctBoardScoped`呼出にholiSet(`_buildHolidayDateSet(data.trades,(data.custom||{}).eventCategories)`)を追加。
- **検証**: node無し→preview(:3457別オリジン=データ空)で実マウント（console 0・シグナル総合の空状態にKPI見出し描画）＋合成12〜10記録で`_elUkiPctSweepNode`/`_elRnBoardV2`/`_elUkiPctBoardV2`をReactDOM detached renderし例外0・ヘッダ9列/セル9個一致・頻度列presence・span/entDays実値・KPIの9枚(3×3)/8枚(4×2)分岐をassert。損益は合成値なので参考。

### 2026-07-15 推奨α★の選定を「膝（B案）」へ全面変更（基本・応用・追加・浮き足）＋詳細表/見出しの説明更新
ユーザー方針: 平均が高くてもエントリー数が少なく累計が痩せる高α側を★にしない。ゲート（黒字・到達率・損切り率・E成立・頻度）通過候補の中で「累計損益Σがほぼ最大（既定95%以上）を保てる範囲」に絞り、その中で質（スコア=0.7×損切り回避+0.3×利確率）最良のα＝膝を理想とし、推奨（★）＝理想−1（指値フィルマージン）。旧＝「到達率下限ギリギリまで最も高いα−1」／旧追加α＝「平均最終損益最大」。
- 新規 `_EL_KNEE_FRAC=0.95`（膝の閾値・調整可）＋共通ヘルパー `_elKneeFilter(cands, sigOf)`（app-06・`_EL_ALPHA_OFFSET`直後）。Σが候補中の最大のこの割合以上に絞る純関数。
- `_elBaseAlphaPick`/`_elSpecialAlphaPick`（app-06）: okCands→`_elKneeFilter`→スコア最大ソート→`_finish`既定オフセット（膝＝理想／推奨＝理想−`_EL_ALPHA_OFFSET`・応用のクランプは温存）。両`_finish`に第3引数off（既定=`_EL_ALPHA_OFFSET`）を追加。
- `_elAddAlphaPickDate`（app-06）: sel.cand→`_elKneeFilter`→スコア最大（旧avgH2最大を置換）。
- `_elUkiPctSweep`（app-06）: qual行→`_elKneeFilter`→スコア最大（best/runnerUpとも膝内）。
- 説明文更新（膝ロジックに統一）: 基本α詳細表サブ見出し/解説ボックス（`_elBaseAlphaDetailV2`）・応用α詳細表note/insight/label（`_elTotalAlphaSectionV2`）・期間表note・到達率設定ラベル・セクションヘッダー。**当初offset=0で「膝＝推奨」（理想表記を消した）が、ユーザーが指値フィルマージンを復活選択→`_finish`既定オフセットに戻す（`, 0`削除・2026-07-15b/sw v160→v161）＝理想＝膝／推奨＝★＝理想−1・「（理想 X −1）」注記と「理想」タグは従来どおり表示（表データで理想4円・推奨3円）。**
- 検証: node無し→ブラウザV8で `new Function`構文OK＋実ロード関数で膝単体テスト。画面表データ（gate通過0〜10円）で膝集合={0,3,4}・★=4円（膝無しなら質最大で8円=Σ34%減）。実機はユーザー。
- **2026-07-15c（同指示のフォロー・a18419fの次/sw v162）＝★選定を「膝(累計Σ95%足切り＋質)」→「平均50:累計50の合成スコア」へ置換**: ユーザー「平均も累計も同じぐらい重要」＝膝は累計寄りすぎ（Σ95%足切りで高α=平均側を除外、平均はタイブレークのみ）。`_EL_KNEE_FRAC`/`_elKneeFilter`を廃止→`_EL_W_SIGMA=0.5`/`_EL_W_AVG=0.5`＋`_elBalancedScorer(cands, sigOf, avgOf)`（Σと平均を各候補中の最大で正規化し等ウェイト合算するスコア関数を返す）を新設。基本/応用/追加/浮き足の4pickでゲート通過候補をこのスコアでソート→最大＝理想（理想−1＝推奨は維持・応用クランプ維持）。安全ゲート（黒字/到達/損切り/E成立/頻度）は不変。説明文8箇所＋セクションヘッダーを「50:50合成」表記に。検証＝V8構文OK＋実関数`_elBalancedScorer`で理想4円（Σ99%×平均87%=score0.933）・推奨3円・膝残骸0・console0。ウェイトは`_EL_W_SIGMA`/`_EL_W_AVG`で調整可。
- **2026-07-15d（同・b04a333の次/sw v163）＝重み微調整＋頻度ゲート厳格化**: ①ユーザー「平均を少し重めに」＝`_EL_W_SIGMA` 0.5→**0.4**／`_EL_W_AVG` 0.5→**0.6**（平均寄り）。②ユーザー「頻度は5未満」＝頻度ゲートを`(_fspan/ed) <= _EL_FREQ_MAX`→`< _EL_FREQ_MAX`（基本/応用/追加の`_freqOk`/`_freqOkX` 3箇所・`_EL_FREQ_MAX=5`は据置＝5未満に厳格化）＋表示文の「以内」「≤」を「未満」に統一（8箇所・replace_all）。表データは理想4円/推奨3円で不変（4円はΣ99%×平均87%で両立・重み0.4/0.6でscore0.920）。検証＝V8構文OK＋実定数0.4/0.6・実関数理想4円・`< _EL_FREQ_MAX`×3・`<=`残0・`頻度≤`残0・console0。
- **2026-07-15e（同・相談で採用/sw v164）＝★選定を「正規化した重み付き合成」→「順位和（ボルダ得点）」に置換**: ユーザー提案「前提を満たす中で累計上位5→平均で順位付け→順位ポイント(1位5,2位4…)を足して最大＝理想」。実装＝前提ゲート＋頻度<5通過候補を累計Σ上位`_EL_BORDA_TOPN`(=5)に絞り、pool内で累計順位点と平均(avgH2)順位点(トップ=n…1点)を出し`_EL_W_SIGMA`×累計点＋`_EL_W_AVG`×平均点(**0.4/0.6＝平均を少し重め＝平均1.5倍**)の合計最大＝理想／推奨＝理想−1。同点は平均点→累計点→高α。**透明・外れ値に強い・累計トップN足切りで低累計α(例:平均最高の高α)は土俵外**。`_elBalancedScorer`廃止→`_elBordaBest(cands, sigOf, avgOf, aOf)`新設。基本/応用/追加/浮き足の4pick(応用/浮き足の次点も順位和で再計算・addのp2も)。説明文9箇所を「順位和」表記に(replace_all 5＋個別4)。検証＝V8構文OK＋実関数`_elBordaBest`で理想4円(累計トップ5={3,4,0,5,6}・4円=累計2位+平均1位で合計点最大)・推奨3円・_elBalancedScorer残0・console0。`_EL_BORDA_TOPN`/重みは調整可。
- **2026-07-15f＝応用α詳細表の列を基本αに合わせる（ユーザー要望）**: `_elTotalAlphaSectionV2`（記録帳の応用αセクション＋EPナビ「推奨応用α 詳細データ」ポップアップ app-04:3457 が共用）の表が7列で、基本α詳細表`_elBaseAlphaDetailV2`にある「H1勝率」「平均H1損益」「スコア」の3列が無かった→追加して10列に統一（列順も基本αと同一：…損切り率(最終)/H1勝率/平均H1損益/利確率(最終)/最終損益(平均/Σ)/スコア）。応用プールのH1評価を`_h1ByA[e.a]=_elBaseAlphaEval(pool, _elAnaAiOf(aiOf), e.a)`で算出しセル追加（基本αと同じ前提損切り値・H1勝率=_h1.h1win/平均H1損益=_h1.pnl÷_h1.scN/スコア=_elScoreCell(_h1.score)）。茶テーマ・★/理想マーカーは応用のまま。注記に「H1勝率・平均H1損益・スコア＝旧H1基準の参考列」追加。**今後基本α表の列を変えたら応用も追随させる**。検証＝V8構文OK＋実関数(_elBaseAlphaEval空プールでh1win/pnl/scN/score返す・_elScoreCell throwなし)・ヘッダー10列一致・console0。sw v165。
- **2026-07-15g＝頻度ゲートを表示と一致(祝日も除外)＋淡色を全最低条件に拡張（ユーザー指摘: JX金属で4円が理想のはず・頻度≥5を薄く）**: 【根因】選定の頻度ゲート`_freqOk`は`_elBizSpanDays(pool)`＝**土日のみ除外で祝日を営業日に数えていた**ため、表示の頻度列`_elBizSpanDays(pool, holiSet)`＝**祝日も除外**より高く出て、表示4.7の4円等がゲート内部で≥5扱い＝誤除外→理想が1円低く出ていた（JX金属で理想3円→本来4円）。【修正】休場日カレンダーをモジュール同期`_elHoliCur`(app-06・`_elAnaCutCur`隣・null時は土日のみにフォールバック)＝`_elAlphaInfo`(app-05)で**dataごとにメモ構築**(`_elHoliMemo`・毎レコード呼びのため identity メモ)し代入（前提cut/到達率下限と同じ同期点）。基本/応用/追加の3つの`_fspan`を`_elBizSpanDays(…, _elHoliCur)`に。**これで選定頻度＝表示頻度**。【淡色】`_elTotalAlphaSectionV2`と`_elBaseAlphaDetailV2`の`pass`（淡色でない条件）を「到達率≥下限&黒字」だけ→**「到達率≥下限・黒字・損切り率≤上限・E成立≥下限・頻度<`_EL_FREQ_MAX`」の全最低条件**に（表示と同じ`_freqVal=_span/ed`で頻度判定・_edは頻度セルと共用）＝頻度≥5等の行も薄くなる。基本サブ見出しの「淡色は下限未満/赤字」→「最低条件のどれかを満たさない」。応用ラベルは既に「淡色＝全条件未達」で今回正確化。**今後、選定の頻度と表示の頻度は同じ休場日で計算すること（食い違うと★がズレる）**。検証＝V8構文OK(app-05/06)＋`_elBizSpanDays`が祝日オブジェクト`{日付:true}`でspan20→18(頻度4.0→3.6)＋`_elAlphaInfo`が`_elHoliCur`代入＋淡色2箇所に頻度条件＋console0。sw v166。
- **2026-07-15h＝★選定を「順位和（ボルダ）」→「平均最終損益 最大」に置換（ユーザー要望・相談で採用）**: ユーザー「理想は“1件あたりの成績”で決めたい」＝順位和は累計Σ上位5足切り＋Σ重み0.4で低α（総額の出る側）に寄り、平均ピークの5円等が土俵外/負けになっていた（1枚目の表で理想2円・本来5円）。実装＝`_elBordaBest(cands, sigOf, avgOf, aOf)`本体を書き換え＝ゲート通過候補のうち**平均(avgOf=avgH2)が最大の候補を返す**（同点は累計Σ(sigOf)大→値(aOf)小）。定数`_EL_W_SIGMA`/`_EL_W_AVG`/`_EL_BORDA_TOPN`と順位和ロジックを廃止。関数名`_elBordaBest`は互換のため据え置き（4pick=基本/応用/追加/浮き足が共通で呼ぶ単一選定点・応用の≥基本+1クランプ/次点/推奨=理想−1は温存）。説明文の「累計上位N/累計順位＋平均順位を点数化し合計最大」を「平均最終損益（1件あたり）が最大」に更新（基本α詳細`_elBaseAlphaDetailV2`・応用α詳細`_elTotalAlphaSectionV2`のinsight/note/label・期間トレンド`_elBaseAlphaTrendBody`・サマリー`_elBaseAlphaSummary`・到達率下限ラベル・内部コメント／guard付きPython 25置換・残存`_EL_BORDA_TOPN`/`累計上位`/`順位和トップ`=0）。安全ゲート（黒字/到達率≥下限/損切り率≤上限/E成立≥10/頻度<5）は不変。検証＝V8構文OK＋実関数`_elBordaBest`で1枚目の表のgated(0〜7円)→理想5円(平均1179最大)/推奨4円(=採用中)・同点Σ大→α小OK・定数undefined・mounted/console0。sw v167。
- **2026-07-15i＝★選定の損切り率ゲートを25%→30%に緩和（ユーザー要望）**: `_EL_BASE_MAX_STOPRATE` 0.25→**0.30**（app-06・単一定数＝基本α`_confFull`/`_conf`・応用α`_confFull`/`_conf`・追加α`_selFrom`第1段・淡色`pass`条件・詳細表/insight/labelの表示`Math.round(_EL_BASE_MAX_STOPRATE*100)`が全て30%に自動追従）。20%(07-13)→25%(07-14e)→30%。`_EL_BASE_MAX_STOPRATE_2`(=0.30・追加αのna緩和上限)は据置＝主ゲートと同値になり損切り率のna緩和は実質無効化（頻度ドロップのna緩和のみ残る・無害）。浮き足`_elUkiPctSweep`は元々損切り率ゲート無し＝不変。旧inlineコメント`(20%)`も`(30%)`に。検証＝V8構文OK＋実定数`_EL_BASE_MAX_STOPRATE`=0.3/表示30%・mounted/console0。sw v168。
- **2026-07-15j＝★選定の到達率を「60%目標＋50%フォールバック(参考/青★)」に（ユーザー要望）**: `_EL_ANA_REACH_DEF` 50→**60**（🎯到達率下限ステッパーの既定・調整可は不変）＋新定数`_EL_ANA_REACH_FLOOR2`=**50**（安全網下限）。`_elBaseAlphaPick`/`_elSpecialAlphaPick`のゲートを`_confFull`固定→`_confAt(rf)`ファクトリ化し、①目標到達率(reachFloor)で該当α有→従来どおり`ok`(赤★)／②無ければ50%まで引き下げ再選定→`na`(青★・参考)＝返り値reachFloorも0.5にして表示/淡色を50%基準に／③50%でも無ければ従来どおり`nomin`(条件適合無し)。**2026-07-14dで全廃した na緩和を「到達率だけ・50%まで」限定復活**（ユーザーは50%を青★=参考で表示を選択）。na表示機構(青★`_elStarNode`/橙字/参考バッジ/`_elBaseAlphaSummary`警告)は07-14dでも残置＝そのまま再活性。ガード`_rf2 < reachFloor`でステッパー≤50%時は素通り。追加α(`_elAddAlphaPickDate`)は別の固定`_EL_BASE_MIN_ERATE`=0.5フロアのまま＝不変。ステッパー注記に「満たすαが無ければ50%まで引き下げて参考=青★」追記。検証＝V8構文OK＋実定数60/50＋実関数`_elBordaBest`で三段決定(target60→該当無→50%na/5円・target50→ok・target70→50%na)＋mounted/console0。sw v169。
- **2026-07-16＝時間かぶり除外の判定を「5分固定窓」→「早い方の保有時間（EP〜手じまい）」に（ユーザー要望）**: `_elCollisionExcludedSet`(app-05)のペア条件を`(B.min - A.min) <= 5`→**`B.min <= A.exitMin`**（遅い方Bのシグナル時刻が早い方Aの手じまい足の時刻以内＝Aの保有[EP〜手じまい]にBのシグナルが入ったら被り・境界=手じまい足ちょうども含む）。各記録の手じまい足は`_elRideVals`に**`exitIdx`(=r.epIdx+exitD・0基点レグindex・OS1=0)**を追加して取得、`exitMin = _toMin(s.time) + exitIdx`（OS足=1分前提＝ユーザー確認済・EP以降は元々1分足基準 app-05:8045）。保有はH2(EPの2本後)が最大＝exitIdxの上限はepIdx+2。greedy上限2ペア/keep=早い方/同時刻drop=損益大 は不変。説明文更新（ヘッダーコメント/明細バッジtooltip×2/app-06凡例＝「5分以内」→「早い方の保有時間(EP〜手じまい)に入った」）。検証＝V8実関数`_elRideVals`(EP=OS2/H1→exitIdx2)＋実`_elCollisionExcludedSet`(A:9:46→EP9:47→H1手じまい9:48／B@9:49=除外せず・B@9:48=除外[境界inclusive]・B@9:47=除外)・mounted/console0。sw v170。※5分足記録が混じる場合はpre-EPが5分刻みで手じまい時刻が過小＝将来対応（ユーザー1分足前提でOK確認済）。
- **2026-07-16b＝エントリー記録表に「損切り」「保有」列を追加＋記録カード(EntryLogCard)を案B右パネル型に刷新（ユーザー選択）**: ①新helper(app-05・_elRideMiniNode直後)＝`_elCutValNode(cutLine)`（採用損切り値セル・null→—）／`_elHoldMinNode(s,alpha,cutLine)`（EP足〜手じまい足の保有時間「N分」＝`_elRideVals.exitD`・1分足換算=時間かぶり判定と同基準・損切り手じまいは緑「切」添え・E成立v2以外は—）。②共通セル`_elPnlDetailCells`に3つ目td（保有）追加＝使用3表(app-02週明細/app-04取引タブ/app-06 _elOsTradeMini)は自動反映。③インライン3表(app-02 ChartSection🎯/app-04 日別P&L明細/app-06 _recTable full)は損切りtd(α値の隣)+保有td(OS・損益詳細の隣)を個別追加。**全6表**でヘッダーth追加（保有thは1分足換算tooltip付き）・合計行の先頭colSpan+1と保有位置に空td・展開行colSpan+2（ChartSection 9/10→11/12・週明細11→13・取引タブ10→12・P&L明細11→13・_recTable colN 11→13）。**今後この6表に列を足すときはヘッダー/合計行/展開colSpanの3点セットを揃えること**。④EntryLogCard刷新＝旧v1チップ帯(OS値/確定値/結果/EP損益/H1/H2/実現損益チップ)を廃止→右パネル（最終損益`_elHold2AmtNode`(13px)+決済`_elRideMiniNode`+保有`_elHoldMinNode`＋点線区切りで`_elDetailFlowStack`＋実現損益(グレード+`_tradeAlphaChip`)＋価格）／左カラム＝メモ類(H1H2/α/スルー/審議/根拠/振り返り・v1記録のみOS値/確定値チップ温存)／シグナルチップの括弧詳細(`_elTagDisp`)を素のタグ名に＝下の詳細タグ行と二重だった表示を一本化／ヘッダー時刻に分足バッジ`_minBarBadge`・α採用チップの隣にE判定`_epECell`追加。旧planPnl/holdPnl/_dispResult/_dispHP/_resultBadge/_hpBadge/_pnlColor/_pnlFmtローカルは撤去。カードは7呼出箇所（表4種の展開行・ChartSectionカード一覧・記録帳一覧・週明細展開）共通で全反映。sw v174。
- **2026-07-16c＝シグナル総合のRNサブタブにRN〇記録一覧＋時間帯/曜日サブタブ撤去（ユーザー要望）**: ①RNサブタブ（app-06 EntryLogView `_tabBody`の`_isSigTotal`分岐）に「🗂 RN〇の記録一覧（全銘柄）」カードを追加＝`_recTable(_v2recsAll.filter(_elRnYes).sort(_byDateDesc), "full", "rntab_")`＝RNボードの母数そのものを記録帳標準の一覧（行タップで明細カード→カードタップで`setEditTarget`→EntryRecordForm）で直接編集可能に。②`_SIG_TABS`から tod(時間帯)/dow(曜日) を撤去＋`_tabBody`の両分岐削除（旧sigSub値はelseで浮き足%に落ちる・既定"uki"は不変）。`_elTimeOfDaySectionV2`/`_elDowSectionV2`本体は**シグナル別グループ分析(_groupPanel)内で使用中のため残置**（削除したのはシグナル総合の全銘柄版のみ）。sw v175。
- **2026-07-16e＝α詳細表の列再編（ユーザー指示＋提案3件採用・9エージェント調査＋28エージェント敵対レビュー）**: 【ユーザー指示】①H1勝率・平均H1損益を削除（最終損益があるので不要）②利確率と損切り率を隣に・利確率が左 ③E成立を到達率の左 ④**スコア列は残す**（ユーザー判断・私の推奨は削除だった）。【新列3件】中央値／勝ち・負け平均／未達。**新列順(10列・変更前と同数)＝ 基本α|E成立|到達率|頻度|利確率(最終)|損切り率(最終)|最終損益(平均/中央/Σ)|勝ち/負け平均|スコア|未達**。
  - **エンジン**`_elH2EvalByFn`(app-06:1442)に`medH2`(中央値)/`avgWin`/`avgLoss`を追加＝既存1パス内で`h2Vals`/`winSum`/`lossSum`/`lossN`を収集（プール再走査なし・α毎のsort1回のみ）。**キー追加のみ＝既存consumerに影響なし**。母数は`h2Cnt`(=`_elHold2TotParts.main`非null)でE成立(`decided`)とズレうる。勝ち/負けの境界は利確率と同一(`main>0`が勝ち・**0円トントンは負け側**)。実機で恒等式「平均 = 利確率×勝ち平均 +(1−利確率)×負け平均」の成立を確認。
  - **共通セル3件**を`_elScoreCell`直後に新設＝`_elGateBadges(ngs)`(未達バッジ・ngs=[[記号,tip]]・空=緑✓)／`_elH2AmtCell(h2)`(平均/中央/Σの3段)／`_elH2WinLossCell(h2)`(勝ち/負け平均2段)。**3表で共用**。
  - **未達列**＝各表の`pass`の&&連結を`_ng`配列にほどいただけ（判定は等価・追加計算ゼロ・記号=到/件/頻/損/赤）。「なぜ隣のαが★を取れないか」が読める。**バッジ⇔淡色の一致を全26行で検証済み**。
  - **応用α表`_elTotalAlphaSectionV2`も同形に追随**（2026-07-15fの追随ルール）。**落とし穴＝主スイープが逆**: 応用は`e`自体が`_elH2EvalByFn`なので`e.medH2`直参照／基本は`_h2ByA[e.a]`ルックアップ。機械的コピペするとundefined列になる。スコア列を残したので応用側の`_h1ByA`も残置。
  - **祝日バグ修正**: α値タブ基本αゾーン(app-06:5791)だけ`_elBaseAlphaDetailV2(_drs,_ai)`とholiSet未渡しで、頻度列と淡色が祝日を営業日として数え★とズレていた。`_alHoliSet`の宣言を`if(_alSel==="base")`の外へ出して両ゾーンに渡す。**全10呼出でholiSet渡し済みを確認**。
  - **⚠️`_elAddAlphaDetailV2`は呼び出し元ゼロの死んだ関数**（2026-07-13fの応用α移行で配線が外れ「当面残置」＝FILEMAP:77）。同型なので列は揃えたが**画面には出ない**。関数先頭に未配線マーカーを明記した。専用の`_elAddAlphaPickDate`/`_elAddAlphaRecoScore`も同様。**ここの文言/列を直しても無意味＝将来繰り返さないこと**。
  - **⚠️`_secH`の副題は「※」で始まらないと描画されない**(app-06:4987・2026-07-03「見出し下の定型説明は非表示」)。よってセクション副題の文言修正はコード上のみで画面に出ない。**「見出しの文言がおかしい」系の指摘を受けたら、まず`_secH`の※ルールを確認すること**。
  - 敵対レビューで棄却した指摘: 「0〜4円行に★が出ないのに✓が出る」→**誤り**。★選定は`full`=`_EL_BASE_ALPHAS_FULL`(0〜20)で行われ(app-06:1759)、`pick.sweep`(5〜20)はH1参考列用に運ばれるだけ＝0〜4円も★になりうる（現に理想5円→推奨4円が★）。sw v177。
- **2026-07-16f＝損切りタブに「📉 逆行(MAE)」セクション新設（ユーザー承認）＋2表食い違いの調査**:
  - **新関数2本**（app-06・`_elStopOvershootSectionV2`の直前）＝`_elMaeStats(entered, aiOf, C)`（素値・{n,stopN,rows,arr,max,mean,med,p90}）／`_elStopMaeSectionV2(entered, aiOf)`（本体・カード4＋分布表＋個別`_SNCollapse`＋insight）。挿入位置＝`simTbl`と`📐上振れ`の間。**simTbl に「平均逆行」「最悪逆行」列も追加**（6列化）。
  - **逆行の定義**＝`_elRideVals(s,α,C).mx − α`（EP足〜手じまい足の最高値−α・**水準線比の円＝損益ではない**）。母数＝`v.stopped===false`（損切りを免れた取引）＝`_elStopOvershootSectionV2`(損切りした記録・`_elHoldMaxHigh.all`基準)と**排他**。
  - **中核定理（実測検証済み）**: ①逆行≥0（`_epResolve`が`h>=alpha`でEPを立てる）②非損切りなら**逆行 < C**（損切り判定`h−α≥C`の対偶・mxの走査範囲0..exitDと判定の深さが同じ土俵）③**C'=最悪逆行+1に詰めても生存者は顔ぶれ・損益とも完全不変**（C=20/生存12件/最悪14→C'=15で12→12件・損益完全同一を実測）④損切り組の損失は**縮むか同額**（実測: −12,000→−12,000＝同額もある。「必ず縮む」は誤り）⑤**単調性**＝Cが広いほど最悪逆行は非減少（実表: C5→4/C8→7/C10→8/C12→11/C15→14/C20→14）＝**バグの検算に使える**。
  - **⚠️色の規約が逆**: このアプリの`_elPnlColor`は赤=利益。逆行は損益ではなく**深いほど悪い＝深い方を赤**。`_elPnlFmt/_elPnlColor`を逆行に通すと利益に見える大事故。最終損益列だけ`_elPnlColor`。単位も混在（逆行=水準線比の円／最終損益=100株換算）＝列見出しで明示。
  - **⚠️`_elRideVals`はcutLine省略で15円に化ける**（app-05:4802）＝スイープでCを渡し忘れると全行15円基準になる。
  - **⚠️「損切り回数」カード(`_isStop`＝期待度キャップ無し)と`M.stopN`(`v.stopped`＝期待度×で先に降りた後の接触は「免れた」側)は基準が違い一致しないことがある**＝noteに明記済み。
  - n<`_EL_BASE_MIN_N`(10)は「詰められる下限」を出さず参考表示（最悪値は1件の外れ値で動くため）。
  - **2表食い違いの調査結論**: 既定状態(根拠=全体/詳細=まとめて/詳細タグ別OFF)なら集計タブ(`_baRecs`=`_selSigRecs`)とα値タブ(`_alReasonRecsFull`=`_reasonFilter(_selSigRecs)`)は**同一配列＝完全一致**（実測で14行diff 0）。**修正前は頻度列が全行ズレていた**（営業日22→18・頻度1.2→1.0）＝f552d16が原因ではなく食い違いを直した側。**今も差が出る条件＝①α値タブの根拠セレクタが「全体」以外（集計タブに同フィルタが無い・告知は見出し末尾の小さな注記のみ）②「詳細:」プルダウンが表ごとに独立state(`gp_ba`/`al_baD`)③集計タブの詳細タグ別モード④SWの旧JSキャッシュ**。sw v178。
- **2026-07-16d＝RN分析ボード`_elRnBoardV2`(app-06:1531)を全面刷新（ユーザー相談→①②③全採用・旧2表置き換え）**: RNまたぎ＝EP下二桁90台(91〜99)→RN加算(rnVal=100−下二桁)でEPをRNちょうどに乗せる運用（ユーザー定義をヘッダーコメントに明記）。**①EP位置スイープ**＝EPをRN−3〜RN+3に置き直して`_elH2EvalByFn(pool, aiOf, α+off)`で再判定＋RN無し(α−rnVal)参考行。現行=RNちょうど行は琥珀ハイライト・★=E成立≥`_EL_BASE_MIN_N`かつΣ黒字で平均最終損益最大（RN無しが★なら「そもそも不要」のサイン・薄いうちは（仮））。**②寄与の内訳**＝記録単位で現実/RN無しの最終損益を`_pnlAt`(engine同一判定=_epResolve epIdx0-2→_elDynResult ok/ng/draw→_elHold2TotParts.main)で並べ、「両方成立の値幅改善」「RN待ちで入れなかった取引の仮想損益（負=待って正解）」「差し引き(寄与)」の3カード＋記録ごとの得/損/同件数（Σの1件支配チェック）。恒等式: 差し引き=Σ現実−ΣRN無し=bothDiff−cfOnlySum+realOnlySum。**③RN距離別の寄与**＝rnVal別にΣ現実/ΣRN無し/寄与差。旧「RN込みvsRN無し2行表」「RN加算値別(現実のみ)表」は①③に吸収＝撤去。呼出側_secH注記も更新。sw v176。

### 2026-07-13f 追加α（基本αへの増分）→ 特段α（独立α値）へ全面移行（一括切替・過去の特段記録のEP/損益が変わる移行含む）
「基本α＋追加α増分」モデルを廃止し、**特段の事情がある局面で使う独立したα値＝特段α**へ作り替え。base-levelα ＝ `specialUsed ? specialAlpha : baseAlphaVal` を正本に集約。採用α(alphaVal)＝ base-levelα ＋ 浮き足(_elUkiAdd) ＋ RN(_elRnAdd)。「+追加」増分は消滅。sw v111→**v112**。
- **①データ土台（app-01/05）**: 新helper `_elSpecialUsed(s)=specialUsed===true` / `_elBaseLevelAlpha(s)`（正本）/ `_DEF_SPECIAL_REASONS` を app-05 α-hub に新設。旧3状態判定 `_elAddAlphaYes/No/Unset`・`_addAlphaUnsetBadge`・`_DEF_ADD_REASONS` は撤去。app-05 EntryRecordForm: `fAddAlpha/fAddAlphaUsed/nAddReasons` → `fSpecialAlpha/fAlphaKind("base"/"special")/fAddReasons(=specialReasons由来)`・`_fBaseLevel=(fAlphaKind==="special")?_fSpecialA:_fBaseAInput`・`_fAlpha=_fBaseLevel+浮き+RN`・doSaveは `specialUsed/specialAlpha/specialReasons` を保存（旧addAlpha*撤去）。新 `_refSpecial`（銘柄全体母数の推奨特段α＝§9で移行値と一致）。
- **移行 `_migSpecialAlpha`（app-01 migrateData・return直前・`typeof _elSpecialAlphaPick==="function"`ガード・冪等）**: 旧 `addAlphaUsed===true` の記録のみ、原本を `_almig` にbackup → `specialAlpha`＝各銘柄の推奨特段α（銘柄全体母数・`_elSpecialAlphaPick`／浮き足〇・RN〇は母数除外／不足時は推奨基本α→旧base+add）→ base-levelα=specialAlpha として alphaVal=specialAlpha+浮き+RN 再計算 → 旧 addAlpha* を delete。`custom.addAlphaReasons`→`custom.specialReasons`。**`_migUkiAlpha` を一回性フラグ化して先行**（順序: uki→special）。EPは非保存で alphaVal から都度導出(_epResolve)。
- **②推奨（app-06/05/04）**: `_elTotalAlphaPick`→`_elSpecialAlphaPick`（推奨特段α本体に昇格）。母数フィルタ `_elAddAlphaYes`→`_elSpecialUsed` を全ファイル語境界置換（浮き足〇/RN〇除外は維持）。`_elBaseAlphaA.add` を増分shape{add,total,improved}→特段shape{alpha,alpha2,status,avgH2,…}へ・全下流を `.alpha` 参照へ。二重/三重実装同期: app-05 `_refSigAlpha`/`_autoBase`・app-04 `autoPick`/`_baseDefault`/`_epnSpecialRecoFrom`(旧_epnAddRecoFrom)/`_epnRecalcBase`。
- **③入力UX（app-05/04）**: 記録フォームα値セクション先頭に**「採用α値」セレクタ（基本α/特段α）**（案A＝特段α選択時は下に根拠欄）。EPナビ `_EpnCalcForm`: `nAddUsed/nAdd/nAddReasons`→`nSpecialUsed/nSpecialAlpha/nSpecialReasons`・特段〇×トグル・base-level=特段α置換。`_EpnAddSection`（早見カードインライン）special化。根拠マスター `custom.addAlphaReasons`→`custom.specialReasons`（app-05/app-04二重・改名は過去記録追従）。
- **④記録帳分析（app-06）**: α値タブ「② 追加α」→「② 特段α」・`_elTotalAlphaSectionV2`（推奨合計α→推奨特段α）に配線。母数トグル addAlphaFil/osDistFil を3状態(〇/×/未選択)→2状態(特段あり/なし)。`_elAlphaBreakdownNode`（app-05）単一α＋特段マーカー。撤去（呼び出し停止・関数は当面残置）: `_elAddAlphaReco/_elAddAlphaPickDate/_elAddAlphaRecoScore/_elAddAlphaDetailV2/_elAddAlphaPeriodTableV2/_elAddAlphaSectionV2/_elBaseAlphaH2Pick/_elAddAlphaH2Pick`。
- **⑤シミュ（app-06 `_elKabuLadderSimV2`）**: 増分上乗せ→基底置換（意味反転）。`_simAddOf`=浮き足のみ・新 `_simBaseLevel(r,cand)`＝特段〇なら specialAlpha で候補基本αを置換。`_manTiersOf`/自動combo/`_autoTiersOfFor` の3系統に適用。`_elKabuRecoBaseFn.addAt`→`specialAt`（絶対値）。recoSig署名に specialAlpha 追加。addOn上乗せピル廃止・addFilラベル 特段用語へ。
- **⑥日別/記録表（app-02/04/06）**: α値セル背景ハイライト `_elAddAlphaYes`→`_elSpecialUsed`（app-02×2/app-04×2/app-06）。実効α文字列「+追」→base-level+RN・EPナビ実効α「特段/基」。
- 検証: node無し→自前http.server別オリジン+SW全消しで実マウント console 0。**移行チェックサム**（`migrateData`合成データ）＝specialUsed/specialAlpha変換・`_almig`backup・冪等・alphaVal===specialAlpha+浮き+RN・通常記録不変 全pass。記録帳/α値タブ(推奨特段α20円・母数内訳)/シミュ(特段なし・特段あり・全記録)/EntryRecordForm(採用α選択→特段αで特段α値+根拠+推奨特段α)/_EpnCalcForm(特段α・追加α消滅) 隔離マウント全pass。
- **既知の残作業（follow-up）**: 撤去対象の死関数（_elAddAlphaReco 等 約8本）は呼び出しを全停止したが定義は残置（削除は別パスで）。シミュ手動ラダーの取引ごと「追加α」行UIは無効化済み(結果列非表示)だが行設定UIは残置。

### 2026-07-13g 特段α移行の敵対的レビュー後の修正（3件・sw v112→v113）
独立レビュー（12エージェント・移行/母数/二重三重/base-level/シミュ）で確定した実害3件を修正。二重/三重実装（推奨特段αの _refSpecial/_epnSpecialRecoFrom/_migSpecialAlpha/_elBaseAlphaA.add/_elTotalAlphaSectionV2）は一致で問題なし。
- **[medium] 移行フォールバック（app-01 `_migSpecialAlpha`）**: 最深フォールバック（推奨特段α/推奨基本αとも算出不能な薄い銘柄）を `_oldBase+_oldAdd`（baseAlphaVal欠損=0扱いで旧採用αを取りこぼす）→ `_oldTot(=旧alphaVal)−浮き足−RN`（＝旧base-levelαを厳密復元）へ。baseAlphaValがnull（採用αに畳込み済み）の特段記録でもEP/損益を厳密維持。合成データで検算: base欠損+浮き足込みの記録で旧採用α15を厳密保持。
- **[low] `_elBaseAlphaPeriodTableV2` basePool（app-06）**: 想定損益(1日/1件)列の母数 `!_elSpecialUsed` のみ→`!_elSpecialUsed && !_elUkiYes && !_elRnYes` の三重除外へ（推奨基本α選定 `_elBaseAlphaPick` と母数一致・2026-07-12に `_elBaseAlphaDetailV2` で入れた修正の取りこぼし分）。
- **[medium] シミュ手動ラダーの取引ごと「追加α」入力UI（app-06 `_elKabuLadderSimV2`）**: 特段α化で `_manTiersOf` が addMethod を参照しなくなった（機能停止）のに入力UI＋説明文が残り誤誘導 → 取引ごと追加α行（_addSel/_addInputs）を削除・見出し/注記を「基本αのみ・特段〇は特段α値を基底に採用」へ更新。
- 残（follow-up・dead code）: `_elAddAlphaSectionV2/_elAddAlphaPeriodTableV2` 等の死関数内の increment 残骸・sim の未使用 addOn state は呼び出し無しのため別パスで物理削除。
- 検証: 自前http.server別オリジンで console 0・移行フォールバック検算（旧採用α厳密保持）・_elKabuLadderSimV2 隔離マウント（追加α行消滅・console 0）pass。

### 2026-07-13e EPナビ計算フォーム調整（浮き足を全シグナル表示・③底抜けを畳みの外・早見EP右に底抜け・特段α詳細表ポップアップ）
- **浮き足加算を全シグナルで常時表示（app-04 `_EpnCalcForm`）**: `showUki=_ukiSigNames.indexOf(nTag)>=0`（底抜け系シグナルのみ）→`showUki=true`に。記録フォーム(app-05 `_showUki=true`)と同じ＝全シグナルで浮き足欄＋推奨/次点/手入力%が出る。`_ukiSigNames/_elUkiSignalNames`のEPナビ用途は撤去（関数自体は分析母数で存続）。
- **③底抜けを「詳細を入力」畳みの外へ（app-04 `_EpnCalcForm`）**: ③底抜けチップを`detOpen`畳みブロックから出し、②シグナルの直下に常時表示（`nTag`選択時）。畳みは③起点/④その他/⑤ライン併存だけに＝トグル文言「③〜⑤」→「③起点〜⑤」・`_detSummary`から`底:`除外・空ヒント文言も更新。
- **早見カードのEP価格の右に底抜け（app-04 `_renderCard`）**: `EP ○○円`のdivをflex化し、右に`e.b`（③底抜けの選択値）をEP価格と同サイズ(16px)・プレーン(#475569)で表示（「EP 4232円　前日安値」＝ユーザー指定「VWAPみたいに表示するだけ」）。
- **「特段α 詳細データ表」ポップアップ（app-04 `_EpnCalcForm`・基本αの下）**: 基本α行の下にボタン→state`showSpTable`のオーバーレイ(position:fixed/zIndex10000)で記録帳と同じ`_elTotalAlphaSectionV2`（＝推奨合計α＝特段αの実体・母数=追加α〇[浮き/RN除外]）を表示。母数=`_epnCascade(data,stock,null,null,date).all`＋`_buildHolidayDateSet`。**追加α→特段αの本移行後は自動で正式な特段α表に切替わる**。「本日の採用α値」の「表を参照」と同方式。
- 検証: node無し→自前http.server(:8849別オリジン)で全8ファイル実マウントconsole0・`_EpnCalcForm`隔離レンダー（浮き足/特段αボタン/トグル改称/③底抜けが畳みの外[②シグナル<③底抜け<トグル]）・特段αモーダル開閉（空データで空メッセージ非throw）・EpNaviPanelをEPカード入りでマウント「EP 4232円→前日安値」の順で表示 全pass。sw.js APP_CACHE v110→**v111**。

### 2026-07-13d EPナビ「本日の採用α値」欄＋「表を参照」ポップアップ（記録帳と同じ推奨α値詳細表から選択）＋頻度ゲート理想 4→5
- **「本日の採用α値」欄（app-04・新規`_EpnDayAlphaField`）**: EPナビ各銘柄列の見出し直下に常設。既定＝推奨基本α（銘柄全体＝`_epnCascade(data,stock,null,null,date).stk`＝計算フォームautoPickのstk段と同一・この日より前の記録が母数）。数値入力＋`_stepBtn`▲▼で±1（長押し連続・即保存）。空欄＝推奨に追従（stored=null）／数値を入れると`charts[銘柄_日付].epNaviDayAlpha`へ即保存。並び＝入力欄＋▲▼ → 「表を参照」ボタン → 現状の推奨α値（ユーザー指定）。
- **保存ヘルパー（app-04）**: `_epnDayAlphaGet(data,stock,date)`／`_epnDayAlphaSet(save,stock,date,val)`＝EP保存(epNavi)と同じチャートオブジェクトの別フィールド`epNaviDayAlpha`（数値・null=未設定）。日付ごと・銘柄ごと＝「本日の」は日付キーで自動リセット。migration不要（既存に無ければnull＝推奨追従）。
- **計算フォームへ反映（app-04 `_EpnCalcForm`）**: `dayAlpha` propを受け、`_baseDefault = dayAlpha!=null ? dayAlpha : autoPick.a`。基本αのbaseV/placeholder/▲▼ステッパー/実効α注記/ラベル「空欄＝(本日の採用α値|推奨値)を自動採用」が_baseDefault起点に。**手入力nBaseは常に最優先／dayAlpha未設定は従来どおりautoPick（シグナル別に絞れる）＝純追加で既存不変**。`_cellsForm`で`dayAlpha:_epnDayAlphaGet(data,st,date)`を配線。※早見カードのインライン編集`_epnRecalcBase`はautoPick起点のまま（本欄は計算フォーム初期値のみ・既知の割り切り）。
- **「表を参照」ポップアップ（app-04 EpNaviPanel）**: state`tableStock`（null=閉）。オーバーレイ（position:fixed/inset0/zIndex10000・背景タップ＝閉）に記録帳と**全く同じ**推奨α値詳細表`_elBaseAlphaDetailV2(_c.all,_c.aiOf,_hs,onPick,curEff)`を表示。母数＝`_epnCascade(...).all`（この銘柄v2・この日より前＝フォーム推奨と同一）。行タップでその基本α値を本日の採用α値へ取り込み閉じる。現採用値は青ハイライト。
- **`_elBaseAlphaDetailV2`に選択機能を追加（app-06）**: 引数を`(recs,aiOf,holiSet,onPick,curSel)`に拡張（**後方互換＝既存3引数呼び出しは非選択で不変**）。onPick時のみ各行を`createElement.apply`でクリック可能化＋末尾に「選択/採用中」列・ヘッダーに「選択」を`.concat(onPick?["選択"]:[])`。curSel一致行を青#EFF6FF背景。
- **頻度ゲート理想 4→5（app-06 `_EL_FREQ_MAX`）**: ユーザー方針変更「頻度の理想は5以下」。`_EL_FREQ_MAX=4→5`（≤5営業日/回）。全推奨★（_elBaseAlphaPick/_elTotalAlphaPick/_elAddAlphaPickDate）＋UI文言は`_EL_FREQ_MAX`補間で自動追従（コメントのみ手修正）。
- 検証: node無し→自前http.server(:8848 別オリジン)で全8ファイル実マウント＝console 0・`_EpnDayAlphaField`隔離レンダー（入力/▲▼/表を参照→onOpenTable発火/推奨データ無し表示）・`_elBaseAlphaDetailV2`新シグネチャ空データ非throw・`_elBaseAlphaDetailV2.length===5`・`_EL_FREQ_MAX===5`全pass。sw.js APP_CACHE v109→**v110**。

### 2026-07-13c 推奨合計α（追加α〇局面）新セクション＋★色分け（赤/青）＋頻度ゲート（≤4営業日/回）＋頻度数字表記
- **推奨合計α（新セクション・app-06）**: ユーザー要望「追加α〇記録向けの推奨基本α分析」→AskUserQuestionで「基本/追加を分けず合計α1本・0〜20円・表示のみ・追加αサブタブに新設」に確定。新規=`_EL_TOTAL_ALPHAS`(0〜20)・`_elTotalAlphaPick(pool,aiOf)`（母数=追加α〇[浮き足〇/RN〇除外]・各合計α0〜20を前提損切り値で一律評価・_elH2EvalByFn手じまい基準・★選定は_elBaseAlphaPickと厳密同一条件式＋平均最終損益最大）・`_elTotalAlphaSectionV2(recs,aiOf,holiSet)`（結論バー＋母数内訳＋合計α別総当たり表）。配線=追加αゾーン先頭に`_secH/_detBody("al_totA", _alReasonRecsFull)`。**表示のみ＝フォーム/EPナビ/シミュ/推奨値の自動入力には非配線**（純加算・0削除・敵対的レビュー2観点[正しさ/副作用なし]でPASS＝既存推奨は1円も不変）。母数は下の追加α詳細と件数一致。
- **★色分け（赤/青・全推奨α詳細表）**: ユーザー指定「濃い字の中での推奨=赤★・薄い字でも推奨があれば青★」。新helper`_elStarNode(status)`＝status ok→赤#C0392B（条件充足＝濃い字の推奨）／na→青#0369A1（条件緩和の参考推奨）。適用=_elBaseAlphaDetailV2/_elBaseAlphaSummary/_elAddAlphaDetailV2(日付別主表)/_elTotalAlphaSectionV2。red★は常にpass行(濃)に載る（ok=strict通過）・blue★は緩和pick(na)に載る。
- **頻度ゲート（≤4営業日/回・★選定に組込・app-06）**: ユーザー指定「理想は4営業日以内に1回」。`_EL_FREQ_MAX=4`。_elBaseAlphaPick/_elTotalAlphaPick/_elAddAlphaPickDate の選定に頻度条件を追加＝活動営業日span(`_elBizSpanDays(pool)`・holiSet無し平日ベース)÷そのαの到達実日数(`_elEnteredDays`)≤4。**フォールバック順=損切り20%＋頻度≤4(ok) → 損切り30%＋頻度≤4(na) → 頻度ゲート解除(na)**＝頻度の理想を最後まで温存。**不変条件（検証済）＝第3段`_selFrom(0.3,false)`は旧na段`_selFrom(0.3)`とバイト同一→頻度ゲートで「none」への退行は起きない**（推奨が消えることはなく、頻度不足なら青★の参考に降格するだけ）。これは_elBaseAlphaPick経由で全画面（日別ページ/取引・銘柄別テーブル/フォーム/EPナビ/シミュ）の推奨に波及＝疎な（めったに入れない）高αは青★に落ち、頻度の高いαが赤★で選ばれやすくなる。
- **頻度セル数字のみ表記（`_elFreqCell`）**: ユーザー指定「『3.8』とか数字のみ」。「X営業日に1回」→数字のみ（10未満は小数1桁・以上は整数・ツールチップに意味を残す）。全詳細表の頻度列に波及。
- 条件文言/凡例更新: 各詳細表のconcl na/banner/insight/主表ラベルに「頻度≤4営業日/回」と「★赤=条件充足／★青=緩和参考」を追記。
- 検証: esprima＋実マウント（console 0）＋単体＝★色(ok赤rgb(192,57,43)/na青rgb(3,105,161))・頻度セル"3.8"・**頻度ゲート切り分け（同じ勝ちトレードで密[毎営業日到達]=ok/赤★・疎[4日集中でfreq5.5]=na/青★）**・合計αpick(母数22=〇24−浮き足2・0〜20レンジ)・3詳細表レンダー(頻度条件文言/★/凡例)全PASS。敵対的レビュー(正しさ/副作用)PASS。sw.js APP_CACHE v108→**v109**。

### 2026-07-13b 推奨追加αを「日付別カウンターファクタル（各記録日の推奨基本α＋加算X・手仕舞い基準）」へ全面刷新＋②追加αタブに根拠セレクタ・詳細データ表
- ユーザー要望「それぞれの記録での推奨基本α値（新★基準で再計算されたもの）に何円を追加していれば手仕舞いでこうだった、という分析」＋「基本αと同じような分析・全体と根拠別・詳細データ表」。AskUserQuestionで確定＝★基準は基本αと完全統一／範囲0〜10円（0円=足さない基準行）／固定スイープは参考で残す／根拠別UI=案Aセレクタ／旧④⑤根拠別は撤去／日付別表（旧H1版）は主表に昇格。
- **新コア（app-06・_elAddAlphaRecoScoreの直後）**: `_EL_ADD_SWEEP_MAX=10`・**`_elAddAlphaPickDate(pool, aiOf, recoFn, baseAlpha)`**＝X=0〜10を「実効α=recoFn(記録日)+X」で_elH2EvalByFn（手仕舞い）＋_elAlphaEvalByFn（H1参考）並走→基本αと同一条件式（到達≥50%・損切り(手じまい)≤20%・E成立≥20→10緩和・黒字→Σ最終損益最大・同点E成立多→小X・緩和30%=na）。★X=0→improved:false＋**zeroBest:true**（「足さない方が良い」）。返り値旧互換＋{zeroBest,status,minN,nBase,decided,takeRate,h2Sum,avgH2,h2Sum2,sweepDate}。**`_elRecoFnCached(recs,aiOf)`**＝recoFn（日付時点推奨基本α）のモジュールLRUキャッシュ（内容署名・上限24）。**`_elAddAlphaReco(recs,aiOf,baseAlpha,fullRecs)`＝新正本のラッパー**（fullRecs=recoFn母数・全呼び出し元が新方式に）。旧・段階選抜は**`_elAddAlphaRecoScore`**に改名保存（「旧基準 +X円」チップ用・_elOldPickChipにpfx引数追加）。
- **`_elKabuRecoBaseFn`再構築（再帰爆発の防止・必須）**: 窓ごとの基本αを`_elBaseAlphaA`→**`_elBaseAlphaPick`直**（追加α計算を含まない）に変更し、`addAt`は遅延評価＝窓の〇プールへ`_elAddAlphaPickDate(pool, aiOf, fn自身, base)`（fnは基本α部分のみ参照＝再帰しない）。**_elBaseAlphaA/_elAddAlphaReco経由で_elKabuRecoBaseFnを呼ぶ経路を作らないこと**（wrapperは_elRecoFnCached→_elKabuRecoBaseFnで終端）。`_elBaseAlphaA`は第4引数としてrecsをwrapperへ渡す。
- **`_elAddAlphaDetailV2(recs, aiOf, holiSet, fullRecs)`刷新**: 結論バー（新基準統計・＋0円（足さない）表現・na=30%緩和参考・旧基準チップ）＋母数内訳1行（〇N→浮き足/RN除外→M件・うち推奨基本α算出可nBase件）＋**主表=日付別（sweepDate流用・列=追加α/到達率/頻度/E成立/損切り率(最終)/H1勝率/平均H1損益/利確率(最終)/Σ最終損益・★/淡色=条件式）**＋参考表=旧固定スイープ（★なし・H1基準と明記）＋読み取り（+0円との差=上乗せ効果）。呼び出し=集計タブ(_baRecs渡し)＋②追加αタブ新設。
- **②追加αタブ（EntryLogView）**: 根拠セレクタバーを全サブタブに適用（`if(_alSel==="base"||"tools")`→無条件）。`_alAdd`=根拠フィルタ後プール＋recoFn母数=_selSigRecs全体で`_elAddAlphaReco`。ゾーンヘッド=zeroBest/na/旧基準チップ（`_elAddAlphaH2Pick`バッジ廃止・関数は残置）。新セクション「🔬 推奨追加α 詳細データ（日付別・手仕舞い基準）」＋期間別/📐分析を_alReasonRecs*に配線。`_alHoliSet`=_buildHolidayDateSetを追加。
- **`_elAddAlphaSectionV2`**: ②効果検証・③幅別実績を**手じまい基準化**（_h2At=_elHold2TotParts.main・_stopAtにH2損切り追加・文言更新）・**④根拠別成績/⑤根拠別明細を撤去**（_numReason等も除去）。**`_elAddAlphaPeriodTableV2`**: 列を「損切り率(最終)/利確率(最終)/到達率/E成立/Σ最終損益」に（統計=新pick同梱値・固定α再評価廃止・＋0円（足さない）/参考バッジ）。
- **KPIカード_kpiAdd（集計）**: zeroBest「+0円（足さない）」/na参考/旧基準チップ。**DayView🎯推奨α値/銘柄別期間ブロックの説明文2箇所**＝旧スコア式の記述を新基準（基本α=条件式Σ最終・追加α=日付別）に全面書き換え・見出し統計を「損切(最終)/利確/E成立」に。**app-04 `_epnAddRecoFrom`**＝第4引数baseLevelRecs（EPナビも日付別方式に）。フォームは_elBaseAlphaA経由で自動追随。
- **同日追記1＝★選定をΣ最終損益→「平均最終損益（1件あたり）」最大に変更（ユーザー指示「最終損益は合計額でなく平均額」）**: `_elBaseAlphaPick`/`_elAddAlphaPickDate`のbyBestをavgH2比較に（黒字条件h2Sum>0は同値なので不変）。表示＝詳細表/期間まとめ/トレンド/追加α主表/期間別表の損益列を「最終損益(平均/Σ)」2段セル（平均=太字・Σ=小書き）・結論バー/KPI/insightは平均主表示＋Σ併記・「〜最大」系文言をreplace_allで平均表現に統一。
- **同日追記2＝前提損切り値（ユーザー指示・既定15円）**: 「損切り値が◯円である前提として推奨α値はこうなった」＝推奨系スイープのcutを各記録の実損切り値→**固定の前提値**に。新設（app-06 consts直後）＝`_EL_ANA_CUT_DEF=15`／`_elAnaCutCur`（モジュール共有・**同期は_elAlphaInfo(app-05)内**＝全画面のaiOf構築時にdata.custom.anaCutPremiseから更新）／`_elAnaCut(data)`／`_elAnaAiOf(aiOf)`（cutLineだけ前提値に差し替えるラッパー）／`_ElAnaCutCtl`（↑↓ステッパー・custom.anaCutPremise保存＝全端末同期・α値タブのピル直下＋集計タブ銘柄別パネル_addFilBar直下に設置）。適用＝`_elBaseAlphaPick/Score`・`_elAddAlphaPickDate/RecoScore`の内部でaiOfをwrap＋BaseDetailV2の表示スイープ(_lowSweep/_h2ByA/母数集計)＋AddDetailV2参考表。**非適用＝実績損益・損切りタブ・_elCutPick・意思決定表/感応度・効果検証**。キャッシュは前提値をキーに含める（`_elRecoFnCached`のsig＋シミュrecoSigに"c15!"前置）＝前提変更で全推奨が即再計算。表ラベル/noteに「前提損切り値X円で評価」明記。
- **同日追記3＝シミュ除外チェックの件数バッジ**: ユーザー報告「除外が効いてない」→単体＋実クリック検証で**機能自体は正常**（8件→☑ライン併存で5件・マスター表/通算とも連動）。見えづらさ対策として除外ON時に「N件を除外中（対象M件）」琥珀バッジ／該当0件なら「除外0件＝チェック中のフラグ（〇）が付いた記録がこの母数にありません」を表示（`_poolBeforeEx`/`_exCount`）＝フラグ未設定・母数トグルとの絡みをその場で判別可能に。
- 検証: esprima＋new Function（app-04/05/06）＋実マウント（console 0）＋単体＝合成35記録（基本25＋〇10）でrecoFn=10円/★=+3円/旧基準=+1円（チップ発火）/addAt=3/0円ケースzeroBest=true/wrapper一致＋**平均vsΣ対立ケース（X1=Σ12,200円・平均249円49件 vs X2=Σ7,500円・平均300円25件→★=+2円＝平均選定を実証）**＋前提損切り値（既定15・2円に絞るとX0損切り率51%＝スイープに効く・ステッパー↑で16保存）＋レンダー（詳細表・📐・期間別・ステッパー・除外バッジ）全PASS。sw.js APP_CACHE v107→**v108**。
- ⚠️注意: recoFn構築は日付×窓×32評価で重い＝_elRecoFnCachedの署名キャッシュ前提。もたつき報告があれば_epLegsのWeakMapメモ化が次の手。

### 2026-07-13 記録帳6点改修（①損切りタブ対象記録＋保有ならルール化／②★選定を条件式＋Σ最終損益へ刷新／③OS分布の実現+生同時表示／④決済サマリー行／⑤母数内訳の透明化／⑥シミュ除外チェック）＋横スクロールヒント全廃
- **_HScrollBox（app-06）**: 「👆タップで横スクロール」ピル・タップロック・右端フェードを全廃＝常に素の`overflowX:auto`（ユーザー指示・plainプロップは互換で残すが挙動同一）。先行して単独push（10ac3d7・sw v106）。
- **①損切りタブ（app-06 `_elStopTabSectionV2`）**: サマリー直下に「📋 対象記録（E成立N件）」の`_SNCollapse`＋`_elOsTradeMini`一覧を追加。「保有なら」を新helper **`_elRuleHoldPnl`（app-05・_epHoldLadder直後）**＝「損切りせず、確定値が前の足より悪化（上昇）したらその足の確定値で手仕舞い・悪化しなければ最後まで」の実運用ルールに変更（旧=無条件最終足finalPnl）。適用箇所=上振れ検証の保有なら/サマリーsavedArr/⑤理想損切りの「広げて保有なら」・note文言も更新。
- **②推奨基本α★選定の全面刷新（app-06）**: 旧スコア方式は**`_elBaseAlphaPickScore`**に改名保存（乖離確認用）。新**`_elBaseAlphaPick`**＝母数従来（追加α〇/浮き足〇/RN〇除外）で各α5〜20円を最終損益基準`_elH2EvalByFn`で評価し「到達率≥50%(_EL_BASE_MIN_ERATE)・損切り率(手じまい)≤20%(**_EL_BASE_MAX_STOPRATE**)・E成立≥20件(**_EL_BASE_N_PREF**・無ければ10件=_EL_BASE_MIN_Nに自動緩和)・Σ最終損益>0」の中で**Σ最終損益最大**（同点E成立多→低α・次点=より大きいαで同条件Σ最大）。該当なしは損切り率≤30%(**_EL_BASE_MAX_STOPRATE_2**)へ緩和=status na参考→件数最大参考。返り値shape旧互換＋新fields（decided/takeRate/h2Sum/avgH2/h2sweep/h2Sum2・stopRateは手じまい基準に変更）。**`_elOldPickChip`**新設＝新旧が異なる時だけ「旧基準 X円」グレーチップ（結論バー/KPIカード/α値タブゾーンヘッド＝旧`_elH2AgreeNode`+`_elBaseAlphaH2Pick`バッジを置換・_elBaseAlphaH2Pickは未使用で残置）。表示更新=詳細データ表（E成立/損切り率(最終)列・★条件で淡色判定・結論バーΣ最終損益系）・期間まとめ（カード/表を最終基準列に）・週別/月別トレンド表（利確率/Σ最終損益/E成立列）。フォーム自動入力・EPナビ・シミュrecoOf・日別ページは_elBaseAlphaPick経由で自動的に新基準。
- **③OS値分布の同時表示（app-06）**: `_elOsHistV2`に**rawValsプロップ**追加＝案A重ね棒（濃淡逆・ユーザー指定）：背面=生の最高OS（色棒・全幅）／前面=実現OS（白地+濃枠#9A3412・幅64%）・数字は上=実現(橙太字)/下=生(灰)・共通スケール・×見送り点線は実現バー内・25円〜展開は両系列の和集合・凡例行追加。rawVals無し呼び出し（未達タブ等）は従来単系列。**OS基準トグルは廃止**＝EntryLogViewの`osValMode` state撤去（`_osValFn`=実現固定・互換変数残置）・`_elOsSectionV2`（集計タブ）と`_kpiOs`（銘柄別パネル）のトグルUI撤去＋統計行に「（生X円）」併記＋α目安は生固定のまま「(生基準)」常時表示。帯別成績表・棒クリックの取引一覧は実現基準。
- **④決済サマリー行（app-05）**: **`_elRideSummaryNode(s,alpha,cutLine)`**新設＝`_elDetailFlowStack`最下段（H部の下・点線区切り）に「最高↑18 → 決済↓3（H2）」（損切り記録は「最高↑26 → 損切（H1）」）。最高=EP足〜手仕舞い足の高値max（どこまで逆行したか）・決済=最終損益(_elHold2TotParts.main)と同じ手仕舞い足の確定値（損切り足/期待度○のみ次足へのカスケード・H2まで）。文言はユーザー指定で「保有/手仕舞い」不使用（最高/決済）。全エントリー記録表（取引/銘柄別/記録帳/シミュ展開）に波及。
- **⑤母数内訳の透明化（app-06 `_elBaseAlphaDetailV2`）**: α別総当たり表の上に「母数の内訳: 算入N件 → 追加α〇a・浮き足〇u・RN〇r除外 → 素の記録M件」の1行（36件→有効15件の疑問への回答＝仕様通りだが見えなかった）。銘柄別パネルOS分布の母数注記も修正（「×+未選択＝▲と同じ母数」→「▲はさらに浮き足〇/RN〇を除いたもの」）。
- **⑥シミュ除外チェック（app-06 `_elKabuLadderSimV2`）**: 追加α母数ピルの下に「除外: ☐浮き足加算〇 ☐ライン併存〇 ☐RN〇」トグルボタン（state exFlags・既定オフ=従来値不変・poolをフィルタ・floatModeでは浮き足除外非表示・切替でautoExp/mtExpリセット）。損切り値欄に「※損切りライン＝各取引のEP＋この損切り値（円）」注記追加（⑦の確認結果＝現行解釈はユーザーの具体例と一致・コード変更なし）。
- 検証: new Function構文OK（app-05/06）＋実マウント（クリーンSWで起動・console error 0）＋単体（_elRuleHoldPnl=500 vs finalPnl=900／決済サマリー「最高↑12→決済↑5（H1）」「最高↑22→損切（H1）」／新★=合成25件でΣ最大のα10円・旧スコア=5円・minN20・h2Sum20000／ヒスト二層=白枠凡例+25〜帯・単系列後方互換／損切りタブ対象記録/シミュ除外行/詳細表内訳・Σ列・★・旧チップ表示）。sw.js APP_CACHE v106→**v107**。
- 備考: 検証中の「useState is not defined」クラッシュログはpush済みコードでも再現するプレビュータブ固有のアーティファクト（新規タブでは非再現・実機影響なし）と切り分け済み。

### 2026-07-10b ⚡EPナビ 追加α値欄に▲▼ステッパー（早見カード＋計算フォーム・ユーザー要望）
- app-04.js: 早見カード`_EpnAddSection`＝▲▼クリックで即`_epnPut`保存（onValue・○×やチップと同じ即時反映＝onBlur待ちだと押しただけでは保存されないため）。長押しリピート対策で表示値(addStr)/確定値(e.add)は`_addStrRef`/`_addCurRef`参照・blur前の入力途中値からもステップ・0〜50クランプ。計算フォーム`_EpnCalcForm`の追加α欄＝水準線/基本αと同形の`_stepBtn`（空欄は推奨追加α起点＝基本αのautoPick起点と同流儀・0〜50）。RN・浮き値は対象外（ユーザー指定＝追加αのみ）。
- sw.js: APP_CACHE v95→v96。

### 2026-07-10 ⚡EPナビ 計算フォームの③〜⑤をデフォルト畳みに（案A・ユーザー選択）
- app-04.js: `_EpnCalcForm`に「▷ 詳細を入力（③〜⑤）」トグル（detOpen state・保存対象外）＝③底抜け/③起点/④その他/⑤ライン併存を琥珀枠に格納。畳み中は選択値を要約表示（`_detSummary`）・✎編集読込（loadForEdit）は詳細値があれば自動展開・リセット/保存で畳みに戻る。推奨基本αの段階フォールバック（詳細別→シグナル別→銘柄全体）により最短入力（②シグナル＋水準線）で保存可。
- sw.js: APP_CACHE v94→v95。

### 2026-07-08j ニュース記事画像の鍵マーク（★保護）が横長画像で消える不具合を修正（ユーザー報告）
- 症状: ニュースタブの「主要ニュース」記事画像で、一部の画像だけ鍵マーク（★保護トグル）が出ない。
- 原因: ニュースタブ(app-03 NewsTab)/ニュース履歴(app-07 NewsHistoryView)の記事カードは `overflow:hidden` + `width:cardW`(220)。`ImgGrid`(app-02)は画像を `height:IMG_H`(180)固定・`width:auto` で表示するため、**横長画像は幅がカード幅を超え**、画像右上に `-7` ではみ出し配置した鍵/削除ボタンがカードの角丸クリップで切れて見えなくなっていた（縦長画像は幅が収まるので鍵が見える＝「ものによっては出ない」の正体）。実機で再現確認（横長500×360→表示249×180・鍵ボタンがカード右端+10px＝clipped）。
- 修正: `ImgGrid` に `boxed` prop を追加。boxed時は画像を `maxWidth:100%`/`height:auto`/`maxHeight:IMG_H` でコンテナ幅に収め（横長も全体表示・アスペクト維持）、鍵/削除ボタンを画像の内側(`top:2 right:2`)に配置。`NewsTab`(app-03:4539)と `NewsHistoryView`(app-07:1907)で `boxed:true`。**他のImgGrid使用箇所（メモ添付 app-02:2140 等）は既定(boxed無し=従来の-7はみ出し)で見た目・挙動とも不変**。本文リッチテキスト内画像は元々自動削除対象外のため対象外。
- sw.js: APP_CACHE v79→v80。
- **追補(v81)**: v80で boxed時にボタン(★/削除)を画像右上内側(top:2 right:2)へ置いたら、記事カードの移動(⇄)/削除(×)ボタン(右上 top:4)と密集して**被った**(ユーザー報告)。boxed時のボタンコンテナを**画像右下(bottom:4 right:4)**へ移動（`top:boxed?"auto":-7` / `bottom:boxed?4:"auto"` / `right:boxed?4:-7`）＝記事カード上部ボタンと分離。非boxed(メモ等)は従来の-7はみ出しで不変。実機で★がヘッダーと非重複・非クリップ(画像218×158に収まる)を確認。sw v80→v81。
- **追補(v82)**: ×ボタンが2つ（画像個別削除×＋記事削除×）で紛らわしいとのユーザー指摘→boxed時はImgGridの画像個別削除×を非表示(`(!boxed && onRemove)`)＝鍵★だけに。画像1枚削除は記事ごと削除(delNews)で代替。非boxed(メモ添付等)は従来の鍵＋×で不変。実機でboxed=ボタン1個(鍵のみ)/非boxed=2個(鍵+×)を確認。sw v81→v82。

### 2026-07-08i 推奨の件数フロア _EL_BASE_MIN_N を 3→10 に引き上げ（ユーザー要望・全推奨一律）
- **app-06.js**: `_EL_BASE_MIN_N` 3→10。推奨基本α（件数フロア=`max(10, maxScN×_EL_BASE_MIN_FRAC(0.5))`）・推奨追加α（各加算 `scN≥10`）・推奨損切り（各損切り値 `n≥10`）の絶対下限＝EPナビ/記録フォーム/記録帳分析すべてに共通で効く（使用箇所: 1405 floorN / 1443 追加α black / 1500 損切り cand / 1575・1623・1696 minN表示 / 5266 lowN判定）。10件未満は status="ok" にならず（仮）/参考表示。件数窓（直近50→100→全期間 _EL_PERIOD_COUNTS[1],[2]）は不変。
- 影響: 母数の少ない推奨追加α（追加α〇の記録だけが母数）は「データ無し」表示が増える（ユーザー了承＝AskUserQuestionで「全部一律10件」を選択）。推奨ロジック・保存データ・α計算は無改修。
- sw.js: APP_CACHE v78→v79。

### 2026-07-08h「RNまたぎ加算」を第5のα要素として新設（記録フォーム＋EPナビ計算フォーム＋早見カード・ユーザー要望）
- RN＝ラウンドナンバー（キリ番株価）をまたぐ動きへの加算。〇×（既定×）→〇で加算値（既定5・手動可・▲▼ステッパー/長押し連続）を**そのまま**合計α/実効αに加算（浮き足の÷2のような計算なし）。全シグナルで表示。基本α＋浮き足加算＋追加α＋ライン併存に続く第5要素。alphaVal/effA畳み込みで下流（採用α・EP・分析・シミュ）は無改修で反映。
- **app-05（EntryRecordForm）**: 追加α（根拠含む）行の下・合計α値バーの上に「RNまたぎ加算」欄（青系#EFF6FF）。state `fRnUsed`（既定 initSig.rnUsed===true?"○":"×"）/`fRnVal`（initSig.rnVal）。`_fRnAdd`を`_fAlpha=_fBaseA+_fUkiAdd+_fAddA+_fRnAdd`に合流。saveに`rnUsed`/`rnVal`。合計α値バー内訳に「＋RN」（_fRnAdd>0時）。**欄のすぐ横に「暫定EP」＝水準線値+合計α（既存の予定EP欄と同値・RN含む）を小さく表示＝EPを見てRN要否を判断（ユーザー要望）**。〇でfRnVal空なら5補完。範囲0〜50。
- **app-04（_EpnCalcForm）**: 浮き足加算の下・予定EPの直前に「RNまたぎ加算」欄（_lrow・_oxBtns・〇でnRnVal空なら5補完）。state `nRnUsed`/`nRnVal`。`rnAddV`を`effA=baseV+ukiAddV+addV+rnAddV`に合流。_resetForm/doSave(`rn:rnAddV`,`rnUsed`)/loadForEdit(rnUsed明示 or rn>0で推定)。実効α表示に「＋RN」。
- **app-04（早見カード）**: 新コンポーネント`_EpnRnSection`（追加αの_EpnAddSectionを簡略化＝根拠なし・値はローカルstate/onBlur確定・青系）を追加αインラインの下に配置。`onSetRnUsed`（〇＝rn5または既存値でEP再計算/×＝rn0）/`onSetRn`。カードのalphaSum/bk内訳に`e.rn`（＋RN）。**EP計算箇所を全て`+rn`化＝_epnRecalcBase・onSetAdd・onSetAddUsedにも`rn=Number(e.rn)||0`を合算（rnを保持しつつ他要素編集してもEPが崩れない）**。
- **migrateData**: 変更なし。既存signal/itemにrn無し→`Number(e.rn)||0=0`で加算0＝既存alphaVal/EP不変（新規保存分のみrnが入る）。
- sw.js: APP_CACHE v77→v78。
- 配置はユーザー選択（EPナビは浮き足の下＝加算系の最後／早見カードはインライン編集あり／記録フォームは追加αの下＋暫定EP併記）。

### 2026-07-08g「ライン併存ルール」を独自の〇×欄として新設＋既存記録を移行（ユーザー要望）
- 旧来は「併存ライン/ライン併存」チップ（シグナル詳細等）で暗黙に基本α=1にしていたが、チップ表記「ライン併存」とコード定数「併存ライン」が食い違い実質未機能だった。今回それを明示欄化し正す。
- **app-05（EntryRecordForm）**: ③その他（「特徴」の語を削除）の下に「④ ライン併存ルール」を〇×（既定×）で新設。state `fLineCoexist`（既定 initSig.lineCoexist===true）＋effectで〇→setFBaseAlpha("1")/×→base=="1"なら""へ戻し_baTouchedRef=false（推奨復帰）。旧`_KYOZON`/`_isKyozon`チップ検知は撤去。saveに`lineCoexist:fLineCoexist`。`_EL_SIG_SECS`のfラベルを「③ その他特徴」→「③ その他」（記録フォーム/app-06分析の見出し共通）。
- **app-04（_EpnCalcForm）**: ④その他（「特徴」削除・複数可）の下に「⑤ ライン併存ルール」〇×（常時表示・_oxBtns）。state `nLineCoexist`＋同effect（〇→setNBase("1")）。_resetForm/loadForEdit(e.lineCoexist===true)/doSave(lineCoexist:nLineCoexist)。
- **app-04（早見カード）**: インライン編集に⑤ライン併存ルール〇×を追加（起点/特徴の下・追加αの上）。`onSetLineCoexist(st,e,used)`=_epnPut(_epnRecalcBase({...e,lineCoexist:!!used}))。`_epnRecalcBase`は「_K='併存ライン'をtag/b/k/f検知→base=1」を「item.lineCoexist===true→base=1」に変更。**回帰注意=else分岐がitem.fを_fで参照するため関数先頭の`var _f=Array.isArray(item.f)?item.f:[]`は必須（一度消して"_f is not defined"回帰＝起点/特徴のカード編集も壊す→実マウントで発見・修正）**。
- **app-01（migrateData `_migLineCoexist`）**: 既存の詳細(sigDetail b/k/f・新obj/旧string/旧array)・EPナビitem(b/k/f)・候補マスター(custom.sigDetails/sigDetails2)から「ライン併存」「併存ライン」を除去し signal/item.lineCoexist=true を付与。**実トレード履歴のbaseAlphaVal/alphaVal/epは書き換えない（過去損益の整合保持・ユーザー了承）**。条件ベース冪等・in-place mutate・try/catch。
- sw.js: APP_CACHE v76→v77。
- 検証: V8構文OK＋実マウント（EpNaviPanel/EntryRecordFormをReactDOM.render）＝移行7ケース(新obj/旧string/旧array/単一b/EPナビitem/候補/履歴base保持/冪等)・記録④〇でbase1×で復帰・編集読込往復・計算⑤〇でbase1/EP4001×で復帰・カード⑤〇でbase1/EP3867/src・起点変更(else分岐)回帰無し・「その他特徴」消滅・console警告0。多エージェント敵対レビュー実施。**preview検証の教訓=SWがstale配信＝SW unregister後もその読込は旧SW制御下＝確実には`fetch(...,{cache:"reload"})`＋`(0,eval)(src)`で変更ファイルのグローバルを更新してからマウント。**
- ユーザー選択（show_widgetモック＋AskUserQuestion4問）: 両表記移行／③から外し候補も削除／1自動入力手修正可／早見カードにも追加。

### 2026-07-08f EPナビ早見カードの追加αインライン編集を計算欄と同じ〇×→根拠に統一（ユーザー要望・案A完全一致）
- **app-04.js**: 早見カードのインライン追加α編集を旧・±ステッパーのみ→計算フォーム(_EpnCalcForm)と同一の「〇×→(〇のとき)数値入力＋根拠チップ(_EpnChipMgr・追加/改名/削除/並替)＋推奨追加α表示」に。新コンポーネント`_EpnAddSection`（値入力はローカルstate＝onBlur確定で1文字ごとの全体保存を回避・casc/recoはuseMemo）。
- epNavi itemに`addUsed`(boolean)を追加＝計算フォームdoSave(`addUsed:nAddUsed==="○"`)・loadForEdit(`e.addUsed`優先、旧itemはadd>0で推定)。カードの〇×はaddUsedから導出。
- 〇初期値＝推奨追加α（あればその値）／無ければ5円・あとで手動変更可（ユーザー確定）。onSetAddUsed(true)=_epnAddReco→無ければ5、(false)=add:0/reasons:[]/ep再計算。
- 二重実装ドリフト回避で共有ヘルパーへ抽出＝推奨追加α`_epnAddRecoFrom(casc,baseV,reasons)`/`_epnAddReco(...)`（計算欄の旧inline addRecoを置換・autoPick.key=_epnBaseLevelKeyで同一導出）、根拠マスター操作`_rsnAddData/_rsnDeleteData/_rsnReorderData/_rsnRenameData`（計算欄_rsn*とパネル_rsn*Gが共用）。**_rsnRenameDataは改名を過去記録(charts.signals)＋保存EP(charts.epNavi.reasons)まで一括追従＝旧計算欄改名のepNavi取りこぼしも解消**。
- sw.js: APP_CACHE v75→v76。
- **性能（多エージェント敵対レビューのCONFIRMED 1件で対応）**: `_epnCascade`が`_elCollectAllSignals(data)`をカード/列ごとにキャッシュ無し走査＝同一data参照の重複フル走査。単一スロット同一性キャッシュ`_epnCollectSignals(data)`（dataはsaveで必ず新オブジェクト＝参照変化で自動失効・純粋関数で結果不変）に集約＝計算フォーム/カード/`_epnRecalcBase`の全走査を共有。挙動非破壊。
- 検証: V8構文OK＋実マウント（EpNaviPanelを合成データ12記録＋epNavi1件でReactDOM.render）＝カード〇で推奨値8自動入力・EP再計算(3879)・根拠トグル/推奨表示/値入力blur確定(add12→EP3883)/×でadd0・reasons空・EP3871/根拠追加改名削除並替・_rsn*Data純データ変換7項目(改名がmaster/signals配列/signals文字列/epNavi.reasons追従・既存名中断・prev不変)・計算フォームも〇で推奨表示＋保存でaddUsed永続化・キャッシュ同一性/失効/内容一致・修正後も〇→推奨8で不変・console警告0。多エージェント敵対レビュー(候補19→確証1[上記性能のみ]・不確実0)。
- ユーザー選択（show_widgetモック3案＋AskUserQuestion2問）: 案A計算欄と完全一致／〇初期値=推奨値そのまま・無しは5円。

### 2026-07-08e 詳細の一括バーを撤去→各分析セクション見出しの小型プルダウンへ（まとめて/各詳細/詳細ごと比較・セクション独立・ユーザー選択＝モック案C）
- **app-06.js**: EntryLogView。detSub→detScopes（secKey→選択のマップ）・_detCtl/_detCtlRow/_detBody新設・_secHに第3引数right。_groupPanelに第4引数useDet（シグナル別集計のみtrue・詳細タグ別モードは非表示）＋KPI+OS値分布を_kpiOs(rs,baRs)へ関数化＝詳細選択時は推奨基本α/追加αカード・OS分布▲/損切りマークも詳細母数に追従。設置＝集計(KPI+OS値分布/基本α詳細/追加α詳細/詳細分析7セクション/記録一覧)・α値(OS→α分位/基本α詳細/追加α期間別/追加α分析/浮き足/意思決定表/感応度カーブ)・損切り・未達・深掘り7セクション・シミュ。「📊詳細ごと比較」＝全詳細（1件以上）を琥珀枠カードで縦積み・0件は非表示。旧バー右の「この詳細の推奨基本α」参考ピルは廃止（KPIカードが詳細母数に追従して代替）。
- sw.js: APP_CACHE v74→v75。
- 検証: V8構文OK＋実マウント（合成データ6記録・旧バー撤去・集計3＋詳細分析展開7=10プルダウン・KPI件数まとめて5→9EMA3・比較5バケット・セクション独立（1つ変えても他は不変）・α値2/追加α2/ツール2・損切り1・未達1・深掘り7・シミュ1・詳細タグ別モードでは非表示・console警告0）。
- ユーザー選択（show_widgetモック3案＋AskUserQuestion3問）: UI=案C（プルダウン＋詳細ごと比較）／セクション独立／全タブの全セクションごと。

### 2026-07-07h ⚡EPナビ 表示銘柄をドラッグで並び替え（ユーザー要望）
- **app-04.js**: 「⚙表示銘柄」ピッカーを2段化＝上段「選択中（ドラッグで並び替え・タップで外す）」＝`epnStocks`のチップを`data-epnstk`＋pointer drag（フォームのsigDetailチップと同方式・setPointerCapture遅延でタップ選択と両立）で並べ替え→`_epnStockReorder`が`custom.epnStocks`へ保存＝早見カラム順に即反映。下段「追加」＝未選択銘柄（最大3で満杯時はdisabled）。新規state`_stkOrd`（ドラッグ中プレビュー）＋refs`_stkDragRef`/`_stkMovedRef`。列順は`custom.epnStocks`の並び（既定はallStocks先頭3から古河電工除外）。
- sw.js: APP_CACHE v53→v54。
- 検証: V8構文OK＋実マウント（合成PointerEventでSBGを末尾へドラッグ→epnStocks=["7203","6501","SBG"]・カラム順も一致・選択中/追加の2段表示）pass・console0。

### 2026-07-07g ⚡EPナビ 早見の操作性改善＝カードタップ編集・銘柄ごと＋計算・表示銘柄ピッカー(最大3)・計算画面は常時表示（ユーザー要望）
- **app-04.js**: (1)**早見カードはカード全体タップで編集**（`_renderCard`にonClick=loadForEdit＋cursor:pointer・旧✎ボタン削除・×は`ev.stopPropagation()`で伝播止め）。(2)**「＋計算」を各銘柄カラムの下に**（`marginTop:auto`で下端揃え・onClick=setNStock(st)+_resetForm・ヘッダーの旧グローバル＋計算トグルは撤去）。(3)**計算画面は常時表示**＝epnOpen既定true・閉じるボタン撤去（開閉トグル廃止）。(4)**保存でリセット**は既存doSave→_resetForm（維持）＋**①銘柄の右に「↺リセット」ボタン**（_resetForm＝銘柄以外を初期化）。(5)**早見は横並び最大3銘柄＝`custom.epnStocks`**（EPナビ右上「⚙表示銘柄」ピッカーで選択・最大3で4つ目はdisabled・空/未設定は既定＝全銘柄先頭3から**「古河電工」を除外**・ピッカーで戻せる）。`_EPN_MAX_STOCKS=3`/`_epnStockToggle`（save→custom.epnStocks）/`showStockPicker`。savedViewは`epnStocks`（≤3）を列挙・EP無し銘柄も列は出す（「EPなし」＋＋計算）。
- ユーザー要望（会話・逐次）: 早見はEP欄タップで編集／＋計算は各銘柄の下／全銘柄→最大3＋EPナビ内で設定／現状は古河電工を既定除外／計算画面は常時表示／保存でリセット＋①銘柄右にリセットボタン。
- sw.js: APP_CACHE v52→v53。
- 検証: V8構文OK（全app＋sw）＋実マウント（計算常時表示/閉じるボタン無し・列は最大3で古河電工除外・＋計算×3・⚙ピッカー開閉/最大3cap/deselectで補充/古河電工復帰/列即更新・カードタップで編集読込・↺リセットでバナー消去+水準線クリア・2タップ削除）すべてpass・console0。

### 2026-07-07f ⚡EPナビ大改修＝独立配置＋選択肢管理＋基準分足＋追加α根拠＋早見の銘柄横並び/色分け/編集（ユーザー要望・モック案C継続）
- **app-04.js**: EpNaviPanelを全面刷新。**配置**＝エントリー記録テーブルの右サイドバー→**エントリー記録カードの「上」に独立表示**（full幅・DayView取引タブ先頭）。**番号**＝①銘柄／**②基準分足（新設・"1"/"5"トグル・両方可・フォームfMinBarsと同形）**／③シグナル／④底抜け／④起点／⑤その他特徴（それに伴い番号ずらし）。**水準線**＝旧「起点（水準線）価格」を「水準線」に改名し基本α欄の【上】へ移動。
- **選択肢管理（新設ヘルパー`_EpnChipMgr`）**: シグナル（custom.signalTags）・底抜け/起点/その他特徴（custom.sigDetails2[タグ].{b,k,f}）・追加α根拠（custom.addAlphaReasons）の各チップに「＋追加・✎改名・×削除・ドラッグ並び替え」。改名は過去記録も追従＝`_sigRename`（signals[].tags/tag＋sigDetails2/sigDetailsキー＋各signal.sigDetailキーをrekey）／`_detRename`（`_elSigDetailRenameSig`で全charts走査・app-05）／`_rsnRename`（signals[].addAlphaReasons/addAlphaReason）。ドラッグはフォームのsigDetailチップと同方式（setPointerCapture遅延でタップ選択と両立）。マスター外の記録由来タグはorphansで選択可・編集不可。
- **追加α根拠**: 追加α〇で根拠チップ（custom.addAlphaReasons・既定["指標線支え"]）を表示。**推奨追加αは選択根拠で絞った母数から算出**＝採用基本α段の記録を`_elAddAlphaYes && !_elUkiYes && 選択根拠を含む`で絞り`_elAddAlphaReco(pool,aiOf,baseV)`（app-06）。根拠未選択なら従来どおり全追加α〇。空欄なら推奨値を自動採用。
- **早見刷新**: 保存を`_epnSave`→**`_epnPut`（同一id除去→追加＝新規/更新/銘柄変更を一本化）**。表示＝**銘柄を横並びカラム（各flex 160px・横スクロール）／各銘柄内はEP高い順（ep降順）／銘柄の並びは最高EP降順**。**色分け＝追加αあり(add>0)はEP価格を赤字＋赤枠、5分足(minBars⊇"5")は緑「N分」バッジ＋緑左3pxライン＝別チャンネルで両立（ユーザー選択）**。各カードに**✎編集**＝`loadForEdit`で全項目を計算パネルへ読込み更新モード（編集中バナー＋「更新保存」＋「編集をやめる」・あとから追加α後付け）／×は2タップ削除。保存itemに`minBars`/`reasons`追加。
- **placement**: DayView取引タブ＝`tab==="trades" && div(null, EpNaviPanel, Card(エントリー記録...))`。前版のテーブル右flex配置は撤去。
- ユーザー選択（AskUserQuestion2回＋show_widgetモック）: 色競合＝別チャンネルで両立／早見編集＝カード→計算パネル読込／その他特徴は④→⑤。
- sw.js: APP_CACHE v51→v52。
- 検証: V8構文OK＋実マウント（配置=EPナビがエントリー記録の上・番号①〜⑤・水準線が基本αの上・シグナル/底抜け/起点/特徴/根拠のチップ管理・追加α根拠別推奨（byReason）・保存/更新（id重複なし）/編集読込・早見の銘柄横並び同一行/EP降順・追加α赤字/5分緑左枠・詳細改名37件追従・シグナル改名マスター追従・2タップ削除）すべてpass・console警告0。

### 2026-07-07e ⚡EPナビ新設＝場中のEP計算・保存早見サイドバー（日別ページ取引タブ・エントリー記録テーブルの右・ユーザー要望＝モック案C採用）
- **app-04.js**: 新設トップレベル5定義（StockQuickRefTableWithChartとDayViewの間）＝`_epnTagsOf(s)`／`_epnPickWin(rs,aiOf)`（直近50→100→全期間の件数窓で最初のstatus okの推奨基本α＋同窓の推奨追加α。okが無ければ全期間の仮値ok:false）／`_epnCascade(data,stock,tag,sel,beforeDate)`（銘柄のv2算入記録をbeforeDateより前に絞り{all,stk:銘柄全体,sig:シグナル別,det:詳細組合せ}を返す。**ロジックはEntryRecordFormの_refSigAlpha/_pickWin（app-05）と同一＝変更時は両方直す**）／`_epnSave`/`_epnDelete`（charts[銘柄_日付].epNavi配列への追加/除去＝_apSave/_apDeleteと同型・Firebase同期に乗る）／`EpNaviPanel({data,save,date,stocks,activeStock})`。
- EpNaviPanel: 右サイドバー（flex:1 1 200px・maxWidth320・青系#BFDBFE）。上=「⚡EPナビ」＋「＋計算」開閉ボタン。中=保存済みEP早見カード（銘柄・EP◯円を大きく・起点＋α内訳（基/浮/追）・シグナル/詳細/採用段・×は2タップ確認「削除?」3秒＝window.confirm不使用）＝その日の全銘柄のcharts[*_日付].epNaviを保存時刻順に常時表示。下=計算パネル（開いた時のみ・casc計算も開いている間のみ）：①銘柄セレクト②シグナルセレクト（その銘柄の過去記録タグ頻度順・「—（銘柄全体で計算）」可）③詳細＝底抜け/起点セレクト＋その他特徴チップ複数（候補=custom.sigDetails2[タグ]→旧sigDetailsフォールバック・読み取りのみ）→推奨基本α3段表示（詳細別/シグナル別/銘柄全体・ok=赤太字・不足=「データ不足（仮Y円）(n=X)」・★採用）→基本α入力（空欄=推奨自動採用・全段不足時は仮値を（仮）表示で採用＝フォームと異なり値を出す・±ステッパ0〜50）→追加α〇×（〇=推奨追加α表示＋空欄=自動採用の上書き入力）→浮き足加算（シグナル=custom.ukiSignalName「底抜け水準線OS」の時のみ・〇＋浮き値→floor(v/2)）→起点（水準線）価格（_toHankakuDecimal・±1）→予定EP＝起点＋実効α（Math.round(*100)/100・内訳表示）→「💾保存（早見に追加）」（EP算出時のみ活性）。
- DayView取引タブ: エントリー記録カード内の（記録なし/テーブル/合計行）をflexコンテナ｛flexWrap:wrap・左flex:1 1 460px・minWidth:0｝で包み右にEpNaviPanel＝狭い画面では下に回り込み。保存item={id:"epn_..",tag,b,k,f[],base,add,uki,ukiVal,level,ep,src,at,minBars[],reasons[],done,addUsed(2026-07-08f)}。
- ユーザー選択（AskUserQuestion2回＋show_widgetモック3案）: 出力=EP価格＋浮き足加算まで／詳細=3セクション対応／フォールバック=フォームと同じ3段／名称=⚡EPナビ／レイアウト=案C早見サイドバー型／保存=日付紐づけ・Firebase同期（過去日も当時の保存が残る）・×でいつでも削除。
- sw.js: APP_CACHE v50→v51。

### 2026-07-07d 追加α根拠に「詳細」セクションを新設（根拠ごと・複数可＝例: 指標線支え→50EMA・ユーザー要望）
- **app-05.js**: ~~追加α根拠の詳細（_elAddReasonDetailList/signal.addReasonDetail/custom.addReasonDetails）~~ **2026-07-09 完全廃止（ユーザー要望・記録のみで分析未組み込みだったため）**＝EntryRecordFormのフォームUI（詳細チップボックス・state fRsnDetail/fRsnDetOrder/fRsnDetAdd/fRsnDetEdit）・ヘルパー_elAddReasonDetailList・保存・根拠改名時の詳細キー追従を全削除。既存データ（signal.addReasonDetail・custom.addReasonDetails）はmigrateData._migDropAddReasonDetail（app-01・フラグ一回性・冪等）で全記録から一掃＝addAlphaReasons本体（根拠名）は不変。sw v84。
- ユーザー選択（AskUserQuestion）: 根拠ごとの詳細は複数可。
- 検証: V8構文OK＋実マウント11/11 pass（ボックス表示/未選択根拠は非表示/保存値の選択復元/複数選択/再タップ解除/＋追加のマスター書込と自動選択）・console警告0。

### 2026-07-07c シグナル詳細を①底抜け/②起点/③その他特徴の3セクション化＋推奨基本αの自動入力を詳細別→シグナル別→銘柄全体の段階フォールバックに（ユーザー設計決定・レイアウトはモック案A）
- **app-05.js**: `signal.sigDetail[タグ]`を{b:底抜け(単一),k:起点(単一),f:[その他特徴...](複数)}へ変更。新設`_EL_SIG_SECS`（セクション定義）/`_elSigDetailSec(s,t)`（セクション読み取りの正本・旧文字列/フラット配列は③(f)として読む＝ユーザー決定・保存で新形式に置き換わる）/`_elSigDetailRenameSig(s,t,secKey,old,new)`（セクション内改名の記録追従・③は旧形式も対象）。`_elSigDetailList`は全セクションのフラット化＝従来読者（詳細サブタブ等）は無改修で継続・`_elTagDisp`は「タグ（底:X・起:Y・特徴...）」表記。EntryRecordFormの詳細欄は案A縦積み3段（各セクションに専用チップ行/＋追加/編集/ドラッグ＝fDetOrder・fDetAddにsec追加）・候補はcustom.sigDetails2[タグ]={b,k,f}（_writeSecで書き込み・旧custom.sigDetailsは旧端末互換のため凍結＝シード/フォールバック読みのみ）。
- 推奨α: `_refSigAlpha`を段階フォールバック化＝_pickWin（直近50→100→全期間の件数窓でstatus okの推奨基本α＋同窓の推奨追加α）を「①②③選択の組み合わせ」→「シグナル」に適用し、`_autoBase`＝詳細別(ok)→シグナル別(ok)→銘柄全体(_defBaseA)の順で基本αの自動入力に使用（シグナル別参考行に★自動入力バッジ・_fBaseA/ステッパ/入力欄フォールバックも_autoBaseAへ・自動入力useEffectは_refSigAlpha後へ移動）。データ不足の段は「データ不足（仮Y円）(n=X)」表示で下の段へ。選択値ごと（底＝/起＝/特＝）の参考pickは全期間・表示のみ。推奨追加αも同カスケード（_refAddAlphaSrc・採用段ラベル付き・表示のみ）。日別ページ/シミュのrecoOfは銘柄全体のまま＝値がズレうる点はユーザー了承済み。
- **app-01.js**: migrateDataに`custom.sigDetails2`シード＝旧custom.sigDetailsを{b,k,f}へ複製（タグ単位で冪等・旧キーは温存）。
- **app-06.js**: 詳細サブタブの候補`_detNames`にsigDetails2（b/k/f全セクション）を合流（サブタブは従来どおり名前ベース＝どのセクションでも同名は同バケット）。
- ユーザー選択（AskUserQuestion4問＋show_widgetモック3案）: レイアウト=案A縦積み3段／旧データ=③として読む／候補プール=セクション別×初期複製／推奨α=自動入力もシグナル/詳細別に。
- 検証: V8構文OK（app-01/05/06/sw）＋ヘルパーunit 20/20 pass（レガシー正規化/フラット化dedup/セクション別改名/表示/migrateシードと冪等）＋実マウント15/15 pass（①②③表示・単一置き換え/再タップ解除/セクション独立/複数選択・シグナル別参考のデータ不足表示）・console警告0。sw.js v49→v50。

### 2026-07-07b 推奨基本α/追加α詳細表に「頻度（何営業日に1回エントリーできたか）」列を追加（ユーザー要望・全営業日ベース）
- **app-06.js**: 新設ヘルパー3つ＝`_elBizSpanDays(recs,holiSet,validOf)`（母数の活動期間[初回〜直近の記録日]の営業日数・`_fmIsBizDay`で平日かつ非祝日・holiSet省略時は土日のみ・validOfで推奨α算出不能記録を除外）／`_elEnteredDays(recs,alphaOf)`（各記録にαを当てEP到達したdistinct日付数＝分子）／`_elFreqCell(span,enteredDays)`（span÷enteredDays＝X→「約X営業日に1回」・1.3未満はほぼ毎営業日・10以上は整数）。
- `_elBaseAlphaDetailV2`と`_elAddAlphaDetailV2`に第3引数`holiSet`（任意）を追加し、両表（基本α総当たり・追加α日付別スイープ）の「到達率」列の右に「頻度」列を挿入。分母（span）は表ごとに1回・分子（到達実日数）は行のαごと＝高αほど到達日数減→頻度の間隔が広がる。母数＝各表と同じ（基本α＝×+未選択／追加α日付別＝addPool）。
- 呼び出し: `_groupPanel`で`_holiSet=_buildHolidayDateSet(data.trades,custom.eventCategories)`を1回作り、`_elBaseAlphaDetailV2(_baRecs,_ai,_holiSet)`（2か所）と`_elAddAlphaDetailV2(_baRecs,_ai,_holiSet)`へ渡す。~~α値タブ①の`_elBaseAlphaDetailV2(_alReasonRecsFull,_ai)`はholiSet無し＝土日のみ除外にフォールバック（許容）。~~ **←2026-07-16eに失効・修正済み**: これが「集計タブとα値タブで頻度列/淡色が食い違う」の原因だった（★は`_elHoliCur`で祝日除外済み＝表とも不整合）。`_alHoliSet`をゾーン分岐の外で宣言し全呼出でholiSetを渡すよう修正（実測: 営業日22→18・頻度1.2→1.0で全行ズレていた）。**「許容」ではなくバグだったので、同種の“片方だけ引数を省略”は今後許容しないこと。**
- ユーザー選択（AskUserQuestion）: 分母＝全営業日ベース（活動期間の営業日で割る／シグナルが出なかった日も分母に含む）。列見出しは「頻度」・セルは「X営業日に1回」・各表のラベルに算出式注記。
- 検証: V8構文OK＋ヘルパーunit（span=平日inclusive5/holiday除外4/single1・freq「2営業日に1回」「ほぼ毎営業日」「15」「1.8」「—」）＋実マウントで両表の頻度列が到達率低下に連動して増加（例: 到達100%→1.4営業日に1回・58%→2.4営業日に1回）・警告0。sw.js v48→v49。

### 2026-07-07 追加α分析: 「各記録日の推奨基本α＋追加α（0〜10円）」別のスコア表を新設（基本α詳細表を模倣・ユーザー要望）
- **app-06.js**: 新設`_elAlphaEvalByFn(recs, aiOf, alphaOf)`＝`_elBaseAlphaEval`の一般化（記録ごとにαを変えられる版・`alphaOf(r)`→そのレコードのα・null=母数外でnに数えない・返り値shape同一でa=null）。固定α版と挙動一致（`_elBaseAlphaEval`は無改修＝コア不変）。
- `_elAddAlphaDetailV2`に日付別スイープ表を追加（既存の単一基本α＋加算表の下）: 実効α＝`_elKabuRecoBaseFn(recs,aiOf)`の`recoOf(記録日)`＋追加α（0〜10円・記録ごとに推奨基本αが変わる反実仮想）。列は画像の基本α表と同じ＝追加α/到達率/有効件数/損切り率/H1勝率/平均H1損益/スコア内訳(0.7×(1−損切り率)+0.3×H1勝率)/スコア。★＝件数フロア(minN)を満たす中でスコア最大。母数＝addPool（追加α〇・数値根拠/浮き足除外）＝既存の追加α分析と一致。推奨基本α算出不能な記録（履歴不足）は母数外。
- ユーザー選択（AskUserQuestion2問）: 1つの表（行＝追加α0〜10）／母数＝追加α〇の記録のみ。セクション見出し副題も追記。
- 検証: V8構文OK＋実マウント（scheme:3実データで自動描画→表・★・スコア表示・エラー0）＋`_elAlphaEvalByFn`が固定α版と一致するunit。sw.js v47→v48。

### 2026-07-07 株数シミュ: 自動配分のα候補を3種に限定＝両取引とも候補セットから選ぶ配分に再設計（ユーザー要望）
- **app-06.js**: `_elKabuLadderSimV2`の自動配分を、第1取引0〜推奨基本α未満の全整数×第2取引固定＝推奨α、から変更。両取引とも候補α方式14種（絶対値0/3/5・各日の推奨基本α＝推奨α±0・推奨α±1〜±5）から選び、総株数を100株刻みで2取引に配分して総当たり。正準形（`_seen`シグネチャ=同方式は株数合算・第1/第2入替を集約）で重複排除（500株で378通り）。`_AUTO_CANDS`/`_candIdx`/`_candBaseFromReco`/`_candLabel`/`_autoTiersOfFor`（tranches化）は全て`_elKabuLadderSimV2`内（トップレベル定義なし）。ランキング表を「配分（α方式×株数）」1列に再構成・combo key=`cb.sig`。`_s1AlphaMax`削除。
- 検証: V8＋実マウント（自動モード切替→ランキング/★最適/tranche表示）＋アルゴunit。sw.js v46→v47。commit c621234。

### 2026-07-06g OS連鎖セル: OS3まで期待度を必ず表示＝未記録スロットの自動×をグレーで明示（`_epOsChainCell`・ユーザー要望）
- 旧記録は「保有域外（H2手仕舞い後）」「×連鎖後」の足に判断が記録されておらず、06fの案A表示でOS3の下が空になっていた→**計算上×扱いのものは「次×」をグレー（#9CA3AF）で表示**。事前パス`_dispEx/_autoEx`＝①記録時EPの保有域外(x>recEp+1) ②前の足（表示値）が×/損切り済（×連鎖・グレー×からも連鎖）→自動×。どちらでもない真の未記録（例: 未達記録で待ち足○○の後続）は従来どおり空＝×と断定しない。`_expSym(sym, muted)`にmuted引数追加。
- 検証: 実マウント4ケース＝未達×連鎖（次×/次×/次×グレー）・EP=OS1&hold2Exp×・EP=OS1全○（OS3=保有域外の自動×）・未達○○（OS3空のまま）・React警告0。sw.js v38→v39。

### 2026-07-06f 表のOS連鎖セルも次足期待度表記に統一（案A=位置も統一・`_epOsChainCell` app-05・ユーザー選択）
- **表記**: 接頭辞「α○/H○」→「次○」に統一・配色はフォーム_expBと同一の1本（○赤/△琥珀/×緑）＝旧「H期待は○緑/×赤」の文脈反転を廃止。
- **位置（案A）**: 各足の下に「その足の引けの次足期待度」（_epNextExpAt(s,i)＝entered-at・フォームのスロット配置と1:1）。**EP足は「↑EP」＋その下に次足期待度（=旧H1期待）の縦2段**・旧H2期待はH1足の下へ＝記号が1つ左に移る。保有域外（旧記録の未記録）は空・新記録はnextExp1〜3が各足に表示（OS4=nextExp4はこのセルの表示範囲外=OS1〜3チェーン）。×見送りの「↑EP（×）」・「実E」併記は維持。
- **_epExpAt削除**: 最後の利用者（このセル）が_epNextExpAtへ移行し全消費者の統一が完了＝旧・役割固定の期待度取得関数を削除（死コード掃除）。
- **検証**: 実マウント4ケース＝EP=OS1（↑EP＋次○/次○/空）・未達（次×が同位置）・×見送り（次×/↑EP（×）＋次○/次×）・新記録（nextExp1〜3表示）・React警告0・esprima構文OK。sw.js v37→v38。

### 2026-07-06e 次足期待度統一のアプリ全体反映＝期待度参照の全数監査と37箇所置換（ユーザー依頼「徹底的にチェックして反映」）
- **全数棚卸し**: app-01〜08の`os1/2/3Exp`・`holdExp/hold2Exp`直読み61箇所＋`_epExpAt/_epAsTraded/_epHoldView/_elWinBucket/_elOsMaxFiltered/_elOsMaxCapped`呼び出しを分類。**行αシミュ（simAlpha per-record上書き・一括α）が集計ループへ流れることを確認**＝生`s.holdExp`読みはシミュα時に役割ズレする経路だった（2026-07-03vでもTotParts×3しか直っていなかった）。
- **共有ヘルパー新設（app-05）**: `_elH1ExpAt(s,alpha)`/`_elH2ExpAt(s,alpha)`＝H1/H2保有ガバナンス期待度（=_epNextExpAt(s,epIdx)/(s,epIdx+1)・TotPartsと同一規約・採用αでは生holdExp/hold2Expと同値）。
- **置換37箇所**: ①集計ループ＝_elTotAccum(app-05)・_elCalcStats H1/H2(app-05)・早見表アグリゲータ(app-05 _aSig)・銘柄別記録合計(app-02 _esAlpha)・週間/本日/今週のH列合計(app-02×1・app-04×3 _aR/_alphaRec) ②表示セル＝_elHold2Cell・_elHoldStackInner・_elHoldBoth(exp/hexp/_h1Exited→_elH1/H2ExpAt) ③`_elWinBucket`＝tri判定と出口ウォークを_epNextExpAt化（足iの保有=足i-1の引け） ④`_elOsMaxFiltered`/`_elOsMaxCapped`＝役割インライン割当→「保有側=足i-1の引け/待ち側=足iの引け」の足固定解決（新記録のnextExpN対応） ⑤`_epAsTraded`＝待ち足のnextExpNもnull化（EP足以降の保有判断は温存＝×見送り「取引していたら」分析が新記録でも正しい）。
- **対象外（意図的）**: `_elHoldMaxHigh`（α非依存・記録時表示）・`_elH2ExpCounts`等の記録済み判断カウンタ・app-06 _elTriangleHoldSectionV2等の採用α限定セレクタ・app-01 migrateData:699（scheme2/3除外ガード済み）・_epOsChainCellの表示（従来契約）。
- **検証**: **恒等性証明＝71バッテリー記録全件で`_elH1ExpAt(s,採用α)===s.holdExp`/`_elH2ExpAt===s.hold2Exp`フェイル0**→全機械置換は採用αで数値不変。WinBucket/OsMaxFiltered/OsMaxCapped独自バッテリー＝**採用α diff0件**・シミュα差分42件は全て役割ズレ解消カテゴリ（例: EP前進時に旧はholdExpを誤った物理足に割当てOS値を過小評価）。×見送り→_epAsTraded＝nextExp1剥がし・nextExp2温存・H2フォールバック正。EntryLogView実マウントで集計/α値/損切り/深掘り/シミュ全タブ巡回エラー0・React警告0・esprima構文OK。
- **sw.js**: `APP_CACHE` v36→v37。

### 2026-07-06d 期待度を「次足期待度」に統一（データモデル＋フォーム＋読み取り層・ユーザー設計決定）＝いつでもEPが変わってよい記録へ
- **概念統一**: 旧・α値到達期待度(os1/2/3Exp)・H1期待度(holdExp)・H2期待度(hold2Exp)を「**次足期待度**＝各足の引けで下す“次の足へ継続するか”の判断（○=継続/△=中間/×=この足で降りる=見送り・手仕舞い）」1本に統一。待ち足の×=見送り宣言・EP以降の×=手仕舞い＝同じ概念の両面（ユーザー確認済）。
- **データモデル（app-05）**: 新フィールド `signal.nextExp1〜4`（足固定 OS1..OS4・正本）。保存時にレガシー（os1Exp/os2Exp=EP位置でゲート・holdExp=EP足スロット・hold2Exp=EP+1足スロット・os3Exp=null廃止）を現在EP位置から自動導出＝**下流・旧版アプリと完全互換**。既存記録の一括migrateはしない（Firebase帯域保護）＝読み取り層フォールバックで対応。
- **読み取り層（app-05）**: 新 `_epNextExpAt(s, x)`＝足xの引けの次足期待度（nextExpN優先→レガシー導出。保有域外(x>recEp+1)はnull=×扱い＝**「自動×は既存記録だけ」**のユーザー指示どおり）。**足iを保有するかのガバナンス＝_epNextExpAt(s, i-1)**（off-by-one解消）＝`_elHold1TotParts`/`_elHold2TotParts`/`_elH1HeldBase`のH1/H2期待参照を`_epExpAt(s,epIdx+1/+2)`→`_epNextExpAt(s,epIdx/epIdx+1)`へ。`_epIsTriEntry`も_epNextExpAt化（EP後退シミュで元EP足のholdExp△を△確信度として正しく拾う）。**2026-07-06cの○補完（i===recEp分岐）は撤去＝正式解に置換**（EP前進時の新H1保有は「その前の足の引けの実判断」＝記録済みのos1Exp/os2Expを使う。○補完は△を○扱いする近似だった）。`_epExpAt`は表のOS連鎖セル等の表示専用に降格（従来契約のまま）。
- **フォーム（EntryRecordForm）**: 期待度5stateを足固定 `fNxs[0..3]`＋`_setNx`に統一。**スロットはOS1〜OS4常時表示**（ラベル「次足期待度」統一=案A・EP位置で出たり消えたりしない・**OS4も常時選択可**=ユーザー指示）・OS5はスロット無し（次足が無い）。編集ロード=_epNextExpAt（レガシー導出込み）＝**EP（α）が変わっても入力値は足に残る**。旧名互換の導出値（fOs1Exp/fOs2Exp/fHoldExp/fHold2Exp）を_epFormState直後に定義しプレビュー_fVSig/保存/損益変化効果/非表示バッジは無改修。カスケードを足固定に一般化（×連鎖=EP境界は跨がない＝×見送りでもH判断を参考記録可・△継承=EP以降・△確信度→EP足○不可・待ち足側の損切り済→×正規化）。バリデーション文言=「OS1の次足期待度」「次足期待度（OS3・H1保有）」等（必須集合は従来どおり・EP+1より深いスロットは任意）。
- **効果**: αを上げるシミュ（EP後退）で新記録のOS3/OS4スロットが新H1/H2の保有判断として使える＝両方向で「いつでもEPが変わってもいい」が完成。既存記録の保有域外は×扱い（記録が無いため）。
- **検証**: 採用α不変バッテリー74記録（EP=OS1/2/3×holdExp5値×hold2Exp4値×待ち足exp変種＋損切り＋miss）＝**編集前後で完全一致（diff 0件）**＝本日の損益データ欄・記録帳・週間の実損益は不変。シミュα±3の差分16件は全て設計どおり（EP前進=実判断尊重で△→（）内・×/未設定→保有せず／EP後退=△確信度精密化）。+1,000円問題記録＝os1Exp○の実判断で+4,500円維持。新フィールド優先・レガシーfallback・α上げシミュのOS3/OS4スロット動作をエンジン直呼びで確認。フォーム実マウント＝スロット4個常時・α7→5でEP移動しても値が足に固定・OS4選択可・保存ペイロード（nextExp1〜4=正本＋レガシー導出＝EP=OS1でos1/os2/os3Exp=null・holdExp/hold2Exp正値）確認・React警告0・esprima全8ファイルOK・シミュタブ回帰OK。
- **sw.js**: `APP_CACHE` v35→v36。

### 2026-07-06 株数シミュ: 浮き足加算・追加α上乗せ＝シミュの入力αを「基本α部分」に再定義（実効α＝入力＋記録固有の上乗せ）
- **背景（ユーザー相談）**: シミュは実効αを直接当てるため、浮き足〇の記録（前足浮きサブタブ＝全記録）は実運用（基本α＋浮き値÷2切捨て）より浅いαで建てる想定になりEP到達率・損益が楽観に歪む。追加α〇の記録（母数トグル〇のみ/全記録時）も同様。実運用ルール「α＝基本α＋浮き足加算＋追加α」の基本α部分だけ差し替える反実仮想に統一（AskUserQuestionで確定＝浮き足は常時上乗せ／追加αはセレクタ選択・既定実追加α／全方式適用）。
- **`_simAddOf(r)`（`_elKabuLadderSimV2`内・新設）**: 記録固有の上乗せ＝`_elUkiAdd(s)`（常時・浮き足×/対象外は0）＋追加α上乗せ（`_elAddAlphaYes`の〇記録のみ・`addOn` state: act=実追加α`s.addAlphaVal`(既定)/reco=記録日時点の推奨追加α`recoOf.addAt(date)`/none=0）。**既定母数（×+未選択・その他サブタブ）では全記録0＝従来の数値と完全一致**。
- **適用箇所**: 手動`_manTiersOf`（abs/reco/recobase全方式・0クランプ後に加算）／自動配分の総当たり（`_exAs`・第1取引`_a1+_ex`・第2取引`_recoAs+_ex`）／`_autoTiersOfFor`（マスター表・ランキングと一致）。**損切りは無改修**＝cutLineはαからの相対幅なので実効α起点に自動追従。従来列（実採用α=三要素込み）も無改修＝公平な比較。
- **`_elKabuRecoBaseFn`拡張**: cacheを`{a,add}`化し返り値関数に`fn.addAt(dateStr)`追加（同じ窓の推奨追加α・`_elBaseAlphaA().add`のimprovedのみ・無ければnull→上乗せ0）＝フォーム`_refBaseAlpha`の「同じ窓からaddも取得」（2026-06-27窓統一）と同ルール。既存呼び出し（数値返し）は無改修互換。
- **UI**: 「追加α上乗せ:」ピル行（実追加α/推奨追加α/なし・#9A3412）＝**〇記録がシミュ対象poolにいる時だけ表示**（`_poolHasYes`）。floatMode注記に「シミュαには各記録の浮き足加算を上乗せ」。マスター表シミュα列に上乗せ内訳の小書き「（浮8+追3込）」（`m.simUki`/`m.simAddOn`）。手動・自動の説明文に上乗せルール追記。
- **sw.js**: `APP_CACHE` v32→v33。検証: esprima＋V8全9ファイル構文OK・実マウント6テスト＝既定母数で従来値+1,500円一致（後方互換）／〇のみ→セレクタ表示・実追加α+1,700円（入力5+追3=実効8）・シミュα「8円（追3込）」／なし+1,400円／推奨追加α（addAt=null→0）+1,400円／floatMode+2,000円（入力5+浮8=実効13）・「13円（浮8込）」／自動配分★+10,000円（実効13×500株）検算一致・React警告なし。

### 2026-07-06c EP前進時の損益過小評価を修正＝元EP足のα到達期待を○補完（`_epExpAt` app-05.js・ユーザー指摘）
- **症状**: 株数シミュでα（基本α部分）を採用αより下げるとEPが早い足へ前進。ユーザー報告＝ある記録で従来+12,500円がシミュ+1,000円に激減。
- **原因特定（実マウント検証）**: 記録＝`OS1(高値6)→OS2(高値8)→OS3(高値2)`、採用α7でEP=OS2/H1=OS3(確定-18)/holdExp○＝従来+2,500円/100株。シミュα5では高値6のOS1で先に到達しEP=OS1へ前進→新H1=OS2。だが**OS2は記録上「α到達待ち足」でos2Expが空**（EP足は入力UIがEP表示になりα到達期待が保存されない）→`_epExpAt(s,新H1)`=null→H1保有せず`_elDynPlanned`＝EP想定額+200円/100株＝**+1,000円**。合成でos2Exp="○"なら+900円/100株(+4,500円)が正しく出ることを確認＝**ルール自体は正しく実装済み・データ欠損が原因**。
- **修正（`_epExpAt`に1行）**: `if (recEp >= 0 && i === recEp) return (legs[i] && legs[i].exp) || "○";`＝**記録時EP足(i===recEp)はα到達済み(h≥α)なのでα到達期待が空でも○とみなす**＝ユーザーのルール「α到達期待をH期待として流用」をEP足でも完成。明示の×/△/○はそのまま尊重。
- **影響範囲＝EP前進時のみ発火**: `i===recEp`が新H1/H2になるのは`epIdx<recEp`（EP前進＝αを下げた分析）だけ。**採用α(EP不動)ではi=recEpは損益に使わない(H1=recEp+1〜)ので本日の損益データ欄/週間/記録帳の実損益は完全不変**（検証: 採用α7→+12,500不変）。**EP後退(αを上げる)では2026-07-03vの足固定を維持**＝新H1が元hold2Exp=×足なら×のまま保有しない（検証: α8後退→expAtH1=×・バグ再発なし）。`_elHold1TotParts`/`_elHold2TotParts`/`_elH1HeldBase`経由でシミュ・α感応度カーブ・α意思決定表・損切り値別シミュにも一貫適用。
- **検証**: esprima+V8構文OK・実マウントで問題記録がシミュα5→**+1,000円→+4,500円**改善／従来+12,500不変／os2Exp明示×は+1,000尊重・△はmain200/ref700／EP後退α8はexpAtH1=×維持／React警告なし。
- **sw.js**: `APP_CACHE` v34→v35。

### 2026-07-06b 株数シミュ: 自動配分の合計株数に▲▼ステッパ追加＋計算基準の同一性を徹底検証（ユーザー依頼）
- **自動配分の合計株数入力に▲▼（±100）**: 手動の各取引株数(`_stepCum`)にはあったが自動の合計株数(`total`)には無かった（ユーザー指摘「株数の入力方式に↑↓のやつもない」）→ `_stepTotal`（±100・0クランプ・`setAutoExp(null)`同伴）新設＋inputを手動株数欄と同じ`_stepBtn`ラッパ化。実マウントで▲押下500→600確認。
- **計算基準の同一性を徹底検証（従来列 vs シミュ列 vs 自動配分）**:
  - **エンジンレベル**: 6記録タイプ（○H1○/H1△/損切り/EP△/未到達miss/×見送り）で `_elKabuTierEval(s,α,cut).main100/ref100` == `_elHold1TotParts(s,α,cut).main/ref` を全MATCH＝**シミュ列も従来列も同一の`_elHold1TotParts`を通る**ことを実証。
  - **実効α=採用αで完全一致**: 上乗せ0（×+未選択・絶対値α=採用α）／浮き足〇（絶対値α=基本α→実効α=採用α）／追加α〇（絶対値α=基本α+実追加α→実効α=採用α）の3ケースで従来列合計==シミュ列合計（4,200/7,800/7,800・1円一致）＝**「実効αと採用α・cutを揃えればシミュと従来は完全一致」＝計算方法は同一**。
  - **自動配分**: 総当たりランキング1位・★最適ブロック・マスター表バー・独立エンジン再現（総当たりロジック／`_autoTiersOfFor`→`_elKabuLadderCalc`）が**四者とも +18,500円（（）内+22,500円）で1円一致**。総当たりの`_evAt(pi,a+ex)`とマスター表の`_autoTiersOfFor`が同じ実効α・同じcut（`aiOf`＝損切りオフセット非適用）を通ることを確認。
- **sw.js**: `APP_CACHE` v33→v34。検証: esprima＋V8構文OK・上記実マウント全パス・React警告なし。

### 2026-07-04 株数シミュ: 従来列を「損益データ欄の理論値×総株数按分」に単純化＋シミュ列に取引内訳（案B）＋差額の符号バグ修正
- **従来列（`_kbConvParts`/`_kbConvSums`新設・`_elKabuLadderSimV2`内）**: 旧「採用αで総株数を単建てしたラダー再計算（`_elKabuLadderCalc`経由）」を廃止し、**`_elHold1TotParts(s, 採用α, cutLine)`（＝損益データ欄・銘柄別記録/取引テーブルと同一の（）外/（）内理論値・100株当たり）×総株数÷100の単純按分**に変更（ユーザー仕様「従来の損益をそのまま株数スケール・第1/第2取引は無関係」・AskUserQuestionで実現損益ベース案は不採用＝理論値を選択）。マスター表の従来列/合計行/`_mtBar`/KPI差額（旧`_baseManCalc`→`_convMan`）を同一基準に統一。採用αがnullの記録も損益データ欄と同じフォールバック（保存値）で拾われる（旧はnoalphaスキップで—）。
- **シミュレーション列（`_mtSimBreakdown`新設）**: 複数取引の記録は合計（（）内併記維持）の**下段に取引ごとの内訳「+1,200円/+2,400円」を同サイズで表示**（案B・show_widgetモック3案から選択・「小さくしない・中央ぞろえ」指定）。建たなかった/判定不可の取引は「—」で位置を残す（順序は取引内訳と同じ）。シミュ列全体（見出し/本体/合計行）を中央ぞろえ化。
- **差額の符号バグ修正**: 2026-07-03uの「片側だけ数値ならその値」を撤回＝シミュ—（建たず）・従来+1,500円のとき差額が+1,500円になっていた → **null=0円扱いで常に「シミュ−従来」**（例では−1,500円）。
- **`_origPnl`（元の損益(実際)）**: `signal.realizedPnl`のみ→**`item.pnl`優先**（対象取引リスト`_elOsTradeMini`・取引テーブルと同じ優先順位）に統一。
- **sw.js**: `APP_CACHE` v22→v23。

### 2026-07-05 株数シミュ: 手動ラダーに損切り値（推奨基本α値+X円）＋表に「シミュ損切」列
- ユーザー要望＝シミュで損切り値も設定。「+取引を追加」ボタンの真下に損切り入力（α値と同じ±1ステッパ`_stepStopOff`・「推奨基本α値 + X 円」）。state `stopOff`（空欄=各記録の実際の損切り値）。
- **損切り解決 `_simCutOf(r)`**: 空欄→`aiOf(r).cutLine`（各記録の実際の損切り値）／設定時→`recoOf(r.date)`（その記録日時点の推奨基本α）+ オフセット（1円未満は1にクランプ・推奨α不明は記録値へフォールバック）。`_aiSim(r)={alpha,cutLine:_simCutOf}` を **manCalc の aiOf に差し込む**＝手動シミュのP&L/KPI/損切り率が損切り設定を反映（自動配分は据え置き＝各記録の実際の損切り値）。
- **表「シミュ損切」列**（シミュα列の右）: `_kbMasterTable` に第4引数 `cutOf`（`{cut,ov}` を返す・省略時=記録の実際値・ov=false）。手動は `_simCutInfo`（ov=推奨基本α+オフセットで上書き中）を渡す。列は `recoOf+オフセット`（上書き=橙#B45309／記録の実際値=灰#94a3b8）。例: 推奨基本α5＋オフセット10→**15円**（推奨基本α10なら20円）。列追加に伴い ヘッダ11列・合計行 colSpan 6→7・展開 colSpan 10→11・minWidth 680→730。
- 脚注に「シミュ損切」列の説明を追記。**従来列は各記録の実際の損切り値のまま**（損切りオフセットはシミュ側のみ＝差額はフル『もし全部こうしていたら』比較）。
- sw.js v30→v31。検証: esprima+V8構文OK・実マウントで 履歴ありでrecoA=5→simCut空欄10円(灰)/オフセット+10で15円(橙)・recoA不明は10円へフォールバック・**エンジンがcut反映（stop-sensitive記録: cut10→-1,300(損切)、cut15→+500）**・オフセット切替でシミュ損益が-1,300→+500に変化・自動配分は列灰10円/損切り入力は非表示・React警告なし。

### 2026-07-05 株数シミュ: シミュ列セルを「内訳=合計」形式に再設計（合計を少し大きく）
- ユーザー要望＝シミュ列セルを「上段: （）外の内訳＝合計／下段: （（）内の内訳＝合計）を丸括弧で囲む」に。例「+300円/+3,200円=+3,500円」＋「（0円/+2,000円＝+2,000円）」。合計（=の右）は少し大きく(`_SIM_SUM_FS`=13px・セル既定10.5)。
- `_mtSimBreakdown`(合計は別行`_mtPnlNode2`＋内訳のみ)を廃し **`_mtSimCell(m)`** に統合＝セル全体を描画。合計は行の正準値 m.cfgPnl(（）外)/m.cfgPnl+m.cfgRef(（）内)を使用（内訳の和と一致・株数100倍数で端数なし）。取引1件（内訳なし）は「=」無しで合計のみ。ref皆無（△/損切り済なし）は（）外の1段のみ・全未成立は「—」。並びα昇順・同一α合算は従来どおり。cell 呼び出しは `_mtTd(_mtSimCell(m), "center", true)`。**合計行(tfoot `_sumRow`)・下部バー・従来列は据え置き**（アグリゲートは内訳が無いので `_mtPnlNode2` のまま）。
- sw.js v29→v30。検証: esprima+V8構文OK・実マウントで △記録「+300円/+3,200円=+3,500円（0円/+2,000円＝+2,000円）」・合計とも13px・all○記録は1段（点線なし）・単一取引は「=」無し・合計行 従来+5,500(+4,000)/シミュ+4,500(+3,000)/差額-1,000 整合・React警告なし。

### 2026-07-05 株数シミュ: 累積(累計)方式を廃止し「各取引の株数を足す」方式へ＋展開行にフル計算式
- **累積廃止（ユーザー指摘「累計というシステムがおかしい。第1取引100株＋第2取引400株なら合計500株」）**: `_manTiersOf` の累積差分（add = cum_i − max(前まで)）を廃し **add = 入力株数そのまま**。第1取引100株＋第2取引400株＝**合計500株**（旧: 累積400なら第2=300株）。第2取引 α5円×400株 = 800円/100株×4 = **+3,200円**（＝ユーザーが当初「800×4のはず」と言った通りに）。α昇順ソートは表示整合のため残す（足し算なので合計は順序不変）。`_manTot` は `Math.max(cum)`→**Σ株数(総和)**。`_ladderPrev`（「α0円で100株 ＋ 推奨基本α値で400株 ＝ 合計500株」）・`_addRow`(既定cum:"100")・`_rowInputs`(ラベルから「累積」削除)・注記文言を更新。state フィールド名は歴史的に `cum` のまま=意味は「各取引の株数」。**自動配分(_autoTiersOfFor)は元から s1+s2 の足し算＝無変更**＝これで手動と自動が同じ足し算方式に統一。
- **展開行のフル計算式は撤回（2026-07-05・同日中）**: 一旦 `_mtFormula`/`_per100Explain`/`_fmtSigned` で「従来＋シミュ各取引＋合計＋差額＋100株あたりの根拠」を式表示したが、ユーザー「計算式の表示は不要」で撤回＝展開行は元の `_mtTierNodes`（取引内訳＝各取引のα×株数と（）外損益・（）内括弧）に戻した。従来欄が正しい（800円/100株×株数）ことの確認自体は有効。sw v28→v29。
- **従来欄の検証結果**: 従来＝`_elHold1TotParts(採用α)`×総株数按分で正しい。例(07/03 10:51・α5・H1が△): 100株あたり+800円＝EP想定額(α5−EP確定−3)×100 → ×株数。（）内は H1保有 +500円/100株。
- **sw.js**: v27→v28（v27は同セッションで内訳2段化 _mtSimBreakdown＝上段（）外/下段（）内・点線）。検証: esprima+V8構文OK・実マウント7シナリオ（100+400=500株/第2=800×4=3200/式表示/同一α合算/未到達=建たない/自動500株/ref無し1段）＋React警告なし。

### 2026-07-04d 株数シミュ: 手動/自動トグルを対象取引セクションの下へ移動
- `_elKabuLadderSimV2`の`head`から手動ラダー/自動配分トグルを抜き、`_modeToggle`として`_targetList`（対象取引）と脚注の間に挿入。並び＝対象期間→追加α母数→対象取引→**手動/自動トグル**→脚注→body。母数を決めるフィルタ（対象期間・追加α母数＝poolを変える）を上に、分析方式の選択（modeはpool不変）を母数確認の後に置く意図。pool空の早期returnはhead（フィルタのみ）＋「該当なし」で従来どおり（トグル不要）。
- **sw.js**: `APP_CACHE` v25→v26。検証: esprima+V8構文OK・実マウントで表示順（対象期間154<追加α母数182<対象取引224<トグル356<脚注368）＋トグル切替（自動⇔手動）動作＋React警告なしを確認。

### 2026-07-04c 株数シミュ徹底監査＝整合性の不備7件を修正（ユーザー依頼「他にも整合性取れてない箇所がないか徹底的にチェック」）
- **①推奨基本α値（自動配分の表示＋第1取引α上限_s1AlphaMax）を日別ページ「今日の推奨」と同一基準に**: 旧`_elBaseAlphaPick(baseRecs)`直当て＝生母数（**非v2記録がeRate分母nを膨らませ到達率フロアを歪める・不算入(includeInTotal:false)記録も混入**）・窓なし・当日込み → v2＋算入・本日の前日まで・直近50→100→全期間で最初に値が出た窓（`_elBaseAlphaA(...).pick`・status保持＝na参考バッジ動作は不変）。recoOf（記録日ごと・2026-07-03tで統一済み）と同じ思想に単一値も揃えた。
- **②EP△（△確信度エントリー）記録の表示不一致**: シミュ列だけ「0円（+X円）」・従来列は「—」だった → `_elKabuLadderCalc`のrows.recPnlを「（）外を持つ取引が皆無ならnull」に（hasMainフラグ）＝3列とも「—」で統一。**合計への算入は0円のまま不変**（sum/sumRefは変わらない）。
- **③推奨αキャッシュ署名（recoSig）にOS/H足の実データが無い**: OS値・確定値・期待度・浮き足〇だけ編集しても再マウントまで古い推奨αが残った → `_epLegs`のh,c,expフィンガープリント＋`_elUkiYes`を署名に追加。
- **④推奨α±Xのマイナス実効α**: エンジン(`_elKabuTierEval`)は0クランプだがシミュα列/積み増しプレビューはマイナス表示 → `_manTiersOf`のreco経路でも`Math.max(0,…)`。
- **⑤シミュ列内訳の並び・重複**: 自動配分で第1α＞その日の推奨αに逆転するとシミュα列（昇順・重複除去）と内訳（第1→第2順）の対応がズレる／同一α2取引が2値で出る → `_mtSimBreakdown`をα昇順ソート＋同一α合算に（シミュα列と1:1対応）。全取引が建たない記録は内訳自体を出さない（—/—抑止）。
- **⑥自動配分のマスター表に注記行が無い**: 手動のみ`_notesLine`（判定不可/推奨α不明/×見送り件数）だった → 選択配分の`_elKabuLadderCalc`をIIFEで共有し表＋注記を表示。
- **⑦追加α母数トグルで展開が残る**: mtExpキー（pool index）が別記録を指す → addFilピルで`setMtExp(null)`（期間ピルは対応済み）。
- **監査で確認した「問題なし」**: pool母数チェーン（_v2recsAll=v2+_elInclTotal→シグナル→浮き足/その他→追加αトグル）／α・損切り値=_elAlphaInfo（全表と同一）／シミュ損益=_elHold1TotParts（損益データ欄と同一・2026-07-03v足固定込み）／自動配分オプティマイザとマスター表再計算の一致（同一評価関数・同一丸め順）／ランキング列=8ヘッダ8セル／recoOf=日別ページ見出しと完全一致（実装突合）／フォーム自動入力はok限定（na不使用）だが表示・recoOfは「最初に値が出た窓」＝日別ページと同じ（意図された差）。**既知・意図的に残す**: 記録帳分析系の実現損益が生値（株数100運用で実害なし＝旧A群判断のまま・_kbConvPartsのα=null保存値フォールバックも同穴）／マスター表は新しい順・対象取引リストは古い順（並び逆・要望があれば統一）／①基本αタブの推奨サマリーはシグナル別・全期間・当日込み（軸が違う設計・シミュ／日別ページとは別物）。
- **sw.js**: `APP_CACHE` v24→v25。検証: esprima+V8構文OK・実マウント7シナリオ＝EP△行3列「—」統一／recobase同一α統合（+3,000円・内訳なし）／全null内訳抑止／トグルで展開解除／自動配分の推奨基本α値=履歴ベース手計算一致（ok・参考バッジなし）＋注記「推奨α不明1件」／OS値編集→シミュα 8円→6円追従／**不算入＋旧形式レコード混入でもpool 3件・推奨値不変（除外が効く）**・React警告なし。

### 2026-07-04b 株数シミュ: 差額も（）外/（）内の2値表示に（行/合計行/下部バー/KPIカード）
- **差額の（）内側**: 従来・シミュ列は（）外（（）内）併記済みだったが差額は（）外のみだった → 4か所すべてに追加。行=`diffRef=(m.cfgRef||0)-(m.baseRef||0)`を`_mtPnlNode2(diff, diffRef)`で表示／合計行・下部バー=`uplRef=cfgRef-baseRef`（`_mtBar`に`uplRef`引数追加・`_in(upl, uplRef)`）／KPI差額カード=`_uplManRef=manCalc.sumRef-_convMan.sumRef`（通算損益カードと同じ17px同色で（）併記）。**表記ルールは既存と同一＝（括弧内）は（）内合計同士の差額で、（）外差額と同値（ref差0）なら括弧非表示**。
- **sw.js**: `APP_CACHE` v23→v24。検証: esprima+V8構文OK・実マウント（△記録・α0×300株+α20×500株）で行/合計行/バー/KPIすべて「-1,700円（-2,100円）」＝手計算一致（（）外=−1,200−500／（）内=−600−1,500）・ref差0ケースは括弧非表示・React警告なし。

### 2026-07-03v 損益計算のH1/H2期待度を「足固定(_epExpAt)」に統一＝シミュでαを上げEPが前進してもH2×の足を保有算入しないよう修正（ユーザー報告バグ）
- **不具合（ユーザー報告）**: 株数シミュで採用αより高いαを当てると、EPが前の足へ前進し、**元々「H2＝×」と記録した足が新しい"H1"扱いになって保有益を算入**していた（例06/18: OS1=5→OS2=7→OS3=10・H1○H2×・採用α5でEP=OS1・H1=OS2→+1,500／シミュα6でEP=OS2に前進しH1=OS3（本来H2×）を+2,300で算入）。「最高値」表示は足固定で7止まりなのに損益はOS3を算入する矛盾。
- **原因**: 足ごとの期待度を「記録時EP位置」で固定する`_epExpAt`（2026-07-03作成）が**最高値表示等にだけ使われ、損益計算(`_elHold1TotParts`/`_elHold2TotParts`/`_elH1HeldBase`)では生の`s.holdExp`/`s.hold2Exp`を直接参照**していた＝αでEPが動くと別の物理足に誤適用。
- **修正（app-05.js）**: `_elHold1TotParts`・`_elHold2TotParts`・`_elH1HeldBase`が、`_r=_epResolve(s,alpha)`で解決したEPに対し**`_epExpAt(s, _r.epIdx+1)`（H1）/`_epExpAt(s, _r.epIdx+2)`（H2）**を期待度として見るように変更（v2＋α有りのみ。v2以外/α無しは従来どおり生の記録値）。**採用α（EP不動）では`_epExpAt=s.holdExp/s.hold2Exp`で完全に不変**＝本日の損益データ欄・週間・記録帳の既定表示は値が一切変わらない。αを変える分析（株数シミュ・α感応度カーブ・α意思決定表・損切り値別シミュ等）だけが「元々×だった足は×扱い（EP想定額にフォールバック）」に正される。AskUserQuestionでユーザーOK。
- **sw.js**: `APP_CACHE` v21→v22。検証: `new Function`構文OK＋実関数テスト＝報告例06/18はシミュα6が+2,300→**+1,600**（EP=OS2で手仕舞い＝EP想定額(6−(−10))×100）・従来α5は+1,500不変。**採用αでの無影響を50バリアント（holdExp×hold2Exp×EP2種）で不変条件`_epExpAt@採用α===s.holdExp/hold2Exp`ミスマッチ0で証明**。

### 2026-07-03u 株数シミュのKPIはみ出し修正＋マスター表の列整理（実現削除・改名・差額を必ず数値化・合計は下部のみ）
- **KPIカード（`_card`）**: 文字はみ出し修正＝幅拡大（flex `1 1 110px`→`1 1 148px`・minWidth 105→138・padding広め）＋値を折返し可（whiteSpace normal・`wordBreak:keep-all`で数字は途中改行しない）。通算損益の（）内も同サイズ17pxのまま折返し可に（外span normal・内span nowrap+inline-block＝(）外/（）内の境界でだけ改行）。KPIが2行に回り込んでOK（ユーザー了承）。差額カードの副文言「シミュ−実α単独」→「シミュ−従来」。
- **マスター表（`_kbMasterTable`）**: ①**実現列を削除**（ユーザー要望＝不要）。②列名変更「実α単独」→**従来**／「シミュ」→**シミュレーション**／「差」→**差額**（`_mtBar`の「実際のα単独」→「従来」も）。③**差額を必ず数値化**＝旧`(cfg!=null&&base!=null)?差:null`を「両方—なら—・片側だけ数値ならその値・両方あればシミュ−従来」に（ユーザー例: 従来+100/シミュ— → 差額+100）。④**合計は下部だけ**＝先頭の`_sumRow("h")`（thead内合計行）と先頭の緑バー`_mtBar(...,false)`を削除、tfootの`_sumRow("f")`＋下部の`_mtBar(...,true)`のみ残す（`_mtBar`ラベルは「合計（再掲）」→「合計」に）。列削減に伴い合計行colSpan 7→6・展開明細colSpan 11→10・テーブル枠は上角丸め+下枠なし。手動の`cfgLabel`「シミュ・N株」→「シミュレーション・N株」。
- **sw.js**: `APP_CACHE` v20→v21。検証: `new Function`構文OK＋実レンダーでマスター表ヘッダ＝日付/OS連鎖/E/推奨α/採用α/シミュα/**従来/シミュレーション/差額**（実現なし・10列=本体10セル一致）・thead合計行なし（tfootのみ）・下部バー「合計」「従来」・差額が片側—でも数値（両方あればシミュ−従来＝例 −6,000−(−4,400)=−1,600）を確認。**デプロイ確認はユーザー指示時のみに変更（[[feedback_github_pages_check]]更新）**。

### 2026-07-03t 株数シミュの推奨αを日別ページ・記録フォームと一致（母数をシグナル別→銘柄全体へ）＝ユーザー指摘の値ズレ修正
- **不具合**: シミュの「推奨α」列（記録日ごと・`recoOf`）が日別ページの「今日の推奨」／記録フォームの推奨基本αと値が違う。原因＝**母数の範囲**: 日別ページ`_elBaseAlphaDayBlockV2`・記録フォーム`_refBaseAlpha`(app-05:5509)は**銘柄全体（全シグナル・`r.stock===銘柄`）**で算出するのに対し、シミュ`_elKabuRecoBaseFn`は`baseRecs=_selSigRecs`＝**そのシグナルだけ**。加えて窓の選び方も違った（日別=直近50→100→全期間で最初に非null／シミュ=okを優先）。ユーザーが実際に記録時に見て使う推奨α（記録フォーム＝銘柄全体）が正準＝AskUserQuestionで「銘柄全体に合わせる」を採用。
- **修正（app-06.js）**: ①`_elKabuRecoBaseFn`を`_elBaseAlphaDayBlockV2`の見出しロジックと**完全一致**に書き換え＝`baseRecs`を前日まで(look-ahead回避)で日付順に並べ、直近50(`_EL_PERIOD_COUNTS[1]`)→100→全期間の順で最初に`_elBaseAlphaA().pick.alpha!=null`の窓を採用（`_elPeriodWindows`＋ok優先を廃止）。②シミュ呼び出し(`EntryLogView`)の`baseRecs`を`_selSigRecs`→**`_isAllStock ? _selSigRecs : allRecs.filter(r=>r.stock===_selStock)`**（銘柄全体）へ。`baseRecs`はシミュ内で推奨α算出（`recoOf`/`_recoBasePick`/`recoSig`）にしか使わないので影響は「推奨α」列・手動「推奨基本α値」方式・自動配分の第2取引/推奨基本α表示のみ（シミュ母数`recs`は従来どおりシグナル別）。コメント2箇所更新。
- **sw.js**: `APP_CACHE` v19→v20。検証: `new Function`構文OK＋実レンダーで`_elKabuRecoBaseFn(銘柄全体)(記録日)`＝日別ページ見出しロジックの独立再現と**完全一致**（2データセットで`match:true`）を確認。

### 2026-07-03s 株数シミュ手動ラダー: α値欄に▲▼(±1)＋横スクロールヒント削除＋KPI拡充（差額/勝率/損切り率%/1株あたり損益）
- **app-06.js `_elKabuLadderSimV2`（手動ラダー）**: ①**α値入力欄（`off`）に▲▼ステッパ**を追加＝`_stepOff`（**±1**・`_stepBtn`流用・絶対値は0未満不可/推奨α±Xはマイナス可・functional setState）。株数欄の±100(`_stepCum`)と対で、新規記録画面と同じ縦▲▼。
- **横スクロールヒント削除**: `_HScrollBox`に`plain`プロップ追加（trueで早期return＝ロック無し・「👆タップで横スクロール」ピル無しの素の`overflowX:auto`）。`_elOsTradeMini(recs,aiOf,opts)`に第3引数`opts`追加し`opts.plain`を`_HScrollBox`へ伝播。**対象取引リスト**の呼び出しを`_elOsTradeMini(pool,aiOf,{plain:true})`に＝ヒント表記を消去（他の`_elOsTradeMini`呼び出しは従来どおりヒントあり）。
- **KPI拡充**（手動カード）: `_pnlNode2`の代わりに**通算損益の（）内損益を（）外と同じサイズ(17px)・同色(`_elPnlColor(main)`)**でインライン描画（従来は9〜11px灰）。**「上乗せ」→「差額」に改名**（`_mtBar`）。新規KPIカード＝**差額**（`_uplMan`=シミュ−実α単独＝`_baseManCalc`で総株数を採用α単建てした基準との差・`_mtBar`の差額と一致）／**勝率**（建玉あり中`recPnl>0`の割合%・≥50%緑）／**損切り率**（`stopRecN÷builtRecN`%＋件数を副に併記＝旧「損切り取引あり」カードを置換）／**1株あたり損益**（`sum÷_manTot`・小数1位）。追加KPIはAskUserQuestionで勝率/損切り率%/1株あたり損益を採用（最大DDは見送り）。
- **sw.js**: `APP_CACHE` v18→v19。検証: `new Function`構文OK＋実レンダー（合成6記録・abs方式選択）＝α欄▲▼出現・対象取引リストにヒント無し・KPI（差額/勝率/損切り率/1株あたり損益）表示・_mtBar「差額」/「上乗せ」消滅を確認。

### 2026-07-03r 株数シミュに対象取引の期間絞り込み（本日〜全期間）＋対象取引リストを先頭表示
- **app-06.js `_elKabuLadderSimV2`**: 対象取引記録を**期間で絞り込み**（`period` state・既定"all"）。選択肢＝**本日/1週間/1か月/3か月/6か月/1年/全期間**。位置＝手動ラダー/自動配分トグルの**上**（`head`の先頭に「対象期間:」ピル行を追加・`_pill`流用・teal）。絞り込みは記録日基準（`_periodRecs`＝本日は`r.date===todayStr()`／相対は`todayStr()`から`setDate/setMonth/setFullYear`で遡ったcutoff以降／全期間は無制限）→`pool`は`_periodRecs`に追加α母数トグルを適用。**推奨α（`baseRecs`/`recoOf`）は各記録日の履歴で別途算出するため期間絞り込みの対象外**（look-ahead整合を維持）。
- **対象取引を先頭表示**: 期間選択後、`head`の直後・結果（手仕舞い注記/ラダー）の前に「対象取引（N件）」＋`_elOsTradeMini(pool, aiOf)`（本日の損益データ欄と同じ詳細表）を`maxHeight:300`スクロールで表示＝ユーザー要望「選択したら対象取引がまず表示される」。
- **sw.js**: `APP_CACHE` v17→v18。検証: `new Function`構文OK＋実レンダー（合成6記録＝今日/−3/−10/−40/−100/−200日）＝期間ピルがトグルの上・対象取引リストが結果より前・絞り込み動作（全期間6→本日1→1か月3→全期間6）を確認。

### 2026-07-03q 株数シミュ マスター表を推奨α/採用α/シミュαの3列に分離＋手動ラダーに株数▲▼ステッパ・リセット・未選択初期状態
- **app-06.js `_kbMasterTable`（🧮シミュ・手動/自動共用）**: 2026-07-03pで「シミュα」→「推奨α」に改名した列を撤回し、**3列に分離**＝列順「E→**推奨α→採用α→シミュα**→実現…」。**推奨α**（新規列・`m.recoA=recoOf(記録日)`＝その記録日時点の推奨基本α・青#0369A1）／**採用α**（`alphaNode`＝実際の採用α・基本+浮+追加内訳）／**シミュα**（`m.simA`＝その配分が各記録で使ったα・teal#0F766E）。列追加に伴い合計行 colSpan 6→7・展開明細 colSpan 10→11・table minWidth 620→680。recoAは`recoOf(r.date)`（`_elKabuRecoBaseFn`・既にrecoRefキャッシュ）を`mrecs`に追加。
- **手動ラダー（`_elKabuLadderSimV2`）**: ①**株数（累積）入力に▲▼ステッパ**（新規記録画面と同じグローバル`_stepBtn`・`_stepCum`で**±100**・長押しリピート・functional setStateで多重加算対応）。②**各取引にリセットボタン「↺ リセット」**（`_upd(i,{method:'',off:'',cum:''})`で条件を無に）。③**初期状態を「何も選択していない」に**＝初期`rows`を`[{method:'',off:'',cum:''}×2]`（未選択2行）。方式`<select>`に「（未選択）」オプション追加（未選択時グレー表示）・未選択の間は入力欄を出さず「入力方式を選択」ヒント表示。`_manTiersOf`は未選択(method空)を建てない（`else if reco`＋`else a=null`に修正）・`_ladderPrev`/`_manTot`も未選択行を除外。
- **sw.js**: `APP_CACHE` v16→v17。検証: `new Function`構文OK＋**実レンダー**（vendor+app01〜06を注入し`_elKabuLadderSimV2`をReactDOMでマウント→合成6記録）＝初期は未選択2行・（未選択）/↺リセット/ヒント表示、方式選択で▲▼ステッパ出現、株数入力で3列表（ヘッダ 日付/OS連鎖/E/**推奨α/採用α/シミュα**/実現/実α単独/シミュ/差・11列=本体11セル一致・推奨α5円/採用α9円/シミュα5円）を確認。

### 2026-07-03p 株数シミュ マスター表「シミュα」列を「推奨α」に改名＋採用α列の右へ移動
- **app-06.js**: `_kbMasterTable`（🧮 シミュタブのマスター表・手動/自動 両モード共用）のヘッダとボディで列名「シミュα」→「推奨α」に改名し、列順を「E→**採用α→推奨α**→実現…」に変更（従来は E→推奨α→採用α）。ヘッダ(`_mtTh`)とボディ(`_mtTd(alphaNode)`＝採用α と simA セル＝推奨α)を入れ替え。合計行は colSpan:6 領域内の入れ替えのため無改修。表示のみ・計算ロジック不変。
- 補足（この列の中身＝ユーザー確認済）: 「推奨α」列(`m.simA`)はその配分が各記録で使ったα。手動/自動とも第2取引が「推奨基本α値」方式のとき `recoOf(記録日)` ＝**その記録日時点の推奨基本α**（`_elKabuRecoBaseFn`→`_elPeriodWindows(baseRecs, 記録日, false)`＝前日まで・直近50→100→全期間の順で `_elBaseAlphaPick`）。**母数はシグナル別**（`baseRecs=_selSigRecs`＝銘柄×シグナル）で、日別ページの銘柄別記録テーブル/取引テーブル（`_elBaseAlphaPeriodBlockV2`＝銘柄のみ・全シグナル合算・表示日1点）とは**計算エンジンは同一だが母数と基準日が異なる**。
- **sw.js**: `APP_CACHE` v15→v16。検証: `new Function`構文OK・「シミュα」残0・ヘッダ順 採用α→推奨α を確認。

### 2026-07-03o 浮き足加算α値を第3のα要素に昇格（基本α＋浮き足加算＋追加α）＝旧・追加α根拠「底抜け前足浮き（数値根拠）」の置き換え
- **app-05.js**: 新規トップレベル `_elUkiYes`/`_elUkiVal`/`_elUkiAdd`（signal.ukiUsed=〇×/ukiVal=前足浮き値の生値・実効加算=floor(浮き値/2)＝半額切捨て。合計採用α alphaVal に畳み込み済み＝下流の損益/EP計算は無改修）。`_DEF_ADD_REASONS`から「底抜け前足浮き」削除。`_elAlphaBreakdownNode`を3要素化（例（10+浮8+5）・整合チェック=base+uki+add）。EntryRecordForm: `fUkiUsed`/`fUkiVal` state＋浮き足行（**基本α行と追加α行の間**・エントリーシグナルに「底抜け水準線OS」（`data.custom.ukiSignalName`で変更可・既定固定文字列）選択時のみ表示・〇×→〇で浮き値入力→「→＋N円を加算（半額・小数切捨て）」表示）・合計α値バーを3要素内訳に拡張（案B）・`_fAlpha=_fBaseA+_fUkiAdd+_fAddA`・保存 ukiUsed/ukiVal・旧数値根拠欄（fReasonVal入力・addAlphaReasonVal保存・addAlphaNumericReason改名追従）を撤去。
- **app-01.js**: `migrateData`末尾に浮き足移行`_migUkiAlpha`相当（**フラグ無し条件ベース・冪等**）: 追加α〇＋根拠に底抜け前足浮き＋数値>0 → ukiUsed=true/ukiVal=数値・根拠から当該名除去・単独根拠→追加α×(addAlphaVal=null)／複合→addAlphaVal=旧値−半額(下限0)・**alphaVal=基本α＋半額＋新追加αに再計算**（基本α導出不能なら合計据え置き）・custom.addAlphaReasonsマスターから削除・custom.addAlphaNumericReason廃止。数値未入力の底抜け根拠は変換対象外（手動調整）。
- **app-06.js**: `_elHasNumReason`を signal.ukiUsed 判定へ載せ替え（`_EL_NUM_REASON`廃止・関数名は互換で据え置き）＝シグナル内サブタブ（表記「浮き足/その他」に改名）・推奨追加α母数除外・上乗せ幅/根拠別除外がそのまま新判定で機能。`_elBaseAlphaPick`の母数から**浮き足〇も除外**（旧・追加α〇として除外されていた挙動を維持）。乖離表`_elBaseAlphaSimpleBoardV2`: 種別バッジ3種（浮き足〇=緑/浮＋追α〇）・現実/推奨行とも＋浮き足加算（「浮N」小書き）。浮き足専用分析`_elFloatReasonSectionV2`: 母数=浮き足〇（旧: 追加α〇＋数値根拠）・浮き値=ukiVal・%別シミュを`Math.floor`（現行50%ルールと整合）・_baseOf/_addOfは浮き足加算込みで導出・見出し/注記を浮き足表記へ。期間別表などの説明文「基本αは追加α〇・浮き足〇以外が母数」に更新。
- **app-08.js**: `_EL_NUM_REASON`同期を削除。**sw.js**: `APP_CACHE` v14→v15。
- 帰結（ユーザー決定）: 過去の底抜け記録の採用α（alphaVal）は「基本α＋浮き値の半額」ベースに変わる＝EP判定・シミュ・乖離も新ルールで再計算。実現損益(item.pnl等)の保存事実は不変。記録帳の扱いは「現行分析の載せ替え」（推奨基本α母数組込みは将来案）。
- 検証: `new Function`構文OK（vendor+app01〜08+sw.js）。実関数テスト＝移行6ケース（単独/複合/他根拠のみ/×/数値なし/旧addAlphaReason文字列）・冪等・マスター掃除・`_elUkiAdd(17)`=8・内訳（10+浮8+1）/（未選択）優先・`_elBaseAlphaPick`の浮き足/追加α除外・浮き足専用分析＆乖離表のレンダリング すべてpass（途中`_numReason`残存参照を検出→修正済）。実機確認はユーザー。

### 2026-07-03n 株数シミュの損益を本日の損益データ欄と同じ（）外/（）内方式に統一（案C・両方式併記）
- **app-06.js**: シミュの損益計算が期待度ブラインド（全記録H1保有＝△/×も満額算入で過大）だった問題を、本日の損益データ欄と同一基準へ統一。中核＝`_elKabuTierEval`のP&L行を`_elDynHold`→**`_elHold1TotParts(s,α,cut)`**（app-05・{main:（）外, ref:（）内差分}）に差し替え。返り値に`main100`（（）外＝○のみH1本算入・△/×/損切りはEP想定額）/`ref100`（（）内差分＝△・損切り済のみH1保有額との差）を追加（`pnl100`はmain100の別名で既存互換）。集計`_elKabuLadderCalc`に`recRef`/`sumRef`、自動配分オプティマイザ（インライン）に`_refSum`/combo`sumRef`を追加。表示＝マスター表の「シミュ」「実α単独」列・上下合計バー(`_mtBar`)・合計行(`_sumRow`)・取引内訳(`_mtTierNodes`)・手動「通算損益」カード・自動★最適/ランキングで**「（）外（（）内）」併記**（`_mtPnlNode2`/`_pnlNode2`新設・（）内は△/損切り済がある時だけ括弧表示）。「差」「上乗せ」は（）外基準。脚注も期待度ブラインド→（）外/（）内方式の説明に差し替え。AskUserQuestionで案C採用。検証: `new Function`構文OK。

### 2026-07-03m 株数シミュ マスター表に「シミュα」列追加＋「この配分」→「シミュ」改名
- **app-06.js**: `_kbMasterTable`に、その配分（シミュ）が各記録で実際に使ったα値 `simA`（tierの`c.t.a`＝「推奨基本α値」方式なら`recoOf(日付)`・複数tierは「/」連結・無ければ「—」）を算出し、**採用αの左に「シミュα」列**を追加＝この配分の損益が実α単独（採用α）と違う理由（日々再計算した推奨基本α≠保存済み採用α・初期記録はrecoOf=null→建たず「—」）を可視化。列見出し「この配分」→「**シミュ**」・手動バーのラベル「この配分・N株」→「シミュ・N株」に改名。合計行colSpan5→6・展開行colSpan9→10。ユーザー要望。検証: `new Function`構文OK。

### 2026-07-03k 補強: 新規エントリーフォームにOS3到達期待度（os3Exp）入力欄を追加（2026-07-03iの残タスク完遂）
- **app-05.js**: `EntryRecordForm`に os3Exp を入力・保存できるよう3点追加＝①state `fOs3Exp`（`useState(initSig.os3Exp||null)`・os2Exp stateの直後）②OS3列（`_legCol("OS3",…)`）に**EP=OS3の時だけ**「到達期待」ボタン行（`_ef.epIdx===2 ? _row("到達期待", _expB(fOs3Exp, setFOs3Exp, fOs2Exp==="×"), true) : null`＝OS1/OS2到達期待と同形・前段OS2が×なら自動×のdisabled）を高値/確定値の後・H1/H2期待の前へ挿入③保存に `sig.os3Exp = (_efS.epIdx===2) ? (fOs3Exp||null) : null`（EP=OS3の到達足のときだけ保存。EP≠OS3ではOS3はホールドでholdExp/hold2Expが担うのでnull）。編集時はstate初期値でinitSigから復元。これで2026-07-03iで配線済みの`_epLegs`(OS3 leg exp=s.os3Exp)/`_epExpAt`が実データで機能＝株数シミュでαを下げEPが手前化した時、元OS3足がその到達期待度をH期待度として表示。
- 検証: app-05はJScript非対応（既存・HEADでも同エラー）のため、CORSサーバ＋ブラウザ`new Function`で全文パースOK（構文エラー0）＋3編集が各1件で存在を確認。表示・保存の最終確認はユーザーが実機で。

### 2026-07-03j 株数シミュのデッドコード整理（案A=マスター表刷新で未使用化した4関数を削除）
- **app-06.js**: `_elKabuLadderSimV2`内の定義のみ・呼び出し0件の4関数を削除＝旧比較カード`_compareCard`＋専用セル`_cmpCell`＋同株数基準`_baselineAt`（→`_mtBar`が内部で`baseCalc`直接計算に置換）／旧「記録ごとの内訳」テーブル`_kbDetail`（→マスター表の展開行`_mtTierNodes`に置換）。いずれも2026-07-03h（案A刷新）で置換済み。`_origPnl`/`_mtBar`/`_mtTierNodes`/`_elKabuLadderCalc`/`_elKabuTierEval`/`_notesLine`は生存＝残す。表示・ロジックとも変化なし（純粋なデッドコード除去）。検証: Grepで4関数の呼び出し0件を再確認＋`new Function`構文OK。

### 2026-07-03i シミュでEP移動時の期待度を「記録時EP基準」で足に固定（案A・表示修正）
- **app-05.js**: 共有ヘルパー `_epExpAt(s, i)` を新設＝物理足iの期待度を記録時EP位置(`_epOwnAlpha`のαでEP判定)で固定割当（OS1/2＝α到達期待度os*Exp／記録時EP直後1本目=holdExp・2本目=hold2Exp／それ以外=leg.exp・無ければnull）。`_epOsChainCell`(旧3817)の期待度選択を`(i===epIdx+1?holdExp:...)`→`_epExpAt(s,i)`に変更＝シミュでαを下げEPが手前にずれても、新たにEP後ホールド化した元OS足に「記録時の別足用holdExp」でなく、その足自身の期待度を表示。`_epLegs`のOS3 legに`s.os3Exp`を配線（補強os3Exp用・現状フォーム未対応で不活性）。
- 据え置き＝OS値打ち切り側(`_elOsMaxFiltered`/`_elOsMaxCapped`/3466)の同型パターンは変更せず（採用αでは`_epExpAt`と同値で無変化・シミュ表示のOS連鎖には出ない・OS値集計を動かさない）。期待度はP&L計算(`_elDynHold`等・株数シミュ)に不使用＝損益不変。
- 前提訂正（調査Workflow）＝α到達期待度はOS1/2のみ(os1Exp/os2Exp)・OS3にはos3Expが元々無い・OS3以降の足の期待度はholdExp/hold2Expが「記録時EPからの相対」で担う。ユーザー選択=案A+補強。**残＝補強（新規エントリーフォームにOS3到達期待os3Exp入力欄を追加：EP=OS3記録でOS3がシミュで手前ホールド化した時の欠測を埋める）は別タスク（app-05フォーム＋2保存経路＝JScript非検証のため集中セッションで）**。検証: app-05はJScript非対応(既存・HEADでも同エラー)のため編集3件を目視でカッコ均衡確認。

### 2026-07-03h 株数シミュ「🧮 シミュ」タブを案A=マスター表レイアウトに刷新（記録詳細＋シミュ3列＋上下合計）
- **app-06.js**: `_elKabuLadderSimV2`に`_kbMasterTable(cfgCalc, cfgLabel, nShares)`＋補助`_mtBar`/`_mtTh`/`_mtTd`/`_mtPnlNode`/`_mtTierNodes`＋state`mtExp`を新設。1枚の表＝本日の損益データ欄準拠の列（日付/OS連鎖(期待度)`_epOsChainCell`/E`_epECell`/採用α`_elAlphaBreakdownNode`/実現`_elSignedVal`）＋シミュ3列（実α単独=採用α単建ての`_elKabuLadderCalc`recPnl／この配分=cfgCalc.recPnl／差）。行タップで取引内訳を展開（`mtExp`・元index基準の安定キー`oi`）。合計は上下の`_mtBar`（#0F766E）＋表内ヘッダ/フッタ合計行の計4か所。手動＝`_kbMasterTable(manCalc,…)`で旧`_compareCard`＋`_kbDetail`折りたたみを置換。自動＝`_selCb`（autoExp選択 or best）の配分をマスター表表示・ランキング行はインライン展開廃止しautoExpで選択（ラベル「▷ 表示/● 表示中」）。mtExp（マスター表展開）とautoExp（ランキング選択）は別state。
- 損益色＝当アプリ慣習（利益赤/損緑・`_elPnlColor`）。列多いためモバイルは`overflow-x`＋`minWidth620`。
- 決め方＝Workflow（調査3並列→設計4案→統合3案）＋show_widgetモック3案提示→**ユーザー選択=案A**。実装後にWorkflow敵対的レビュー3観点＝実バグ無し（「ソート後キー不安定」はstable sortで誤検出と判定・保険で元index基準キーに堅牢化）。残=デッドコード`_compareCard`/`_cmpCell`/`_baselineAt`/`_kbDetail`（別タスクで整理予定・害なし）。検証: `new Function`構文OK。

### 2026-07-03g 株数シミュをα値タブ④から独立タブ「🧮 シミュ」へ昇格（深掘りの右）
- **app-06.js**: `EntryLogView`の`_tabs`（銘柄選択時）末尾に`["sim", "🧮 シミュ"]`を追加＝深掘りの右。`view === "sim"`分岐を新設（ゾーン見出し＋`_elKabuLadderSimV2`・空ガードはα値タブと同形＝`_selSigRecs`）。α値タブの`_alphaSubs`から④株数シミュを除去（①〜③に純化）・`_alSel === "kabu"`分岐を削除（旧保存alphaSub="kabu"は`_alSel`がbaseへフォールバック＝無害）。母数は不変＝recs=`_selSigRecsScoped`（内訳スコープ）/baseRecs=`_selSigRecs`（シグナル全体）。
- ユーザー相談（場所で悩み）→AskUserQuestion（案A独立タブ推奨・タブ名「🧮 シミュ」）＋show_widgetモック2案で確定。検証: `new Function`構文OK・"kabu"残存はコメントのみ。

### 2026-07-03f 株数シミュ④ 自動配分の監査＋「元の損益」比較カードを追加（自動/手動両モード）
- 監査結果: 自動配分ロジックは**内部整合・損益バグ無し**（総当たりの合計損益＝展開「内訳」の合計／1段損益は`_elKabuTierEval`→`_elDynHold`で手動・全分析と同一／母数は`_v2recsAll`＝`_elInclTotal`適用済で他分析と一致／組合せ重複排除・推奨α不明の扱いも一致）。設計上の注記（バグでない）＝①第2取引αは記録ごとの日付時点推奨（列見出しは「推奨α」一語）②第1取引α上限は単一の推奨基本α−1なので日付時点推奨<の記録で「第1>第2」の深さ逆転あり（独立ポジション計算で損益は正）③「最適」は通算損益最大のみ＝構造的に低α・全展開へ寄る（リスクは損切り列のみ）④手動＝累積／自動＝配分(加算)でαが非単調の端でのみ差。
- **app-06.js**: `_elKabuLadderSimV2`に比較カード`_compareCard(simSum, simLabel, nShares)`＋セル`_cmpCell`＋同株数基準`_baselineAt(n)`（各記録を実際の採用α`aiOf(r).alpha`でn株・単建て＝`_elKabuLadderCalc`流用）＋`_origPnl`（母数のsigned realizedPnl合計・`_elIsEntered`/`_elSignedVal`＝実際の実現損益）を新設。自動＝`autoRes.best.sum`(nShares=totalN)／手動＝`manCalc.sum`(nShares=最大累積`_manTot`)で「実際のα単独／シミュ配分/上乗せ(シミュ−実際のα)」＋元の損益（実際・参考）を表示。スケール差（シミュ=総株数／実現損益=実際株数）を明示し誤解回避。
- ユーザー選択（AskUserQuestion）＝レイアウト案A(同株数比較＋元の損益2段)・比較基準=実際に採用したα単独。show_widgetモック提示。検証: `new Function`構文OK。

### 2026-07-03e 見出し下の定型説明文を全画面で非表示（「※」注記は残す）
- **app-06.js / app-04.js**: 見出しヘルパー（app-06 `_secH`・`_h`×2／app-04 `_hdr`）を「subが※で始まる文字列の時だけ表示」に変更＝記録帳・DayView分析の全セクション見出しの灰色説明を一括非表示・※注記/補足のみ残す（`(sub && typeof sub === "string" && sub.indexOf("※") === 0)`）。
- **app-06.js**: 記録帳の導入文（α分析導入・シグナル軸バナー・内訳バナー）＋α値タブのゾーン見出し説明（基本α/追加α/株数シミュ/共通ツールの4ゾーン・推奨値要約`_alBaseSum`/`_alAddSum`は残す＝subをnull/要約のみに）＋成立率目安の説明divを削除。
- **app-04.js**: DayView「📊α比較・深掘り」の見出し説明（stale＝理想α/期間推移に言及）を削除。
- 残したもの（ユーザー方針＝※は残す・操作/入力ヘルプは温存）: 「※」注記（5分足補足等）・設定画面のメンテ操作ヘルプ・入力フォームのα説明/ラベル・空状態メッセージ・カードのキャプション（KPIカードsub）。
- ユーザー要望（範囲＝アプリ全体・「※」は残す）。app-06は`new Function`構文OK。app-04はJScript非対応（既存の相性問題・HEADでも同エラー）のため編集2件はカッコ対応を目視確認（`_hdr`は条件ラップのみ・キャプションは1子要素＋カンマ削除）。

### 2026-07-03d 株数シミュ④手動ラダー: 取引ごとに入力方式（絶対値/推奨α±X/推奨基本α値）を選択可能に＋「基準」トグル廃止
- **app-06.js**: `_elKabuLadderSimV2`の手動ラダーを再設計。グローバルな「基準」トグル（`baseMode`/`baseOff`＝絶対値/推奨α±X）を廃止し、各取引（第N取引）が独立に入力方式`method`を持つ（`rows`=[{method,off,cum}]）。方式＝abs(絶対値でα○円)/reco(推奨α±X)/recobase(各取引日の推奨基本α値でN株・α入力なし)。`_manTiersOf`は記録ごとに各取引の実効α（abs=off / reco=推奨α+off / recobase=推奨α）を算出→α昇順ソート→累積差分で積み増し（reco系で推奨不明の取引はその記録では建てない）。行内の方式は`<select>`で変更、「＋取引を追加」は縦並びピッカーで方式選択（`addPicker` state）。旧「＋段を追加」の直し漏れも解消。
- ユーザー要望（案A＋取引ごと選択・追加時は縦並びピッカー）。show_widgetモック2回で確認。検証: `new Function`構文OK。

### 2026-07-03c 株数シミュ④ 推奨基本α値の表示＋「段N」→「第N取引」改名＋自動配分の第1取引αを0〜推奨基本α未満に
- **app-06.js**: `_elKabuLadderSimV2`。①自動配分に「推奨基本α値＝〇円」を表示（recoRefに`_elBaseAlphaPick(baseRecs)`を同梱キャッシュ＝①基本αタブと同じ単一値・status na時は「参考」）。②自動配分の第1取引α探索上限を固定0〜20→`_s1AlphaMax`=推奨基本α−1（＝推奨基本α未満・推奨不明時のみ0〜20フォールバック）。③UI表記「段1α/段1株/段2株(推奨α)」→「第1取引α値/第1取引株/第2取引株(推奨α)」、手動ラダーの「段N」→「第N取引」、内訳表ヘッダ/注記/最適配分サマリー/脚注の「段」も「取引」へ統一（`_kbDetail`/`_notesLine`は手動・自動で共有）。内部コメントの「段」＝tierは据え置き。
- ユーザー要望。検証: `new Function`構文OK。

### 2026-07-03b 集計タブ銘柄別パネル: 追加α母数トグル〇で基本α詳細を折りたたみ＋推奨追加α詳細データを新設
- **app-06.js**: `_elAddAlphaDetailV2(recs, aiOf)`を新設＝`_elBaseAlphaDetailV2`の追加α版（結論バー＋加算値別の総当たり[基本α＋1〜30円ごとの到達率/件数/損切り率/H1勝率/想定損益・★＝推奨]＋読み取り）。母数＝追加α〇（数値根拠=底抜け前足浮きは除外）で`_elAddAlphaReco`/`_kpiAdd`と一致。想定損益＝ΣH1損益（`_elBaseAlphaEval.pnl`＝`_elSimPnlByDay.sum`同値を流用）。
- `_groupPanel`の「🔬推奨基本α詳細データ」を条件分岐化＝`!_floatMode && osDistFil==="yes"`のとき基本α詳細を`_SNCollapse`で折りたたみ（要約はKPIカードに常時表示・母数固定`_baRecs`は不変）＋その下に推奨追加α詳細をフル表示。×+未選択/全記録/前足浮きタブは従来どおり基本α詳細をフル表示。
- ユーザー選択（AskUserQuestion）: 基本α詳細=折りたたみ（簡略版でなく）／追加α詳細=基本と同じ総当たり表を新規（既存`_elAddAlphaSectionV2`流用でなく）。
- 検証: `new Function`構文OK。

### 2026-07-03 OS値分布ヒストを0円から1円刻みに＋推奨基本α詳細データ表に0円行を追加
- **app-06.js**: `_elOsHistV2`の「0〜4円」帯を0/1/2/3/4の個別バーに分割（共有部品＝集計タブ「OS値の分析」/未達タブ「最高値の分布」/銘柄別パネル「OS値分布」の全3か所）。▲マーカーのキー対応も0〜24=個別バー（`String(markVal)`）に更新。25円〜は従来どおり帯（クリックで内訳展開）。
- `_elBaseAlphaDetailV2`のα別総当たり表を1〜20円→0〜20円に（`_lowSweep`を`[1,2,3,4]`→`[0,1,2,3,4]`・ラベルも「0〜20円」）＝集計タブ銘柄別パネル＋α値タブ①基本αの2か所に反映。
- 検証: `new Function`構文OK。commit 16832b7でpush済。

### 2026-07-02j αシミュレーター（独立機能）を全削除（ユーザー要望・既存の損益データ表の行αシミュ＋一括αと重複のため）
- **app-06.js**: `AlphaSimBody`／`AlphaSimulatorModal`／`_alphaSimBtn` の3関数を削除。記録帳見出しの`_alphaSimBtn`呼び出しも削除。**`_elOsTradeMini`は存置**（OS値別成績の展開・履歴ポップアップで使用／2026-07-02eのα値内訳＝基本+追加＋追加α〇黄ハイライトの修正はそのまま維持＝本日の損益データ欄と統一済）。
- **app-04.js**: DayViewのタブ配列から `["sim","🧪 シミュレーション",true]` を削除＋`tab==="sim"`の描画分岐を削除。
- **app-02.js**: WeeklyPnlPanel（今週の損益データ）見出しの`_alphaSimBtn`呼び出しを削除。
- **app-08.js**: App の `simInit`state／`window.__openAlphaSim`effect／`AlphaSimulatorModal`描画を削除。
- **sw.js**: `APP_CACHE` v13→v14。
- 備考: 下記2026-07-02e〜iのαシミュレーター関連の実装はこの削除で無効（履歴として残す）。**残存する「シミュレーション相当」＝本日/今週の損益データ表の行ごとα値・損切り値シミュ＋「一括 推奨基本α」（app-04・非永続）と、記録帳の推奨α/α別早見（集計）**。分割エントリー機能は完全に消滅（将来必要なら別途検討）。
- 検証: `new Function`構文OK（app-02/04/06/08）＋実アプリ起動でApp/DayView描画・sim識別子全undefined・_elOsTradeMini等の共有関数存置・DayViewに🧪タブ無しを確認、コンソールエラー0。

### 2026-07-02i αシミュ 各カードに「本日の損益データ欄」と同じ詳細行を常時表示（OS1〜3の上）
- **app-06.js**: `AlphaSimBody` の各記録カードに `_elOsTradeMini([r], _ai)` の詳細行（日付/時間/シグナル/α値[基本+追加内訳]/OS[連鎖＋最高]/E/取引/EP損益/H損益/実現損益＝本日の損益データ欄と同一）を**常時表示**。折りたたみ時（既定・6件以上）もヘッダ直下に見える＝一覧で詳細把握。展開時は詳細行を**OS1〜3の大きめ表示の上**に配置（順＝ヘッダ→詳細行→OS1〜3→分割エントリー→合計）。`detail`変数を追加し折りたたみ/展開の両returnに挿入。
- **sw.js**: `APP_CACHE` v12→v13。
- 検証: 実アプリ(3457)で7記録（既定折りたたみ）＝折りたたみカードに詳細行（α値/EP損益/H損益/最高/実現損益）表示・展開でEP損益(64)<OS1(296)<分割エントリー(338)<水準値(380)<合計(422)の順を確認、コンソールエラー0。

### 2026-07-02h αシミュ 分割エントリー列を1建て値α→5項目（株数/水準値/基本α/追加α/損切り）に拡張
- **app-06.js**: `AlphaSimBody` の分割エントリー列を、単一「建て値α」入力から**縦積み5項目**へ（上から 株数→水準値→基本α値→追加α値→損切り値）。既定は**実際の記録と同値**（`_tierDef`＝baseAlphaVal/addAlphaVal〇分/cutLine/levelPrice、旧記録はalphaValから逆算・株数は100）。tier構造 `{a}`→`{b,a,c,lv,sh}`。有効α=**基本α+追加α+水準線シフト(sim水準値−実水準値)**（OS記録が実水準線基準のため線移動を有効αに変換）、損切りはエントリーごと（`_entryCalc`）。P&L=`_elDynHold(s,有効α,その段の損切り)`×株数/100・○△×/損切×は結果。水準値は小数入力(`_toHankakuDecimal`)・シフト時は「線±N円シフト」注記。列幅116→120。`_miniStep`にdecimal引数追加・`_fieldLbl`新設。手仕舞い（H1）は記録どおりで不変。
- **sw.js**: `APP_CACHE` v11→v12。
- 検証: 実アプリ(3457)合成記録で 項目順・既定値(株数100/水準1200/基本3/追加2/損切10)・各項目の再計算(基本8→+1,200・追加0→+300・水準1198で線-2円シフト→+100・損切1で損切×-400・株数300で-1,200)・＋追加/🗑/↺・カード計/全体計を確認、コンソールエラー0。

### 2026-07-02g αシミュを分割エントリー版に全面刷新（単一α/記録ごと/段階の3モードを廃止し一本化）
- **app-06.js**: `AlphaSimBody` を全面書き換え。**期間タブ（最上部・下線タブ this日/今週/直近50/全期間）→銘柄タブ（ピル）→絞り込み（シグナル/追加α）** の順で母数を決める（「まず期間から」）。②以降＝**記録ごとのカード**（件数≤5で自動展開・6件以上折りたたみ`recOpen`）。各カード＝ヘッダ（日時/銘柄/シグナル/実際→シミュ/↺/✎）＋**OS1〜3を大きめ表示**（`_osBig`＝記録の実αでEP位置確定・値+期待度○△×/↑EP・`_vcol`色）＋**分割エントリー（横ならび列・各列に建て値α/株数の入力欄が縦に並ぶ`_entryCols`）**＝案B（各エントリーに建て値αを`_miniStep`で入力・株数±100・「＋」で列追加・2列以上は🗑）。**株数配分は記録ごと**（`recTiers`マップ・未設定=実α+100株が既定・↺で戻す）。各エントリー損益=**記録の損益計算どおり**`_elDynHold(s,建て値α,記録のcut)`×株数/100（手仕舞い変更不可）・○△×は`_elDynResult`/損切り。カード合計＋**全記録合計（実際→シミュ・差分・延べ株数）を上(sticky)と下(一番下)に表示**`_grandBarEl`。✎は`EntryRecordForm`モーダル（`save`必須）。**削除＝単一αモード・基本α別早見表(sweep)・旧記録ごとモード・旧段階エントリー(global tiers)・①母数ライブ一覧`_elOsTradeMini`呼び出し**（`_elOsTradeMini`関数自体は他所[OS値別成績/履歴]で使用のため存置）。
- **sw.js**: `APP_CACHE` を `sn-app-v10`→`sn-app-v11`（端末が新app-*.jsを確実に取得＝stale-while-revalidate対策）。
- 検証: 実アプリ(3457)に合成3記録をマウントし、期間/銘柄タブ切替・OS1〜3表示・分割エントリー＋/🗑/↺・建て値α/株数ステッパでの損益再計算（+300/+800→カード計+1,100・全体+2,500）・✎フォーム起動を確認、旧モード文言なし・コンソールエラー0。表示最終確認はユーザーが実機で。

### 2026-07-02f αシミュに「記録ごと」モード新設＝各記録の実値を既定にカード単位でシミュ
- **app-06.js**: `AlphaSimBody` に第3モード「記録ごと」（`simMode:"cards"`・トグルは単一α/記録ごと/段階エントリーの3並存）。③＝記録カード縦積み（レイアウトA+B自動＝件数≤5は全展開・6件以上は折りたたみ既定`_rcDefaultOpen`・ヘッダタップで開閉`recOpen`）。各カード＝ヘッダ（日付時刻/銘柄/シグナル/α実→シミュ/損益実→シミュ/実現損益/↺個別リセット/✎編集）＋縦フォーム行（水準線値・基本α・追加α・損切り＝「実際値表示→ステッパ±/直接入力(type=text+inputMode・`_toHankakuNum`/`_toHankakuDecimal`)/推奨・実際クイック」`_rcInRow`・**既定＝実記録と同値**（`_rcDef`＝baseAlphaVal/addAlphaVal(〇のみ)/cutLine/levelPrice・旧記録は合計αから逆算）・変更欄は枠色+黄背景）＋OS連鎖ライブ（`_epOsChainCell(s,有効α)`＝EP位置が入力に追従）＋手仕舞い深さピルEP/H1/H2（`_depPnl`＝`_elDynPlanned`/`_elDynHold`/`_elDynHold2`・既定H1）＋株数±100（既定100）＋足元4セル（EP/H1/H2損益 実→シミュ・選択深さに★・判定 実→シミュ`_judgeMark`）。**水準線値の変更＝線シフトΔ**（有効α=基本+追加+Δで再計算・OS記録値は元の線基準のため・シフト中は注記バッジ）。上書きは`recOv`マップ（key=`_rcKey`＝signal.id優先）・`_rcSim`が解決。②＝一括バー`_cardsBar`（推奨基本α/全±1/追加αなし・推奨/損切り推奨を全カードへ・↺全部実際値に戻す＝`_rcBulk`/`setRecOv({})`）。合計バー（実際→シミュ・株数/手仕舞い反映・差分円）を**カード群の上(sticky top0)と下**に配置`_rcTotBar`＋メトリクス4カード（到達率/損切り率/H1勝率/想定損益H1＝`_agg`をカードごとシミュ値で）＋α別早見`_sweepTableC`（基本α5〜20総当たり・追加α/損切り/線シフトは各カード値固定・**行クリック=全カードへ一括適用**）。✎編集＝`simEdit`stateで`EntryRecordForm`モーダル（`save`プロップ必須・無ければ非表示）。
- **app-06.js**: `AlphaSimulatorModal`が`save`を受けて`AlphaSimBody`へパススルー。
- **app-08.js**: App→`AlphaSimulatorModal`に`save: save`追加。**app-04.js**: DayView🧪タブ→`AlphaSimBody`に`save: save`追加。
- 検証: `new Function`構文OK（app-04/06/08）＋実アプリ(3457)で合成3記録マウント＝カード描画/ステッパ(α7→8)/手仕舞い★移動/↺個別・一括/全+1/線シフト(1200→1198でα7→5+注記)/折りたたみ/早見行クリック一括/✎フォーム開閉/単一α・段階回帰、全passコンソールエラー0。

### 2026-07-02e αシミュを銘柄タブ式に＋①ライブ一覧のα値内訳を本日損益データ表と統一
- **app-06.js**: `AlphaSimBody` の①の上に銘柄ピルタブ（`_stockTabs`＝全体`__all__`＋各銘柄・案A＝記録帳の銘柄タブと同形）を追加。母数`_stockOpts`（選択中期間の銘柄）＋選択中銘柄は常に表示（`_stkList`）・件数は`_byPeriod`基準（`_stkCnt`）。既存の①内「銘柄」ドロップダウンは役割重複のため削除（`stockFil`/`setStockFil`はタブが操作）。タブ切替`_pickStock`で②の手入力（`simBase`/`simAdd`/`simCut`）を空にリセット＝その銘柄の推奨（`_recBaseA`/`_recAddA`/`_recCutV`）が②へ自動入力。①見出しに「選択中：〇〇」を併記。既定は全体（`initial.stock||"__all__"`は不変＝呼び出し側が銘柄指定時のみその銘柄開始）。
- **app-06.js**: `_elOsTradeMini`（αシミュ①ライブ一覧／OS値別成績の展開／履歴ポップアップで共用）のα値セルを「本日の損益データ」表と統一＝`_elAlphaBreakdownNode(s, a)` の（基本+追加）内訳を追加＋追加α〇（`_elAddAlphaYes`）行は背景`#FEF3C7`ハイライト。OSの「最高」（`_epOsChainCell`→`_epOsMaxChainNode`）は元から表示済で不変。3呼び出し先すべてに反映。
- 検証: `new Function`構文OK（全app-*.js）。表示確認はユーザーが実機で。

### 2026-07-02d αシミュに段階エントリー（株数配分）モードを追加
- **app-06.js**: `AlphaSimBody` の②に「単一α／段階エントリー（株数）」モード切替（`simMode`）を追加。段階モード＝可変N段テーブル（`tiers`＝各段 {offset:水準線から+円, shares:株数}・±ステッパー`_step`・「＋段を追加」・2段以上は🗑削除）＋全段共通の損切り。各段のクイック入力＝推奨基本α（`_recBaseA`）/＋推奨追加（基本+`_recAddA`）/＋よく使う（基本+最頻addAlphaVal `_freqAdd`）。③は段構成を母数の各取引に当て `_ladderRec`＝段別損益（`_elDynHold`(off) per100 × 株数/100・到達/損切り/未達）＋記録ごとの計＋合計損益（現実の実現損益`_elSignedVal(realizedPnl)` vs シミュ合計・延べ株数）を表示。水準線`levelPrice`は損益未使用でα＝水準線からの円なのでoffsetをαとして再計算。非永続。単一αモードは従来どおり（現実vsシミュ/α別早見/記録明細）。
- 検証: `new Function`構文OK＋合成データで単一αモード（回帰）＋段階モード（トグルクリック→段テーブル/＋段追加/合計損益/記録別内訳）の描画を確認。

### 2026-07-02c αシミュ①に該当取引記録のライブ一覧を追加
- **app-06.js**: `AlphaSimBody` の①母数フィルタ内「→ 対象 N件」の直下に、選択中の母数`recs`を`_elOsTradeMini(recs, _ai)`（読み取り専用ミニ取引表）でライブ表示（marginTop6・maxHeight260のスクロール枠・recs空はnull）。期間/銘柄/シグナル/追加α状態を変えると`recs`が変わり即時更新。
- 検証: `new Function`構文OK＋合成データで①内に該当2件の取引行（時刻/シグナル/α/OS/損益）が描画されることを確認。

### 2026-07-02b αシミュレーターを日別ページの「🧪 シミュレーション」タブとして常設（本体を殻から分離）
- **app-06.js**: `AlphaSimulatorModal` を本体`AlphaSimBody`（①母数フィルタ/②条件/③結果の3セクションのFragmentを返す・殻なし）＋薄いモーダル殻`AlphaSimulatorModal`（`AlphaSimBody`をオーバーレイ＋×閉じるで包む）に分離。ロジック・計算は不変。
- **app-04.js**: DayViewのタブ配列(app-04:3773)に`["sim", "🧪 シミュレーション", true]`を「📋 取引」の右へ追加＋`tab==="sim" && React.createElement(AlphaSimBody, {data, initial:{date, period:"day"}})`をインライン描画（この日/今週/直近50/全期間を節内で切替＝「その週のシミュ」も可）。日別ページの本日/今週見出しに2026-07-02で付けた`_alphaSimBtn`（モーダル起動）はタブと重複するため撤去。
- 残す: モーダル(App/app-08 `window.__openAlphaSim`)＋`_alphaSimBtn`は app-02 WeeklyPnlPanel（ChartSection銘柄別）と app-06 記録帳ヘッダーで継続使用。
- 検証: `new Function`構文OK(app-04/06/08)＋合成データで`AlphaSimBody`インライン描画（①対象/③結果/α別早見・対象2件）＋モーダル殻描画を確認。

### 2026-07-02 αシミュレーター（独立モーダル）を新設
- **app-06.js**: `AlphaSimulatorModal({data, onClose, initial})`＝シナリオ型αシミュレーター（末尾に追加）。①母数フィルタ（期間 この日/今週/直近50/全期間・銘柄・シグナル(tag)・追加α状態 全部/〇/×のみ/未選択）②仮条件（基本α/追加α/損切りを±ステッパー＋推奨/理想ワンタップ＝推奨は`_elBaseAlphaPick`/`_elAddAlphaReco`/`_elCutPick`・理想は`_elIdealAlpha`/`_elIdealCut`の母数中央値）③結果（現実vsシミュのサマリー[到達率/損切り率/H1勝率/想定損益]＋α別早見[基本α5〜20を振り到達率/損切り率/H1勝率/件数/想定損益・★最大・行クリックで基本αに反映]＋記録明細[現実/シミュ2段で各記録のEP/H1/判定]）。母数＝`_elCollectAllSignals`→`_elFilterPeriod`等。集計は内部`_agg`（EP到達OS3まで・`_elDynPlanned`/`_elDynHold`/`_elPlanIsStop`/`_elHoldIsStop`）＋`_elBaseAlphaEval`/`_elSimPnlByDay`。非永続。`_alphaSimBtn(initial, label)`＝起動ボタン（`window.__openAlphaSim`経由）。
- **app-08.js**: App に`simInit` state＋useEffectで`window.__openAlphaSim(init)`を公開＋SettingsModalの後にモーダルを条件描画（`initial={period,date,stock,signal,addAlphaFil}`）。
- **起動ボタン配置**: app-02 WeeklyPnlPanel「📅今週の損益データ(銘柄)」見出し／app-04 DayView「📊本日の損益データ」「📅今週の損益データ」見出し／app-06 記録帳ヘッダー（📒エントリー記録帳の右）。各`_alphaSimBtn`でstock/date/periodを既定として渡す。
- 旧`VirtualAlphaCalc`（本日表内・単一α・旧計算式）は据え置き（別物）。
- 検証: `new Function`構文OK（app-02/04/06/08）＋合成データでモーダル全3セクション描画＋起動ボタン→`window.__openAlphaSim(init)`呼び出しを実マウントで確認。

### 2026-07-01f 推奨基本α「期間推移」セクションを全3か所から削除
- **app-06.js**: 推移グラフ`_elBaseAlphaTrendV2`の描画を全廃＝①集計タブ`_groupPanel`「🎯推奨基本α値（期間ごとの傾向）」②α値タブ基本αサブタブ「🎯推奨基本α 期間推移」③DayView`_elDayStockBenchV2`「📈推奨基本α 期間推移」(trendBlock)。各`_secH`＋グラフを除去（末尾要素はFragment/returnの閉じを調整）＋`_elDayStockBenchV2`の説明文とタブ概要コメントから期間推移の記述を削除。ユーザー指示（3か所すべて）。
- `_elBaseAlphaTrendV2`定義(1540)は呼び出し無しのデッドコードとして残置。推奨基本α詳細(`_elBaseAlphaDetailV2`)は各所に残す。
- 検証: `new Function`構文OK＋`_elBaseAlphaTrendV2`の描画箇所0件（定義とコメントのみ）。

### 2026-07-01e シグナル別パネルのOS値分布ヒストの棒クリックで取引一覧を展開
- **app-06.js**: `_groupPanel` のOS値分布ヒスト（`_elOsHistV2` 呼び出し）に `recs: _osFilRecs, aiOf: _ai` を追加＝各棒クリックでその帯（OS1〜3最高値＝`_elOsMaxAll`基準）の取引ミニ表（`_elOsTradeMini`）を直下に展開（`_elOsHistV2` 内蔵の `_histClickable` を有効化）。母数はvals（`_elOsStatsV2(_osFilRecs, _elOsMaxAll)`）と同じ `_osFilRecs`＝棒と展開内容が一致。25円〜の内訳展開は従来どおりトグルリンクで可能。
- 検証: `new Function`構文OK＋実マウントで6円バーをクリック→「OS 6円 の取引（2件）」ミニ表が展開することを確認（全22本クリック可能）。

### 2026-07-01d 本日/今週の損益データ表からOS値（中央/平均）列を削除
- **app-02.js**: WeeklyPnlPanel（今週の損益データ・単一銘柄）のサマリー表からOS値列（`_wkTh`ヘッダー＋`_sumRow`の`_td(_elOsMMCell(...))`セル）を削除。
- **app-04.js**: DayView/取引タブの「今週の損益データ」(`_wkRow`)と「本日の損益データ」(`_pbRow`)のサマリー表からOS値列（ヘッダー`_wkTh`/`_pbTh`＋各行のOSセル）を削除。展開行の`colSpan:12`は元々列数未満のクランプ運用のため変更不要。
- ユーザー指示。同パターンの本日/今週表に一括適用（[[feedback_apply_all_instances]]）。`_elOsMMCell`は記録帳(app-06)の分析表で継続使用のため定義は残置。明細(per-record)のOSチェーン列は対象外（サマリーの中央/平均列のみ）。
- 検証: `new Function`構文OK（app-02/app-04）＋「中央/平均」「_elOsMMCell」消滅を確認。

### 2026-07-01c 🔻底抜け表の乖離度を「理想の追加α」廃止→現実/推奨それぞれのOS差に
- **app-06.js**: `_elFloatReasonSectionV2` の乖離度列を刷新＝理想の追加α（`_elIdealAddForRec` winMin＝不要(0)/勝てず/+X円必要）の表示を撤去し、rowSpanをやめて2段それぞれに「到達最高OS−その段のα」を表示（現実行=`_devNode(osMax, 採用合計α)`／推奨行=`_devNode(osMax, 推奨合計α)`・＋到達/−未達）。ユーザー指摘「勝てず表現／理想が不要」への対応で論点ごと解消。idealPcts収集(下の📐%シミュ上限用)は不変。
- 検証: `new Function`構文OK＋実マウントで各行にOS差が出る・「勝てず/理想」非表示を確認。

### 2026-07-01b 推奨α・損切り・想定損益のEP到達判定を「OS2まで」→「OS3まで」に拡大
- **app-06.js**: EP到達の母数判定 `epIdx <= 1`（OS1/OS2）→ `epIdx <= 2`（OS1〜OS3）を4関数で統一＝`_elBaseAlphaEval`(推奨基本α/追加αの損切り率・H1勝率・到達率・合成スコアの母数)・`_elCutEval`(推奨損切り値)・`_elBaseAlphaDetailV2`の②母数集計・`_elSimPnlByDay`(想定損益ΣH1)。OS3でしか到達しない記録も「到達・分析対象」に含める。関連ラベル/コメントの「OS2まで/OS1〜2/OS1またはOS2」表記も「OS3まで/OS1〜3」へ統一(到達率フロア注記_EL_BASE_MIN_ERATE/_EL_ADD_MIN_ERATE・詳細データのインサイト文・推奨基本α期間推移の説明)。ユーザー承認で推奨損切り(_elCutEval)も一緒にOS3化。
- 期待度×(judge=x・見送り)の扱いは不変＝到達率(entered)の分子には入るが損切り率/H1勝率/想定損益/合成スコア(scN)には入らない(_elDynHold等がjudge≠okでnull)。実測 recX=entered1/scN0。
- デメリット(承知の上): 遅い(OS3)到達が母数に入り損切り率↑/H1勝率↓/想定損益悪化に振れうる・黒字ゲート(pnl>0)を割り推奨がna化しうる・到達率が甘くなり高αが候補に残りやすい・過去数値と不連続・推奨追加α/損切りも連動して変化。
- 検証: `new Function`構文OK＋OS3のみ到達の合成記録が entered1/scN1 で母数入り確認(旧は0)。

### 2026-07-01 🔻底抜け前足浮き表を現実/推奨2段へ刷新＋シグナル別パネルの母数トグルを全セクション追従
- **app-06.js**: `_elFloatReasonSectionV2`（🔻底抜け前足浮き）の上表を「%別・理想%分析」から**現実/推奨2段テーブル**へ全面刷新＝列＝日付(＋「記録」ボタンで`EntryLogCard`行内展開・`recCtx.expKey`で開閉)/種別/基本α/追加α(下に前足浮き値)/合計α/OS(=`_elOsMaxFiltered`＝OS1〜3・×で打ち切り)/乖離度(上＝`_elIdealAddForRec`の理想追加α〔不要(0)／勝てず／+X円必要〕と採用の過不足・下＝到達最高OS−採用合計αの`_devNode`)。推奨基本α=呼び出し元`_baPick`(`_elBaseAlphaPick`)を第5引数で受領／推奨追加α=前足浮き値×推奨%(下の📐%シミュ`_best.P`)。下の📐%別シミュ表は不変。呼び出し(3988)に`basePick`/`recCtx{expKey,setExpKey,onEdit,onGoDate}`を追加。
- **app-06.js**: `_groupPanel`の追加α母数トグル(`osDistFil`/`_addFilOf`→`_osFilRecs`)を全セクション追従へ拡大＝従来はKPI/OS分布のみ→詳細分析7ブロック(EP位置/累積損益/α感応度/時間帯/曜日/×見送り/△保有)と記録一覧も`_osFilRecs`に切替(パネル全体を1母数に統一＝従来KPIだけ〇除外・詳細は〇込みの不整合を解消)。`_addFilBar()`を詳細分析ブロック先頭と記録一覧直上にも再掲。推奨基本α(設計上つねに固定母数`_baRecs`)と🔻底抜け表(〇記録専用で常時表示)は追従対象外。
- 検証: `new Function`構文OK＋新コード参照ヘルパー19個の実行時定義確認＋合成の底抜け記録で2段レンダー/記録ボタン展開(`EntryLogCard`)まで実マウント確認・括弧バランス差分0。

### 2026-06-29b DayViewのα比較窓を件数ベースへ＋シグナル別パネルの遅延描画（体感速度）
- **app-06.js**: ①`_elDayStockBenchV2`（DayViewの「📊α比較・深掘り」表）の今週/今月列を件数ベース（直近50件/100件・前日まで・当日除外）へ＝他の分析表(`_EL_PERIOD_COUNTS`=25/50/100)と統一（カレンダー窓の取り残しを解消・前回保留分をユーザー判断で確定）。表ヘッダー/読み取り欄/説明文のラベルも更新。変数名wk/moは据え置き（描画差分最小化）。②シグナル別パネルの「詳細分析」を、#5のネイティブ`<details>`(閉でも子をDOM生成して計算)から新コンポーネント`_SNCollapse`の**遅延描画**(`render`関数を開いた時だけ呼ぶ＝閉じている間は7セクションを計算しない)へ＝stale無しで体感速度を改善。③`_apAllRows`(`_apCollectAll(data)`・全chart走査の純粋計算)を`useMemo([data])`でメモ化。

### 2026-06-29 アプリ全体の安全網（エラーバウンダリ・容量メーター・同期ステータス強化・Firebaseルール手順）
- **app-08.js**: ①Reactエラーバウンダリ`_SNErrorBoundary`（ES5プロトタイプ方式・class構文/JSXを使わないため）を新設し `ReactDOM.createRoot().render` で `App` を包囲＝どこかのコンポーネントが描画中にthrowしても白画面にせず「⚠エラー表示＋🔄再読み込み」に切替（過去の白画面事故の安全網。labelで場所名表示も可）。②同期バッジ(fbBadge)を強化＝オンライン/オフライン(`navigator.onLine`＋online/offlineリスナーの`_snOnline`)で「📴オフライン」表示、最終同期時刻(`_snLastSync`・`fbStatus`→okのuseEffectで更新)をtitleツールチップに。
- **app-04.js**: SettingsModalのメンテナンスタブ先頭に💾localStorage使用量メーター（全キー走査でbytes算出÷目安5MB・65%/85%で色変化＋満杯前の警告文。タブを開いた時だけ計測）。事後の保存失敗アラートだけだったのを事前見える化。
- **FIREBASE_RULES.md（新規）**: RTDBは`?auth=<fbSecret>`(Database secret)でルールをバイパスするため、ルールを`.read/.write:false`に締めてもアプリは動き第三者だけ締め出せる、という確認・推奨手順書。Storageを締めるには匿名認証が要る点も明記。コードからは現ルールを確認できないためユーザーがConsoleで要確認。

### 2026-06-28f シグナル別パネルのスリム化（2段構成＝汎用分析を折りたたみ・提案#5）
- **app-06.js**: `_groupPanel`（シグナル別タブのパネル）を2段構成に＝コア（KPI/OS値分布/推奨基本α傾向+詳細/🔻底抜け前足浮き/🗂記録一覧）は常時表示、汎用7ブロック（📍EP位置/📈累積損益/📉α感応度/🕘時間帯別/📅曜日別/🚫期待度×/🔺期待度△＝各専用タブにも全体スコープ版あり）をネイティブ`<details><summary>`「詳細分析（…）」に既定折りたたみ（React状態管理不要・閉時もDOMには存在）。並びはコア→詳細分析→記録一覧に整理。esprima構文OK。

### 2026-06-29e 追加α分析トグルをスクロール追従(sticky)化＋各セクション見出しに絞り込みバッジ
- **app-06.js**: ユーザー相談→案A採用（見た目のみ・計算/母数は不変）。記録帳の「追加α分析」トグル(`addAlphaFil`)の行を `position:sticky; top:0; zIndex:5`（白背景＋薄い影、絞り込み中は従来どおり橙#FFF7ED）にしてスクロールしても画面上部に貼り付いて見えるように。加えて`_secH`（セクション見出しヘルパー）に、トグルが効いている時だけ＝`addAlphaFil!=="all" && view!=="alpha" && !_isAllStock` の条件で現在の絞り込みバッジ「🔍〇要のみ／×不要のみ／未選択のみ」を見出し横に付与＝下方の見出しを読んでいても今の母数が分かる。**α値タブ（母数固定・トグル非適用）と損益＝全銘柄合算（トグル非表示）には付けない。** 検証＝preview `new Function`構文OK＋EntryLogViewにv2フィクスチャをmount→集計タブで〇要に切替→トグルのcomputed `position==="sticky"`・見出しバッジ3個出現・α値タブはバッジ0＆トグル非表示・ランタイムエラー0。sticky は祖先に overflow があると効かない可能性があるが、効かなくても従来の非固定挙動に戻るだけで無害。

### 2026-06-29d 推奨追加αの選定を段階フォールバック化（損切り0%→≤30%→最低率・黒字必須）
- **app-06.js**: `_elAddAlphaReco`（α値タブ②追加α・各銘柄期間別表・DayView「今日の推奨」で共用）の選定を2段→**3段フォールバック**に再設計（ユーザー方針）。全段共通の必須条件＝**黒字(想定損益ΣH1>0)かつscN≥`_EL_BASE_MIN_N`(3件)**（赤字の上乗せは推奨しない＝AskUserQuestionで「黒字優先」選択）。**第1**=損切り率0%(完全回避)の中で**最小加算**／**第2**=損切り率≤**`_EL_ADD_STOPRATE_2`(=0.30・新定数で調整可)**の中で**最小加算**／**第3**(それも無し)=黒字の中で**損切り率が最も低い**加算(同率は最小加算)。黒字加算が皆無→`improved:false`(推奨無し)。旧=「損切り0%→最小加算／無ければ黒字のみ→最小加算」。返り値の形(add/total/improved/stopRate/h1win/eRate/scN/pnl/sim/…2)は不変＝UI側(`_elAddAlphaPeriodTableV2`/`_alAddSum`/`_elBaseAlphaSimpleBoardV2`等)は無改修。次点＝選抜プール内で1番目より大きい最小加算(全段共通)。30%の閾値は`_EL_ADD_STOPRATE_2`を変えるだけで調整可。検証＝preview`new Function`構文OK＋`_elBaseAlphaEval`/`_elSimPnlByDay`をスタブして6シナリオ(第1/第2は最小加算・第3は最低率・黒字無し→推奨無し・境界30%含む・件数フロア除外)を実関数で全pass。

### 2026-06-29c α値タブをタブ内サブタブ式に再設計（基本α/追加α/共通ツールを分離）
- **app-06.js**: 記録帳📐α値タブで推奨基本αと推奨追加αが「ごっちゃ」な問題を解消（ユーザー選択=案C「タブ内サブタブ」。6案を分離性/情報階層/実装適合の3観点で審査し採用）。`view==="alpha"`分岐を、ピル型サブタブ`[① 基本α(青#0369A1)｜② 追加α(茶橙#9A3412)｜③ α早見・ツール(グレー#64748B)]`で別画面に分離する形へ再構成（新state `alphaSub`=base/add/tools・`_uAlS`、アクティブピルはゾーン色で塗る）。各サブタブ冒頭にゾーン見出し帯＋推奨値サマリー（基本=`_alBaseSum`／追加=`_alAddSum`。いずれも`_elBaseAlphaA(_v2recsAll,_ai)`由来＝B1結論バー/A群と同値で二重表示のズレ無し）。割り当て＝基本α:成立率の目安(`_elOsAlphaPctlTableV2`)+詳細(`_elBaseAlphaDetailV2`)+期間推移(`_elBaseAlphaTrendV2`)／追加α:期間別(`_elAddAlphaPeriodTableV2`)+分析(`_elAddAlphaSectionV2`)／ツール:意思決定表(`_alphaTable`)+感応度カーブ(`_elAlphaCurveSectionV2`)。混在の発生源だった`_elBaseAlphaSummary`(基本α期間まとめ)の「追加α目安」カードを撤去＋insightの追加α文を「（追加αは「② 追加α」タブで）」へ差し替え（L2749/L3893のシグナル別・深掘りパネルにも一律反映）＋未使用化した`var add`を削除。計算ロジックは不変（表示の再配置のみ）。検証＝CORSサーバ+preview `new Function`構文OK＋全バンドル(vendor+app01〜07)ロード→EntryLogViewにv2フィクスチャをmountし 基本/追加/ツール 3サブタブをクリック巡回でランタイムエラー0を確認。

### 2026-06-28e 記録帳タブの仕上げ（時間帯/曜日を指定期間追従・死コード整理・トグル強調&損益で非表示）
- **app-06.js**: ①期間タブの🕘時間帯別/📅曜日別を、指定期間(custom)モードのときその日付範囲(`_timeScope`=cFrom/cToで絞る)に追従（従来は全体`v2recs`固定のほころびを修正）。②死コード整理＝旧「OS連鎖」タブ専用で孤児化した`_elOsLegsSectionV2`(85行)を削除＋未使用state(`listExclOnly`/`apKindFil`/`apNameFil`/`calYM`)を削除（`_elOsChainSection`はDayView(app-04 L5347)で使用継続のため残置・`setSelDate`は銘柄/損益ボタンのリセットで使用のため`selDate`は残置）。③追加α分析トグル＝絞り込み中(`addAlphaFil!=="all"`)は橙背景＋枠線で強調し注記を「🔍〇要のみで母数を絞り込み中（「全部」で解除）」と明示。④「損益(全銘柄合算)」(`_isAllStock`)ではトグル非表示＋損益ボタン押下で`addAlphaFil`を"all"へリセット（全体額が部分額に紛れるのを防止）。⑤シグナル別パネルのスリム化は保留（後日）。esprima構文OK(346,590 bytes・約7KB減)。

### 2026-06-28d 追加α分析トグルをサブタブバー直下へ移動
- **app-06.js**: 記録帳の「追加α分析」母数トグル(`addAlphaFil`・全部/〇/×/未選択)を、銘柄タブとサブタブバーの「間」から「サブタブバーの直下（内容の真上）」へ移動＝母数フィルタを絞り込み対象の内容に隣接させ、α値タブ切替時のレイアウトシフトも軽減。効くタブ(`view!=="alpha"`で表示)は現状維持。esprima構文OK。

### 2026-06-28c 記録帳タブ内容の配置整理（期待度×/△・EP位置→深掘り／時間帯別・曜日別→期間／OS値のα目安→α値）
- **app-06.js**: 配置監査で判明した「集計タブの肥大」を是正＝集計(銘柄別 `_sumStockContent`)から以下を移設。①🚫期待度×(`_elXSkipSectionV2`)・🔺期待度△(`_elTriangleHoldSectionV2`)→🔬**深掘り**(期待度キャリブレーションの隣＝"期待度の精度"3兄弟を集約)。②📍EP位置(`_elEpPosSectionV2`)→🔬**深掘り**(計画EP vs 実エントリーの執行乖離の隣＝執行ペア)。③🕘時間帯別(`_elTimeOfDaySectionV2`)・📅曜日別(`_elDowSectionV2`)→📆**期間**(期間IIFEの後にスコープ全体 `v2recs` で append)。④OS値の分析(`_elOsSectionV2`)内「成立率の目安(OS→α分位)」を新関数 `_elOsAlphaPctlTableV2(recs)` に切り出し📐**α値**タブへ(集計のOS分析からは `aTable`＋"α設定の目安"insight行を削除・OS本体/分布/帯別成績は集計に残置)。シグナル別 `_groupPanel` と期間行展開 `_detailOf` の各セクションは設計上の重複として不変。集計タブの残り＝KPI/OS値の分析/累積損益/連勝連敗DD。esprima構文OK。

### 2026-06-29b 本日αボードのメインを3列横並び化／推奨α欄をマスター全銘柄に拡張
- **app-06.js**: `_elBaseAlphaSimpleBoardV2` のメインブロックを縦3行→3列グリッド(`repeat(3,1fr)`)に変更（ユーザー選択=案A）。`_baseNode`/`_addNode`/`_cutNode` の `big` 表示を「値(20px)＋補足(11px)の縦積み」に再構成（基本α=次点／追加α=計X・次点+Y／損切り=参考のみ）。`_lbl` をインライン(minWidth70)→ブロックの上ラベルへ。サブ行(`big=false`)のインライン表示は不変。
- **app-04.js**: 本日αボードの対象銘柄 `_alphaBoardStks` を「本日エントリー銘柄のみ／無ければフォールバック」→**マスター登録の全銘柄**(`data.custom.stocks`||`_DEF_STOCKS_FROZEN`)に拡張（ユーザー選択）。本日エントリー銘柄(_pbStks)を先頭、その後にマスター順の残り（本日取引なし）。日経平均株価＝指数(エントリーα対象外)は除外。本日取引なし時のバナー文言も更新。`_elStocksWithV2Before`(app-06)は不使用化（定義は温存）。検証＝app-06は全体JScript構文OK・app-04はES3誤検出で全体不可のため追加分を単体構文OK＋HEAD比較で同一エラー（＝編集起因でない）を確認。

### 2026-06-29 取引テーブルの推奨基本α値欄に推奨損切り値を併記（期間別表に列追加＋ボード/🎯ブロック）
- **app-06.js**: 推奨基本α(`_elBaseAlphaA`/`_elBaseAlphaPick`)を表示する各所に推奨損切り値(`_elCutPick`の`cut`＝実現H1損益をほぼ維持できる最小タイト損切り・10〜30円)を併記（ユーザー要望「値のみ簡潔に」）。新ヘルパー `_elCutPickCell(recs,aiOf)`（期間別表セル用・値のみ・na=参考・データ無し—・赤系で基本α青と区別）。(A) `_elBaseAlphaPeriodTableV2` に「推奨損切り」列を推奨基本αの右へ追加（主行=`_elCutPickCell(pd.recs,aiOf)`・次点行はαの2番手なのでdash・ヘッダ8列化）＝ChartSection(app-02)/DayViewチャートタブ/取引テーブルの共用表すべてに反映。(B) `_elBaseAlphaSimpleBoardV2`（取引タブ・本日のαボード）にローカル`_cutNode(p,big)`を新設しメインブロックに「推奨損切り」行・サブ行に「切」を追加（窓は`W.periods[1|sd.i].recs`＝基本αと同窓）。(C) `_elBaseAlphaDayBlockV2`（🎯ブロック）はheadに`recs`を保持し見出しに「推奨損切りN円」を併記。母数＝`_elPeriodWindows`が`_epIsV2&&_elInclTotal`で絞り済みのpd.recs（追加α〇も含む全記録＝フォームの推奨損切りと同母数。基本αだけ〇を除外する点は既存設計どおり）。説明文にも「推奨損切り＝…」を追記。JScript `new Function` 構文OK。

### 2026-06-28b 記録帳タブ整理（出現・一覧テーブル削除／未達を損切りの右・期間を集計の右へ並べ替え）
- **app-06.js**: EntryLogViewのサブタブ`_tabs`(非_isAllStock)を `集計→期間→α値→損切り→未達→シグナル別→深掘り` に再構成＝「📡出現(appear)」「🗂一覧(list)」を削除し、未達(miss)を損切り(stop)の右、期間(period)を集計(sum)の右へ移動。`view==="appear"`本体分岐とデフォルト`else`(=一覧listの本体)を削除（miss分岐を閉じる`}`は保持）。タブバッジ`cnt`を`miss=_missCnt`のみへ簡素化（list/dateの死分岐を除去）、追加α分析トグルの表示条件を`view!=="alpha"`へ簡素化＋注記から「出現・一覧」削除。⚠️旧記録(非v2)は一覧タブだけで表示していたため記録帳から非表示に（旧記録oldCnt案内文も撤去・oldCnt計算は据え置き）。`_elMissSectionV2`等の本体関数は不変。esprima構文OK。

### 2026-06-28 底抜け前足浮き分析をシグナル別へ移設／OS連鎖・カレンダータブ削除／OS値分布に推奨基本αマーク
- **app-06.js**: (A) `_elAddAlphaSectionV2`（α値タブ）の「🔻底抜け前足浮き（数値根拠）」専用ブロック(旧floatNode)を新トップレベル関数 `_elFloatReasonSectionV2(recs,aiOf,data,secH)` に切り出し、シグナル別パネル `_groupPanel`（推奨基本α詳細の直後）へ移設＝そのシグナル(底抜け水準線OS)の記録だけが母数（`_baRecs`＝追加α分析トグル非依存）。floatRecs(追加α〇かつ数値根拠を含む記録)が無ければnull＝該当シグナルのタブにだけ出る。α値タブの④/⑤根拠別除外(`_elHasNumReason`/`!== _numReason`)は不変。(B) 記録帳サブタブの `_tabs` から `["date","📅 カレンダー"]` と `["oschain","🔗 OS連鎖"]` を削除＋`view==="date"`/`view==="oschain"` の本体分岐も削除（else-ifチェーンは sum→alpha→stop→signal→period→deep→appear→miss で連結。`_elOsLegsSectionV2`/`_elOsChainSection`/カレンダーstate(calYM等)は未使用化＝据え置き）。(C) `_elOsHistV2` に `markVal` propを追加＝現在の推奨基本α(`_elBaseAlphaPick(...).alpha`)に当たるOS値帯を青字+▲マーカー+青枠で強調（注記「▲青字＝現在の推奨基本α（N円）」）。配線は描画2箇所＝`_groupPanel`のOS値分布(markVal=`_baPickAlpha`・`_baRecs`基準)と`_elOsSectionV2`(集計タブ・recs基準)。未達タブの`_elOsHistV2`はmarkVal無し。esprimaで構文検証OK。

### 2026-06-22 α値セクション再設計（見立て廃止→追加α〇×一本化／推奨追加α二プール／推奨損切り合成スコア）
- **app-05.js**: `_elAddAlphaUsed`（追加α〇判定＝signal.addAlphaUsed優先・旧記録はaddAlphaVal>0）を新設（`_elInclTotal`近く）。EntryRecordFormの「α到達の見立て(reachPred ◎○△×)」セクションを廃止し「α値」セクションを縦積みに再構成＝基本α値（右に推奨基本α）／追加α値（〇×トグル→〇選択時のみ数値＋推奨追加α）／合計α値／損切り値（右に推奨損切り）／αメモ。新state `fAddAlphaUsed`（既定×）・signal.addAlphaUsed保存。合計αは〇選択時のみ追加αを算入。フォームのreachPredバリデーション/保存(signal.reachPred)/state(fReachPred)、表示ヘルパー`_reachPredBadge`/`_reachPredHead`/`_RP_CELL_COLORS`/`_RP_CELL_TITLE`、EntryLogCardの「到達見立」チップを削除。`_refBaseAlpha`/`_refAddAlpha`(旧_refAlphaAux)/`_refCutPick` useMemoで参考値を算出。**追記(1001ed5)**: 追加α〇選択時に「根拠（理由）」欄を表示＝選択制(**複数選択可**・22dで単一→複数化)・既定`_DEF_ADD_REASONS`(指標線支え/底抜け前足浮き)＋「その他」テキスト・選択肢の追加(window.prompt)/削除(✎編集モード)は`data.custom.addAlphaReasons`に保存・記録は`signal.addAlphaReasons[]`(旧`addAlphaReason`文字列も後方互換で読込・マスター外の値は「その他」テキストとして復元・複数のその他は / 区切りで1欄)。推奨基本αの表記を「推奨基本α値　1週間：N円　1カ月：N円　3カ月：N円　全期間：N円」に修正。
- **app-06.js**: `_elBaseAlphaPick`の母数から追加α(〇)記録を除外。`_elBaseAlphaA`を二プール化＝基本αは「追加α無し」母数・推奨追加αは「追加α〇」母数で算出。`_elBaseAlphaSummary`/`_elBaseAlphaDetailV2`も`_elBaseAlphaA`経由に。推奨損切り`_elCutPick`/`_elCutEval`/`_EL_CUT_CANDS`(5〜30円)を新設＝実現H1損益の平均が最大の損切り値を主軸選定（損切り回避率/H1勝率は併記）。`_elExpCalibSectionV2`の(A)α到達予想◎○△×の的中検証(`_rpActual`等)を撤去しH期待のみに。EntryLogViewの到達見立列(colN 12→11)を削除。
- **app-06.js 追記(2026-06-22b)**: `_elBaseAlphaPick`の件数フロアを固定3件→**実データ連動**(`_EL_BASE_MIN_FRAC`=0.5＝最も件数scNの多いαの半分以上・最低3件)に変更し、その帯の中でスコア最大を選定。高αは到達率低下で標本が薄く「いいとこ取り(選抜バイアス)」でスコアが上振れる問題を是正(例: 件数10件の19円が選ばれる→13円)。旧の僅差±EPS同点→到達率優先のタイブレークは撤去(同点は件数最大→低α)。
- **app-06.js / app-02.js 追記(2026-06-22c)**: 推奨基本αに**到達率フロア**(`_EL_BASE_MIN_ERATE`=0.5＝EP到達率(OS2まで)50%未満のαは推奨対象外・約定しにくい高αを除外)を追加。**`_elBaseAlphaPeriodTableV2`新設**＝recsをrefDate以前に絞り直近1週/1か月/3か月/全期間で推奨基本α(`_elBaseAlphaA`)を出す期間別表(期間/推奨基本α/損切り率/H1勝率/到達率/件数)。**第4引数includeToday=trueで先頭に「本日」(=refDate当日)行を追加(app-02のChartSection表のみtrue・DayView早見ブロックは前日まで据え置き)2026-06-24**。**`_elBaseAlphaPeriodBlockV2(data,stock,refDate)`新設＝「α 推奨基本α値（銘柄・期間別）」ブロック(見出し＋説明＋_elBaseAlphaPeriodTableV2・includeToday=true)をChartSection(app-02)と取引タブ本日損益データ(app-04)で共用＝同じ見た目に統一。取引タブは旧クロス銘柄表`_elBaseAlphaTableV2`→取引した銘柄ごとに期間別ブロックを並べる形へ作り直し(`_pbStks.map`)。`_elBaseAlphaTableV2`は今週欄/WeeklyPnlPanelで継続使用 2026-06-24**。app-02のChartSection銘柄別記録の推奨基本α欄を「この日の記録だけ」→「その銘柄の前日まで（当日は含めない）の全履歴を期間別」に差し替え(`_elCollectAllSignals(data).filter(stock)`・aiOf=`_elAlphaInfo`)。各`_elBaseAlphaTableV2`の注記も新方式(件数フロア＋到達率50%)に更新。**フォーム(EntryRecordForm)修正(2026-06-22c)**: `_refBaseAlpha`の全期間・`_refAddAlpha`・`_refCutPick`の母数を fDate(その日)の前日までに統一(当日を含めず・過去記録の編集時に未来/当日データを使わない＝look-ahead回避・depsにfDate追加)。推奨基本αの母数は`_elBaseAlphaPick`内で追加α〇を除外（母数＝×＋未選択＝追加αを使っていない記録。未選択はaddAlphaVal無しで基本αのみ＝2026-06-24に未選択も算入へ変更。旧「×記録のみ」から拡大）。**基本α自動入力の既定基準を1週優先→1か月優先に変更(ユーザー方針)**＝`_defBaseA`=m1→m3→all(1週間は標本が薄くブレやすいので自動入力には使わず表示のみ)。
- **想定損益列＋推奨追加α期間別表 追記(2026-06-24c・commit後)**: 期間窓ロジックを **`_elPeriodWindows(recs,refDate,includeToday)`** に抽出(前日まで+includeToday時は先頭「本日」窓・基本α表/追加α表で共用)。**`_elSimPnlByDay(recs,aiOf,alpha)`**=指定αを母数に当てたH1想定損益(`_elBaseAlphaEval`のpnlと同基準=OS1〜2でEP到達しH1判定可能な記録のΣ`_elDynHold`)と異なる営業日数→{sum,n,days,avg}。**`_elSimPnlCell(sim)`**=「+X円/日（計+Y円・N日）」セル(利益赤/損緑)。**`_elBaseAlphaPeriodTableV2`に「想定損益(1日/累計)」列追加**＝推奨基本αを母数(追加α〇以外=×・未選択)に当てた値。営業日＝エントリー成立した異なる日(記録の無い日・ノーシグナル日は除外)。**`_elAddAlphaPeriodTableV2(recs,aiOf,refDate,includeToday)`新設**＝推奨追加α値の期間別表(母数＝追加α〇の記録だけ＝基本α表と別プール)。各期間で「基本α＋推奨追加α(`_elBaseAlphaA().add`)」を〇記録に当てた損切り率/H1勝率/到達率/件数/想定損益。改善なしは+0(基本αで十分)・〇記録の無い期間は—。`_elBaseAlphaPeriodBlockV2`の下段に追加表示(ChartSection app-02/DayView app-04の両方に出る)。想定損益列は`_elBaseAlphaPeriodTableV2`共用のためDayView早見`_elBaseAlphaDayBlockV2`にも出る。ユーザー方針＝推奨追加αは〇記録のみが母数なので基本α表とは別欄。JScript(UTF-8/ADODB.Stream)でapp-06.js全体PARSE_OK。
- **根拠別の追加α分析＋根拠の数値入力 追記(2026-06-24d)**: 新規記録(EntryRecordForm app-05)の追加α根拠で、数値欄を出す根拠名=`data.custom.addAlphaNumericReason`(既定「底抜け前足浮き」・`_renameR`で改名追従)を選択中のとき、その選択肢にインライン数値入力(追加α欄と同じ`_toHankakuNum`半角強制・幅32px)を表示→`signal.addAlphaReasonVal`(円)に保存(`fReasonVal`state)。**app-06に`_elIdealAddForRec(s,base,cut)`新設**=各記録の理想の追加α＝winMin(損切り回避&H1黒字の最小追加α・無→null=勝てず)＋fillMax(EP到達を保てる最大追加α=約定上限・αを上げるほどEP難化のため約定観点は上限で表現)。**`_elCorr(pairs)`**=ピアソン相関。**`_elAddAlphaSectionV2`に⑤「根拠別の追加α明細」追加**=母数poolを根拠別にまとめ、各根拠ヘッダに件数/推奨追加α(`_elAddAlphaReco`を根拠の〇サブプール×基本α基準で算出)/前足浮き中央＋記録明細表(日付/実際/理想①勝つ最小/約定上限/[数値根拠のみ]前足浮き/H1損益)＋数値根拠は前足浮きvs理想追加αの相関(`_elCorr`)を併記。記録帳α値タブの追加α分析に出る。JScript(UTF-8)でapp-06.js全体PARSE_OK＋app-05追加分snippet単体PARSE_OK。
- **追加α〇/×全体トグル＋数値欄ステッパー 追記(2026-06-24e)**: 根拠の数値欄(app-05)に基本/追加α欄と同じ`_stepBtn`(▲▼長押し連続増減)を追加。**EntryLogView(app-06)に「追加α分析」全体トグル(全部/〇/×/未選択)を新設**(`addAlphaFil`state・銘柄タブの下に配置)＝`v2recs`を`_v2recsAll`(銘柄/期間で絞ったv2算入・トグル非適用)と`v2recs`(トグル適用＝addAlphaFilで_elAddAlphaYes/No/Unset絞り)に分離。集計・損益・OS値・損切り・シグナル別等の分析タブは`v2recs`(絞り込み)に従う。`_stockAllV2`(集計今月)も同トグルで絞る。**推奨基本α/追加αタブ(view==="alpha")と`_alphaTable`は`_v2recsAll`を使い母数固定＝トグル独立**(ユーザーQ3=推奨α母数は現行維持・〇モードで空になるのを回避)。シグナル別`_groupPanel`の埋め込み推奨αはグループrecs由来でトグルに従う(許容)。記録帳α値タブ推奨追加α表は`_elAddAlphaPeriodTableV2(_v2recsAll,...)`。app-06全体PARSE_OK・両ファイルCRLF。
- **チャート画面レイアウト移動＋次点(2番目)推奨α 追記(2026-06-24f)**: (A)ChartSection(app-02)の📝メモ欄をタグの下/エントリー記録の上へ・今週の損益データ欄(WeeklyPnlPanel)をエントリー記録(＋追加)の下/推奨基本α値欄の上へ移動。新順=タグ→メモ→エントリー記録→今週の損益→推奨基本α→出現。(B)**次点(2番目の推奨α・1番目より大きい値限定)を全箇所表示(ユーザー方針)**。`_elBaseAlphaPick`に`alpha2`(同フロア候補で1番目より大きいαのスコア最大)、`_elAddAlphaReco`に`add2`/`total2`(1番目より大きい加算でスコア最大・ループをcands収集に改修)を追加。表示ヘルパー`_elReco2Node(text,fontSize,color)`=1番目の真下に（）で同サイズ小書き。適用先=`_elBaseAlphaPeriodTableV2`/`_elAddAlphaPeriodTableV2`/`_elBaseAlphaSummary`(cards)/`_elBaseAlphaDetailV2`(concl)/`_elBaseAlphaTrendBody`/`_elBaseAlphaTableV2`(_aLine+追加α)/`_elBaseAlphaDayBlockV2`/`_elAddAlphaSectionV2`(recoNode+根拠別はインライン「（次点+X円）」)＋フォーム(app-05 _refBaseAlpha.pickOfにalpha2/各期間インライン（）・_refAddAlpha表示にインライン（次点+X円）)。app-02 reorder snippet・app-06全体・app-05 form snippet すべてPARSE_OK。
- **推奨追加α再設計＋次点の全データ行＋表記統一 追記(2026-06-24g)**: ユーザー指摘「追加αを付けたのに想定損益がマイナス／本日1件で推奨無しは変／概念が間違い」。**`_elAddAlphaReco(recs,aiOf,baseAlpha)`を再設計**(baseScore引数廃止)＝合成スコア改善でなく「損切り率0かつ想定損益(ΣH1)>0になる**最小加算**」を返す(無ければ想定損益>0の最小・それも無ければimproved:false=推奨無し)。`_elBaseAlphaEval`+`_elSimPnlByDay`を加算ごとに評価し損切り率/H1勝率/到達率/件数/想定損益と次点(1番目より大きい最小加算)を同梱。**`_elBaseAlphaA`はpick.status="na"でも追加αを算出**(件数フロアgate撤廃・本日1件でも参考表示)。これで追加α表の想定損益はbase+推奨追加αの**プラス値**に(例:本日 記録09:21 基本12→推奨追加+13(計25)で損切り回避→想定+2,700円)。`_elBaseAlphaPick`返り値にeRate2/scN2追加(次点行用)。**期間別表(基本α/追加α)は次点を点線区切りの全データ行で表示**(_elBaseAlphaPeriodTableV2/_elAddAlphaPeriodTableV2をforEachで主行＋次点行push・次点なしはα列に「（次点なし）」)。次点表記は全箇所「（次点：〇円）」/「（次点なし）」(_elReco2Node)・今日の推奨(_elBaseAlphaDayBlockV2)は次点横並び。推奨追加α=改善なしは「推奨無し」表示。波及修正=詳細結論バーのスコア表示→想定損益・根拠別`_elAddAlphaReco`呼び出しのbaseScore引数除去。app-06全体PARSE_OK・CRLF維持。⚠損切り判定/損益はユーザー確認済みで現状(高値ベース・高値までの逆行幅)を維持。
- **追加α5円刻み＋期間区切り線＋底抜け前足浮きを分析除外 追記(2026-06-24h)**: (A)`_elAddAlphaReco`の加算ループを1円刻み→**5円刻み**(add=5;add+=5＝5/10/15/20/25/30)＝ユーザー方針→**2026-06-25再び1円刻み(add=1;add+=1＝1〜30)＝ユーザー方針。注記の「+5〜30円（5円刻み）」も「+1〜30円（1円刻み）」へ。③上乗せ幅別分析は記録の実add値で集計のため不変**。(B)期間別表(基本α/追加α)の主行に`i>0`で`borderTop 2px solid #7DD3FC`を全セルに付与＝**期間どうしの明確な区切り線**(次点行はdashed据え置き)。(C)`_elAddAlphaSectionV2`で**底抜け前足浮き(=_numReason)を根拠別④/⑤から除外**(rKeys/detKeysを`.filter(k!==_numReason)`)＋専用ブロック`floatNode`新設＝各〇記録で「実際の追加α→さらに何円足せば損切り回避&H1黒字だったか(_gapOf=実際の合計αから+0..30をsweepし損切り回避&hd>0の最小・不要(0)/足りず)」を 日付/前足浮き値/実際の追加α/さらに必要/H1損益 の表で表示。_numReason定義を④の前へ移動。app-06全体PARSE_OK・CRLF。
- **DayView早見ブロックを取引テーブル並みに充実 追記(2026-06-24i)**: `_elBaseAlphaDayBlockV2`（DayViewチャートタブの銘柄クイック参照表の下に出る「🎯 推奨基本α値」ブロック・app-04.js:3947で呼出）を、取引/損益テーブルの`_elBaseAlphaPeriodBlockV2`と同等に拡充＝(1)基本α/追加αの説明文を追加、(2)期間別表`_elBaseAlphaPeriodTableV2`を`includeToday=true`にして先頭「本日」行を表示、(3)`_elAddAlphaPeriodTableV2`による「α＋ 推奨追加α値（期間別）」独立テーブルを下段に追加。「今日の推奨◯円（次点）」の大見出し(headNode)は残す＝いいとこ取り(ユーザー選択)。🎯見出しから「前日まで」表記を削除。早期returnガードを`!all.length`→`!all.length && !_todayN`に緩和し、本日のみ記録の銘柄でも本日行を表示(履歴ゼロ時headNodeは「データ不足」)。新規トップレベル定義の追加なし(既存関数の改修のみ)。ブラウザ実描画テスト(ReactDOM.render・有効v2合成データ)で本日行/説明文/「推奨追加α値（期間別）」見出し/想定損益すべて描画確認＋app-06全体PARSE_OK・CRLF維持。さらに`_elPeriodWindows`の「本日」行ラベルを`本日（M/D）`(先頭ゼロ除去)に変更＝「本日」は開いているページの日付(refDate)なので過去日を開いているときの誤認を防ぐ(ユーザー指摘)。`_elPeriodWindows`は基本α表/追加α表の共用なので早見ブロック(`_elBaseAlphaDayBlockV2`)も取引テーブル(`_elBaseAlphaPeriodBlockV2`)も一括反映。実描画でrefDate2026-06-08→「本日（6/8）」/2026-12-31→「本日（12/31）」を両表で確認。さらに**推奨追加α値の母数から数値根拠『底抜け前足浮き』を除外**(ユーザー指摘＝記録帳の根拠別分析④/⑤と揃える)。モジュール変数`_EL_NUM_REASON`(既定『底抜け前足浮き』・App(app-08:225)のレンダリングで`data.custom.addAlphaNumericReason`から実値設定＝リネーム追従・App描画は子より先なので各α関数の母数算出時に最新)＋判定`_elHasNumReason(s)`を新設し、`_elBaseAlphaA`(app-06:1302)と`_elAddAlphaPeriodTableV2`(app-06:1672)のaddPoolフィルタに`&& !_elHasNumReason(r.signal)`を追加＝推奨追加α値の全経路(期間別表/各「＋追加X」見出し/記録帳③recoNode/今週欄WeeklyPnlPanel/フォーム)へ一括波及。判定基準はfloatNode/④⑤と同じ`addAlphaReasons`に_numReasonを含むか(複数根拠・旧`addAlphaReason`文字列も対応)。記録帳「追加α分析」の①概況KPI/②効果検証/③上乗せ幅別の『効果』集計は追加α〇全体のまま(④/⑤で底抜けを分離・floatNodeで別表示する既存設計を維持)。等価テスト＝底抜け記録を足してもaddPool件数3/`_elBaseAlphaA().add`不変(addEqual)・反証で`_EL_NUM_REASON=""`にすると母数5へ増・app-06/08全体PARSE_OK・CRLF維持。さらに記録帳「追加α分析」の🔻底抜け前足浮きブロック(floatNode・`_elAddAlphaSectionV2`内)を**「前足浮きの何%を追加αにすべきだったか」分析に拡張**(ユーザー要望)＝数値根拠は前足浮き値(`addAlphaReasonVal`)を別途入力しているので固定+X円でなく前足浮き比で評価。(1)記録ごとに 前足浮き値/実際の追加α(実際%)/**理想の追加α**(=損切り回避&H1黒字の最小`_elIdealAddForRec().winMin`)/**理想%**(=理想追加α÷前足浮き値)/H1損益 を表示＋**理想%の中央値**。(2)**%別シミュ**＝前足浮きのP%を追加α(addAmt=round(F×P/100))にして基本αに足したときの 到達率/損切り率/H1勝率/想定損益(計ΣH1) を10刻み(上限は理想%最大に追従・最大200%)で出し**想定損益最大のPを★推奨**(母数=前足浮き値と基本αが揃う底抜け記録)。旧「さらに必要だった額(gap)」列は理想追加α(winMin=実際+gap)に置換。実描画で理想%(winMin/F)が外部計算と一致(0/60/70%)・推奨70%/損切り0%/想定+3,900円・app-06全体PARSE_OK・CRLF維持。さらに**追加α分析トグル(全部/〇/×/未選択)を、トグルが効かない3タブで非表示**に(ユーザー要望＝ややこしさ回避)＝EntryLogViewのトグルUIブロックを`(view !== "alpha" && view !== "appear" && view !== "list")`でゲート(α値=母数固定／出現=v2無関係の出現データ／一覧=旧記録含む全件)。タブバーは独立した別の子要素なので非表示の影響を受けない(目視＋実行中ソースでゲート位置確認)。注記文を「α値・出現・一覧タブは対象外」に更新。残りのタブ(集計/損切り/期間/カレンダー/シグナル別/OS連鎖/深掘り/未達)は従来通りトグル反応。app-06全体PARSE_OK・CRLF維持。さらに**推奨基本α詳細データ②「採用αでの全記録の内訳」(`_elBaseAlphaDetailV2`)の母数を×＋未選択に修正**(ユーザー指摘＝②が入力recs(αタブは_v2recsAll)を全行ループしていて追加α〇まで母数に混入・「対象外」はOS3/未到達のみで〇は普通のOS1/OS2行に紛れる・結論バーのpick.scN(〇除外)と②下insightの母数件数(〇込み)がずれていた)＝`recsSorted`を`recs.filter(!_elAddAlphaYes)`で〇除外し`_elBaseAlphaPick`の母数(×＋未選択)と一致。見出しを「② 採用αN円 での母数記録の内訳（追加α〇を除く ×・未選択のみ…）」に改名＋注記「推奨基本αの母数は追加αを使っていない記録(×・未選択)だけ…追加α〇は除外（追加α〇 N件を除外）」を追加(ユーザー要望＝対象記録だけ表示と明記)。実描画で〇記録の日付が②に出ない・×/未選択は出る・除外件数表記を確認・app-06全体PARSE_OK・CRLF維持。
- **整合性監査（多次元・敵対的検証）＋12系統の不整合修正 追記(2026-06-24j)**: 「②型(表示母数≠計算母数)」の同種を全app-*.jsで徹底監査(並列finder→候補19→敵対的検証で確定15→重複整理12系統・全て確立ルール照合/file:line根拠付き)。修正内訳:
  - **【母数】**(1)`_elBaseAlphaTrendBody`の件数列を`b.n`(バケット全件・〇込み)→`pick.scN`(×+未選択かつH1判定可能)に＝同行のα/損切り率/勝率/スコアと母数一致。(2)`_elAddAlphaSectionV2`③上乗せ幅別表を`eff`→`effNoNum`(=eff.filter(!_elHasNumReason))に＝推奨追加α(_A.add)と母数一致／④byR・⑤detByR・radd(reasonRecs)も`!_elHasNumReason`で数値根拠(底抜け前足浮き)併持記録を根拠別分析から除外＝floatNode専用に統一。
  - **【損益基準】**(3)`_elStopStatsV2`の損切り率分母を`o.os`(OS値入力件数・未達込み)→`o.entered`(E成立=_elDynResult ok/ng/draw)に＝時間帯別/損切りタブ等と統一(検証 any2÷entered4=50%・旧any÷os=33%)。(4)`_elPeriodStatsV2`の実現損益に`_elIsEntered(s,r.item)`ゲート追加＝未エントリーで残ったrealizedPnl混入を排除(他の全実現損益集計と統一・検証realCnt1)。
  - **【OS基準】**(5)app-04 銘柄別OS値分析「本日vs全期間」の↑↓矢印を平均(.avg)→中央値(.med)に＝セル主表示(中)・確立ルール(OS比較は中央値)と一致。
  - **【recsソース】**(6)シグナル別タブの推奨基本α2パネル(_elBaseAlphaTrendV2/_elBaseAlphaDetailV2)を`_groupPanel`の第3引数`fixedRecs`(=`_sigGroupsAll`←_v2recsAll由来・トグル非適用)で母数固定＝α値タブと一致(addAlphaFil=〇でも「データ無し」にならない・検証dataNashi0)。`_sigGroups`を`_buildSigGroups(arr)`へ抽出し`_sigGroupsAll`新設・推奨基本α見出しにトグル非適用の注記追加。
  - **【表記/注記/コメント・数値不変】**(7)推奨追加α説明文(app-06:1733/1775の2か所)「+1〜30円…有意に改善…無ければ+0」→「+5〜30円(5円刻み)…損切り率0かつ想定損益が黒字になる最小の加算…無ければ推奨無し」。(8)α値タブ「推奨基本α期間推移」注記「件数3件以上」→「件数フロア(最も件数の多いαの半分以上・最低3件)かつ到達率50%以上」(集計タブの同コンポーネント表記と統一)。(9)フォーム未選択ボタンtitle/(10)追加α未選択バッジtitle(app-05)「基本α母数から除外」→「基本αには算入・推奨追加αの母数からのみ除外」。(11)app-05旧コメント(3122/5404/5435)「推奨基本αの母数=×のみ」→「×＋未選択(=〇以外)」。
  - 計算ロジック変更は(1)〜(6)、(7)〜(11)は表記/注記/コメントのみ。実証=#1件数pick.scN(6件/全8件)・#3/#4/#5数値一致・#6/#7実描画(EntryLogViewマウント→シグナル別→〇トグルで母数固定確認)・app-04/05/06全PARSE_OK・コンソールエラー無・全行CRLF維持。
- **app-04.js / app-02.js**: 各記録表（取引/本日損益/EntrySignalSection/WeeklyPnlPanel明細）の「到達見立」列（ヘッダ/セル/展開colSpan/合計colSpan）を削除。app-02の並び替え「到達見立順」(`_esSortByDifficulty`/`_DIFF_RANK`/sortMode="difficulty")を撤去。
- **記録帳に「損益」タブ追加(2026-06-22d・app-06 EntryLogView・旧称「全体」)**: 銘柄タブの一番左に「💰損益」タブ(センチネル`_ALL_STOCK`)を追加＝選ぶと全銘柄合算(`_isAllStock`で`filtered`=全期間記録)。既定表示も損益に変更。集計ビューの先頭に「💰全体損益（期間別）」テーブル(`_ovPnlTbl`=day/week/month切替・期間/件数/勝率/EP損益/H1/H2/実現損益(各セルに合計＋平均併記)/損切り(件数・平均損切り額・損切り率)＋合計行・行タップでその期間の取引記録(`_recTable` full・state`ovExp`)を展開・損益基準は_elTotAccum)を追加。損益タブは損益情報のみ(KPI＋全体損益表＋累積損益＋連勝連敗DD)＝OS分析/EP位置/時間帯/曜日/×/△の分析は`!_isAllStock`で非表示(ユーザー方針2026-06-22d:損益だけ)。銘柄を選ぶと従来どおり全分析。α値/出現等のサブタブは残存(全体対応)。
- **推奨損切りをタイト優先に変更(2026-06-22d・app-06 `_elCutPick`)**: 「平均実現H1損益が最大」だと1回の損失額(リスク)を見ず大きい損切りに張り付く(回復玉が多いと損切りが大きいほど平均が上がる)問題→「平均が最大値−tol以内の中で最小の損切り値」に変更＝P&Lをほぼ維持できる範囲で一番タイト。tol=max(`_EL_CUT_TOL_MIN`=200円, |最大平均|×`_EL_CUT_TOL_FRAC`=0.2)。値を大きくするほどタイトに(調整可)。
- **期間ビューのグラフを刷新(2026-06-22d・app-06 EntryLogView 期間タブ)**: 5本重ね折れ線（読みにくい）→指標トグル(`chartMet`=実現/EP/H1/H2・既定H1)で選んだ1指標を3種で表示＝①損益バー＋勝率(`_elBarChartV2`新設・赤利益/緑損失の上下バー＋勝率を破線右軸0〜100%)②累積損益カーブ(`_elLineChartV2`流用・単線の資産曲線)③曜日揃えヒートマップ(`_elWeekdayHeatV2`・カレンダー型＝列=月〜金で縦揃え・行=週(上が古い→下が最新・2026-06-22にreverse廃止)・セルは「M/D＋損益円」フル表記(略さない・2026-06-22)・日別の色濃淡で曜日ごとの傾向を見る・gran非依存で常に日別・記録無しの営業日枠は薄い空セル)。オフライン(file://)前提のため全て自前SVG/HTML(Chart.js不使用)。
- **期間テーブルに「日数」列追加(2026-06-22d・app-06 期間タブ)**: 週/月の右に、その期間に市場が開いていた営業日数(平日かつ非祝日・記録の有無に関係なく数える・当日todayStr()まで頭打ち)。営業日判定は`_fmIsBizDay`(app-03)＋`_buildHolidayDateSet`(app-01・ユーザー記録の祝日/休場イベントから生成)。週は月曜起点Mon〜Fri・月はその月の全日・日は1。期間明細の展開colSpan 9→10。
- **推奨追加αに到達率40%フロア追加(2026-06-30・app-06 `_elAddAlphaReco`)**: 段階フォールバックの第1段(損切り0%)・第2段(損切り≤30%)に「到達率(EP到達率OS2まで)≥`_EL_ADD_MIN_ERATE`(新規トップレベル定数・既定0.4＝当初0.5から変更)」を追加＝届かない高αを除外(基本αの`_EL_BASE_MIN_ERATE`と同思想・独立つまみ)。第3段(最後の砦＝黒字で損切り率最低)には課さない(ユーザー選択＝安全網)。黒字(想定損益ΣH1>0)＆scN≥`_EL_BASE_MIN_N`(3件)の全段共通必須条件は不変。判定ヘルパー`_reachOk`を選抜直前にローカル新設(t1/t2フィルタのみに適用)。`_elAddAlphaPeriodTableV2`の説明注記2か所(銘柄別/全銘柄)も新条件に更新。返り値の形・母数・他経路は不変でUI無改修。
- **推奨α値ブロックを統合＝下半分(追加α独立テーブル)を廃止し上半分に集約(2026-07-01・app-06)**: ユーザー要望「上半分で事足りる／追加αの次点が上半分に無い／見出しを推奨α値に」。(A)`_elBaseAlphaPeriodTableV2`の「└ +追加α」行(本体)の直後に**「└ +追加α 次点」行**を新設＝`_elAddAlphaReco`が既に同梱する次点フィールド(`add2/total2/stopRate2/h1win2/eRate2/scN2/sim2`)をそのまま使い**再計算なし**・8セル(推奨損切り列は`dash`)・ガード`if(add&&add.improved&&add.add2!=null)`・key`"a2"+i`・スタイル`_dadd2`(1px dashed #FDE68A)・paddingLeft18。行順は 本体→└+追加α→**└+追加α次点**→└次点(基本α)。これで上半分が下半分の情報を完全包含。(B)両ブロック(`_elBaseAlphaPeriodBlockV2`=ChartSection/`_elBaseAlphaDayBlockV2`=DayView早見)から**追加α独立テーブル`_elAddAlphaPeriodTableV2`の呼び出し＋その見出し＋注記を削除**(基本α表の末尾`,`→`)`に修正)。(C)見出しを改称＝DayView最上位「🎯 推奨基本α値（日付）」→「🎯 推奨α値（日付）」/ ChartSection「α 推奨基本α値（{stock}・期間別）」→「α 推奨α値（{stock}・期間別）」。(D)削除で消える追加α説明を基本α注記末尾(2か所・replace_all)に1文追記(「└ +追加α」「└ +追加α 次点」＝追加α〇母数の推奨加算とその次点・到達率40%以上等)。`_elAddAlphaPeriodTableV2`自体は**記録帳②追加αサブタブ(app-06:4034)で単独使用のため存置**(基本α表と非同居・改称対象外)。記録帳①基本αサブタブの`_secH("🎯 推奨基本α値（期間ごとの傾向）")`(app-06:3935)も**据え置き**(追加αは別サブタブで「推奨基本α値」が正)。レイアウトはshow_widget2案(案A=次点を独立行/案B=金額インライン)提示→案A採用。app-06全体PARSE_OK・CRLF維持。新規トップレベル定義なし。
- **浮き足加算を底抜けラインOSにも適用（2026-07-07・両方に付ける）**: 「前足浮き半値」の欄を出す対象シグナルを単一→集合化。新設 `_elUkiSignalNames(custom)`（app-05・定数 `_UKI_DEFAULT_SIGNALS=["底抜け水準線OS","底抜けラインOS"]`・`custom.ukiSignalNames`配列を優先＋旧 `custom.ukiSignalName`単一も常に包含＝後方互換）。ゲートをフォーム(app-05 `_showUki=fTags.some(t∈names)`)とEPナビ(app-04 `showUki=names.indexOf(nTag)>=0`)で集合判定に変更。下流(`_elUkiYes`/`_elUkiAdd`/合計α畳み込み/記録帳の浮き足・その他サブタブ/推奨基本α・追加αの母数除外)は `signal.ukiUsed` 駆動でシグナル名非依存＝底抜けラインOSの浮き足記録も自動追従（無改修）。ユーザー決定＝AskUserQuestion「両方に付ける」。sw v55→v56。
- **#2 時間かぶりの合計除外（2026-07-07・[[project_scalping_total_pnl_system]]の#2実装）**: 同一日・全銘柄でv2算入記録を時刻昇順に並べ、隣接≤5分を「上限2個の貪欲ペアリング」でペア化（例 9:31/9:34/9:39/9:42/9:47→{9:31,9:34}{9:39,9:42}{9:47}）。各ペアは（）外手じまい損益（`_elHold2TotParts`のmain・採用α/採用損切り）の**残す方を選定（2026-07-08ユーザー指示で変更）＝時刻が異なれば早い方(ペア先頭)を残す（損益に依らず）／同時刻(分が同じ)のときだけ損益が小さい方を残す（同額は先）＝残さない方を合計額から除外**（金額もCntも全スキップ・件数系=`_elCalcStats`由来の件/到達等は両方残る。旧は「損益の悪い方を残す」P&L基準だったが後知恵回避のため時刻優先へ・app-05のA.min===B.min分岐）。単独は除外なし。新設（app-05・`_elTotAccum`直前）: `_elCollKey`/`_elCollisionExcludedSet(data)`（memo化）/`_elCollExcluded`/`_elCollMarked`/`_elCollMarkNode`（残した側の明細行に「※被り有」バッジ）。`_elTotAccum`に`get.excluded`を追加し**表示総計だけ**配線＝app-02 `_detailTotRowFor`・app-04 `_trTT`(取引テーブル)・app-06 `_elWeeklyTargetSummaryV2`(第3引数dataOpt追加)/`_ovPnlTbl` totOf/`_grpTable`/`_kpiBlockOf`/`_groupPanel`/`_periodTot`。α総当たり/理想α/推奨基本α系（`_elIdealAlphaV2`・α感応度カーブ・損切り値別シミュ・α意思決定表・`_elBaseAlpha*`）には付けない＝不変。inline複製にも反映＝app-02 `_sumRow`(_recsM/_stM)・app-04 `_wkRow`(_wkRecsM/_wkStM)/`_pbRow`(_pbRecsM)/`_pnlDetailTableEl`フッター(_collXpb)。明細行の「※被り有」＝app-02 `_detailRowsFor`/EntrySignalSection行・app-04 `_pnlDetailTableEl`と取引テーブル行・app-06 `_recTable`（時間セル・除外された良い方側は無印）。**追い配線（同日ユーザー承認＝表示系は全部反映）**: app-02 EntrySignalSection合計行(_esTotループ冒頭skip)・app-08 ホーム月次集計(_mAgg)・app-04 検索日カード（実現損益合計のみ除外・勝敗カウントは全件）・カレンダー日別ランク(app-05 gradeByDate)＋チャート早見表(`_elCalcChartGrades`に第4引数exclFn追加・app-04の3セルで配線)・記録帳 累積損益カーブ(`_elCumPnlSectionV2`にdata prop追加＝渡すと被り除外でフィルタ・呼び出し3箇所配線)。Sig直渡し用ヘルパー`_elCollExcludedSig(data,stock,date,s)`追加（app-05）。**可視化強化（同日・記録帳監査後のユーザー選択①②④⑤）**: `_elCollMarkNode`を両側化（残した側=琥珀「※被り有」/除外側=灰「被り除外」）・`_elCollisionExcludedSet`の返り値に`info`（key→{role,own,oStock,oTime,oMain}＝ペア相手情報）追加・`_elCollExclCountRecs(data,recs)`（除外件数）・`_elCollPairNode(data,r)`（EntryLogCardのペア相手1行・data無し呼び出しはnull）。記録帳KPI3箇所（集計タブ`_kpiBlockOf`/シグナル別`_groupPanel`/期間タブ`_periodKpi`）の件数カードに「被り除外n件」サブ表示・`_recTable`下に凡例（該当行がある時のみ）。EntryLogCardヘッダ下にペア情報行（app-05）。**記録帳監査の追補（同日）**: EntryLogCardに採用α内訳（`_elAlphaBreakdownNode`＝基本+浮+追加）と詳細タグ行（`_elSigDetailSec`から底/起/特徴を1行合成＝明細表の2行表示と対称）を追加。監査結論=スルー母数(_elInclTotal)・浮き足判定(_elHasNumReason=_elUkiYes)・明細2行化(_elSigCell共有)は追従済み／△保有分析の生holdExp参照は保存時導出で同値（技術負債メモ）／検索→詳細タグ分析ジャンプ(Ph2b)は既知の保留。実V8合成データ検証（ペア除外/件数/単独不変/理想α不変/同時刻同額/main無しペア）全PASS。sw v60→v61。**2026-07-08 銘柄別ビューは同一銘柄内の被りだけ除外（別銘柄との時間かぶりでは落とさない）**: 全ヘルパーに任意の第3引数`scope`（銘柄名）を追加＝`_elCollisionExcludedSet(data, scopeStock)`がscope指定時は`byDay`をその銘柄の記録だけに絞ってペアリング（memoはscopeごと`_elCollMemo`マップ）。scope省略/null＝全銘柄横断（従来＝本日/今週/取引テーブル/検索日カード/ホーム月次/カレンダーは不変）。配線＝**銘柄別のみのビューにscopeを渡す**: app-02 ChartSection（EntrySignalSection/WeeklyPnlPanel＝`stock`）・app-04 早見表`StockQuickRefTable`（`_elCalcChartGrades`のexclFnに`activeStock`）・app-06 EntryLogView（`_collScope=_isAllStock?null:_selStock`を1つ定義し全セクションの`excluded`/`_elCollExclCountRecs`/`_elCollMarkNode`/`_elRowStyleWithColl`/`_elWeeklyTargetSummaryV2`(第4引数)/`_elCumPnlSectionV2`(scopeStock prop)へ渡す＝全体タブ→全銘柄横断・銘柄タブ→自銘柄のみ）。`EntryLogCard`に`collScope`propを追加（`_elCollPairNode`へ）。`_elDayStockBenchV2`は元々被り除外なし＝対象外（据え置き）。V8実証: クロス銘柄被りはscope時に除外されない/同一銘柄被りはscope時も除外/global不変。sw v67→v68。**2026-07-08c 被り除外件数の可視化を拡張（sw v70/v71）**: `_elCollExclCountRecs`を使い①本日/今週の損益データ見出し（app-04・不算入バッジの右に紫「被り除外N件」・全銘柄横断）②ChartSection単一銘柄「今週の損益データ」見出し（app-02・scope=stock）③検索の日付カード見出し（app-04・その日の全銘柄・_collExclN）に追加。**紫ドット新設**（app-05）`_elCollDot`/`_elDayStockCollCount(data,stock,date,scope=既定stock)`/`_elDayCollCount(data,date)`＝不算入(水色)と別チャンネルで両立→銘柄タブ（app-03 StockTabsにcollCount prop追加・app-04で`_elDayStockCollCount`配線＝scope=その銘柄）とホームカレンダー（app-05 Calendar・`_elDayCollCount`＝全銘柄横断）に点表示。**記録帳🗂記録一覧に「被り除外のみ」トグル**（app-06 collOnly state・_osFilRecsを`_elCollExcluded(...,_collScope)`で絞る・表示のみで集計/KPIは不変・0件時は非表示）。旧メモの「不算入のみN件フィルタ(listExclOnly)」は現行app-06に存在しない（旧EntryLogView削除で消失）＝この被り除外トグルは単独新設。
- **シグナル名の統合改名（2026-07-07f・`_migSignalRename2`＝app-01 migrateData）**: 底抜け水準線OS→底抜けラインOS／底つきサイン水準線OS→底つきラインOS／寄り付き足OS→寄り付きラインOS。ユーザーがマスター名だけ変更→過去記録が別シグナル扱いになった件の追従＝旧名の全保存箇所を新名へ一括書き換え（旧「底抜けラインOS」既存記録とも統合）。対象=記録(`tag`/`tags`dedupe/`sigDetail`キー)・`custom.signalTags`・詳細候補(`custom.sigDetails`=和集合/`custom.sigDetails2`=セクション別和集合)・浮き足対象(`custom.ukiSignalNames`/`ukiSignalName`)・出現欄メモ(`charts[*].apMemos`の「s|id|名前」キー)・手動出現(`appearances[].name`)・EPナビ保存(`epNavi[].tag`)。キー衝突は統合（配列=和集合・単一値=新名側優先）。冪等。`_UKI_DEFAULT_SIGNALS`(app-05)は["底抜けラインOS"]の1本に。実V8検証24項目（各書き換え・カスタム記録不変・非シグナルキー不変・冪等性）全PASS。sw v61→v62。
- **マスター改名の全域追従・恒久版（2026-07-07g）**: 今後の改名は自動で過去記録に追従（完全削除は従来どおり記録に触らない）。新設 `_elSignalRenameData(prev,oldNm,newNm)`（app-05・`_elSigDetailRenameSig`直後）＝シグナル名改名を旧名の全保存箇所（記録tag/tagsのdedupe/sigDetailキー・signalTags/ukiSignalNames/ukiSignalName/sigDetails/sigDetails2・apMemosキー・appearances[kind=signal].name・epNavi[].tag）へ一括適用した新dataを返す純関数（copy-on-write・改名先が既存でも統合＝配列和集合/単一値新名側優先）。EPナビ選択肢管理の`_sigRename`(app-04)をこれに差し替え（旧実装は①既存名で黙って中断②apMemos/appearances/epNavi/uki未追従）。詳細タグ改名`_detRename`(app-04)も既存名中断→統合(dedupe)に変更。テクニカル改名（TechnicalManageModal・app-02）に`onRename`プロップ追加＝AppearanceSection側で全チャートの手動出現行(kind=tech)の名前を追従。実V8検証20項目（統合/単純改名/no-op/copy-on-write参照同一性）全PASS。sw v62→v63。
- **改名追従の全UI展開（2026-07-07g後段・「どこで名前を変えても追従」）**: 残っていた「同名が既にあると黙って中断」を全て「統合(dedupe)」へ変更＝①エントリー記録フォームの詳細タグ改名(app-05 fDetAdd.old)②追加α根拠改名(app-05)③~~根拠詳細改名~~。**注: ②の根拠詳細キー追従（custom.addReasonDetails/signal.addReasonDetail）と③根拠詳細改名は、追加α根拠の詳細機能ごと2026-07-09に廃止済み＝現存せず（②は根拠名の改名のみ生きている）。**④銘柄改名(handleRenameStock app-04)の追従漏れ3つを補完＝custom.epnStocks（EPナビ表示銘柄）/stockSubCatRefs/stockInfoTabs（銘柄名キーのmap）。チャート形状タグ/銘柄タグ/ニュースカテゴリの改名は従来から記録追従済み（同名時はalertで明示中断＝据え置き）・イベントカテゴリはID参照で改名自動追従。sw v63→v64。
- **被り除外の行全体色分け（2026-07-08・ユーザー要望）**: 新設 `_elRowStyleWithColl(data, r)`（app-05・`_elNotInclRowStyle`直後）＝スルー(灰)/不算入(水色)に加え、時間かぶりで除外された記録の行を薄紫（#F5F3FF＋左#A78BFA・opacity0.68）で全体色分け。優先順位=スルー/不算入が先。行スタイル適用5箇所（app-02 EntrySignalSection行/WeeklyPnlPanel明細行・app-04 取引テーブル行/_pnlDetailTableEl行・app-06 _recTable行）を `_elNotInclRowStyle(s)`→`_elRowStyleWithColl(data, r)` に差し替え。「被り除外」バッジと凡例も紫系に統一。実V8検証（除外側=紫/残す側・単独=null/不算入優先/data無しは従来）全PASS。sw v64→v65。
- **シグナル統合（2026-07-17・`_migSignalRename6`＝app-01 migrateData・sigRename5直後）**: 「水平線耐えOS」「水平線底抜け」→既存「底つきライン」へ吸収（ユーザー指示＝元は同一シグナル）。各々の旧世代名（底つきラインOS/底つきサイン水準線OS/水平線耐えラインOS/水平線耐えライン）も同じ新名へ集約＝先行rename3/4/5のフラグ先行同期・実行順に依らず1本化。正規化照合済み`_elSignalRenameData`(app-05)で記録tag/tags/sigDetailキー・signalTags・sigDetails/sigDetails2・uki・apMemos・appearances・epNaviの全経路を移行（既存「底つきライン」へは統合＝配列和集合/単一値新名側優先）。冪等（一回性フラグ）。合成データ検証16項目（統合/dedupe/和集合/既存名不変/旧世代名吸収/冪等）全PASS。sw v178→v179。
- 構想メモ（未実装）: 基本αのプリセット複数化（α-A/α-B・Aがより大きいα値）。

- **指値不成立リスク（OS値＝α値）2026-07-20**: ユーザー要望「α値がOS値と同じ記録が何件あるか、それを除外した場合の損益」。予定EP（水準線＋採用α）にちょうど到達しただけで一度も上抜けなかった記録＝実際の指値注文が約定しなかった可能性がある記録を数え、除外後の保守的な損益を併記する。**判定（AskUserQuestionでユーザー決定）＝`_elOsMaxAll`（OS1〜3高値の最大・アウトカム盲目）===`_epOwnAlpha`（採用α）の「ちょうど一致」**。後の足でEPを上抜けた記録は「刺さった」とみなし対象外。**実エントリー済み（`_elIsEntered` or 実現損益あり）は約定した証拠につき対象外**＝仮想損益（見送り等）にだけ効かせる。新設（app-05・`_elTotAccum`直前）: `_elFillRisk(s,item)`/`_elFillRiskRec(r)`/`_elFillRiskCountRecs(recs)`/`_elFillRiskNode(r)`（明細行の「指値注意」バッジ・teal #0F6E56）。**時間かぶり(`_elCollisionExcludedSet`)と違い記録単体で完結する判定＝セット構築もmemoも不要**。配線は時間かぶりと同じ線引き＝表示総計のみ（α総当たり/理想α系には付けない）。UI（レイアウトはshow_widget3案提示→案C採用）: ①app-06 `_fillRiskSection(rs, scopeNote)`＝`_secH("🎯 指値不成立リスク（OS値＝α値）")`＋4セル（該当件数／通常の最終損益／除外後／差額）＋「該当のみ表示」トグル（`riskOpen` state・`_recTable`で該当記録だけ表示）。通常側は既存KPIと同じ配線（時間かぶり除外あり）＝除外後は「そこに指値リスクを足しただけ」で必ず同一母数・同一基準。配置＝損益タブ（`v2recs`・期間別表の直後）と`_groupPanel`（`_addFilOf(recs)`＝上のKPI `_kpiOs`と同母数）。②`_kpiBlockOf`の件数カード副文言に「・指値注意N件」（`_friskN`）＝`_kpiBlockOf`を使う全パネルに波及。③`_recTable`の時間セルに`_elFillRiskNode(r)`バッジ（`_elCollMarkNode`の隣）。**④週間・月間・累積の件数（追加要望 2026-07-20）＝`_ovPnlTbl`に「指値注意」列を新設**（損切り列と最終損益列の間・`friskCell(n,tot,ex)`＝件数＋対件数の率・0件は「—」）。日別/週別/月別トグルでそのまま週間・月間の件数になり、tfootの合計行が累積。展開明細の`colSpan`を8→9に追随。実機マウント検証: 判定4パターン（ちょうど一致=true／上抜け=false／実エントリー=false／未達=false）・セクション数値（通常0円3件→除外後-400円2件・差額-400円＝KPI最終損益と一致）・トグルが該当1件だけ表示・週別（7/20週1件50%・7/6週1件100%・6/8週1件50%・合計3件60%）・月別（07月2件67%・06月1件50%・合計3件60%）全PASS。console error無し。sw v203→v204。
- **指値不成立リスクセクションに日別/週別/月別の内訳（2026-07-20b）**: ユーザー要望「指値不成立リスクセクションでは、日・週・月別に分けて見れるようにしたい」。**期間の区切りロジックを共通化**＝`_ovPnlTbl`のローカル`keyOf`/`labelOf`をapp-06コンポーネント直下へ抽出（`_granKeyOf(ds,g)`/`_granLabelOf(k,g)`・週=月曜起点5営業日・月=YYYY-MM）。`_ovPnlTbl`は`keyOf=function(ds){return _granKeyOf(ds,g);}`の薄いラッパに置換＝挙動不変。日別/週別/月別のセグメントUIも`_granSeg(cur,setFn,keyPfx)`として共通化し、全体損益のインライン実装（3案ボタン）を置換（[[project_scalping_dedup_backlog]]の方針＝二重実装を作らない）。新設: `_friskTotOf(x,exFill)`（通常/指値リスク除外の集計器＝4カードと内訳表で共用）・`_fillRiskGranTbl(rs,g)`（期間／件数／指値注意／通常の最終損益／除外後／差額＋tfoot合計行＝累積）。granは`riskGran` stateで**全体損益の`gran`とは独立**（別々の粒度で見られる・既定week）。**合計行は上の4カードと同じ母数rs全体＝カードと必ず一致**（`_ovPnlTbl`の合計は4月＝EMA参考期間を抜くが、こちらはカード整合を優先して抜かない・コメントに明記）。実機マウント検証: 週別（7/20週2件中1件50%・-400→-800・差額-400／7/6週1件中1件100%・+400→—／6/8週2件中1件50%）・月別（07月3件中2件67%・0円→-800・差額-800／06月2件中1件50%）・日別（07-20/07-06/06-10）・合計行は粒度によらず不変（5件・3件60%・-400→-1,600・差額-1,200）・**2つのトグルが独立動作（全体損益=月別／リスク=日別を同時に確認）**・全体損益表が`_granSeg`置換後も従来どおり切替可能。console error無し。sw v204→v205。
- **指値不成立リスクを全体損益表へ統合＋独立の内訳表を廃止（2026-07-20c）**: ユーザー指摘「平均とかないね。独立のセクションとするのではなく、元の表に組み込む方がいいかな？」→統合案を採用（show_widgetでモック提示・セクションは「縮小して残す」を選択）。**`_ovPnlTbl`に「除外後（指値注意を除く）」列を新設**＝`totExOf(x)`（`totOf`の除外条件に`_elFillRiskRec`を足しただけ＝母数/基準はtotOfと完全に同一）＋`exclCell(a,b,days,ex)`（`_yenNR`＋既存`avgDayLine`の1日平均＋差額の小書き）。**元の表に載せたことで1日平均が自動で付く**（要望の「平均が無い」を解消）＝pnlCellと同じ体裁。**差額は0のとき行を出さない**＝該当記録が無い期間は最終損益と同額であることが一目で分かる。前日追加の「指値注意」列と隣接し、同じ行で 最終損益→除外後→差額 が横並びに読める。展開明細の`colSpan`を9→10に追随。**削除**: `_fillRiskGranTbl`（セクション内の日別/週別/月別 内訳表）と`riskGran` state、および`_fillRiskSection`内の`_granSeg`呼び出し＝件数/指値注意列とトグルの二重持ちを解消。`_fillRiskSection`は**4カード（該当件数／通常の最終損益／除外後／差額）＋「該当のみ表示」トグル**に縮小（一目での件数確認と対象記録の確認に専念）。`_friskTotOf`は4カード用として存置。**2026-07-20bで抽出した`_granKeyOf`/`_granLabelOf`/`_granSeg`は`_ovPnlTbl`＋損益タブの単独利用として存置**（挙動不変・`_ovPnlTbl`が短く読みやすくなるため差し戻さない）。実機マウント検証: 週別で 7/20週=指値注意1件50%・最終損益-400(1日平均-400)→除外後-800(1日平均-800)・差額-400／**7/6週=該当0件で除外後が最終損益と同額-1,600・差額行なし**／6/8週=1件50%・-400→-800・差額-400／合計=2件33%・-2,400→-3,200・差額-800。**セクションの4カードが表の合計行と完全一致**（-2,400／-3,200／-800）。ページ内のtableが1つだけ＝内訳表の消滅を確認。銘柄パネル(`_groupPanel`)のセクションも4カードで正常描画。console error無し。**注意: 期間内訳は「全体損益（期間別）」を持つ損益タブのみ＝銘柄パネルは4カードのみ**（元表が無いため）。sw v205→v206。
- **「指値注意」→「指値同値」改称＋2列を1欄に統合（2026-07-20d）**: ユーザー指示「『指値注意』でなく『指値同値』ね。指値同値欄は最終損益欄の右に移動して、除外後欄と統合してひとつの欄にして。上に件数／下に除外後の最終損益額」。①**全文字列を`指値注意`→`指値同値`に一括置換**（app-05/app-06・11箇所＝`_elFillRiskNode`の明細行バッジ・`_kpiBlockOf`件数カード副文言・表ヘッダ/title・コメント。関数名`_elFillRisk*`/変数`_friskN`等の内部名は不変）。②**`friskCell`と`exclCell`を1つの`friskCell(n,tot,a,b,ex)`に統合し、列位置を損切りの右→最終損益の右へ移動**＝上段に該当件数（+対件数の率を同じ行に小さく併記）・下段に除外後の最終損益（`_yenNR`）・差額は小書きで3行目。**差額0（該当0件）のときは差額行を出さない**＝最終損益と同額であることが一目で分かる。**該当0件でも下段の金額は出す**（列全体が「—」だと欠測と紛らわしいため・0件はグレー表示）。1日平均の小書きは統合で外した（隣の最終損益列に残っており、同じ行で対比できるため）。列数10→9に戻り展開明細の`colSpan`も10→9へ追随。最終列順＝週/日数/件数/到達/利確/損切り/**最終損益**/**指値同値**/実現損益。実機マウント検証: 列順・セル2段構造（7/20週=1件50%→-800円・差額-400／7/6週=0件→-1,600円・差額行なし＝最終損益と同額／合計=2件33%→-3,200円・差額-800）・KPI件数カード副文言「v2記録のみ・指値同値1件」・旧名がページ上に0件・展開明細のcolSpan=9・console error無し。※セクション見出し「🎯 指値不成立リスク（OS値＝α値）」は改称対象外（ユーザー指摘は列名のみ）。sw v206→v207。
- **セクション見出しも「指値同値」に統一（2026-07-20e）**: 2026-07-20dの列名改称に続き、ユーザー指示「揃えて」でセクション見出し側の旧表現も統一。`指値不成立リスク`→`指値同値`に一括置換（app-05/app-06・8箇所＝`_secH("🎯 指値不成立リスク（OS値＝α値）")`→`_secH("🎯 指値同値（OS値＝α値）")`と、`_uFR`/`_granKeyOf`/`_granSeg`/`_friskN`/`_friskTotOf`/`_groupPanel`配線まわりのコメント）。**これで表示・コメントとも用語が「指値同値」1本**（関数名`_elFillRisk*`・変数`_friskN`等の内部名は不変＝挙動に影響なし）。実機マウント検証: 見出しが「🎯 指値同値（OS値＝α値）」・ページ上に旧名（指値注意／指値不成立）が0件・4カードとトグルは従来どおり・console error無し。sw v207→v208。
- **指値同値欄に1日平均を追加（2026-07-20f）**: ユーザー指示「指値同値欄でも一日平均額は表示して。差額行の下」。`friskCell(n,tot,a,b,ex)`→`friskCell(n,tot,a,b,days,ex)`に引数`days`を足し、末尾に既存`avgDayLine(b.hold2, days)`を追加（他の損益列と同じ体裁・平均の分子は**除外後**の金額＝その列自身の数字）。呼び出し2箇所に日数を渡す＝明細行`dn`(_bizDaysIn(k))・合計行`_ovTotDays`。2026-07-20dで統合時に一度外したものを復帰（隣の最終損益列とは分母は同じ営業日数・分子が違うので値も異なる）。**段の順＝件数(＋率)／除外後の最終損益／差額／1日平均**。差額行は0（該当0件）のとき出さない仕様は不変なので、該当0件の期間は 件数/金額/1日平均 の3段になる。実機マウント検証: 7/20週=1件50%・-800円・差額-400・1日平均-800（-800÷1日）／7/6週=0件・-1,600円・1日平均-320（差額行なし・-1600÷5日）／6/8週=1件50%・-800円・差額-400・1日平均-160（-800÷5日）／合計=2件33%・-3,200円・差額-800・1日平均-291（-3200÷11日）。すべて算術一致・console error無し。sw v208→v209。
- **「指値同値」バッジを記録の明細表 全5表に展開（2026-07-25）**: ユーザー指示「この表でも指値同値は表示されるようにして」（日別ページの🎯エントリー記録の画面）。バッジ`_elFillRiskNode(r)`(app-05)は記録帳の記録一覧(app-06:6065)だけに配線されていたので、同じ並び＝**時間セルの`_elCollMarkNode`（被り除外バッジ）の直後**へ4箇所追加＝`app-02:4677`(EntrySignalSection 🎯エントリー記録)・`app-02:5014`(WeeklyPnlPanel 今週の損益データ)・`app-04:5779`(DayView 取引タブのエントリー記録)・`app-04:6128`(DayView 💰損益タブの記録表)。4表とも`r={stock,date,signal,item}`が既にスコープ内（`_elCollMarkNode(data,r,…)`が同じ`r`を使用）なので**判定・集計の配線は一切変更なし＝表示のみ**（`_elFillRisk`は「表示総計」限定でα総当たり系に配線しない方針を維持）。sw `v264`→`v265`。
- **⚡浮き足%分析を株価帯別に＋推奨%も帯優先（2026-07-25）**: ユーザー要望「エントリー記録帳の浮足％分析も株価帯別にしようと考えている」。AskUserQuestionで①配置=案A（浮き足%タブに帯ピル）②推奨%も帯優先③母数は全部そろえる、を確定。**①帯グルーピングを単一源化**＝`_bandAxisBody`内のインライン実装を`_pbSplitByBand(pool)`（app-06・EntryLogView直下）へ抽出し💴株価帯別タブと⚡浮き足%タブで共用（返り値`{bounds,groups}`・実帯は0件でも表示／材料・不明は0件なら非表示＝旧挙動と同一）。**②⚡浮き足%タブ**＝新state`ukiBand`（既定`"all"`）＋`_subTabBar`の帯ピル［すべて/💴帯…/⚡材料あり/帯不明］。選択帯は**KPI早見・加算率ボード・記録一覧の3つ全部**に効く（`_ukiRecs`単一変数）。ボードの母数を`_v2recsAllData`→`_ukiRecs`に変更（`_sigUkiPool`⊂`_v2recsAllData`＝v2かつデータ算入なので`"all"`時は従来と同結果）。**③推奨%の株価帯レッグ**＝`_elUkiPctPickScoped(data,refDate,mode,reasons,**stock**)`に第5引数を追加。`_pbDayBandOf(data,stock,refDate)`で当日の帯を取り、同帯の記録（銘柄横断）が`_EL_BASE_MIN_N`以上なら`pool`を帯へ差し替え（`byBand`/`bandLabel`を返す）。**帯不明・⚡固有材料日・帯が薄い場合は全銘柄プールへ純フォールバック＝stock未指定なら完全に従来と同一（後方互換）**。根拠別(_sp)の絞り込みは帯プールの上に重ねて効く。応用の「基本+10クランプ」再帰も同じ`stock`スコープで取る。呼び出し2箇所に銘柄を配線＝記録フォーム(app-05 `fStock`)・EPナビ計算フォーム(app-04 `stock`)＋両方の「推奨%」ピル右に`💴〜4000円`バッジ（`byBand`時のみ・title に件数と条件）。**⚠️頻度(spanOverride/bandSpan)は浮き足%ボードには無関係**（頻度カードを持たないため）。検証＝esprima構文OK＋実マウント（SW unregister+cache削除で新版確認）・帯レッグの合成データ検証［stock無し=24件/byBand=false、帯12件=帯採用、帯9件=全体へ戻る、材料日・帯不明=全体］・UIで帯ピル選択→KPI早見/ボード見出しが追従。sw `v265`→`v266`。
- **OS欄の「最高」→「実現最高」＋OS1〜5へ拡張（2026-07-25）**: ユーザー指摘「浮き足〇の記録一覧でのOS・損益詳細欄の最高OS値は、手じまいまでの最高値ではないの？違うなら『実現最高』と名前を変えてそうしてほしい」。調査結果＝**（）外は元から×/損切り打ち切り版(`_elOsMaxCapped`)＝ほぼ手じまいまで**だったが、**`slice(0,3)`でOS1〜3しか見ておらず、EPがOS2/OS3にずれた記録では手じまい足(H1/H2)がOS4/OS5に来るため高値が抜けていた**のが違和感の正体。AskUserQuestionで①改名＋OS1〜5拡張②×宣言した足自身の高値は含める（現状維持）を確定。**①`_elOsMaxCapped`の`slice(0,3)`を撤去**＝OS4・OS5も対象（`_epNextExpAt(s,x)`の有効域はx=0〜3なので`i-1`は最大3で範囲内・打ち切り規則は不変）。**②表示専用`_epOsMaxRawAll(s)`を新設**（app-05・`_epOsMaxChainNode`直前）＝（）内の生の最高値を全足に揃える（揃えないと実現＞生になり得る）。**③ラベル「最高」→「実現最高」**＋ノードにtitleツールチップ。分析側の語彙「実現OS」(`_elOsMaxFiltered`)／「生の最高OS」(`_elOsMaxAll`)と揃えた。**⚠️分析用の`_elOsMaxAll`（OS分布/α目安/指値同値判定など20箇所超）と`_elOsMaxFiltered`は一切不変**＝`_elOsMaxCapped`は`_epOsMaxChainNode`専用（表示のみ）なので波及なし。※「実現最高」は×足自身の高値を含む／分析の「実現OS」は含まない＝1足ぶん定義が違う（ユーザー確定で表示は含める側を維持）。セルは記録帳/本日/今週/銘柄別/取引の全表で共有＝全部に効く。**EPがOS2/OS3の記録は表示値が上がる**（回帰ではなく仕様修正）。検証＝esprima OK＋実マウントで3ケース［A: EP=OS2/打切なし→実現最高25(旧12)・B: EP=OS1従来型→12で不変・C: EP=OS2/OS4で打切→25（99）］＋`_elOsMaxAll`は全ケース12で不変＋レンダー文字列「実現最高 25（99）」・console 0。sw `v266`→`v267`。
- **最終損益を「H2まで」→「手じまいまで」に（N段カスケード化・2026-07-25）**: ユーザー要望「最終損益欄、H2までにするのではなく手じまいまでにできる？現状H2までになってるよね？」。AskUserQuestionで①単一源を直す＝表も分析も全部②ロジック＋詳細セルまで、を確定。**旧モデルはEP→H1→H2の2段固定**で、EPがOS1/OS2の記録は次足期待度が○のまま続いてもEPの2本後で打ち切っていた（実測: 4本とも○の記録で 旧+2,000円 / 実際は+4,000円）。**①名前の付け替え**＝旧`_elHold2TotParts`を`_elHold2TotPartsFixed`（2段固定・不変）に退避し、**新しい正本`_elHoldFinalParts`**を追加。呼び出し41箇所(app-02/04/05/06)は機械的に改名しただけで配線は不変＝表・合計・推奨α・推奨損切り・浮き足%・RN・シミュ・ランキング・累積カーブが全部同じ基準で揃う。**②depth汎用プリミティブ**（app-05・`_elHas2Data`直後）＝`_elHoldMaxDepth(s,alpha)`（足数と`_epNextExpAt`有効域x=0〜3の両方で決まる・epIdx=0かつOS5まであれば4）／`_elHoldIsStopAt(s,a,cut,d)`／`_elDynHoldAt(s,a,cut,d)`（d<=2は`_elDynHold`/`_elDynHold2`へ委譲＝従来の正本と完全一致）。**③1段ぶんの規約は旧H1→H2と同型**: 保有判断が×/損切り済/未設定→1段下のまま／その足で損切り→1段下のまま（損切り＝×と同一視）／△→（）外=1段下・（）内=そこまでの差／○→完全○チェーンなら（）外を更新。**④`_elRideVals`の手じまい足もN段化**（`_expD`/`_stopD`をdepth3以降へ延長）＝実現到達・手じまい足ラベル(H3/H4)・保有時間・**時間かぶり判定**が最終損益と同じ深さに。**⑤詳細セル**＝`_epHoldView`/`_elHoldParts`/`_stopRow`に`depth`引数を追加（未指定は従来＝depth<=2は1行も変わらない）＋`_elHoldStackInner`がH３/H４行を描画（**その足まで実際に保有した記録だけ**＝×/損切り/未設定で降りた記録・EPがOS3の記録は従来と同じ見た目）。集計側の縦積みラベル「H２：」→「最終：」＋3表のtitle文言を更新。**後方互換**: OS4/OS5未入力・nextExp3/4未設定（＝未設定は×扱い）・EPがOS3（maxDepth=2）の記録は`_elHold2TotPartsFixed`をそのまま返す＝**従来と完全に同一**。**⚠️これで実現最高(_elOsMaxCapped・同日にOS1〜5へ拡張)と最終損益・実現到達の深さが再び一致**（2026-07-16に揃えた不変条件を復旧）。検証＝esprima OK＋実マウントで6ケース［4本とも○: 2,000→4,000/手じまいH4・H2で×: 2,000のまま・nextExp3未設定(旧記録): 2,000のまま・H3引けで△: main3,000(ref+1,000)・H2引けで△: main1,000(ref3,000)・EPがOS3: maxD=2で完全一致］＋詳細セルがH３/H４行を描画（旧記録は3行のまま）＋`_elTotAccum`のEP-300/H1 1,000/最終4,000＋実現最高と実現到達mxの一致＋console 0。sw `v267`→`v268`。
- **【実バグ・当日回帰】実現最高が「降りた後の足」を1本含んでいた＋OS連鎖を手じまい足まで（2026-07-25b）**: ユーザー指摘「OS・損益詳細欄も手じまいまでのHが表示されるべきかな？」の調査中に発覚。提示された記録（高値5/7/7・次○→次○→次×・OS4高値9）で**実現最高が9＝保有していない足の高値**を表示していた（H行はH2までで正しい＝次×が手じまいの合図）。**真因＝`_elOsMaxCapped`が「その足を保有したか」を判定する前に高値を算入していた**。2026-07-06の次足期待度統一以降 `_epNextExpAt(s,i-1)` は「足iを保有するか」の意味なので、×なら足iは未保有＝入れてはいけない。旧コメント「×になった足自身の高値は含める」は統一前の（足自身の到達期待度）解釈の名残で、`slice(0,3)`がEP=OS1の記録で露見を防いでいたのを **2026-07-25のOS1〜5拡張が表に出した**。**修正＝EP以降の保有足だけ「算入の前に」打ち切り判定**（待ち足・EP未成立の経路は従来どおり算入してから）。これで `_elOsMaxCapped` ≡ `_elRideVals.mx`（実現到達）が常に成立。**⚠️2026-07-25のAskUserQuestion「×宣言した足自身の高値は含めますか？→含める」は、当該の足を「手じまいした足＝まだ保有していた」と誤って説明した上での回答だった**（実際は降りた次の足）。ユーザーの意図（手じまいまでの最高値）に沿って含めない側へ修正。**併せてOS連鎖セル**＝`_epOsChainCell(s, alpha, cutLine)` に第3引数を追加し、**手じまい足がOS3より後まで伸びた記録だけ**その足まで表示（既定は従来どおりOS1〜3・保有していない足は出さない）＝H３/H４行・実現最高と足並みが揃う。app-06の呼び出し2箇所のうちシミュ明細(5380)は損切り値がスコープに無いため2引数のまま（既定15・表示範囲の判定にのみ使用）。検証＝esprima OK＋実マウント［①画像の記録: 実現最高 9→**7**・実現到達mxと一致・OS連鎖は3本のまま・最終損益-100円で不変 ②最後まで保有: OS連鎖が5本に伸び・実現最高10・手じまいH4・最終+4,000円］・console 0。sw `v268`→`v269`。
- **手じまい拡張の反映漏れ監査＋2件修正（2026-07-25c）**: ユーザー確認「エントリー記録帳の合計損益など、反映されるべき場所に反映されてる？」。**単一源に乗っている経路＝OK**（`_elHoldFinalParts`が41箇所＝1記録セル/合計行`_elTotAccum`/`_elCalcStats.sumHold2`/KPI/推奨α評価器`_elH2EvalByFn`の`_h2At`/累積カーブ/ランキング/株価帯/指値同値除外後/シミュ）。**反映漏れ①`_elRealizedOutcome`（app-05・実現結果セル`_elOutcomeCell`＋損切り分析のフィルタ）**＝利益/損失をH2の損益で判定し、H2より後の損切りを"stop"にしていなかった → 手じまい足(`_elRideVals.exitD`)が3以上なら`_elDynHoldAt(exitD)`で判定＋`v.stopped&&exitD>=3`を"stop"に追加。**exitD<=2は従来と完全に同一**。**反映漏れ②損切り率の判定19箇所（app-06）**＝`_elPlanIsStop || _elHoldIsStop || _elHoldIsStop2`＝EP/H1/H2固定で、H3/H4の損切りを数えていなかった（**損切り率は推奨α/推奨損切りのゲート条件**）→ 新ヘルパー`_elStoppedDeep(s,alpha,cutLine)`（app-05・`_elHoldIsStop2`直前＝`_elRideVals`の`stopped&&exitD>=3`）を**既存式にORするだけ**の形で全19箇所へ機械挿入。**⚠️`_elHoldIsStop2`自体は変更しない**（`_elRideVals`が内部で使うため＝書き換えると`_stopD`が壊れ`_elStoppedDeep`と循環する）。H2期待度別分析(app-06 `hold2Exp`の`_calc`)はその足自身のstop率なので対象外。**据置（意図的にH2スコープのまま）**: 記録フォームの「H2結果損益」自動計算(`_elDynHold2`)・H2期待度別の深掘り分析・`_elCalcStats`のh2Yes/h2Mid/h2No/hold2CapSum（外部利用なしの死フィールド）。検証＝esprima OK＋実マウント［H4まで保有: 追加分false＝従来どおり・H3で損切り: 旧判定false→**新判定true**／実現結果stop／手じまい「H3・損切」・旧記録(OS4/5なし): 3項目とも従来と同一］＋最終損益セル4,000＝合計`_elTotAccum`4,000＝実現結果profitの一致・console 0。sw `v269`→`v270`。
- **【実バグ】損切り件数が「降りた後の足の損切り」を数えていた（2026-07-25d）**: ユーザー指摘「ここの損切り数は、最終損益で見たときの損切り数じゃないの？」。実例（07-24 フジクラ 底つきライン α1/損切15）＝**次×でH1で降りた**のに、その先のOS3の高値(18)が損切り値を超えていたため損切り1件に数えられていた（最終損益は−500円＝H1で、損切りではない）。**真因＝集計側の`_elPlanIsStop || _elHoldIsStop || _elHoldIsStop2`は「EP/H1/H2の足のどれかが損切り値に触れたか」で手じまい足を見ていない**。表示側(`_elRideVals`)は2026-07-16に「損切りは期待度手じまいより後には起こり得ない」と修正済みだったが、集計側が取り残されていた（2026-07-25bの`_elStoppedDeep`追加は"深い側"だけ埋めた対症療法だった）。**修正＝`_elIsStopFinal(s,alpha,cutLine)`（app-05・`_elHoldIsStop2`直前）を損切り判定の単一源に**＝E成立v2は`_elRideVals.stopped`（期待度の手じまい足と損切り足の早い方）／それ以外は従来式へフォールバック。`_elStoppedDeep`は廃止し、app-06の**19箇所すべてを`_elIsStopFinal`へ置換**（損切り件数/率・isStop分類・`_stopAt`・`_isStop`・期間別表の`stopsOf`・株価帯・時間帯・シグナル別）。`_elRealizedOutcome`(app-05)も同関数へ統一（未使用化した`_sp/_sh1/_sh2`は削除）。**⚠️`_elHoldIsStop`/`_elHoldIsStop2`自体は変更しない**（`_elRideVals`が内部で使うため＝書き換えると循環する）。**今後、損切り件数・損切り率は必ず`_elIsStopFinal`を使う**。**影響**: 損切り率は推奨α/推奨損切りのゲート条件（≤40%）なので★の選定に効く。過大計上が消えるぶん損切り率は下がる方向。検証＝画像の4記録を再現し**最終損益合計が+4,400円＝画面と一致**（−500/−100/+2,700/+2,300）した上で、**損切り件数 旧1件→新0件**・①の実現結果 stop→loss・EP足で本当に損切りした記録は stop のまま・console 0。sw `v270`→`v271`。
- **同型バグの全数監査＋4件修正（2026-07-25e）**: ユーザー「ほかに似たようなバグがないか徹底的にチェックして」。観点＝**①手じまい足を見ずに「足が損切り値に触れたか」で判定している所 ②表示側と集計側の二重実装のドリフト**。`_elPlanIsStop`（EP足）は**EP足が必ず保有されるため常に安全**／`_elHoldIsStop`（EP足orH1足）・`_elHoldIsStop2`（H2足）は**その足を保有したかを見ていない**、が判定基準。**修正4件**: (a)`_elStopStatsV2`＝損切り内訳(EP足/H1足/H2以降)と損切り率。旧は`h1 = !p && _elHoldIsStop(...)`で、EP足で降りた記録でもH1足の高値が損切り値超えなら「H1で損切り」に計上→`_elIsStopFinal`で先にゲートしてから足へ割当（**KPI早見・株価帯・分析パネル等5箇所で使用**）。(b)`_elKabuTierEval`のstopフラグ（損益は`_elHoldFinalParts`＝手じまい基準なのにフラグだけEP/H1足だった・シミュの損切り表示/anyStop）。(c)`_elStopOvershootSectionV2`の`avoidCut`（「この損切り値なら避けられた」の反実仮想）。(d)`_elMemoPerfSectionV2`の`lost`判定。**問題なしと確認**: `_elDynHold`/`_elDynHold2`/`_elHold*TotParts`内の`_elHoldIsStop*`は「H1/H2まで保有した場合」の反実仮想なので足チェックで正しい／`_elWinBucket`は全足を歩く／`_elDynResult`はEP足のみ／`_elCalcStats`のper-leg cap集計・app-04の損切り済み表示はper-leg表示で整合／`epStopN`(EP足)は安全。**要判断として据置（設計事項・勝手に変えない）**: ①**推奨損切り`_elCutPick`はH1基準**（`_elDynHold`＋EP/H1足stop・`_elCutPickH2`は一致マーク用のみ）②**推奨α詳細表`_elBaseAlphaDetailV2`の損切り率/勝率もH1基準**（選定側`_elBaseAlphaPick`系は最終損益基準＝表示と選定で基準が違う）③`_elOsMaxFiltered`（実現OS・OS分布の主基準）はOS1〜3どまりでH3/H4まで保有した足の高値が入らない。**死コード**: `_elIdealAddForRec`／`_elBaseAlphaH2Pick`／`_elAddAlphaH2Pick`（呼び出し無し）。検証＝esprima OK＋実マウント3ケース［①EP足で降りた(H1足は損切り値超え): 旧true→**新false**・②H1で降りた(画像の記録): 新false・③本当にEP足で損切り: 新true(不変)］＋`_elStopStatsV2`が EP足1/H1足0/H2以降0/率33%（3件中③のみ）＝**旧なら3件100%**・シミュstopフラグも追従・console 0。sw `v271`→`v272`。
- **据置3件を全部やる＋死コード削除（2026-07-25f）**: ユーザー「ぜんぶやって」。2026-07-25eの監査で"要判断"として残した3件を実施。**Ⓐ推奨損切りをH1基準→最終損益基準**: `_elCutEval`（`_elCutPick`の中身）を`_elDynHold`＋EP/H1足stop → `_elHoldFinalParts.main`＋`_elIsStopFinal`へ。母数ゲートも`_elDynResult`の決着判定に統一。返り値の`h1win`フィールド名は互換のため据置（**意味は「最終損益プラス率」に変わった**）。基準が一本化されたので`_elCutPickH2`との一致バッジ（`_elH2AgreeNode`）は無意味になり撤去（app-05記録フォーム/app-06 `_elCutPickCell`の2箇所）。**Ⓑ推奨α詳細表のインサイト文をH1基準→最終損益基準**: 表本体の★ゲート(`_ng`)は元から`_elH2EvalByFn`＝最終基準だったが、**下の説明文だけ`epStop||h1Stop`＋`_elDynHold`のH1基準**で食い違っていた。`_elDynResult`＋`_elHoldFinalParts`＋`_elIsStopFinal`へ統一し、文言「H1勝ち」→「最終損益プラス」・「H1判定可能」→「決着」。**Ⓒ実現OS(`_elOsMaxFiltered`)をOS1〜3→OS1〜5**: EPがOS2/OS3にずれた記録やH3/H4まで保有した記録で到達足の高値が母数から抜けていた。打ち切り規則（保有しない足は算入しない）は不変。**⚠️`_elOsMaxAll`（生の最高OS＝α到達確率・α目安・指値同値の母数）はOS1〜3のまま**＝EPはOS1〜3でしか成立しない性質上それが正しい。**Ⓓ死コード6関数を削除**: `_elIdealAddForRec`／`_elBaseAlphaH2Pick`／`_elAddAlphaH2Pick`（元から未使用）＋Ⓐで不要化した`_elCutH2Eval`／`_elCutPickH2`／`_elH2AgreeNode`。app-06は661,031バイトに。検証＝esprima 4ファイルOK＋実マウント［削除6関数がすべてundefined／Ⓒ実現OS=25（OS4の高値・旧なら12）・`_elOsMaxAll`=12で不変／Ⓐ`_elCutEval` n=12・mean=−1,500＝1記録の最終損益×12で整合・stopRate=1／`_elBaseAlphaDetailV2`と`_elCutPickCell`("16円"・バッジ無し)がエラー無く描画］・console 0。sw `v272`→`v273`。
- **⚡浮き足%タブに「🔁 応用α換算」サブタブ（2026-07-25g）**: ユーザー要望「浮足％でなくすべて応用αを用いた場合の各取引の記録が見れるようにしたい」＋「浮足％を用いた場合との差額が各記録・全合計とも見れるように」。AskUserQuestionで①帯の判定＝**その記録の水準線価格**(`signal.levelPrice`)②換算αに**RNまたぎ加算を含める**③置き場＝浮き足%タブの新サブタブ、を確定。**仕組み**＝既存の表示/損益ヘルパーは全て`(signal, α, 損切り値)`を受けるので**αを差し替えて再計算するだけ**（シミュと同じ機構・保存データは一切変えない）。**新設(app-06・`_ukiScopeToggle`の直前)**: `_EL_UKI_ALT_BANDS`＝[{max:5000,a:3},{max:7000,a:5},{max:Infinity,a:7}]（**〜5000=3円/5001〜7000=5円/7001〜=7円**・ユーザー指定。値を変えたくなったらこの表だけ直す）／`_elUkiAltBandOf(s)`（水準線価格→{price,alpha,idx}・未入力はnull＝換算不可）／`_elUkiAltBandLabel(i)`／`_elUkiAltAlpha(s)`＝帯別応用α＋`_elRnAdd(s)`／`_elUkiAltRow(r,aiOf)`＝{band,curA,altA,cur,alt,diff}（cur/altとも`_elHoldFinalParts().main`＝最終損益・損切り値は記録の採用値のまま）。**UI**＝`ukiSub==="alt"`分岐。KPIカード3枚（浮き足%（実際）／応用α換算／差額（換算−実際）＋1件あたり）＋明細表9列（日付・時刻／銘柄／シグナル／水準線（株価帯）／実際の採用α／換算α／最終損益（実際）／最終損益（換算）／差額）＋合計行。差額プラス行は薄赤・マイナス行は薄緑。**帯ピル(`ukiBand`)の絞り込みがそのまま効く**（母数は`_ukiListRecs`）。水準線未入力の記録は「換算不可」として合計から除外し件数を注記。検証＝esprima OK＋実マウント［合成4件: 水準線4600→帯〜5000/換算α3(実際10)/実際+2,600→換算+1,900/差額−700・6200→5(実際8)/+2,400→+2,100/−300・7800→7(実際5)/+2,100→**+2,300/+200**・水準線なし→換算不可。合計 実際+7,100／換算+6,300／差額−800（3件・換算不可1件除く）］＋サブタブ描画（見出し/説明/カード3枚/表9列/合計行）・console 0。sw `v273`→`v274`。
- **🔁 応用α換算の差額を全件で埋める（2026-07-27）**: ユーザー指摘「ちゃんと手じまいまでにしてる？差額欄もしっかり埋めて」。**手じまいは元から正しい**（`_elUkiAltRow`は`_elHoldFinalParts().main`＝1記録セル/合計行と同じ正本ヘルパー）。**実バグ＝片側が無エントリーの行を丸ごと捨てていた**: 最終損益の（）外(main)がnullになる①×見送り(スルー)②α未達(EP不成立)③（）外が立たない△エントリー、を「換算不可」として差額—・合計からも除外していたため、**「αを下げたから取れていた取引」（例: 05/20 JX金属 実際α12=未達→換算α3なら+1,800）が応用α換算の効果ごと集計外**になっていた。AskUserQuestionで**①0円扱いで全件算入 ②セルは「0円」＋理由バッジ**を確定。**新設(app-06・`_elUkiAltRow`の直前)**: `_elUkiAltWhy(s,a,mainV)`＝不成立理由（"スルー"/"未達"/"△のみ"・成立と α==null はnull・`_epIsXSkip`→`_elH2Miss`の順で判定）。`_elUkiAltRow`は`cur`/`alt`を main!=null ならmain・nullなら**0**へ（**nullになるのはα不明＝帯不明(水準線未入力)の時だけ**＝真の換算不可）＋`curWhy`/`altWhy`を返す。①②は「そのαなら取引しなかった＝0円」、③は（）外＝0の既存規約（`_elTotAccum`と同じ）で、いずれも（）外への寄与は0円＝算入して整合。**UI**＝`_altAmtWhy(v,why)`でグレーの「0円」＋下段に小さく理由バッジ、合計行に「（うち無エントリー0円算入 N件）」、実際カードの副題にも同注記、説明文に0円算入の規約を明記。`_altT.ne`＝0円算入件数。**効果**（ユーザー実データ23件）＝実際+11,300→**+14,200**／換算+10,400→**+17,100**／差額**−900→+2,900**（結論が反転）。検証＝全app-*.js `new Function` OK＋実マウントconsole 0＋`_elUkiAltRow`単体5ケース［α未達→0円(未達)／os1Exp=×の見送り→0円(スルー)／nextExp1=△の△エントリー→0円(△のみ)／両側成立→従来どおり／水準線なし→cur/alt=null＝合計から除外］。sw `v274`→`v275`。
- **💰全体損益（期間別）の展開明細を「対象期間の全記録」へ（2026-07-27b）**: ユーザー指摘「ここに不算入やスルー記録がないのはなぜ？全記録を表示してほしい」＋「表示だけしてくれればいい。算入云々でなく」。**確認結果＝スルーだけが表示専用として出ていた**（2026-07-20b・`_thruByP`は`_epIsV2(s) && _elIsThru(s)`）ので、**不算入(includeInTotal=false)・②データのみ・旧記録(非v2)・母数トグルで外れた記録は一切見えていなかった**。**変更**＝`_thruByP`→`_extraByP`＝**filtered − rs**（集計母数に入らなかった記録すべて）に一般化。`_extraLbl(r)`＝理由ラベル（スルー／不算入／データのみ／旧記録／対象外・この優先順）・`_extraBrk(rows)`＝内訳文言。**母数rsは一切触っていない**＝件数/到達/利確/損切り/最終損益/実現/1日平均/合計行/`_aggKeys`は完全不変（「表示だけ」の据置方針そのまま）。**表示**＝明細見出し「N件＋表示のみM件」／注記「※淡色の行＝集計に入らない記録（スルー2件・不算入1件・データのみ2件）。件数・損益・率のどれにも入りません」／期間行バッジは全部スルーなら「スルーのみ」・混在なら「算入記録なし」。**`_recTable`に第5引数`dimOf(r)`を新設**（既存7箇所の呼び出しは未指定＝挙動不変）＝ラベルを返した行に淡色(opacity .6/`#FAFAF9`/左線`#D6D3D1`)＋グレーのバッジ。スルー/不算入は`_elNotInclBadge`＋`_elRowStyleWithColl`が元から色分けするので`_elIsExcluded`で二重付けを回避。**検証**＝全app-*.js `new Function` OK＋合成データ実マウント（TESTA 5件＝通常2/スルー2/不算入1）で ①既定: 見出し「2件＋表示のみ3件」注記「スルー2件・不算入1件」・不算入行が水色`#38BDF8`で出現（**変更前は非表示**）②`custom.rotatingStocks=["TESTA"]`で②データのみ化: 「0件＋表示のみ5件」「スルー2件・不算入1件・データのみ2件」・データのみ行がグレー左線`#D6D3D1`＋「データのみ」バッジ・期間行バッジが「算入記録なし」へ・console 0。sw `v275`→`v276`。
- **記録一覧の並び順を「日付が新しい順」既定＋トグル（2026-07-27c）**: ユーザー指示「デフォルトは日付が新しい順／並び替えは古い順と選べるように／各日付の中では時間が早い順」。**2段ソート**＝日付だけ反転し、**どちらの順でも各日付の中は常に時間が早い順**（日付＋時刻を繋げた文字列の単純降順にすると日内まで逆順になるのでNG・`_byDateDescTimeAsc`は日付と時刻を分けて比較）。AskUserQuestion＋show_widget 2案提示で**①コントロール＝表の右上セグメント（日別/週別/月別と同じ形・案A）②適用範囲＝全ての記録一覧**を確定（旧「記録一覧は日時昇順に統一 2026-07-18」を上書き）。**新設(app-06・EntryLogView内)**: state `recOrder`（既定`"desc"`・**全一覧で共通の1状態＝どこで切り替えても全部に効く**）／`_byDateDescTimeAsc`／`_recSorted(rs)`／`_recSortBar()`。**`_recTable`が並べ替えとトグル表示を一手に引き受ける**＝`_recSorted(recs)`してから`limit`で切る（「新しい順の先頭N件」になる・旧は昇順の先頭N件）＋2件以上のとき表の頭に`_recSortBar()`を自動表示。呼び出し側7箇所は無改修（残っている`.sort(_byDateAsc)`は二度手間なだけで無害）。🔁応用α換算だけ`_elv2Table`製で自動表示に乗らないので`_ukiListRecs`を`_recSorted(_ukiRecs)`にし、明細表の上に`_recSortBar()`を明示的に置いた。**検証**＝`new Function` OK＋合成データ実マウント（TESTA 7件×3日）で ①既定: 07-17(09:50→10:15)→07-16(09:05→13:40)→07-15(09:10→10:20→11:30)＝**日付降順×日内昇順**・セグメントは「新しい順」が白 ②「古い順」タップ: 07-15→07-16→07-17の完全昇順へ ③銘柄タブの🗂記録一覧へ移動しても「古い順」が維持＝状態共有を確認 ④損益/集計・銘柄タブ・📡シグナル総合・⚡浮き足%・🔁応用α換算を順に開いてconsole 0。sw `v276`→`v277`。

- 【ホーム損益チップの指値除外 2026-10-04】`_snDailyPnlMap`/`_snMonthPnlAgg`(app-05) に `finalEx`(指値同値を除いた想定損益)/`eqCnt`(除外件数)を追加。app-08 の「損益」チップ sub2 に「指値除外 ±X円」を表示（該当0件の月は非表示）。

- 【算入銘柄に「📅日替わり」擬似銘柄 2026-10-04】`_EL_AMT_ROT`(app-05)を custom.amtStocks に入れると rotatingStocks の銘柄をまとめて算入（指定日だけは従来どおり _isDataOnly が判定）。移行は app-01 `_amtStocksSeed3`。

- 【算入銘柄の絞り込みを取りやめ 2026-10-04】既定のフジクラ・SBG絞り込みを廃止し、app-01 `_amtStocksSeed4` で保存済みの amtStocks を1回だけ空（全銘柄算入）へ。絞り込み機能自体（設定のピッカー）は残す。

- 【JX金属を固定銘柄へ戻す 2026-10-04】app-01 `_jxFixedSeed1` で custom.rotatingStocks から JX金属 を1回だけ除去（日替わりタブ→個別タブ）。

- 【日替わり銘柄の既定=SUMCO 2026-10-04】`_dailyStockList`(app-04)が、9/1以降で指定もseed印も無い日に SUMCO を返す（`_DS_DEFAULT_STOCK`/`_DS_DEFAULT_SINCE`・読み出し側の既定で dailyStock には書かない）。生の指定は `_dailyStockRaw`。app-01 `_sumcoRotSeed1` でSUMCOを候補プールへ1回追加。

- 【VAP値（α値の後継・8/20以降）2026-10-04】`_VAP_SINCE`/`_vapPrevLbl()`(開始前日のM/D)/`_vapWorld(date)`/`_vapOf(s)`/`_vapAnalysisOk(r)`(app-05・AMT定数の直後)。**保存は `vapVal` に加え `alphaVal=baseAlphaVal=vapVal` も書く**＝下流のEP/損益計算(`_epOwnAlpha`＝alphaVal)は無改修でVAP基準になる。記録フォーム(app-05 EntryRecordForm)は `_vapMode=_vapWorld(fDate)` で α欄を VAP欄（`fVap`）に差し替え、浮き足/RN/基本応用は保存時に無効化。8/20より前の記録は従来のα基準のまま。
  - 記録帳(app-06): `_anaRecs` で8/20より前を非表示、`_v2recsAll`/`_v2recsAllData` で vapVal 未入力を分析外（集計タブに「VAP未設定 N件」帯 `_vapNote`）。「📐 VAP値」タブ（旧α値タブを置換）= `_vapBoardV2(recs, aiOf, onEdit)`（追加円数0〜+10の表＝`_elH2EvalByFn` 同値全列除外・★＝Σ最大かつ想定損益確定10件以上／記録ごとの余地 `_vapMargin`）。旧αタブ本体は `if (true)` の else 側に残置（到達しない）。
  - EPナビ(app-04): `_epnVap` で浮き足・RN・応用αを0扱い（基本α欄＝VAP値）。UIラベルは未改称。

- 【指値除外のグレードバッジ・大型表示 2026-10-04】ホーム(app-08)に「指値除外」チップ（`_mExPerDay`・グレード＝1日あたり・損益/実現/指値除外は `big` で文字大・列幅1.4fr）。📊早見パネル(`_SnMonthPnlPanel`・app-05)に「指値除外」セル。記録帳の表の同値除外列は元から `_yenN` でバッジ付き。

- 【EP＝OS同値は未約定 2026-10-04】`_epHit(s,h,alpha)`(app-05・_epResolveの直前)＝足の高値がEPを**上抜けた**ときだけ到達（同値は到達せず＝miss）。実エントリー済み(s.entered)かつ記録自身の採用αのときだけ同値でも到達。EP位置を数える4か所(_epResolve/_epNextExpAt/_epAsTraded/app-05:4376付近)を揃えた。これに伴い `_elFillRisk` は常にfalse（指値同値バッジ・除外後の帯・ホームの指値除外チップは出なくなる）。

- 【指値同値の件数・仮想損益の表示 2026-10-04】`_elFillRisk` を検出用に復活（同値は未約定=missで金額に入らない）。`_elFillEqLoose(fn)`/`_EP_EQ_LOOSE` で一時的に同値を到達扱いにして `_elFillEqPnl`(約定していたら想定損益)・`_elFillEqStats`(件数と合計)を出す。表示＝ホーム「指値同値」チップ(app-08)・📊パネル・日別/週の帯 `_elFillEqFootNode`・記録帳「同値除外損益」の「約定していたら」。`_snDailyPnlMap`/`_snMonthPnlAgg` に eqCnt/eqPnl/eqPnlCnt（finalEx は廃止）。

- 【8/20以降の既存記録へ vapVal=alphaVal を補完 2026-10-04】migrateData(app-01・_alphaPerRecordMig直後)。条件ベースで冪等。alphaVal は不変＝EP・損益は変わらない。

- 【8/20以降のVAP値＝基本α/応用αの数値のみ 2026-10-04】migrateData(app-01)。vapVal・alphaVal・baseAlphaVal を土台α（応用〇なら応用α）に揃え、rn/応用フラグを下ろす（旧値は `s._vapMig` に退避）。浮き足〇の記録は土台αが無いのでVAP未設定。手入力済みVAPは不変。冪等。※EP・損益は変わる。

- 【ホーム/カレンダーも8/20以降のVAP未設定を金額から除外 2026-10-04】`_snDailyPnlMap`(app-05)。記録帳(_v2recsAll)と合計を一致させる。ホーム「指値同値」チップ・📊パネルは「同値分の金額／合計(損益＋同値分)／合計の1日あたり(バッジ)」の構成に変更（同値分だけの1日平均は出さない）。

- 【8/20より前の損益を記録帳に戻す／VAP未設定の場所表示 2026-10-04】app-06 `_anaRecs` は8/20より前も残す（損益表・合計に出る）。分析の根 `_v2recsAllData`・VAPタブは `_vapAnalysisOk`（8/20以降かつVAP入力済み）。VAP未設定の帯(`_vapNote`)は件数内訳(浮き足〇)付き・各記録を押すと編集が開く。カレンダーの日付行に⚡（`vapUnsetByDate`・`_snDailyPnlMap` の vapUnset/vapUnsetUki）。

- 【記録帳の同値除外システムを撤去・8/20より前は再び非表示 2026-10-04】app-06: 期間別表の「同値除外損益」列・🎯同値除外損益セクション(`_fillRiskSection` は早期return)・KPIの同値注記/除外を削除。VAPタブも同値列を削除。同値は未約定(miss)で未達に含まれる。件数/仮想損益はホーム・📊パネル・日別帯に残す。`_anaRecs` は再び8/20以降のみ。

- 【記録帳を2枠に 2026-10-04】`EntryLogView`(app-06)は薄いラッパー（`legacy` state・描画中だけ `_EP_EQ_LOOSE=legacy`）＋本体 `EntryLogViewBody(props, legacy, setLegacy)`。📗8/20以降＝VAP/同値は未約定、📘8/19以前＝旧システム（α値タブ・EP=OS同値も到達・同値除外損益の列/セクション/除外あり）。`_anaRecs`/`_v2recsAll`/`_v2recsAllData`/タブ/列は legacy で分岐。`_elCollMemo` に loose をキー追加。⚠️子コンポーネントの自前再計算（明細カード等）は新判定。

- 【ホームと記録帳の合計不一致の原因 2026-10-04】`_snDailyPnlMap`(app-05)が仮シグナル(`_elIsProvisional`)を除外していなかった（記録帳 `_elTotAccum` は除外）。includeInTotal=true の仮記録があるとホーム/カレンダーだけ金額に入る。同一ロジックの突き合わせ(乱数データ12通りでホーム月次=記録帳の月別)で一致を確認。

- 【1日平均を（）内でも 2026-10-04】app-06 `avgDayLine(v, days, incl)`（期間別表 pnlCell）と銘柄別表の想定損益セルで「1日平均+X（+Y）」。

- 【シグナル別のVAP値分析 2026-10-04】app-06: `_vapRowsOf(pool, aiOf)`（追加0〜+10の再判定＋★best/参考ref・`_vapBoardV2`と共用）、`_VapSigBoard`（コンポーネント。上段＝シグナル別比較表〔±0の約定率/損益/平均・損益最大の追加(★=確定10件以上／未満は「参考」)・余地中央〕、行タップでそのシグナルだけの`_vapBoardV2`に切替）。配線＝①💰損益/銘柄別の「📐 VAP値」タブ（`_buildSigGroups(_vp)`でシグナル分け）②📡シグナル総合に「📐 VAP値」サブタブ（`sigSub==='vap'`・`_SIG_TABS`先頭・8/20以降の枠のみ・旧枠へ切替時は`band`へ戻す）。同値は未約定（`_epHit`）のまま。複数タグの記録は各タグに算入。

- 【シグナルタブ内にもVAP値（銘柄別）2026-10-04】app-06: 📡シグナル総合の各シグナルタブ(`sig:`)を「💴株価帯別／📐VAP値」の2枚に（`sigInner` state・`_sigInnerBar`・8/20以降の枠のみ）。VAP値＝そのシグナルの記録を銘柄別に比較（`_VapSigBoard` に `axis="銘柄"` を追加・既定は"シグナル"）。

- 【VAP分析に銘柄別・時間帯別 2026-10-04】app-06: `_VapSigBoard` を `axes=[{name,groups}]` 方式に拡張（「分け方」ピルで シグナル／銘柄／時間帯 を切替・切替で絞り込み解除・旧`groups`/`axis`propも互換）。軸の生成は `_vapAxes(recs, sigGroups)`（銘柄＝2銘柄以上のときのみ／時間帯＝2区分以上のときのみ・区切りは`_VAP_TIME_DEFS`＝`_elTimeOfDaySectionV2`と同じ 寄り〜9:15/9:16〜9:30/9:31〜10:00/10:01〜＋時刻なし）。使用箇所: 💰損益・銘柄別VAPタブ（銘柄別では銘柄軸は出ない）、📡シグナル総合VAPタブ、各シグナルタブ内VAP値（シグナル軸なし）。

- 【VAP値表を−3円まで 2026-10-04】app-06: `_VAP_K_MIN=-3`（`_vapRowsOf` が k=−3〜+10 の14行を再判定）。表示ヘルパー `_vapKLabel(k)`（±0/+3円/-3円）・`_vapZeroRow(rows)`（±0行の取得＝旧`rows[0]`固定をやめた）。★/ref の同点は VAP に近い行（|k|小）を採る。説明文・注記を「−3〜+10円」「上げ（マイナスは下げ）」に更新。EP=VAP−k でも同値は未約定（`_epHit` 無改修）。

- 【全体損益（期間別）に「指値同値込み」列 2026-10-04】app-06 `_ovPnlTbl` 内に `_eqOfRecs`/`eqCell`（新システム＝非legacyのとき、旧「同値除外損益」列(friskCell)の位置に出す）。上＝同値の件数(率)、中＝もし約定していたらの想定損益「同値分」（`_elFillEqStats`＝ホーム/日別帯と同じ単一源・時間かぶり除外後）、下＝想定損益(t.hold2)＋同値分の合計と1日平均（合計行は月換算つき）。該当0件は「—」。（）内の参考額は含めない。ヘッダ「指値同値込み」・展開行colSpanを常に+1。想定損益列そのものは不変（同値は未約定のまま金額に入らない）。

- 【合計算入銘柄を3つに 2026-10-05】app-01 `migrateData` に一回性 `_amtStocksSeed5`：`custom.amtStocks = [フジクラ, SBG, 📅日替わり]`（JX金属を外す）。以後は設定/各合計欄の「算入」で変えた選択を尊重（フラグで再実行しない）。JX金属は銘柄タブ・件数/到達/勝率/分析の母数には残り、2026-08-01以降の金額だけ合計から外れる。日替わり候補プール(rotatingStocks)への移動はしていない（移すと過去のJX金属記録が一斉に「データのみ」＝合計除外になるため）。

- 【JX金属を固定タブから日替わり候補へ 2026-10-05】app-01 `migrateData` に一回性 `_migJxRotating`（古河電工の移行と同型）：マスターに実在すれば `custom.rotatingStocks` へ追加＋`epnStocks` から除去。⚠️候補プールの銘柄は「本日の取引銘柄に未指定の記録＝データのみ（合計除外）」(`_isDataOnly`)になり過去の合計が遡って変わるので、`_EL_AMT_SINCE`(2026-08-01)より前でJX金属の記録がある日だけ `dailyStock[日付]` に JX金属 を指定して過去の合計を不変に保つ（8/1以降は合計算入銘柄の絞り込みで既に合計外＝変化なし。以後は日別ページで指定した日だけ📅日替わりとして算入）。app-04 設定の注記から「JX金属」を削除。

- 【基準日を8/20に訂正 2026-10-05】ユーザー指摘「8/20が基準でしょ」。①app-05 `_EL_AMT_SINCE` 2026-08-01→**2026-08-20**（合計算入銘柄の絞り込みの開始日＝VAP新システムの `_VAP_SINCE` と同じ・8/19以前は全銘柄算入）、`_elAmtSinceLbl` は「◯年◯月◯日」表記。②app-01 JX金属の移行を2段に分割：`_migJxRotating`（候補へ追加＋epnStocks除去）と `_migJxPastDaily`（**8/20より前**でJX金属の記録がある日を `dailyStock` に指定して過去の合計を不変に保つ・初版の8/1境界で適用済みの端末も8/1〜8/19分を補う・冪等）。⚠️8/1〜8/19の合計は絞り込み対象外になった＝再び全銘柄（IHI等も）算入に戻る。

- 【VAP枠から基本・応用の概念を撤去 2026-10-05】app-06 EntryLogViewBody: `addAlphaFil`/`osDistFil` を `legacy ? 生state : 固定値`（"all"/"no"）に（VAP記録は応用を持たない＝全記録と同じ母数）。非legacyで①「分類: 全記録/基本α/応用α」トグル（月間・週間の上部バー・`_addFilBarPure`）を非表示 ②KPI「推奨応用α値」カードを出さず「推奨基本α値」→「推奨α値」③「根拠別応用αの下限」ステッパー(`_ElSpecialMinCtl`)を非表示 ④「推奨基本α 詳細データ」→「α別の総当たり 詳細データ」・OS分布/記録一覧/深掘りの注記から基本・応用/分類トグルの文言を除去 ⑤日別の推奨パネルの「基本のみ/応用α」バッジを8/20以降は出さない。旧システム枠(8/19以前)は従来どおり。入力フォーム(app-05)は元からVAPモードで基本/応用を保存しない。残る基本α表記＝集計の「推奨基本α」詳細表の見出し（内部エンジン共用のため据置）。

- 【選定外の記録でも想定損益などを表示 2026-10-05】選定外＝日替わり候補でその日に指定していない記録(`_isDataOnly`)＋合計算入銘柄に選んでいない銘柄(8/20以降)。①app-06 全体損益（期間別）の直下に「🗂 選定外の記録（参考・合計には入りません）」を追加＝`_ovPnlTbl(rs, g, opts)` に `opts.noExtra`/`opts.pfx` を足し、母数だけ差し替えて同じ列（想定損益・到達・利確・損切り・指値同値込み）で再利用。描画中だけ `_amtBypass`(→`_elTotAccum` の `get.ignoreAmt`) で算入銘柄フィルタを外す。上の合計・1日平均・グレードには入らない。②銘柄タブ(各銘柄)は自銘柄の損益なので、app-05 `_EL_AMT_BYPASS`（EntryLogViewBody が描画ごとに `!(_isAllStock||_isSigTotal)` を設定・`_elAmtStocksSet` でfalseに戻る）で `_elTotAccum` の算入銘柄フィルタを外し、KPI(app-06 `_elTotAccum` 〜7769)の `_isDataOnly` 除外も全体/📡シグナル総合のときだけに限定。⚠️`_EL_AMT_BYPASS` は `_elAmtStockOk/_elAmtRecOk` を見ない＝ホーム/カレンダー/日別の合計と `_snDailyPnlMap` のキャッシュは不変。日別ページ・記録一覧の行の想定損益は元から選定外でも出ている（合計行だけ除外）。

- 【VAP枠(8/20以降)の分析をVAP基準へ置換・表記統一 2026-10-05】ユーザー指示「α基準で残っている分析をVAP基準へ置き換え／VAP枠ではVAP表記に統一」。計算は元からVAP基準（alphaVal=vapVal）。①app-06 `_groupPanel`(非legacy)：KPI「推奨α値」→「損益最大の追加」(`_vapRowsOf`のbest/ref)・「α別の総当たり 詳細データ」→「VAP＋追加円数 詳細データ」(`_vapBoardV2`)・α感応度カーブ→`_elVapCurveSectionV2`（k=−3〜+10のΣ想定損益）・前提損切り/到達率/応用下限の設定行と推奨α＋損切りの赤マークを非表示・「α目安」→「VAP目安」。②🧮シミュ(`_elKabuLadderSimV2` に `vap` prop)：方式は「VAP値±X円」のみ・自動配分/分類/浮き足除外/RN自動加算を出さない（rnAuto=false・addFil=all・mode=manual固定）・推奨α列を出さず「採用α/シミュα」→「VAP値/シミュEP」・説明文もVAP表記。③📡シグナル総合の浮き足・RN加算タブを非legacyで出さない（取り残し防止あり）。④表記：app-05 `_EL_UI_VAP`（EntryLogViewBodyが描画ごとに`!legacy`を設定・`_elAmtStocksSet`でfalseへ）＋`_elAW()`（α/VAP）`_elBasisW()`（採用α基準/VAP基準）。EPとの差チップ「α↑1」→「VAP↑1」・記録一覧の「α値」列→「VAP値」・α値セルの基本/応用/浮きラベルを出さない・損切り/未達/深掘りの「α到達」→「EP到達」等。⚠️表記だけ（計算に使わない）。旧システム枠(8/19以前)は従来どおり。残るα表記＝深掘りの「取引α」(実エントリー欄の項目名)・旧α値タブ/`_elBaseAlphaDetailV2`等の内部関数名。

- 【記録が追加されたら「ノーシグナル／有効シグナルなし」タグを自動で外す 2026-10-05】ユーザー指示。タグは `charts[銘柄_日付].chartShapeTags` の "取引:ノーシグナル"／"取引:有効シグナルなし"。①app-01 `_NOSIG_TAG_NAMES`/`_isNoSignalTag`/`_clearNoSigTags(charts, prevCharts, onlyAdded)`。②app-08 `save`：保存のたびに、**記録(signals)の件数が増えた日**だけ該当タグを外す（手で付け直したタグは消さない・変更なしは同じ参照）。③app-01 `migrateData` に一回性 `_migNoSigTagClean`：既に記録と同居している日を一度だけ整理。④app-04 早見表の想定損益欄：記録（signals）がある日は Z/DNF のタグ表示を優先せず記録の損益を出す（タグが残っていても金額が隠れない・`_elTradeTagMarker` 呼び出し側の条件）。他の取引カテゴリタグ・他カテゴリのタグには触れない。

- 【日別ページのVAP日(8/20以降)からα/基本・応用の文言を撤去 2026-10-05】ユーザー指摘（日別ページ「エントリー記録」のスクリーンショット）。①app-04 `DayView` が描画ごとに `_EL_UI_VAP = _vapWorld(date)`（`_elAmtStocksSet` でfalseへ戻る）→ EPとの差チップ「α↑1」→「VAP↑1」・表の「α値」列→「VAP値」(app-02 `_esTh`/`_rTh`・app-04 `_trTh`/`_rTh`)・「α:各記録」→「VAP:各記録」。`_elAlphaTypeCell`/`_elAW(s)`(app-05)は記録の `vapVal` 有無でも判定（基本/応用/浮きラベルを出さない）。②VAP日は出さない：「本日の採用α値（基本α/応用α）」欄`_ElDayAlphaPair`(app-02 エントリー記録・app-04 EPナビ列2か所)、「α 推奨α値」ブロック(app-02→`_elBaseAlphaPeriodBlockV2`)、「α比較・深掘り」`_elDayStockBenchV2`、株価帯の推奨α`_PbDayBandReco`、保存済みEPカードの採用α(基本/応用)`_EpnAddSection`。③EPナビ計算フォーム(app-04 `_EpnCalcForm`、`_epnVap`)：「採用α(基本α/応用α)」行→「VAP値」入力、浮き足加算・RN加算の行を出さない、EPカードの文言を「VAP値N円」、基本αの既定は推奨αで補完しない（`_baseDefault=null`＝VAP値は手入力）。旧システムの日(〜8/19)は従来どおり。

- 【指値同値の帯に「元の合計＋同値分」の合計を表示 2026-10-05】ユーザー指示「約定していたらのところは、もともとの記録との合計額を表示して（例：4,500＋2,100＝6,600）」。app-05 `_elFillEqFootNode(recsM, aiAlpha, aiCut, days, base)`：帯の金額を「同値分単体」から「**元の想定損益合計＋同値分**の合計（グレードバッジ付き）」に変更し、（）内（△も保有した場合）も同様に`_elHold2RefSuffix(合計, ref, refCnt)`で併記。同値分単体は小書き「（同値分 +2,100円）」。base＝{sum,cnt,ref,refCnt}（app-02 エントリー記録は合計行の`_esTotHold2*`を渡す／他の呼び出し(今週の損益データ・app-04 取引/損益タブ)は省略＝recsMから`_elTotAccum`で算出）。例：元+4,000（+4,500）＋同値分+2,100 → 合計+6,100（+6,600）。

- 【指値同値の記録行を「参考」として見せる 2026-10-05】ユーザー相談（選択肢）の結果。同値＝OS最大がEPとちょうど同値＝未約定は金額に入らないまま、行側で『もし約定していたら』を出し一目で区別：①E欄「未達」→**「同値」**(`_epECell`・`_elEqSelf`)②想定損益＝仮約定の金額＋グレードを浅い破線枠＋「参考」ラベル(`_elHold2AmtNode`/`_elEqRefBox`・`_elFillEqLoose`内で計算)・`_elRideMiniNode`も淡色③OS・損益詳細(EP/H1/H2)＝仮約定で計算して薄く(`_elDetailFlowStack`)④行全体＝灰色＋斜線＋左に緑の縁(`_elRowStyleWithColl`・`_elEqRow`)⑤時間セルに「指値同値」＋**「合計外」**バッジ(`_elFillRiskNode`)。app-05に`_elEqSelf(s, alpha)`（記録単体で判定＝itemを持たない描画部品からも呼べる・採用α以外のαでは対象外）/`_elEqRow(r)`/`_elEqRefBox`。⚠️旧システム枠(記録帳8/19以前・`_EP_EQ_LOOSE`=true)は同値も到達＝対象外。合計・1日平均・グレード集計には従来どおり入らない（表示専用）。全表（日別エントリー記録・今週の損益データ・取引/損益タブ・記録帳一覧）に共通で効く。

- 【被り除外を優先順位で自動算入 2026-10-07】ユーザー指示「被り除外はSBG→フジクラ→その他の銘柄の順に優先的に自動で算入。現状はどれかを選択しないと何も算入されない」。app-05 `_elCollisionExcludedSet`：手動選抜(data.collPick)が無く、旧ルールの自動確定(境界日前・銘柄別scope)にも当たらないグループは、従来「選抜待ち」＝全員が合計から外れていたが、`_elCollPriorityPickKey(list)` で自動的に1件を算入（`_EL_COLL_PRIORITY=["SBG","フジクラ"]`・載っていない銘柄は最後でその中は早い時刻）。まず「想定損益を持つ記録」に絞る＝優先銘柄が未達（建玉なし）なら次の銘柄を算入（0円で枠が埋まって他銘柄の実損益が消えるのを避ける）。手動選抜は従来どおり最優先（ラジオ〇で選び直せる・`groups[gid].autoPri` で自動算入を判別し〇のtitleに「優先順位で自動的に算入中」）。選抜待ち(pending)は通常は発生しなくなる（UI・`_elCollPendingGroupCount`はそのまま残置）。

- 【VAP値の色 2026-10-07】app-05 `_elAlphaTypeCell`：VAP記録（`vapVal`あり／`_EL_UI_VAP`）のVAP値は **0円＝青(#0369A1)・1円以上＝赤(#DC2626)**（基本/応用の色分けは無いので値だけで決める）。記録一覧・日別エントリー記録・今週の損益データ・取引/損益タブの「VAP値」列に共通で効く。旧システムの記録は従来色（基本=青・応用=赤・浮き=緑）。

- 【日別ページとカレンダーの合計不一致 2026-10-08】ユーザー指摘「エントリー記録表とカレンダービューで合計額が違う」。原因＝8/20以降でVAP値が未入力の記録を、カレンダー/ホーム(`_snDailyPnlMap`)・記録帳(`_v2recsAll`)は金額に入れない(2026-10-04)のに、日別ページ側の合計(app-02 EntrySignalSection/今週の損益データ・app-04 本日の損益データ)がその除外を持たず金額を足していた（画面の⚡印＝VAP未設定の浮き足記録あり）。対応＝app-05 `_elVapUnsetSig(s)`/`_elVapUnsetRec(r)`/`_elVapUnsetBadge()` を新設し、`_elInclTotalAmt` に `!_elVapUnsetRec(r)` を追加（app-04の本日の損益データ・週間・銘柄別の合計がこれ経由）。加えて `_elInclTotal` 単体で絞っていた日別ページの合計（app-02 `_recsForTot`/`_detailTotRowFor`/`_fqFootFor`/週間サマリ、app-04 `_amtOkPb`の非amtScope・`_pbRealOf`/`_pbEntOf`・銘柄別スカラー）にも同じ除外を追加。行は消さず「VAP未設定」バッジ(`_elOutOfTotalBadge`・エントリー記録の時間セル)で理由を出す。VAP値を入力すると合計に入る。

- 【VAP値の既定0円と必須チェック 2026-10-08】app-05 `EntryRecordForm`：①新規記録のVAP値(`fVap`)の初期値を **"0"**（編集で未入力のVAP未設定記録は空のまま）。②保存時の未入力チェック(`handleSave`の`_vm`)に **「VAP値」** を追加（`_vapMode && fVap===""`）。旧は空欄が計算上0円に倒れる(`_fVapA`)ため既存の「合計α値」チェックをすり抜け、警告なしでVAP未設定のまま保存できていた（日別ページとカレンダーの合計不一致の一因）。メモ欄以外の入力漏れは「未入力の項目があります。項目：…」のダイアログで保存不可（既存の仕組み）。

- 【予定EP（水準線）を必須に 2026-10-08】app-05 `EntryRecordForm.handleSave` の未入力チェック(`_vm`)に **「水準線（予定EP＝水準線＋VAP値）」** を追加（VAP枠＝8/20以降のみ・`_vapMode && 水準線が空/非数`）。EPは水準線＋VAP値で決まるので、水準線が空だと予定EPが「—」になる記録ができていた。旧システム(〜8/19)の編集は対象外（水準線の無い旧記録を開いて保存できなくならないように）。

- 【損切りライン接触でも次足期待度○なら持ち続ける（新規記録のみ） 2026-10-14】app-05 `_elStopHold(s, absIdx)`（`signal.stopHold===true` かつ `_epNextExpAt(s,absIdx)==='○'`、absIdx=0..3）を新設し、損切りライン接触判定の全箇所（`_epHoldLadder`/`_elDynResult`/`_elWinBucket`/`_elDynHold`/`_elPlanIsStop`/`_elHoldIsStop`/`_elHoldIsStop2`/`_elHoldIsStopAt`/`_elHoldFinalParts`の`_stopHere`/`_elHoldStackInner`/`_elRideVals`の3足目以降）に `&& !_elStopHold(...)` を追加。`EntryRecordForm.handleSave` は新規保存時のみ `stopHold:true` を付け、編集時は元のフラグを維持。フラグ無しの既存記録は従来通り（接触足の終値で撤退）。△は従来通り撤退、OS5など次足が無い足も撤退。

- 【既存記録の損切り足を次足期待度×で開く／持ち続けは○へ変えれば有効 2026-10-14】app-05 `_elStopBarIdx(s,cut)`（採用α=記録自身のαで、EP以降 最初に損切りラインへ触れる足の絶対レグindex 0..3・無ければ-1）を新設。`EntryRecordForm` は目印(`stopHold`)なしの既存記録を編集で開くと、その足の次足期待度(`fNxs`)を×で初期表示し、更新時に `stopHold:true`（○へ変えれば以後は持ち続ける）。app-01 `migrateData`（`_migStopHoldDefault`相当・条件ベース）は **8/20以降(VAP枠)の既存記録** の同じ足の `nextExpN` を×にして `stopHold:true` を付与（従来も損切り足は撤退＝損益・損切り率は不変）。〜8/19(旧システム)はαが分析ごとに変わるため一括移行せず、フォームで開いた記録だけ個別に同じ扱い。

- 【記録フォームの「損切り済」自動ロック/選択を次足期待度に連動 2026-10-14】app-05 `EntryRecordForm` の `_fPlanStopNow`/`_fH1StopNow`（結果損益の「損切り済」固定表示・損益変化の「損切り済」自動選択の元）に、`_fNxHold(abs)`（目印あり＝新規/stopHold済み/既存を×で開いた記録、かつ その足の次足期待度が○）なら対象外とする条件を追加。損切り接触でも○なら通常の損益入力が続く。×・△は従来どおり損切り済。

- 【フォームのH1/H2結果損益にも stopHold を反映 2026-10-14】app-05 `EntryRecordForm` の `_fVSig`（フォーム状態の仮想signal）に `stopHold: _fStopHoldOn` を追加。損切り接触＋次足期待度○のとき、H1/H2の結果損益（`_elDynHold` 系）が保存後の表と同じく持ち続けた値になる（従来はEPの値のまま＝例: EP+300円のままでH1が+900円にならなかった）。

- 【既存記録の×化移行を安全側に修正 2026-10-14】app-01 `migrateData`（損切り足×化）は **△確信度エントリー(`_epIsTriEntry`)を対象外**、かつ **実効の次足期待度(`_epNextExpAt`)が○のときだけ×**へ変更（△/空欄/×は触らない）。app-05 `_elStopBarIdx` も△確信度エントリーは-1。理由: 旧記録を無作為3000件で移行前後比較したところ、△確信度の（）内参考額が変わる例があったため。修正後は想定損益・撤退足・勝敗区分・損切り判定・参考額が全件一致。

- 【5分足確定足エントリー（試行） 2026-10-17・sw v521】α値に届いた足が5分足の確定足（1分足の時刻の分の1の位が4か9＝10:14/10:19…）なら、その足の**確定値（終値）でエントリー**した扱いにする。終値がα以下（同値も）ならその足では入らず、次の足からは通常どおり（αを上抜けたらα値で約定・手前の足の次足期待度×/△の規約も同じ）。OS3で入らなければ未達。
  - 保存: `signal.ceOn`（チェック欄の値・**booleanを持つ記録＝導入後の記録**だけが対象＝旧記録は一切不変）・`signal.ceIdx`（チェック欄が指していた足＝α値に届いた最初の足 0..2）。
  - 判定（app-05）: `_epCeOn(s)` / `_epCeTimeBar(time,k)`（OS1の時刻＋k分の分%5===4）/ `_epCeBar(s,k)`（k===ceIdx ならチェック欄の値＝手動優先・それ以外は時刻ルール＝推奨α/VAP等のα試算でもEP足が動けば時刻で判定）。`_epResolve` が `px`（約定値）・`ce`・`skipIdx` を返す。
  - 損益: `_epCeView(s,α)`＝約定値基準の仮の記録（EP足以降の足を(終値−α)だけ下げ、EP足の高値はα+0.01＝接触は次の足から・入らなかった確定足の高値はα−0.01）。`_elDynResult/_elWinBucket/_elDynPlanned/_elDynHold/_elDynHold2/_elDynHoldAt/_elPlanIsStop/_elHoldIsStop(2/At)/_epHoldLadder/_elHoldFinalParts` の先頭で通す（通常の記録はそのまま返る＝無作為48,000通りで変更前と一致）。表示系の中の接触判定は `_epStopTouch(s,α,absIdx,cut)`（`_elHoldStackInner`/`_elRideVals`）。`_elRideVals.stoppedLoss` は約定値と比べる。**表示用のOS高値・決済値は元の記録から取る**（仮の記録を表示に使わない）。
  - 表示: `_elCeInfo(s,α,cut)`（diff＝想定損益の「確定足エントリー − α値約定」）・`_elCeBadge`（一覧の「5分確定」/「5分確定・入らず」＋差額。`_epECell(s,α,cutLine)` に第3引数を足し、cutLineを渡した表だけ差額を出す）・`_epCeTimeAt`。記録帳サマリー（app-06 `EntryLogViewBody` の `_ceNote`）に「5分確定 今月/累計 n件・α約定比 ±円」（合計表と同じ除外・0件なら非表示）。
  - フォーム（`EntryRecordForm`）: state `fCeOn`・`_fCeActive`（新規は常に／既存は値を持つか付けたときだけ保存）。`_epFormState` が同じ規約で `k0/ce/skipIdx/px` を返し、EP損益・結果・損切りロック・H1損切り判定は `px` 基準。新規は時刻かα到達足が変わるたびに自動判定（手動切替は次の変更まで有効）。OS見出し行の下にチェック欄＋実EP（終値）・終値基準の損切りライン・α約定比。E判定チップは「E：○（EP=OSn・終値）」。
- 【5分足確定足の記録を一覧で把握・編集（既存記録を含む） 2026-10-17b・sw v522】app-05 `_elCeCand(s,α)`（このαで最初にα値を上抜けた足の時刻＝OS1＋足番号分が4/9、またはチェック欄で付けた足なら対象。`checked`＝チェック済み）・`_elCeCandDiff(s,α,cut)`（未チェックに付けたら想定損益がいくら変わるか）。`_elCeBadge` は未チェックの対象に薄い「5分確定（未）±円」。app-06 `EntryLogViewBody`: サマリーの `_ceNote` に対象記録の一覧帯（新しい順・済み=濃/未=薄・押すと `setEditTarget` で編集フォーム。編集で開いてもチェックは自動で付けない）、🗂記録一覧に state `ceFil`（全て/5分確定/未チェック）の切替。計算は変えていない（未チェックはα値約定のまま）。
- 【Firebase DBダウンロードの無料枠超過の対策 2026-10-17c・sw v523】原因＝2026-10-14のCAタグ表示（app-05 `_caTagsRefresh`）が30秒キャッシュで、画面に戻るたび（app-08 の focus/visibilitychange）＋チャート詳細（`SnCaTagSection`）を開くたびに `/chart-annotator-drafts`（CA下書きの一覧を丸ごと）・`/ca-chart-tags`・`/ca-tag-defs`・`/ca-tag-cats` を再取得していた。しかも `r.json()` で読んでいて `_fbTrack` を通らず使用量表示に出なかった。→ 取得は起動時（force）とタグ欄の↻だけ（`CA_TAG_TTL` 撤去・一度読めたら非forceはキャッシュを返す）。app-01 `_fbJsonTracked(r)`（応答をJSONで読みつつ文字数を db_dl に計上）を新設し、app-05 のCA関連の取得6か所（`_caFetchMeta`・`_caTagFetchFb`・下書きデータ・特徴量2か所・`_simBulkLoadAllFeatures`）を置換。
- 【記録フォームの自動計算が5分足確定足・次足期待度の変更に追従しない不具合 2026-10-17d・sw v524】app-05 `EntryRecordForm` のEP損益/結果/H1結果損益/H2結果損益の useEffect の依存配列に `fCeOn`・`fTime`（＋H1/H2は `fNxs`＝損切り持ち続け stopHold の判定に使う）が無く、チェックを付けても H1 が α値約定のまま（例: 実EP4515・OS2終値3で +1,200円のはずが −300円）だった。H1損益変化に `_fPlanStopNow`、H2損益変化に `_fH1StopNow` も追加（本体で使うのに未登録）。保存後の表・集計（正本関数で再計算）は元から正しい。
- 【Firebase DBダウンロード対策の続き＋通信量の内訳 2026-10-17e・sw v525】(1) app-05 `_caFetchMeta`（CA下書き一覧＝/chart-annotator-drafts を丸ごと）: 30秒キャッシュ（`CA_META_TTL`撤去）→ 一度読めたら使い回し・`forceRefresh`（各欄の↻）でだけ取り直す。`_caTagFetchFb(cfg, force)` もタグ欄↻で一覧を取り直す。(2) app-07 日足CSVのキャッシュを localStorage → IndexedDB（`_dcCacheGetAsync`／`_dcCacheSave`＝キー `dccsv_<コード>`＋メモリ `_dcMem`・旧キー `sn_dc_csv_v1_*` は初回に移して消す・IDB未準備は `_dcIdbWait` で最大2秒待つ）。`ChartSectionDailyCandle`／`StockHistoryView` の読み込み effect は非同期化（`_alive`）。`ChartSectionDailyCandle` も更新確認を1時間に1回（`_dcVerifiedStocks`・effect が custom の参照が変わるたびに走るため）。(3) app-01 `_fbTrack(cat, bytes, src)` に種類（src）を追加し、`_fbDailyAdd`/`_fbDailyGet`/`_fbDailyFlush`（localStorage `sn_fb_usage_daily_v1`＝日別・種類別の[回数,バイト]・35日）。同期（版数確認/署名一覧/差分/全件）・CA下書き一覧・CAタグ・CA下書きデータ・類似検索の特徴量・日足CSV（更新確認）・画像（Storage）を区別。`_fbJsonTracked(r, src)`。app-04 設定＞同期の「Firebase通信量モニター」を再表示（以前は `false &&` で非表示）し、直近7日の日別内訳表を追加。
- 【スルーの根拠を文章→選択肢に 2026-10-17f・sw v526】signal.thruReasons[]（複数選択）／マスター data.custom.thruReasons（既定 app-05 `_DEF_THRU_REASONS`＝5分足確定足・EMAの並び・指標線支え）。app-05 `_SnReasonPicker(props)`＝選択肢チップの共通部品（追加・改名＝過去記録の signal[sigKey] も一括追従・削除＝選択肢から外すだけ・長押しドラッグで並べ替え・一覧外の名前は点線で残す。data属性は `data-rsnpk-<masterKey>`）。`EntryRecordForm`: state `fThruReasons`・旧「スルーの根拠メモ」入力欄は廃止（既存の thruMemo は「以前の根拠メモ（表示のみ）」で表示・保存時もそのまま保持）・新規のスルーは理由1つ以上が必須（`_vm`）。記録カード（EntryLogCard）に理由チップ、検索（app-04 2か所）に thruReasons。app-06 `EntryLogViewBody` サマリーに `_thruNote`（期間内のスルー記録を理由別に件数・理由なし・押すとその理由の記録ボタン→編集フォーム。state `thruOpen`）。見送り理由（skipReasons）のフォーム内実装は従来のまま（共通部品へは未移行）。
- 【要審議の根拠も選択肢に 2026-10-17g・sw v527】スルーと同じ方式: signal.reviewReasons[]／マスター data.custom.reviewReasons（スルーとは別一覧・既定は空＝app-05 `_DEF_REVIEW_REASONS`）。`EntryRecordForm` の state `fReviewReasons`・`_SnReasonPicker` を使用・旧「要審議の根拠メモ」入力欄は廃止（既存の reviewMemo は表示のみ・保存時も保持）・新規の要審議は理由必須。記録カードに「審議理由」チップ、検索（app-04 2か所）に reviewReasons。app-06 サマリーの帯は `_rsnNoteOf(o)` に関数化し、`_thruNote`／`_reviewNote` の2本（開いている理由は state `thruOpen`＝"thru:名前"/"review:名前"）。
- 【要審議の理由の既定 2026-10-17h・sw v528】app-05 `_DEF_REVIEW_REASONS` を空→["正当性","テクニカル不十分"]（ユーザー指定）。custom.reviewReasons が保存済みならそちらが優先（既定は使われない）。
- 【スルーと要審議の併用 2026-10-18・sw v529】`EntryRecordForm` の実エントリー4択で、スルー／要審議は押すたびにオン/オフ（両方可）・あり／見送りを押すと両方外れる・両方外すと見送り。集計はスルー優先（passThrough=true が _elInclTotal/_elInclData で常に不算入＝既存の判定のまま）。要審議の説明文は併用時に「スルー優先で不算入」に切替。app-05 `_elThruLbl(s)`＝表の取引列のスルー表示（併用は「ス・審」）を app-02×2/app-04/app-06 の4か所で使用。記録カードのバッジは「スルー＋要審議」。行の色はスルーの灰色（_elNotInclRowStyle が先）。
- 【全体損益（期間別）のVAP切替月を合算 2026-10-18】記録帳VAP枠(!legacy)の💰損益「全体損益（期間別）」だけ、8/1〜8/19の記録(`_preVapRecs`・app-06 view==="sum")を `_v2recsAmt` に足して `_ovPnlTbl(…, { preVap: true })`。8月行のラベル下に「〜8/19 α／8/20〜 VAP」。金額は現行判定（同値＝未約定＝ホーム/カレンダーと同じ）。KPI早見・累積・旧システム枠の表は従来どおり。
- 【🏷銘柄別の損益割合を月別表示 2026-10-18】app-06 `_stkShareMonths(rs)`（EntryLogViewスコープ）＝月ごとに見出し＋`_stkShareSection(rs, ym)`を新しい月から縦に並べる（全期間の表は廃止・ユーザー選択）。日替わり内訳の開閉 `rotShareOpen` は月キーのオブジェクトに変更。母数は `_sinceRecs.concat(_preVapRecs)`＝VAP枠の8月は8/19以前も合算（全体損益（期間別）と一致）。
- 【5分足確定足 → 「確定待ち」へ改称・手動化 2026-10-19・sw v533】ユーザー決定「5分足確定足なら」ではなく「OS足の確定を待つべき足なら」。保存フィールドは従来どおり `signal.ceOn`/`ceIdx`（金額の計算は不変）。app-05: `_epCeBar(s,k)`＝`ceIdx===k && ceOn===true` のみ（時刻ルール `_epCeTimeBar` は削除＝α試算でもチェックした足だけ）。`_elCeCand` はチェック済みだけ返す（`_elCeCandDiff` と「5分確定（未）」バッジは削除）。`_elCeBadge` の表記「確定待ち」「確定待ち・入らず」。理由＝`signal.ceReasons[]`／マスター `data.custom.ceReasons`／既定 `_DEF_CE_REASONS`=["5分足確定足"]。`EntryRecordForm`: state `fCeReasons`、新規の自動判定effectは撤去（初期オフ）、チェック時に `_SnReasonPicker`（新規は必須）、記録カードに「確定待ち理由」。app-01 `_migCeReasons1`（一回性）＝ceOn===trueで理由なしの記録に「5分足確定足」。app-04 キーワード検索に ceReasons。app-06: 旧「📥 確定待ち」タブ（`_EL_CE_NOTE`/`_EL_CE_SKIPLBL`/`_elConfEntRow`/`_elConfEntAgg`/`_ElConfEntSection`・view "ce"）を削除。サマリー `_ceNote` を「確定待ち」に、理由別の帯 `_ceRsnNote`（`_rsnNoteOf` flag "ceOn"）を追加、🗂記録一覧の `ceFil` は 全て/確定待ち の2択。
- 【VAP分析を「VAP≠0円のみ」に切替 2026-10-19・sw v534】app-05 `_VAP_NZ`（記録帳が描画ごとに立てるフラグ）・`_vapPoolOk(s)`（VAP入力済みかつ、_VAP_NZならVAP≠0）。app-06 の VAP分析の母数（`_elVapCurveSectionV2`・`_vapBoardV2`・`_VapSigBoard` の行・銘柄タブ集計の「損益最大の追加」KPI）を `_vapPoolOk` で絞る。`EntryLogViewBody`: state `vapNz`・切替バー `_vapNzBar(rs)`（全記録／VAP≠0円のみ・VAP＝0円の件数）を📐VAP値（銘柄/全銘柄・📡シグナル総合・シグナル別タブ）と🔬VAP＋追加円数 詳細データに表示。合計損益には効かない。
- 【VAP分析の切替を3択に 2026-10-19b・sw v535】app-05 `_VAP_NZ`→`_VAP_FIL`（"all"/"nz"/"z"＝VAP＝0円のみ）。app-06 state `vapNz`→`vapFil`、`_vapNzBar` は 全記録／VAP≠0円のみ／VAP＝0円のみ（各件数つき）。
- 【記録フォームのVAP値欄に「📐 VAP分析」 2026-10-19・sw v536】app-05 `EntryRecordForm`: state `fVapAnaOpen`/`fVapAnaScope`(ss=この銘柄×シグナル/s/g=このシグナル全銘柄/all)/`fVapAnaFil`(all/nz/z)。開いたときだけ `_elCollectAllSignals` から記録帳のVAP分析と同じ絞り（v2・算入・`_vapAnalysisOk`・被り除外・編集中の記録は除く）で母数を作り、app-06 `_vapBoardV2` を表示（計算の間だけ `_VAP_FIL` を差し替えて戻す）。`_vapRowsOf` の★行で「＋k円を足す → VAP n円」（今のVAP値＋k）。
- 【日別ページの銘柄早見表に指値同値 2026-10-19・sw v537】app-05 `_elFillEqMiniNode(signals, cutLine, exclFn, itemOf)`（1日1セル用の「同値N件 参考±X円」・`_elCalcChartGrades` と同じ絞り・`_elFillEqPnl` が単一源・0件はnull）。app-04 `StockQuickRefTable` の想定損益セルで金額の下に表示（合計・グレードは不変）。日別ページの他の表（🎯エントリー記録・今週の損益データ・💰損益の記録表）は既に `_elFillEqFootNode` の帯がある。
- 【VAP補正 2026-10-19・sw v538】ユーザー決定「VAP値−1円がベストなので既存記録に反映」。signal.vapVal＝読んだ値（そのまま・分析の起点）／`vapAdj`＝補正／alphaVal=baseAlphaVal＝読み値＋補正（採用VAP）／`vapAdjBatch`＝一括反映の印。設定 `custom.vapAdj`。app-05: `_vapAdjOf(s)`・`_vapAdjSetting(data)`・`_vapAdjTargets(data)`（8/20以降・VAP入力済み・実エントリー以外・手動補正は除く）・`_vapAdjPreview(data,adj)`・`_vapAdjApply(prev,adj,undo)`・`_vapAdjAsk`・`_VapAdjPanel({data,save,suggest})`（補正値±・対象件数・想定損益の今→反映後・反映／元に戻す）。`_elAlphaTypeCell` に「（読4・−1）」。`EntryRecordForm`: state `fVapAdj`（新規＝設定値・編集＝記録の値）、VAP値欄の右に補正±と採用VAP、予定EPは採用VAP基準、保存 vapAdj/vapAdjBatch、VAP分析の★ボタンは「補正をkに」。app-04 `SettingsModal`（合計算入銘柄の下）と app-06 📐VAP値タブ（全体タブ・★を初期値）に `_VapAdjPanel`。VAP＋追加円数の分析は読み値起点のまま（★−1＝補正が合っている）。
- 【VAP分析の「記録ごとの余地」撤去 2026-10-19b・sw v539】app-06 `_vapBoardV2` の②記録ごとの余地（分布・一覧）と `_VapSigBoard` の「余地中央」列を削除（ユーザー指示「不要」）。`_vapMargin` は未使用で残置。
- 【📅月間・週間タブを「成績表」中心に刷新 2026-10-19・sw v540】app-06 `EntryLogViewBody` の view "mw": `_mwReport()`（state `mwSel`＝表示中の期間キー・null＝最新・←→で移動・粒度切替でリセット）を先頭に、既存の表・グラフは `_SNCollapse`「詳しいデータ」へ。中身＝①成績サマリー（想定損益＋1日平均グレード・件数・到達率・利確率・損切り率・実現損益・前期間差）②どこで稼ぎ・どこで損したか（シグナル/銘柄/時間帯/曜日/地合い＝charts.macroLocal・想定損益順・前期間差・3件未満は薄く）③判断の精度（見送り＝取っていれば・×見送りの正解率・△保持の是非・スルー/要審議＋理由上位）④今の運用（指値同値・確定待ち・VAP補正の効果・その期間のVAP★）。数字のみ（コメントなし・ユーザー選択）。母数＝`_perRecs`・金額＝`_periodTot`。ヘルパー抽出: `_elXSkipRowsV2(recs,aiOf)`／`_elTriRowsV2(recs,aiOf)`（既存セクションもこれを使う）。
- 【EPナビにVAP既定0円・VAP補正・VAP分析 2026-10-20・sw v541】app-04 `_EpnCalcForm`: VAP日のVAP値（nBase）の既定を"0"（初期・リセット・日付切替で空欄なら）。state `nVapAdj`（初期＝`_vapAdjSetting`）、`_epnBaseLevel`＝読み値＋補正、「補正」行（±・採用VAP）、保存 item.vapAdj（epは補正込み）、編集読込で復元。`_epnBaseLevelOf`・`_epnRecalcBase`・早見カードの `onSetBase` も item.vapAdj を足す。早見カードのVAP値欄に「補正−1」。app-05 `_VapAnaPanel(props)`＝記録フォームのVAP分析を部品化（data/stock/tags/vap/adj/onAdj/excludeId）。記録フォームとEPナビで共用。
- 【VAP補正の既定を−1円に 2026-10-20b・sw v542】app-05 `_VAP_ADJ_DEF`=-1。`_vapAdjSetting` は custom.vapAdj 未設定なら−1（新規記録・EPナビ・一括反映パネルの初期値）。既存記録への反映はボタンのまま。「元に戻す」は custom.vapAdj=0 を明示保存。
- 【EPナビのVAP日のα表記・挙動の残りを整理 2026-10-20c・sw v544】app-04 `EpNaviPanel` 早見カードの小書きをVAP日は「起点＋VAP n（読m・補正）」に、RN加算欄（`_EpnRnSection`）と「詳細で更新」ボタンをVAP日は非表示。`_epnRecalcBase` はVAP日なら推奨αで上書きせず読み値＋補正でEPだけ組み直す。リセットのtitleもVAP表記。
- 【VAP補正の例外 2026-10-20d・sw v545】ユーザー指示: シグナル「底つきライン」×①(③)底抜けが大RN（特大RN含む）×読んだVAP値0円はマイナス補正なし（プラスはそのまま）。app-05 `_VAP_ADJ_EX_SIG`・`_vapBigRn(b)`・`_vapAdjExempt(pairs, vapRead)`・`_vapAdjExemptSig(s)`・`_vapAdjEff(adj, exempt)`。一括反映（`_vapAdjPreview`/`_vapAdjApply`）は例外の記録を0円に。記録フォーム（`_fVapEx`）とEPナビ（`_epnVapEx`）は条件がそろうと補正を0にし（外れたら元に戻す・手で変更可）、補正欄に理由を表示。
- 【確定待ちの理由をチェック直後に表示 2026-10-21・sw v546】app-05 `EntryRecordForm`: 理由の選択肢（`_SnReasonPicker`・ceReasons）の表示条件から `_ef.k0>=0`（OS高値がα値に到達）を外し、`fCeOn` だけに。保存の必須チェックも `_fK0>=0` を外し、新規でチェックしたら未達でも必須（ユーザー決定）。
- 【VAP補正の例外を全シグナルへ 2026-10-21・sw v547】ユーザー指示「底つきラインだけはやめて全部に」: app-05 `_vapAdjExempt` からシグナル名の絞り（`_VAP_ADJ_EX_SIG`）を撤去＝どれかのシグナルの①底抜け(b)が大RN（特大RN含む）×読んだVAP0円ならマイナス補正なし（プラスはそのまま・中RN対象外は不変）。記録フォーム・EPナビの注記は「（底抜け大RN・VAP0のためマイナス補正なし）」。app-01 migrateData に一回性 `_migVapAdjExAll`＝一括反映で付いたマイナス補正（vapAdjBatch===true・vapAdj<0）のうち例外に当たる記録を0円へ戻す（alphaVal/baseAlphaVal＝読んだVAP値・手入力の補正は触らない）。
- 【シグナル詳細①の表示名「底抜け」→「EPライン」 2026-10-21b・sw v548】app-05 `_EL_SIG_SECS[0]` の name/label を「EPライン」「① EPライン」に（保存キー b・保存値は不変＝表示名だけ）。EPナビ（app-04）の③見出し・追加欄の例、VAP補正の注記（フォーム・EPナビ）、記録帳（app-06）の中RN/大RN別表の見出し・説明・①ピルの説明・0件表示も「EPライン」に。⚠️「底抜け前足」「底抜けライン」（浮き足の入力欄）とシグナル名の「底抜け」は別物なので変えていない。コード内のコメント・変数名は旧称のまま。
- 【詳細①を全シグナルで「EP基準ライン」に固定 2026-10-21c・sw v549】ユーザー指示: 名前は「EPライン」→「EP基準ライン」（前項の表示箇所をすべて置換）。app-05 `_elSigSecs` は①（key b）だけシグナルごとの付け替え（custom.sigSecLabels[tag].b）を無視＝常に「① EP基準ライン」。記録フォームの①の ✎（セクション名変更）は出さない（②③は従来どおりシグナルごとに変更可）。sigSecLabels のデータ自体は消していない。
- 【VAP補正の例外を「水準線値が大RN×VAP0円」に置き換え 2026-10-26・sw v550】ユーザー決定: app-05 `_vapLvBigRn(lv)`（100円単位ちょうど・1000円単位含む・銭単位で判定）／`_vapAdjExemptLv(lv, vapRead)`。`_vapAdjExemptSig(s)` は s.levelPrice で判定（詳細①・シグナル名は見ない）。記録フォーム `_fVapEx`＝fLevelPrice、EPナビ `_epnVapEx`＝nLevel。注記「（水準線が大RN・VAP0のためマイナス補正なし）」。旧 `_vapAdjExempt(pairs)` は移行専用（`_vapAdjExemptOldSig`）。app-01 migrateData 一回性 `_migVapAdjExLv`＝新条件に当たる一括−補正は0円へ／旧条件で補正なし（vapAdj0）だったが新条件に当たらない記録には設定の補正（custom.vapAdj・既定−1）を一括反映として付け直す（8/20以降・VAP入力済み・entered以外・手入力の補正は触らない）。
- 【記録フォームのOS欄に5分足確定足の目印 2026-10-26b・sw v551】app-05 `_epIs5mConf(time,k)`（OS1の1分足の時刻＋k分の分%5===4・分足の設定に関係なく常に1分ずつ）。`EntryRecordForm` の `_legCol` で各OSの見出し右に時刻（`_epCeTimeAt`）を小さく表示し、確定足には「5分確定」バッジ＋時刻を水色太字。表示だけ（計算・確定待ちチェックとは連動しない・フォームのみ）。時刻欄が空なら何も出さない。
- 【EPナビで仮シグナル 2026-10-27・sw v552】app-04 `_EpnCalcForm`: ②シグナルの下に緑の「仮シグナル」段（custom.provSignalTags・`_EpnChipMgr`）。選択は②と共通の nTag（通常か仮のどちらか1つ）。②側は仮を選んでいるとき選択表示しない・一覧外(sigOrphans)から仮を除く。追加 `_provAdd`・削除 `_provDelete`（選択中なら解除）・並べ替え `_provReorder`・改名は通常と同じ `_sigRename`（記録・EPナビ保存も追従）。早見カード（EpNaviPanel）のシグナル名の横に、仮シグナルなら緑の「仮」バッジ。
- 【同期エラーを画面に表示 2026-10-27b・sw v553】ユーザー報告「PCの入力がiPadに同期されない」。旧＝fbPut が401/403で拒否されても成功扱い（しかも fetch 完了を待たずに返る）で「🔥 同期済」のまま、fbPollV の拒否もコンソール警告だけだった。app-01 `_fbErrState`/`_fbSetErr(kind,status)`/`_fbClearErr()`＝"sn_fb_err" イベント（fbPut の応答と通信失敗・fbPollV の非404エラーで発火、成功で解除）。app-08 App が受けて同期バッジを「⚠️ 同期エラー」、画面上部に赤い帯（401/403は「Realtime Database のルールで書き込み/読み込みが拒否」・×で一時的に閉じる・成功で自動で消える）。
- 【同期を3者統合に（PCの変更が他端末に届かない不具合の根本修正）2026-10-27c・sw v554】原因＝旧同期は「更新時刻(_v)の新しい方が全体を勝つ」＋保存のたびに meta.json を丸ごと上書き（サーバーの更新を確かめない）。更新時刻だけ新しく中身が古い端末（iPad）は起動時に取得を省き（localV>=rv）、自動保存・定期確認（_pLv>_pRv）で古い内容を送り返してPCの変更を消していた（偽サーバーで再現）。app-01 新設: `_fbSyncBase`（最後にサーバーと一致した内容＝基準。IndexedDB `fb_sync_base_v1`＋localStorage `sn_fb_lastv_v1`）`_fbBaseClean`/`_fbBaseSet`/`_fbBaseLastV`/`_fbBaseLoad`、統合 `_m3Empty`/`_m3Eq`（空どうし同じ・base64系は見ない）/`_m3IsIdArr`/`_m3IsStrArr`/`_m3(b,l,r,pl)`（片方だけの変更を採る・両方なら pl の側・id付き配列はidごと・文字列配列は追加削除を両方反映・画像URLが変わったら旧base64を捨てる）/`_m3Tomb`（_delSig/_delItem/_delEpNavi）/`_fbMerge3(local,remote,pl,noBase)`/`_fbResolveRemote(local,remote)`（pl＝基準ありなら『後から保存した方』lv>rv・基準なしは端末側・サーバーと一致なら基準更新）。保存前確認 `_fbCasPrep`（/meta/_v を見て前回同期から変わっていれば `_fbPollFetch` で取得→統合→`window._snAdoptMerged` で画面へ反映してから送る）。`fbPut`＝_fbCasPrep→`_fbPutRaw`（旧fbPut）。PUT成功で基準更新。`fbInitialLoad` は『サーバーが前回同期版から不変（rv===_fbBaseLastV かつ基準あり）』のときだけ省略（未送信の変更があれば dirty→送る）。app-08 App: 起動時・設定保存後の再接続・定期確認を `_fbResolveRemote` に置換（必要なときだけ送り返す）、`window._snAdoptMerged` 登録。app-04 `_SnSyncDiag`（設定→同期の🩺同期診断）: 診断（この端末とサーバーの件数・最新日付・仮シグナル比較）＋『この端末を正としてサーバーへ送る』『サーバーを正として取り込む』（基準なし統合＝記録と名前は両方残す・食い違う値だけどちらかに合わせる・取り込みは同期停止中でも可・実行後は今のサーバーを基準に）。
- 【同期エラー HTTP 400 対策＝使えない文字の項目名を置き換えて送る 2026-10-27d・sw v555】RTDBは項目名に . $ # [ ] / と制御文字・空文字を使えず、1か所でもあると meta.json の書き込み全体が 400 で拒否＝その端末の変更が一切届かない（選択肢名がシグナル詳細・色などの項目名に使われる）。app-01 `_FB_BADKEY_RE`/`_fbKeyEnc`/`_fbKeyDec`（%2E等・空は%00）/`_fbKeysMap`/`_fbEncKeys`/`_fbDecKeys`/`_fbBadKeyPaths`。`_fbPut` は送る直前に `_fbEncKeys`、`fbGet`/`fbGetDiff`（署名一覧・差分取得・取得URL）で `_fbDecKeys`＝端末内は元の名前のまま。`_fbSetErr(kind,status,msg)` に Firebase の応答文を付け、app-08 の赤い帯に［Firebase の応答: …］を表示。app-04 `_SnSyncDiag` の診断で置き換え対象の名前を一覧表示。
- 【大量消失の安全装置＋復元ツール 2026-10-28・sw v556】ユーザー報告「画面更新したら全端末でデータがほぼ全部消え、昔の設定が戻った」。3者統合は『基準にあって端末に無い＝消した』と解釈するため、端末内のデータが古い/空の内容に置き換わっただけでそれを削除として送り全端末へ広げた。app-01 `_fbVolume`（チャート数＋取引日数＋記録数）/`_fbLooksWiped(x,ref)`（ref20件以上で半分未満）/`_fbWipeWarn`。`_fbMerge3` は端末側が基準より大きく減っていたら基準を捨ててサーバー優先の和集合、サーバー側が減っていたら端末優先の和集合。`_fbPut` は基準より大きく減った内容を送らない（`window._snFbAllowShrink` で解除）。`fbInitialLoad` は端末内が減っていたら省略せず取り込む。`stLoad` は migrateData の例外で空にせず元データを使う（`window._snLocalLoadFailed`）。app-08 赤い帯に kind "guard" の文言。sw.js: ナビゲーションの index.html キャッシュ上書きを index/フォルダ直下だけに限定。新規 `recover.html`＝Chrome の Local Storage(leveldb) の .ldb/.log を読んで（Snappy解凍・テーブル/ログ解析）全オリジンの scalping_data_v* の過去の値を一覧・保存・まとめ保存する復元ツール（読むだけ）。
- 【設定→同期にバックアップの書き出し・読み込み 2026-10-28b・sw v557】同期オンのときヘッダの📤📥（app-08、fbBadge の代わりに出る）が表示されないため、app-04 `_SnSyncDiag` に「📤 バックアップを書き出す」「📥 バックアップを読み込む（インポート）」（件数を見せて確認→migrateData→save(immediate)＝この端末を置き換えて同期で他端末へ）。
- 【recover.html に IndexedDB（同期の控え fb_sync_base_v1）の読み出し 2026-10-28c】Chrome の IndexedDB leveldb の値（Blink 0xFF 0x11 0x02＝Snappy圧縮）を解凍し V8 シリアライズを復号（`v8decode`/`findV8Objects`/`idbScan`/`addIdbCandidate`）。大きい値は .indexeddb.blob フォルダのファイルになるので、それも読む。一覧にシグナル名・仮シグナル・設定の項目数・大きさの列を追加。ファイル選択は前の結果に追加（Local Storage と IndexedDB を順に選べる）。重複判定は内容のハッシュ。
- 【recover.html フォルダ選択 2026-10-28d】「📁 フォルダを選ぶ」（webkitdirectory・奥のフォルダまで）。.blob のファイルは先頭4KBだけ見て（`snappyHead`/`looksLikeRecord`＝Blink 0xFF 0x11＋V8のオブジェクト開始）記録一式らしいものだけ全部読む＝画像などは読み飛ばし（`handleFiles`）。
- 【記録から設定を戻す 2026-10-28e・sw v558】同期の不具合で custom が古い内容に戻り、記録が『選定外の記録』へ移った件。app-04 `_snRebuildCustom(d)`（足すだけ）: signalTags/provSignalTags＝記録の tags（provisional は仮側）を記録の多い順、thruReasons/reviewReasons/ceReasons/skipReasons（「未達」除く）/specialReasons＝記録の理由、rotatingStocks＝data.dailyStock の銘柄、stocks＝記録のある銘柄のうち日替わり候補以外。amtStocks は触らない（ユーザー決定）。`_SnSyncDiag` に「🔧 記録から設定を戻す」（件数の変化を確認→save immediate）。
- 【記録から設定を戻す・改良 2026-10-28f・sw v559】`_snRebuildCustom`: 日替わり候補は dailyStock の 2026-08-20 以降の指定のみ（それより前の JX金属 は移行で入れたもの）を指定の多い順に追加、日替わり候補は銘柄タブから外す（確認文に「〇〇 は日替わりへ」）、固有材料の名前（custom.materialTags）を charts[*].dayMaterialTags から戻す。
- 【設定の復旧（一回性 _migRestore1028）＋指標タブ・株価帯欄・外国市場タブを外す 2026-10-28g・sw v560】app-01 migrateData 末尾 `_migRestore1028`（トップレベルフラグ）: `_snRebuildCustom`→名簿(stocks)は日替わり候補も含む全銘柄のまま、固定タブ＝フジクラ・SBG（それ以外の名簿銘柄と記録のある銘柄は rotatingStocks へ・日経除く）、epnStocks＝フジクラ・SBG、amtStocks＝フジクラ・SBG・📅日替わり、custom.hideFmTab＝true。⚠️custom.stocks は『全銘柄の名簿』（タブ＝名簿−日経−日替わり候補／EPナビ・日替わり列も名簿にある銘柄だけ）＝`_snRebuildCustom` が日替わり候補を名簿から外していた不具合を修正。app-04: DayView のタブ一覧から『📊 指標』を外す（保存されたタブが indicators なら news へ）、銘柄別記録の `_PbDayBandBar`（本日の株価帯・固有材料）を出さない、`onFmSelect` は custom.hideFmTab なら null。データ・分析はそのまま。
- 【VAP補正の点検 2026-10-28h・sw v561】app-04 `_snVapCheck(d)`: 8/20以降・VAP値あり・実エントリー以外で、①大RN×VAP0円（_vapAdjExemptSig）なのに一括反映(vapAdjBatch)のマイナス補正→外す、②alphaVal/baseAlphaVal≠VAP値＋補正→揃える、手入力の①は件数のみ、custom.vapAdj＝−1（ユーザー決定）。`_SnSyncDiag` に「🩺 VAP補正の点検」（件数を見せて確認→save）。RN加算は8/20以降不採用なので対象外（ユーザー確認）。
- 【VAP枠（8/20以降）から株価帯と分析の母数を外す 2026-10-28i・sw v562】ユーザー指示「8/20以降の分析に株価帯の概念は不要・分析の母数も」。app-06: `_SIG_TABS` の『💴 株価帯別』は legacy のみ（VAP枠で sigSub が band なら vap へ）、各シグナルタブの内側切替は『📊 分析／📐 VAP値』で分析＝`_bandAxisBody(…, { noBand: !legacy })`（帯ピル・帯の説明なしの『すべて』だけ）、銘柄タブの分析軸『💴 株価帯別』は legacy のみ、『分析の母数』バーは legacy のみ、シミュ（_ElSim… props.vap）の『対象株価帯』は出さず bandFil＝全て。記録帳の外（記録フォームのα詳細表・EPナビの推奨α）の株価帯はもともとVAP日は出ない（α欄ごと非表示）。8/19以前の画面は従来どおり。
- 【固定タブを毎回整える 2026-10-28j・sw v563】一回性 _migRestore1028 の後、古い版のアプリが残った端末が古い設定を送り返して日替わり候補が巻き戻った（ユーザー報告）。app-01 migrateData 末尾で毎回: 固定タブ＝custom.fixedTabs（未設定は フジクラ・SBG を書き込む）、名簿(stocks)の固定タブ・日経平均株価以外は rotatingStocks へ、epnStocks＝固定タブ（今の並び優先・最大3）。app-04 外国市場タブは custom.hideFmTab === false のときだけ出す（既定で出さない）。
- 【iPadで読み込み中のまま止まる対策 2026-10-28k・sw v564】app-01 `_fbBaseLoad` に3秒の時間切れ（iPad SafariのIndexedDB読み出しが返らないと起動時同期が止まり画面が出なかった）。同期の控えの保存は1つのJSON文字列＋2秒まとめ書き（`_fbBaseSaveT`・旧形式 {meta} も読める）。app-08 起動時の同期が長引いても8秒で画面を出す（setLoading(false)）＋初回統合はその時点の dataRef.current を使う。recover.html は {json} 形式の控えも読む。
- 【同期の進み具合表示・アップロード時間切れ・シグナル詳細の復旧 2026-10-28l・sw v565】app-01 `_fbStage(s)`→window._snSyncStage（起動時の各段階・送信前の確認・画像のアップロード・サーバーへ送信・完了）、`_uploadToStorage` は90秒で打ち切り（null＝次の保存で再挑戦）。app-04 `_SnSyncDiag` に『いまの同期：〇〇（N秒前から）』（1秒ごと更新・完了以外で20秒超は赤）。app-04 `_snRebuildSigDetails(d)`＝記録の sigDetail（_elSigDetailSec）から custom.sigDetails2[シグナル]{b,k,f} へ足す（使われた多い順）。`_snRebuildCustom` にも組込み。app-01 一回性 `_migRestore1028b` で自動実行。
- 【iPadで更新するとゼロ・同期中のまま 2026-10-28m・sw v566】原因＝iPadのlocalStorage（約5MB）に記録が入りきらず書き込み失敗→更新のたびに空から開始（偽Firebase＋容量制限で再現）＋起動時の同期の通信に時間切れが無く「同期中」で止まる。app-01 `_stWriteToStorage`：書けないときは `localStorage` の古い版を消し、IndexedDB に控え（キー `st_data_backup_v1`＝{json,v,at}・`snIdbSetAwait`）。控えにも書けないときだけ容量警告。書けたら控えを消す（起動時の読み戻し `_stBootRead` 後のみ）。新規 `stLoadBackup(ld)`（5秒で時間切れ・localStorageより新しい/空なら控えを返す）・`_stInfo(o)`→window._snLocalSave{ls,kb,idb,bootLs,boot}。新規 `_fbFetchT(url,opts,ms)`＝本文読み出しまで含む時間切れ付きfetch（AbortController・Response代わり{ok,status,text,json,clone}）を fbGet(120s)/fbGetDiff(署名60s・本体120s)/fbPollV・CAS版数(20s)/PUT(180s)に適用。`_fbStage` は履歴 window._snSyncLog（最新40件）も残す。app-08 起動：stLoadBackup で控えを読み戻してから同期開始・fbInitialLoad に150秒の見張り（止まった段階を記録→同期エラー表示＋ポーリング開始）。app-04 `_SnSyncDiag`：『この端末への保存』『起動時に読めた記録』『localStorage使用量』『同期の経過（段階と所要秒）』を表示。
- 【続き：起動時の統合で止まる 2026-10-28n・sw v567】ユーザー報告＝経過が「起動時：統合」で終わり、完了・失敗・時間切れのどれも出ない＝統合の途中でiPadが画面を強制的に読み込み直している疑い（メモリ不足）。app-01 `_fbStage` が経過を localStorage `sn_sync_log_v1` にも書き、起動時に前回分を window._snPrevSyncLog へ。捕まえられなかったエラー（error/unhandledrejection）も経過に残す（最初の5件）。`fbInitialLoad`：端末内が空（`_fbVolume`=0）なら同期の控え（記録一式と同じ大きさ）を読まない。`_fbResolveRemote`：端末内が空ならサーバーの内容をそのまま採用（統合の計算・複製を省く）。app-08 統合の後に段階「統合後の整え」「画面へ反映」を追加。app-04 同期診断に「前回の経過」と、前回が起動の途中で終わっていたら赤の注意。
- 【🌱 仮シグナルの損益（月別）2026-10-28o・sw v568】ユーザー要望「各月の仮シグナルの損益額がわかるように」。app-06 EntryLogView 内に `_provPnlOf(r)`（_elFinalPnlOf から仮のガードと被り除外だけを外した想定損益）・`_provRecsOf(rs)`（母数＝v2・仮・スルー/データ不算入/VAP未入力を除く・追加αトグル・全銘柄はデータのみ除外・算入銘柄は _EL_AMT_BYPASS に従う）・`_provMonSection(rs)`（月ごとに仮シグナル別の行＋仮シグナル計・最後に合計／列＝件数・勝率・純損益・1件平均／複数の仮シグナルが付いた記録は各行に数え計は1件）。置き場所（ユーザー決定）＝全銘柄の💰損益タブ「全体損益（期間別）」の直下（`filtered`＝上部の期間選択に従う）／銘柄タブは📅月間・週間の一番上。合計・カレンダー・ホームには一切足さない。
- 【確定待ちor直上VAP 2026-10-28p・sw v569】ユーザー要望。保存フィールド `signal.ceTopPx`（直上VAPの株価）。app-05 新規 `_epCeTopRel(s)`＝ceTopPx−levelPrice（水準線比・どちらか無ければnull）。`_epResolve`：確定待ちの足（ceIdx・ceOn）で、直上VAP＞α かつ その足の高値≧直上VAP なら直上VAPで即エントリー（ce=true・top=true・px=直上VAP）。届かなければ従来の終値エントリー（終値≦αなら入らず次の足からα値）。損切りライン＝約定値＋損切り値・接触は次の足から（`_epCeView` がそのまま効く）。`_elCeInfo` に top。`_elCeBadge` は「直上VAP」表記（簡易版の古い『5分確定』表記も『確定待ち』へ直した）。EntryRecordForm：チェック名「確定待ちor直上VAP」・チェック時に右へ直上VAP欄（株価・＝水準線+X 表示・VAP以下は赤）／`_fCeTopRel`・`_epFormState` に top／実EP・損切りラインの表示を直上VAP基準に／保存チェック（ユーザー決定）＝確定待ちを付けたら新規・編集とも直上VAP必須・水準線値必須・VAPの株価より上でないと保存不可。
- 【直上VAPの初期値＝水準線値・▲▼ 2026-10-28q・sw v570】app-05 EntryRecordForm：state `fCeTopPxRaw`＋`fCeTopTouched`（保存値がある記録は true）。表示・計算・保存に使う `fCeTopPx` は、触るまでは水準線値（fLevelPrice）に追従、入力か▲▼で一度変えたらその値を保つ（ユーザー決定）。▲▼は `_stepBtn`（長押しで連続）・`_ceTopStep(d)` は関数形で前の値を読み、最初の1回は水準線値から（`_ceTouchRef`/`_ceLvRef`）。
- 【直上VAPの初期値に採用VAPを込み 2026-10-28r・sw v571】app-05 EntryRecordForm `_ceTopDef`＝水準線値＋採用VAP（補正後＝`_fAlpha`・1円以上のときだけ／0円以下や未入力は水準線値のまま）。VAPちょうど＝保存には▲で1円以上上げる（ユーザー決定）。▲▼の最初の1回もこの初期値から（`_ceLvRef`）。
- 【直上VAPの初期値を+10円 2026-10-29・sw v572】app-05 EntryRecordForm `_ceTopDef`＝水準線値＋採用VAP（1円以上のとき）＋10円。+10は採用VAPの有無に関わらず常に足す（ユーザー決定）。初期値のままでVAPより上になるので、そのまま保存できる。
- 【🗂記録一覧の銘柄絞り込み 2026-10-29・sw v573】app-06 EntryLogView：state `listStk`（""＝全て）。`_groupPanel` の記録一覧に銘柄ボタン（全て／各銘柄）を追加＝記録に2銘柄以上あるときだけ表示（銘柄別タブでは出ない）。件数は被り除外／要審議／確定待ちの絞り込み後（`_shBase`）を数え、表の行数と一致・件数の多い順（ユーザー決定）。0件の銘柄は選択中のときだけ残す。表示のみ（集計/KPIは不変）。
- 【①EP基準ラインを複数選択・必須 2026-10-29・sw v574】ユーザー要望。保存形式＝`sigDetail[シグナル].b`（1つ目・文字列のまま＝旧端末/旧コード互換）＋`bs`（全部・2つ以上のときだけ）。app-05 `_EL_SIG_SECS` の b を multi:true・req:true／`_elSigDetailSec` が `bs`（配列・bs[0]≠bなら[b]だけ）を返す＝読み手は bs を使う。`_elSigDetailList`/`_elTagDisp`/`_elSigCellNode`（記録一覧のシグナル名の下＝「・」でつなぐ）/明細カード/`_elSigDetailRenameSig`（bsも改名）/シグナル改名の `_mergeRecSec`。EntryRecordForm：フォーム内の b は配列・チップは複数トグル・保存時に b/bs へ戻す・**選んだシグナルごとに①が1つ以上ないと保存不可（新規・編集とも）**・見出し「（①は必須）」「（複数可・必須）」。詳細別の参考pick（EPナビ用）は選んだ各①に1つずつ・組み合わせは全部を含む記録。app-04 `_sigDetailNames`（検索）/`_snRebuildSigDetails`/EPナビの詳細一致（記録のbsのどれかに一致）。app-06 分析は「選んだ各ラインに1件ずつ」（ユーザー決定）＝詳細別集計の①・①ピル（`_bSecsOf`）。中RN/大RN別は新規 `_elSpnBTierOfList`（大RN優先）。
- 【②起点も複数選択・必須 2026-10-29b・sw v575】ユーザー指示「②も同様に」。①と同じ作り＝保存 `k`（1つ目）＋`ks`（全部・2つ以上のとき）、`_elSigDetailSec` が `ks` を返す。`_EL_SIG_SECS` の k を multi:true・req:true（`_elSigSecs` の改名版にも req を引き継ぐ）。フォーム内の k は配列・必須チェックは `_sc.req` のセクション全部（②はシグナルごとの表示名で警告）・見出し「（①②は必須）」。`_elTagDisp`/明細カードは「・」でつなぐ。改名（`_elSigDetailRenameSig` は bs/ks 共通）・`_mergeRecSec`・app-04 検索/`_snRebuildSigDetails`/EPナビの詳細一致・app-06 詳細別集計（各起点に1件ずつ）も追従。記録一覧のシグナル名の下は従来どおり①だけ。
- 【寄り足ラインの段組み＝①起点・②その他 2026-10-29c・sw v576】ユーザー指示。app-01 一回性 `_migYoriSec1029`：寄り足ラインの記録の ②(k/ks)→①(b/bs)・③(f)→②(k/ks)・分足 kBar→bBar/fBar→kBar（旧①の値は新①の後ろへ）／選択肢 sigDetails2 も k→b・f→k・f=[]／`sigSecLabels[寄り足ライン]`＝{bName:"起点",k:"その他",kReq:false,fHide:true}。app-05 `_elSigSecs` が bName（①名の例外）・kReq:false（②任意）・fHide（③を出さない）を読む。フォーム見出しの「（①②は必須）」はシグナルごとの必須から作る。
- 【詳細チップのドラッグ並び替えを修正 2026-10-29d・sw v577】ユーザー報告「ドラッグで隣にしか動かない」。app-05 EntryRecordForm の詳細チップ onPointerMove：旧＝elementFromPoint で指の下のチップと入れ替え（指の下はたいてい掴んだチップ自身・詰め直しで隣と往復）→新＝掴んだチップ以外の各チップの矩形に対し「指が後ろか（下の行／同じ行で中心より右）」を数えた数を挿入位置にする。遠くへ一気に動かせ、往復しない。
- 【起点の選択肢を全シグナル共通に 2026-10-29e・sw v578】ユーザー指示「起点欄の選択肢は浮き足連続OSのものに合わせて」（全シグナル＋寄り足ラインの①起点・置き換え・以後は共通＝ユーザー決定）。正本 `custom.sigKitenList`。app-05 新規 `_elKitenKey(custom,tag)`（起点のセクション＝通常k・①名が「起点」ならb）/`_elKitenWrite(c,list)`（正本＋全シグナルの sigDetails2[tag][起点キー] へ配る）/`_elKitenRenameSig`（改名を記録の全シグナルの起点へ）。記録フォームの `_m2`・`_writeSec`・改名、app-04 EPナビの `cands`・`_detWrite`・`_detRename`・早見カードの `_candK` が正本を読む／書く。app-01 一回性 `_migKiten1029`＝浮き足連続OSの②起点を正本にして配る。記録に付いた古い選択肢はそのまま（フォームで末尾に出る）。
- 【②通過ラインを新設・起点の選択肢を線の名前に 2026-10-29f・sw v579】ユーザー要望（構想は選択肢で確認済み）。保存 `sigDetail[シグナル].p`＝押した順の配列（上から通過した順）・「無し」（`_EL_PASS_NONE`）は排他／分足 `pBar`。app-05 `_EL_SIG_SECS` に p（multi・req・ordered）を b と k の間に追加＝①EP基準ライン ②通過ライン ③起点 ④その他。`_elSigSecs` は番号を振り直し、bName のあるシグナル（寄り足ライン）は通過ラインを先頭へ＝①通過ライン ②起点 ③その他。`_elSigDetailSec` が p を返す・`_elSigDetailList`/`_elSigDetailRenameSig`（p）/`_elKitenRenameSig`（起点と通過ラインの両方）/`_mergeRecSec`/明細カード「通 A→B」。新規 `_elKitenNear(sec)`＝直近（通過ラインが「無し」だけ）/直近以外/null（旧記録）。記録フォーム：チップに押した順の番号・下に「上から：A → B」・再タップで外す・「無し」チップ・↺リセット（確認なし）・✎なし・選択肢は起点と同じ共通リスト（`_writeSec` は p も `_elKitenWrite`）・必須（新規・編集とも）。app-06 詳細別集計：通過ラインは通った各線に1件ずつ・新グループ「起点の直近（直近／直近以外）」・寄り足ラインの①起点/②その他は起点/その他の行へ。app-04 検索に p。app-01 一回性 `_migLine1029`：共通リストを 200EMA・50EMA・22EMA・9EMA・VWAP・大RN・中RN に置き換え、過去記録の起点 大RN耐え→大RN・中RN耐え→中RN。
- 【起点と通過ラインの位置を入れ替え 2026-10-29g・sw v580】ユーザー指示。app-05 `_EL_SIG_SECS` を b→k→p→f に＝①EP基準ライン ②起点 ③通過ライン ④その他。`_elSigSecs` の bName シグナル（寄り足ライン）は通過ラインを b の直後へ＝①起点 ②通過ライン ③その他。保存キーは不変。
- 【詳細の選択を1分足・5分足の段ごとに 2026-10-29h・sw v581】ユーザー要望（選択肢で確認済み）。保存 `sigDetail[シグナル].tf={"1":{b,k,p,f},"5":{...}}`＋合併の b/bs/k/ks/p/f（旧端末・合併の読み手用）。分足の個別指定 bBar/kBar/pBar/fBar と「分足 1／5」切替は廃止（新規保存で書かない）。app-05 新規 `_EL_TFS`/`_elSigDetailTf(s,t)`（tf の無い旧記録は欄の分足＝個別指定＞minBar＞1分で振り分けて読む・データは書き換えない）/`_elTfJoin`（「1分:A 5分:B」・同じなら「1・5分:A」）/`_elKitenNearTf`。`_elSigDetailRenameSig` は tf も改名（旧本体は `_elSigDetailRenameSig0`）・`_mergeRecSec` に tf。記録フォーム：状態は段キー {b1,b5,k1,k5,p1,p5,f1,f5}（`_secClone`/`_secAny`/`_secUnion`）・各欄に1分／5分の2行（選択・番号・「無し」・↺リセットは段ごと、＋追加・編集・並べ替えのマスターは共通）・必須は両方の段（ユーザー決定）。一覧のシグナル名の下・明細カードは分足付き。app-06 詳細別集計と①ピルは「1分:X」「5分:X」で分けて数える・直近も分足ごと（ユーザー決定）。
- 【通過ライン欄に「選択順に上から」の説明 2026-10-29i・sw v582】ユーザー指示。app-05 詳細セクション見出しの注記を、ordered のセクション（通過ライン）だけ「（複数可・必須・選択順に上から）」に。
- 【EP基準ラインは1・5分共通に戻す 2026-10-29j・sw v583】ユーザー指示。app-05 新規 `_elBShared(custom,tag)`（①がEP基準ライン＝寄り足ライン以外）/`_elBJoin(s,t)`（①の表示＝tf に b があれば分足付き・無ければ合併）。記録フォーム：EP基準ラインは段キー "b" の1行（ラベル「1・5分」）・`_rowTfs`・必須も1行分・保存時 tf に b を書かない（合併 b/bs だけ）。寄り足ラインの①起点は分足ごとのまま。app-06 詳細別集計・①ピルのEP基準ラインは分足を付けずに数える。
- 【その他欄を廃止 2026-10-29k・sw v584】ユーザー指示「その他欄は不要」。app-05 `_EL_SIG_SECS` から f を外す・`_elSigSecs` は bName のシグナル（寄り足ライン）の k（その他）も出さない＝寄り足ラインは①起点 ②通過ラインだけ（ユーザー決定）。過去記録の f（寄り足ラインは k）は記録に残す＝フォーム状態には読み込んだまま保存し直す。表示・集計からは外す（ユーザー決定）：`_elSigDetailList`・`_elTagDisp`・明細カード（寄り足ラインは①を「起」表示）・app-06 詳細別集計・参考pickの f。
- 【詳細の分足をタブで切替 2026-10-29l・sw v585】ユーザー提案（選択肢で「分足のタブで切替」に決定）。app-05 EntryRecordForm：state `fDetTf`（シグナルごと・既定"1"）。1・5分共通の欄（EP基準ライン）はタブの上、その下に「1分足／5分足」タブ（必須の欄が空の分足に「●未」）・選んだ分足の段だけ描く（保存の中身は不変）。通過ラインはリストに「無し」が入っていても専用チップと重ねて出さない。
- 【指標線底抜けの①EP基準ラインは分足を1つ選ぶ／タブの印を「未」に 2026-10-29m・sw v586】ユーザー指示。app-05 新規 `_elBTfOne(custom,tag)`（sigSecLabels[tag].bTfOne）・EntryRecordForm state `fBTf`（記録の tf に b がある分足から復元）・①の行に「1分｜5分」切替（どちらか1つ・未選択は保存不可）・保存時 tf[選んだ分足].b。app-01 一回性 `_migBTfOne1029`＝指標線底抜けに bTfOne。表示は `_elBJoin` が分足付き、app-06 詳細別集計・①ピルも分足付き（ユーザー決定）。分足タブの未入力印「●未」→「未」。
- 【確定待ちの理由に分足を選ぶ 2026-10-31・sw v587】ユーザー要望「どちらの分足か選択できるように」。保存 `signal.ceTf`（"1"/"5"・確定待ちのときだけ）。app-05 EntryRecordForm state `fCeTf`・確定待ちの理由の見出し横に「1分足｜5分足」切替（どちらか1つ・再タップで解除）・新規のみ必須（理由と同じ・ユーザー決定）。明細カードの「確定待ち理由（5分足）」。
- 【🎯グレード別の件数に②週単位 2026-10-31・sw v588】ユーザー要望。app-06 `_gradeMonSection`：週（月曜始まり）の想定損益合計をそのまま `_profitGradeFromPnl(合計,1)` で判定（ユーザー決定＝1日平均にしない）・月をまたぐ週は月曜の月に数える（`wkAcc`/`wkM`）。並びは①日単位 ②週単位 ③トレード単位。行の月は記録・週の両方から作る。
- 【三角保ち合い崩れは①EP基準ラインなし 2026-10-31・sw v589】ユーザー指示。sigSecLabels[tag].bHide（app-01 一回性 `_migBHide1031`）。app-05 `_elSigSecs` が bHide のシグナルの b を外す＝①起点 ②通過ライン（番号・必須も追従）。過去記録の値は残す。
- 【EPナビを記録フォームに揃える 2026-11-02・sw v591】ユーザー指摘「EPナビのEP基準ラインが最新の状態になってない」。app-04 `_EpnCalcForm`：③の欄は `_bSecE`（`_elSigSecs` の b）で判定＝三角保ち合い崩れ(bHide)・確定足浮き残り(detHide)は欄なし、寄り足ライン(bName)は見出し「起点」（候補は共通の起点リスト）。保存済みの b はそのまま残す。②シグナルは過去記録だけにあるシグナル（`sigOrphans`）を並べない＝記録フォーム（新規）と同じ（ユーザー決定）。選択中の旧シグナルだけ末尾に出す。
- 【大RN→大RNも①EP基準ラインなし 2026-11-02b・sw v592】ユーザー指示。app-01 一回性 `_migBHide1102`＝sigSecLabels[大RN→大RN].bHide（三角保ち合い崩れと同じ仕組み）。記録フォームは①起点 ②通過ライン、EPナビは③欄なし。過去記録の値は残す。
- 【📅月別シグナル分析 2026-11-02c・sw v593】ユーザー要望「月ごとのシグナル分析・この月はこのシグナルが多かった・成功率・各記録が見れる」。app-06 新規 `_elSigOutcomeOf(r,aiOf)`（成功度表と同じ式で損失なし/勝敗/結果ラベル）・`_ElSigMonthBoard`（行＝シグナル 通常→仮「仮」バッジ・列＝月＋合計・マス＝件数/損失なし率/E後の勝率/想定損益合計・各月の最多マスを太枠「最多」・マス押下＝その月×シグナルの記録一覧／シグナル名＝全月・一覧の行で EntryLogCard）。EntryLogViewBody の🎯グレード別の件数の直下に配置。母数＝`_v2recsAmt` のうち8/20以降（`_vapWorld`）。想定損益＝`_elFinalPnlOf`、仮は `_provPnlOf`（ユーザー決定：場所・一覧表・両方の率・損益も・8/20以降・仮も含める）。
- 【要審議に理由詳細の入力欄・見送りの「詳細」を「理由詳細」に 2026-11-04・sw v594】ユーザー指示。app-05 EntryRecordForm：要審議の理由の下に「理由詳細（任意）」FastInput＝見送りの理由詳細と同じ部品。保存先は旧・根拠メモ signal.reviewMemo（2026-10-17に入力欄だけ廃止→復活・過去の文章はそのまま欄に入る）。見送りの見出し「詳細」→「理由詳細」。明細カードのラベル「審議根拠」→「要審議 理由詳細」。検索は従来どおり reviewMemo を含む（ユーザー決定：任意・明細カードと検索）。
- 【一覧のE欄に「確定待ち」を必ず出す 2026-11-04b・sw v595】ユーザー要望。app-05 `_elCeBadge` を分割（本体は `_elCeBadgeCore`）。ceOn===true の記録は、直上VAPで約定したときは「確定待ち」の下に「直上VAP±差額」、計算に効かない（その足でα未到達等）ときも「確定待ち」だけを出す。`_epECell` 経由なので日別の取引一覧・銘柄別記録の展開表・記録帳など全ての表に効く（ユーザー決定：Eの欄・「確定待ち」だけ・他の表にも）。
- 【E欄の×に「（同値）」2026-11-04c・sw v596】ユーザー要望「同値のためエントリーできなかった場合、×の下に（同値）」。app-05 `_epECell`：judge が x の記録で、`_elFillEqLoose` 下の `_epResolve` が ok になる（＝同値でも約定したことにすると×より前にエントリーできていた）ときだけ×の下に「（同値）」（ユーザー決定の判定）。全ての表のE欄に効く。
- 【スルーにも理由詳細の入力欄 2026-11-04d・sw v597】ユーザー要望。app-05 EntryRecordForm：スルーの理由の下に「理由詳細（任意）」FastInput（要審議・見送りと同じ部品）。保存先は旧・根拠メモ signal.thruMemo（入力欄を復活・過去の文章はそのまま欄に入る）。明細カードのラベル「スルー根拠」→「スルー 理由詳細」。検索は従来どおり thruMemo を含む。
- 【レンジ崩れ：①EP基準ラインなし＋仮へ降格／⬇降格ボタン 2026-11-05・sw v598】ユーザー指示。app-05 新規 `_elProvDemoteHit`/`_elProvDemoteData`/`_elProvDemoteCount`（`_elProvPromoteData` の逆＝signalTags→provSignalTags・そのタグだけ（他は仮のみ）の記録を provisional=true/includeInTotal=false＝合計から外す・分析には残す。通常シグナル併用・カスタムタグ付きの記録は通常のまま）。EntryRecordForm の✎編集中、通常シグナルに「⬇」＝`_demoteSigTag`（件数付き確認・併用選択中なら選択から外す）。app-01 一回性 `_migRange1105`＝レンジ崩れに bHide＋降格（`_elProvDemoteData` 定義後のみ実行）。ユーザー決定：過去記録も仮・ボタンも作る。
- 【🌱仮シグナル別 成功度 2026-11-05b・sw v599】ユーザー要望「仮シグナルのみの分析（件数・成功率・損益）」。app-06 新規 `_ElProvSuccessBoard`（行＝仮シグナル＋仮シグナル計・列＝件数/損失なし率/E後の勝率/E到達率/見切り率/損切り率/純損益/1件平均・行を押すと記録一覧→明細カード）を `_provMonSection` の先頭（🌱仮シグナルの損益（月別）の上）に。母数＝`_provRecsOf`・金額＝`_provPnlOf`。記録一覧は `_elSigRecList` に切り出して📅月別シグナル分析と共用。`_elSigOutcomeOf` に reach/stop/soft を追加。
- 【📈指標線の並び（CAの足データから自動）・記録フォームの詳細欄を刷新 2026-11-05c・sw v600】ユーザー要望・仕様は選択肢で決定。app-05 新規（EntryRecordForm の直前）：`_SNL_KEYS`/`_SNL_LINES`/`_snlCache`/`_snlTm`/`_snlHm`/`_snlR`/`_snlEnhance`（CA computeEnhancedBars の移植＝前日からEMA連続）/`_snlLoad`（CA の当日・前日 draft を `_caFetchMeta`→`_caFilterByStockDate`/`_caFindPrevDraftMeta`→`_caFetchDraftData`）/`_snlBars`/`_snlIdxAt`/`_snlSnapIdx`（シグナルの1つ前の確定足）/`_snlPoc`（寄り〜その足の1分足vp・11:30除く）/`_snlVals`/`_snlNameVal`/`_snlRnStep`/`_snlPassAuto`（起点と水準線の間の線を上から＝通過ライン）/`_snlSnap`（分析用の並び＝EMA4本・VWAP・POC・EP(水準線)・直上直下の大RN/中RN）/`_SnLineChart`（CA風の黒地canvasミニチャート・前後20本・足タップで起点の時刻）/`_snlFlowNode`（右の縦の並び：上＝EP基準ライン/水準線・下＝起点）。EntryRecordForm：分足タブ廃止→「1分足」「5分足」パネルを両方表示（チャート＋並び＋②起点チップ＋起点の足の時刻（無しなら株価・新規必須）＋③通過ライン＝自動/「✎手で直す」でチップ）。state `fKitenAt`/`fPassMan`/`caLine`、`_loadCaLine`、自動入力 effect（開いた直後は書き換えない・起点/時刻/株価/水準線/記録時刻の変更で入れる・CA未読込中の変更は読込後に）、`_applyPassAuto`、「自動と違います→置き換える」、「📥 チャートから取り込む」（読み直し）。保存：sigDetail[タグ].kAt={分足:{t,p}}・pMan={分足:true}、signal.lineSnap={v:1,src,"1":{t,c,lv,v,rn,order},"5":…}（CA が読めたときだけ作り直す）。`_elSignalRenameData` の `_mergeRecSec` が kAt/pMan を保持。
- 【📏指標線の並び分析 2026-11-05d・sw v601】app-06 新規 `_elLsFeat`（lineSnap→特徴：EPの上の指標線の本数／EMAパーフェクトオーダー／EPのすぐ上・すぐ下の線／並びパターン）・`_ElLineSnapBoard`（1分/5分切替・シグナル絞り込み・特徴別の表＝件数/損失なし率/E後の勝率/純損益/1件平均・行で `_elSigRecList`）。EntryLogViewBody の📅月別シグナル分析の下。母数＝`_v2recsAmt` のうち signal.lineSnap がある記録（過去分の一括取り込みはしない＝ユーザー決定）。

- 【指標線ミニチャート調整 2026-11-05e・sw v602】実機確認を受けて：`_SnLineChart` を幅400×高さ260に（canvas は aspectRatio 指定で縮小時も歪まない）。EntryRecordForm `_snlPanel` の足タップ：起点「無し」の株価＝実体の安値（min(始値,終値)）。RN の取り方・丸印はヒゲ込み安値のまま。
- 【指標線ミニチャート操作 2026-11-05f・sw v603】`_SnLineChart` に表示範囲 state（view）：ホイール＝カーソル位置中心で拡大縮小（native wheel・passive:false）、pointer events でドラッグ＝左右・2本指ピンチ＝拡大縮小（touch-action:pan-y）。時刻ラベル間隔は足幅で自動。描画は描画域で clip。`_snlPanel(t,tf,cur,extra)`＝右の列（並びの下）に ②起点・時刻・③通過ライン（extra）を入れる。
- 【2026-11-05g・sw v604】`_SnLineChart` のドラッグ：マウスは左右ボタン同時押し（buttons&3===3）のときだけ左右に動かす・右クリックメニュー抑止。タッチは1本指のまま。
- 【2026-11-07・sw v605】`_SnLineChart` の価格目盛り：横線10円（10円間隔≧40pxなら5円）・数字は16px以上空くよう10/20/50/100円…に間引き。EntryRecordForm に `_kitenBodyLow`/`_kitenSetTime`/`_kitenStep`：起点の足の時刻の◀▶（1本ずつ・CAが無い日は1分/5分ずつ）＋数字打ち、起点「無し」なら株価＝その足の実体の安値を自動。
- 【2026-11-07b・sw v606】EntryRecordForm に `_osAutoCalc`/`_osApplyAuto`/state `fOsAutoMsg`：CAの1分足から OS1〜OS5 の高値・確定値（高値／終値−水準線・整数・OS1〜3は"+"=↑、OS4/5(hold系)は"-"=↑、OS4/5確定値は _hwAfter/_h2wAfter も呼ぶ）。effect＝caLine/fTime/fLevelPrice 変化で空欄だけ（編集記録は時刻・水準線が開いた時のままなら何もしない）。OS欄見出しに「📥 チャートからOSを入れる」（全部入れ直し）。
- 【2026-11-07c・sw v607】`_SnLineChart` 初期表示＝前後10本・時刻ラベルが近すぎる（昼休みの境目）ときは出さない。③通過ラインの自動表示に通過ライン（上から・値）を表示（`_renderSec` の p 自動分岐）。`_osAutoCalc` に水準線と株価の乖離チェック（10%）、自動入力 effect は1.2秒デバウンス。
- 【2026-11-07d・sw v608】`_osApplyAuto(onlyEmpty, auto)`：自動 effect は全部入れ直し（auto=true・失敗時はメッセージを出さない）。入れ直し時に OS1 高値が負なら空にする。
- 【2026-11-07e・sw v609】`_snlFlowNode` から通過ライン行を削除→ `_renderSec` の p 自動分岐で縦（○名前 値 ↑）に表示。価格目盛りの数字の間引き閾値 16px→11px。
- 【2026-11-07f・sw v610】EntryRecordForm：`_snlPassInfo`（並びの材料）・`_snlFlowBlock`（並び＋自動と違う警告＋自動に戻す）を新設し、`_renderSec` の③（p）で自動/手動とも表示。`_snlPanel` の右の列は extra（②・時刻・③）だけ。`_SnLineChart` の縦範囲から EMA/VWAP を外し、範囲外の線は右端に↑↓名前と値。
- 【2026-11-07g・sw v611】`_snlPanel` のミニチャート高さ 260→360（ユーザー指定）。
- 【2026-11-08・sw v612】起点の足の時刻（`_kitenInputs`）を②起点の見出しのすぐ下＝選択肢チップの上に移動（ユーザー指定）。`_renderSec` 内で `_sc.key === _ktK && _onlyTf` のとき見出しの直後に出す。旧：セクションの後ろ（`_secsAll.map`）。
- 【2026-11-08b・sw v613】`_setKitenAt`：1分足の起点の足の時刻を変えたら（入力・◀▶・チャートタップ）5分足にも同じ時刻を入れる（ユーザー決定：同じ時刻そのまま・毎回上書き・5分足は手でも直せる）。5分足の起点が「無し」なら株価は5分足のその足の実体の安値。
- 【2026-11-08d・sw v615】2026-11-08c（起点の足の時刻＝記録の時刻を流用）を取り消し（ユーザー指示）。v613 の状態（1分足→5分足の同期・「必須」表示あり）に戻した。
- 【2026-11-08e・sw v616】2026-11-08b（1分足の起点の時刻を5分足にも入れる）も取り消し（ユーザー指示）。`_setKitenAt` を元に戻した＝1分足・5分足は別々に入力。残るのは v612 の時刻欄の位置変更だけ。
- 【2026-11-08f・sw v617】`_kitenInputs`：起点の足を「どの足か」で表示（ユーザー決定）。見出し「起点の足」（1分・5分とも）・数字入力欄をやめ ◀ 10:30～35分足 ▶ の表示のみ（1分足は 10:30～31分足・時をまたぐと 10:55～11:00の足・空は「未選択」）。選ぶのは ◀▶ とチャートの足タップ。新規 `_kitenBarLabel`。保存形式（kAt.t＝足の開始時刻）は変えない。
- 【2026-11-08g・sw v618】`_kitenBarLabel`：「分足」「の足」表記を削除（ユーザー指示）＝「10:30～35」「10:55～11:00」。
- 【2026-11-09・sw v619】山頂サインライン（仮シグナル）も①EP基準ラインなし（ユーザー指示）。app-01 一回性 `_migBHide1109`＝sigSecLabels[山頂サインライン].bHide。過去記録の値は残す。
- 【2026-11-09b・sw v620】app-01 一回性 `_migSkipOff1109`：2026-10-31以前（charts のキー末尾の日付）の見送り記録（要審議→見送り・仮シグナル含む）の skipReasons を「取引外日」だけに置き換え（未達タグは `_snSkipReasonsWith` で従来どおり・skipMemo は残す）。custom.skipReasons に「取引外日」が無ければ末尾に追加。件数はコンソールに出す。ユーザー指示・仕様は選択肢で決定。
- 【2026-11-09c・sw v621】EntryRecordForm：②起点・③通過ライン（起点の足 kAt・手で直す pMan 含む）を選択中の全シグナルで同じにする（ユーザー指示・①EP基準ラインは別々）。`_kpSyncRef`＋effect：どれか1つで変えたら他にも写す・あとから足したシグナルには既存から写す・開いた直後は書き換えない。起点のキーは `_elKitenKey` で対応（①が起点のシグナルにも写る）。
- 【2026-11-09d・sw v622】本シグナルと仮シグナルを1つの記録で一緒に選べるように（排他を撤廃・ユーザー決定）。本が1つでもあれば算入＝`_fIsProv = fTags.every(_isProvT)`。仮だけの記録は従来どおり不算入。昇格（`_elProvPromoteData`/`_elProvPromoteCount`）は他の仮が残っていても算入へ。フォームの昇格/降格時の選択外しを削除。app-06 `_provRecsOf`：本＋仮の記録（provisional なし）も仮タグがあれば仮の分析に数える。「仮」バッジは仮だけの記録のみ。
- 【2026-11-09e・sw v623】不具合修正：仮だった記録に本シグナルを足して保存すると「不算入」のまま（fIncl の初期値が仮の includeInTotal=false を引き継いでいた）。EntryRecordForm の fIncl 初期値で provisional の記録は既定（算入）に。app-01 一回性 `_migMixIncl1109`：2026-11-09以降・本＋仮混在・仮フラグなし・スルーでない・不算入の記録を算入に戻す。
- 【2026-11-09f・sw v624】記録カード（EntryLogCard・全10か所共通）にチャート：ユーザー決定＝案A（左にチャート＋①②③の詳細行・右に損益パネル・狭い幅は縦積み）。モック https://claude.ai/artifact/3LXm1Qt8XtVKHrPqU9pkmK 。app-05 新規 `_elCardChartMarks`（EP・損切・実現到達の横線＝`_elLineInner` と同じ式／決済の印＝`_elRideVals` の exitIdx・lv+exitC）・`_ElCardChart`（IntersectionObserver で見えたときだけ `_snlLoad`・ResizeObserver で幅追従・既定の分足＝minBar（5分のみ→5分、他は1分）・1分/5分切替・CA 無しは「チャートなし（理由）」・クリックはカードの編集に伝えない）。`_SnLineChart` に props `hl`（横線）・`mk`（印）を追加（縦の範囲にも入れる）。EMA/VWAP・拡大/ドラッグは `_SnLineChart` のまま。
- 【2026-11-09g・sw v625】記録カードのチャート：損切・実現到達の横線を削除、EPは横線をやめ起点と同じ〇（オレンジ・EP足×EP価格＝`_epResolve` の epIdx）に（ユーザー指示）。`_SnLineChart` の mk に `ring`（〇だけ描く）を追加。
- 【2026-11-11・sw v626】EPナビの3銘柄を日ごとに変更可能に（ユーザー決定）。2026-11-11以降（app-04 `_DS_TRIO_SINCE`）は dailyStock[日付]＝その日の3銘柄＝EPナビ3列（各列見出しの▽・他列の銘柄を選ぶと入れ替え）・日別ページの銘柄タブ（📅日替わりタブは出さない・タブの並べ替え＝その日の並び）・合計算入の正本。全銘柄（日経除く）が候補扱い＝3銘柄外の記録はデータのみ（`_dsPoolHas`：app-05 `_isDataOnly`/新規記録の既定/app-04 選外銘柄/`_elAmtStockOk`＝算入銘柄設定より優先・app-08 が data を渡す）。未選択日は `_dailyStockList` が直前の選択日の3銘柄を読み・今日以降は開いた時に `_dsSeedFromPrev` が3つ書き込む。変更は `_dsTrioSet`（入った/外れた銘柄のその日の記録の合計算入を `_dsNeedsSync` で揃える）。⚙表示銘柄は並べ替えのみ。app-01 一回性 `_migTrio1111`＝11/11を 固定タブ＋その日の日替わり指定 で3つに。11/10以前は従来どおり（固定タブ＋候補プール）＝過去の合計額は不変。
- 【2026-11-11b・sw v627】CA の銘柄を SN の銘柄一覧へ自動追加（ユーザー指示・既存分も）。app-05 `_caStocksLoad`（Firebase /chart-annotator-tickers ＋ /chart-annotator-prefs/ca_ticker_codes_v1、無ければ同オリジンの CA localStorage ca_tickers_v1/ca_ticker_codes_v1）→ `_caStocksMerge`（SN 各銘柄の `_caGetStockInfo` の caTicker/code・銘柄名で照合、当たらない CA 銘柄だけ末尾に追加＋stockCodes）→ `_caStocksSync`。app-08 App が起動10秒後に呼ぶ（Firebase 取り込みと競らないため）。SN で削除した銘柄は app-04 handleDelStock が custom.caAutoSkip に入れて戻さない（handleRestoreStock で外す）。
- 【2026-11-11c・sw v628】銘柄別記録の銘柄タブ＝左にその日の選定銘柄（青背景＋太字・app-03 StockTabs の `picked`）→右に全銘柄（日経除く）。11/11以降は3銘柄、それより前は 固定タブ＋その日の日替わり指定（`_dsTrioBase`・表示だけ）。全日で📅日替わりタブなし（DayView `_tabPicked`/`_trioTabs`）。タブは銘柄名の下に銘柄番号を中央ぞろえ。銘柄名の表示ラベル app-05 `_stkCode`/`_stkLbl`（「フジクラ（5803）」・stockCodes→DEFAULT_STOCK_MAP・表示だけ）を 早見表見出し・EPナビ（列見出し/▽/計算：/⚙）・記録カード・記録帳の銘柄ボタン/表・選外表・算入銘柄選択などに適用。
- 【2026-11-11d・sw v629】選定銘柄を3→4（app-04 `_DS_TRIO_MAX=4`・EPナビ `_trioSlots` は MAX 分の列・既に3つの日の4列目は空欄で▽から）。画面の最大横幅を共通定数 app-01 `_SN_PAGE_MAXW=1280` に（日別 DayView 960・カレンダー 1100・記録帳 1100・ニュース履歴/まとめ履歴 1080・振り返り 920 を置換。モーダル・ニュース札グリッドは対象外）。
- 【2026-11-11e・sw v630】今週の損益データの「算入:」見出し：app-05 `_elAmtStockPicker` に date を渡し（app-04 週間カード）、11/11以降の日はその日の選定銘柄を「名前（番号）」で表示（青・押しても開かない）。設定の算入銘柄の説明に「11/11以降は選定銘柄が算入・この設定は使わない」を追記。
- 【2026-11-11f・sw v631】銘柄別記録の銘柄タブに〇（銘柄名の左）＝その日の選定銘柄に入れる/外す（塗り＝選定中）。app-03 StockTabs の `onTogglePick`、app-04 DayView が11/11以降の日だけ渡す（`_dsTrioSet`・最大 `_DS_TRIO_MAX`、満杯は「先に外して」の案内で追加しない）。
- 【2026-11-11g・sw v632】設定「データ・銘柄」に「〇 選定の候補に出す銘柄」（custom.pickHidden＝非表示の銘柄名・チップで切替・改名追従）。非表示は銘柄タブの選定外の欄（DayView `_pickHidT`）とEPナビの▽（`_pickHid`/`_trioOpts`）から外す。その日に選定中ならそのまま出す。記録・分析・記録帳は対象外。
- 【2026-11-11h・sw v633】日別ページの銘柄タブ：選定・非選定それぞれ銘柄番号の若い順（DayView `_byCode`＝4桁コードの文字列比較・番号なしは各グループの最後で名前順）。ドラッグ並べ替えは廃止（onReorder: null・app-03 StockTabs は onReorder が無ければ draggable/長押しドラッグしない）。EPナビの列順・▽・⚙は従来どおり。
- 【2026-11-11i・sw v634】長期EMA-OS（仮シグナル）の①EP基準ラインを1分/5分のどちらかを選ぶ形に（指標線底抜けと同じ sigSecLabels[tag].bTfOne）。app-01 一回性 `_migBTfOne1111`：フラグ設定＋既存記録で tf のどちらにも b が無いものは minBar で埋める（5分だけ→5分・他→1分）。
- 【2026-11-11j・sw v635】EntryRecordForm の「分足」欄（1・5ボタン）を画面から外した（水準線値欄は残す）。保存時の signal.minBar は詳細から自動：どれかのシグナルでその分足のタブに詳細（①分足別・②③④、bTfOne の①）があればその分足、無ければ従来の fMinBars のまま。minBar の用途＝表の時刻下の1分/5分バッジ・記録カードのチャート初期分足・tf の無い旧記録の読み替え。
- 【2026-11-11k・sw v636】EntryRecordForm：起点に「無し」を選んだ時点で、起点の足が決まっていて株価が空なら、その足の実体の安値（`_kitenBodyLow`）を自動で入れる（useEffect・「タグ|分足|足の時刻」ごとに1回＝手で消して打ち直しても再入力しない・CAのチャートがある日だけ）。足を◀▶/タップで動かしたときの自動入力は従来どおり。
- 【2026-11-11l・sw v637】通過ラインの自動計算の修正（ユーザー報告「足をクリックしないと出ない」）。①`_passSigRef` の effect が新しく選んだシグナル（前回に無いキー）を飛ばしていた→計算するように。②新規記録で起点の足が未選択なら「シグナルの1つ前の確定足」を既定に（`_kitenDefRef` の effect・無しなら実体の安値も・自動の足のままなら記録時刻の変更に追従・手で選んだ足/直した株価は触らない・編集では何もしない）。
- 【2026-11-12・sw v638】⏳ 全部確定待ち（💰損益タブ・全銘柄・📊集計の右・view "ce"＝旧📥タブの遷移ガード3か所がそのまま効く）。ユーザー要望「すべてエントリー足で確定待ちしたら、EPより高く確定した数・確率と損益比較」・仕様は選択肢で決定。app-05（`_elCeInfo` の直後）：`_elAllCeRow(s,α,cut,caRel)`＝α値に最初に届いた足（確定待ちを外した判定）に ceOn/ceIdx を付けた仮の記録（ceTopPx=null＝直上VAPは加味しない）を `_elHoldFinalParts` に通す＝今の確定待ちと同じ計算（終値＞EPで終値約定・損切りも上へ／終値≦EPはその足では入らず次の足からα値・OS3まで無ければ未達）。確定待ちチェック済みの記録は両側とも記録のまま（差額0）。skip＝noep(未達・指値同値)/x(×見送り)/noconf(確定値なし)/noamt。差額＝①入値の改善 gain=(終値−α)×100＋②降り方の変化 d2＋③EP以下で入らなかった分 d3（`_elAllCeAgg`）。確定値が未入力ならCAの1分足の終値で補う（記録には書かない）：`_allCeCaFetch`（ボタンを押したときだけ・必要な時刻の終値だけ localStorage `sn_allce_ca_v1` に保存）/`_allCeCaRel`/`_allCeCaHas`/`_allCeCaNone`（CAに無かった日＝その起動中は再読しない）。app-06：`_ElAllCeSection`（`_ElPeriodPicker` の直前）＝KPI4枚・内訳表（シグナル/銘柄/5分確定足か/時間帯・`_allCeAxisKey`）・記録一覧（`_recTable` の extra で比較4列）。母数＝v2recs から データのみ・仮シグナル・算入銘柄外・時間かぶり除外を外したもの（期間選択に従う）。
- 【2026-11-12b・sw v639】🔢 RN補正（記録帳 💰損益・全銘柄・📐VAP値の右・view "rn"＝遷移ガード3か所に追加）。ユーザー要望「最終的なEPが中RN・大RNのとき何円補正すればよいか」・仕様は選択肢で決定。区分＝EP（水準線＋採用VAP・RN補正前）がちょうど …50円 中RN／…00円 大RN／…000円 特大RN。app-05（`_vapAdjEff` の直前）：`_RN_ADJ_TIERS`/`_rnTierOfPrice`/`_rnTierLabel`/`_rnAdjOf`/`_rnAdjSetting(data,tier)`/`_rnAdjFmt`/`_rnPreAlpha`（採用VAP−RN補正）/`_rnTierOfRec`/`_rnRowsOf`（−5〜+5円を `_elH2EvalByFn` で再判定・★＝確定10件以上で合計最大）。保存：signal.rnAdj（採用VAP＝alphaVal/baseAlphaVal に含める）・設定 custom.rnAdj={mid,big,top}。記録フォーム：state `fRnAdj`（null＝自動・新規のみ設定値／編集は記録の値）・`_fRnTier`/`_fRnAdjEff`・VAP補正の右に RN補正チップ（−＋・外す・自動に戻す）。表の「（読4・−1・RN+2）」。⚠️採用VAPを書き直す箇所は RN補正を足すこと：`_vapAdjApply`/`_vapAdjPreview`（app-05）・`_snVapCheck`（app-04）・移行 `_migVapAdjExAll`/`_migVapAdjExLv`（app-01）。月間成績表「VAP補正の効果」は読み値＋VAP補正で比較（RNを混ぜない）。EPナビ（app-04 カードの起点＋VAP行の上）：EPがRNで設定≠0なら「RN補正+2（中RN）→ EP」を表示（保存EPは不変）。app-06 `_ElRnAdjBoard`（`_ElAllCeSection` の直前）＝区分まとめ（保存中の値±・★にする）・補正ごとの表・記録一覧（RN補正前のEP列）。
- 【2026-11-12c・sw v640】「⏳ 全部確定待ち」を廃止し「⏳ 5分確定待ち」へ作り替え（ユーザー指示・選択肢で決定）。対象＝エントリー足（α値に最初に届いた足）が5分確定足（`_epIs5mConf`＝OS1の時刻＋足番号の分%5===4）の記録だけ・それ以外の足は出さない。計算の決まりは同じ（`_elAllCeRow`・x の skip にも k0 を返すよう変更）。app-06 `_ElAllCeSection` で行を絞り、内訳の軸「5分確定足か」→「OS番号別」（`_allCeAxisKey`）。view "ce" のまま・タブ名だけ変更。
- 【2026-11-12d・sw v641】EntryRecordForm の「時刻」欄を標準の time 入力から時計型に変更（ユーザー要望「スクロールがめんどくさい」・モック4案から案Bを選択）。枠（`fTime` 表示の div）を押すと `fTimeOpen` で下に `_TimeDialPicker`（app-05・EntryRecordForm の直前）が開く＝上段に時ボタン 9〜15、下段の分の文字盤を押したまま回すと1分単位で動き、指を離すと閉じる。「現在」ボタンは従来どおり。ほかの時刻欄（app-03/08 など）は変えていない。
- 【2026-11-12e・sw v642】EntryRecordForm：直上VAPを記録ごとにオンオフ（ユーザー要望・デフォはオフ）。「確定待ちor直上VAP」の右に「直上VAP オン/オフ」ボタン（state `fCeTopOn`＝初期値は initSig.ceTopPx != null＝過去に直上VAPを保存した記録はオンのまま・新規はオフ）。オフのとき：直上VAP欄を出さない・`_fCeTopRel`＝null（終値エントリーだけで計算）・保存の ceTopPx＝null・直上VAPの必須とVAP以下チェックをしない（確定待ちの水準線値の必須は残す）。
- 【2026-11-12f・sw v643】`_TimeDialPicker` 作り直し（ユーザー要望）：クリックでも分が決まる・なぞっても指を離しただけでは確定しない＝下の「確定」で初めて `fTime` に入る（「取消」で閉じて変更なし）。中は下書き state（hh/mm）。配置を小さく＝左に時ボタン（9時〜15時の縦一列）・右に文字盤（最大170px）・最大幅330px。props は value/onCommit/onCancel（key に fTime を付けて開くたびに下書きを作り直す）。
- 【2026-11-12g・sw v644】EntryRecordForm「基本情報」：銘柄・日付・時刻を横一列に（左から銘柄・日付・時刻・grid 1.3fr/1.2fr/1fr・各 minWidth 0）。銘柄のセレクトを独立行からグリッドの先頭へ移動。時計（`_TimeDialPicker`）は行の下に右寄せで開く。スマホ幅では日付欄が狭くなる。
- 【2026-11-12h・sw v645】`_TimeDialPicker`：マウスを乗せると押す前に分を予告（state `hov`・薄い点線の針＋丸の中に分・`minAt` で角度→分）。ユーザー報告「クリックした所と判定時刻が微妙に違う」→計算は正しい（Playwright で 0/7/15/22/30/38/45/53 分を検証）・原因は文字盤が小さく1分≒6px。タッチでは出さない（pointerType mouse のみ）。
- 【2026-11-12i・sw v646】①直上VAPのオンオフをスイッチ形に（モック5案から案A・role="switch"・つまみ左右＋色）②確定待ちの理由の分足を1分・5分とも選べる（`fCeTf`＝"1"/"5"/"1,5"・必須は1つ以上のまま・一覧の表示は「（1・5分足）」）③予定損切りラインの表示を3か所削除（記録フォームOS欄の「予定損切りライン」・確定待ち行の「損切りライン（終値／直上VAP基準）」・app-04 EPナビの「損切りライン」）。計算（_fCutLine/_epnCutLine 等）は残している。
- 【2026-11-12j・sw v647】🕯 寄り足タブ（📡シグナル総合 → 寄り足ライン の中・「📊 分析」「📐 VAP値」の右・sigInner "yori"・寄り足ラインだけ）。ユーザー要望「確定待ちしたほうがいいか」「寄り足が陰線・陽線それぞれの分析」。仕様は選択肢で決定：寄り足＝9:00の1分足と5分足の両方を並べる・陰陽はCAの始値/終値から（ボタンで読んで端末保存 localStorage sn_yori_ca_v1・記録に書かない）・同時線は別に数える・成績は件数/勝率/損切り率/合計/1件平均（E成立のみ・勝ち＝想定損益>0・損切り＝_elIsStopFinal）・確定待ちは寄り足ラインの全記録を `_elAllCeRow` で比べ陰陽（1分/5分切替）で分ける。母数＝寄り足ラインの記録から合計損益と同じ除外。app-05 `_yoriStore`/`_yoriGet`/`_yoriKind`/`_yoriCaFetch`（確定値の無い記録の終値も同時に _allCeCa へ保存）、app-06 `_ElYoriSection`。
- 2026-11-12 v648：app-03 `EventsTab` に `_evIsPast(ev,d)`（日付・複数日は endDate が今日より前＝終了）。「今週の予定」と日別カードを opacity 0.45＋grayscale で薄く表示。
- 2026-11-16 v649 損切り撤去：app-05 `_elStopHold`→常にtrue／`_elDynResult`・`_elWinBucket`・`_elDynPlanned`・`_elDynHold`・`_elPlanIsStop`・`_elHoldIsStop`・`_elRideVals` 先頭で cutLine=Infinity／`_elStopBarIdx`→-1／フォームの損切り値欄・推奨損切り(`_refCutPick`)は null。app-01 migrateData に「損切り済→△」（元値 `_stopExpOrig`）。app-02/04 の cut アクセサ（`_esActualCut`・`_cutActual`・`_pbCutActualOf`・`_wkCutActualOf`）→Infinity・損切列/件数列を削除。app-06：`_snNodeTxt`/`_snIsStopLbl`/`_snStripStopTable`（React.createElement("table") を包んで「損切」列を落とす）・`_elv2Card`/各 `_card`/`_kpiCard`/`_elInsightBoxV2` が損切り項目を除外・🛑タブ削除・`_ElAnaCutCtl`/`_elCutPick`→null・`_EL_BASE_MAX_STOPRATE(_2)`→Infinity。
- 2026-11-16 v650 🔍確定待ちが効く場面：app-05 `_CESIT_LS`/`_ceSitStore`/`_ceSitSave`/`_ceSitGet`/`_ceSitBar`/`_ceSitCaFetch`（CA 1分足のOHLCを "sn_cesit_ca_v1" に保存・確定値と寄り足も補完）。app-06 `_CESIT_FEATS`/`_ceSitKind`/`_ceSitBk`/`_ceSitDist`/`_ceSitFeat`/`_ceSitAgg`/`_ElCeSitSection`（view==="ce" で _ElAllCeSection の下）。差額は _elAllCeRow を ceOn を外した記録で呼んで算出。
- 2026-11-16 v651：⏳タブを app-06 `_ElCeTabs`（`_CE_SUBTABS`）でサブタブ化。`_ElCeSitSection` は props.mode（good/bad/detail）＋内部 state kind（one/two）。`_CESIT_FEATS` から時間帯・曜日・α・RN・寄り足を撤去（チャートから読み取れる情報だけ）。
- 2026-11-16 v652：app-01 migrateData に「大RN底抜け（全角ＲＮも）→底つきライン」統合（_migSignalRename6 の直後・フラグなしで毎回）。_elSignalRenameData 後に custom.signalTags の並びを元に戻す。
- 2026-11-17 v653 🗑ごみ箱：app-05 `_TRASH_DAYS`/`_trashLive`/`_trashDaysLeft`/`_trashPush`/`_trashEntriesOfCharts`/`_trashRestore`/`_trashPurge`/`_trashEmpty`/`_SnTrashList`/`_SnTrashPanel`/`_SnTrashDayBox`（`_elDeleteSignal` の直前）。data.trash=[{id,kind:"sig",stock,date,at,sig}]（トップレベルのid付き配列＝_m3で端末間に伝わる）。呼び出し：app-05 `_elDeleteSignal`・app-04 purgeOne/handlePurgeStock・app-02 EntrySignalSection（+追加の下）・app-04 SettingsModal タブ "trash"・app-01 migrateData（期限切れ削除）。
- 2026-11-17 v654：app-02 EntrySignalSection の `_SnTrashDayBox` を表と「＋追加」ボタンの間へ移動。
- 2026-11-17 v655：app-01 migrateData 末尾に一回性 `_migFjkToMurata`（11/1〜実行日の dailyStock の「フジクラ」→「村田製作所」）。
- 2026-11-17 v656：app-04 `_DS_TRIO_SINCE`＝"2026-11-01"（旧11-11）。app-01 一回性 `_migFjkToMurata2`＝11/1〜10の dailyStock に 固定タブ＋日替わり（未指定は既定SUMCO）をフジクラ→村田製作所で書き込み・dailyStockSeed も付ける。
- 2026-11-17 v657：app-01 一回性 `_migFjkToMurata3`＝11/1〜実行日の村田製作所(選定内→算入)・フジクラ(選定外→不算入)の記録の includeInTotal を _dsNeedsSync 規約で揃える（_dailyStockList/_dsNeedsSync は app-04・未ロードなら次回）。
- 2026-11-17 v658：app-05 `_SnLineChart` に active 状態（クリックで有効・外の pointerdown で解除）。ホイール/ドラッグ/ピンチは active の間だけ。onClick は onPick 無しでも有効化する。
- 2026-11-19 v659：app-04 `_dsSyncAllTrio(d)`（_dsNeedsSync の直前）＝選定銘柄方式の日の全記録の includeInTotal を選定(_dailyStockHas)に揃える。呼び出し＝app-08 save（dailyStock/seed/charts が変わった保存）・app-01 migrateData 末尾（毎回）。
- 2026-11-19 v660：app-04 `_dsFreezeAfter(prev, date)`（_dsTodayStr の直前）＝選定銘柄方式の日の変更前に、後〜今日の未選択日を現在の引き継ぎ値で dailyStock/seed に書く。_dsTrioSet・_dailyStockSet・_dailyStockToggle から使用。
- 2026-11-19 v661：app-01 migrateData（_migBHide1109 の直後）で 大RN-OS（表記ゆれ含む）の sigSecLabels.bHide=true を毎回補う。
- 2026-11-19 v662：v661 の毎回 bHide 付与を撤去し、一回性 `_migDaiRnOsB1119`＝大RN-OS の bHide 削除＋sigDetails2[名].b に 大RN・中RN を追加。
- 2026-11-20 v663：⚖ Bの割合（📊集計の⏳タブのサブタブ `_CE_SUBTABS` に "bsplit"）。エントリー確度B＝①基準ライン(α値)＋②確定待ちor直上VAP の割合を過去記録で比較。app-05 `_elBSplitRow`（`_elAllCeAgg` の直後・p1＝確定待ちを外した損益・p2＝エントリー足に確定待ちを付けた損益＝記録の直上VAPも使う・入らずは0）・app-06 `_BSPLIT_KIND`/`_bSplitAgg(list,w)`/`_ElBSplitSection`（`_CE_SUBTABS` の直前・10%刻み11行：合計/平均/勝敗/勝率/負け平均/最大負け/月のぶれ/最悪月・★合計最大◆最大負け最浅・CA終値補完は _allCeCa を共用）。A/B/C の記録欄は未実装（割合を決めてから）。
- 2026-11-20 v664：エントリー確度（案1＝記録フォームの「確定待ちor直上VAP」チェックを A/B/C の3択に置き換え）。app-05 `_KAKUDO`/`_KAKUDO_COL`/`_kakudoOf`/`_bRatioClamp`/`_bRatioDef`(custom.bRatioDef・既定50)/`_bRatioOf`/`_bRatioLbl`/`_KakudoSeg`/`_BRatioCtl`/`_kakudoBadge`（`_elBSplitRow` の直前）。保存 signal.kakudo・signal.bRatio（Bのみ・①%）。A→ceOn=false・B/C→ceOn=true。新規は必須（スルーを除く）・既存記録は未設定のまま。`_elHoldFinalParts` を入口にして本体は `_elHoldFinalParts0`＝B は ①（ceOn外し）×w＋②（確定待ち・入らず0）×(1−w)（①が入らない記録は②のまま）。`_elBSplitRow` は `_elHoldFinalParts0` を使う。記録一覧の印 `_elCeBadge`→`_elCeBadge0`＋`_kakudoBadge`。app-06 ⚖ タブに初期割合の設定行と表の「これにする」（_ElCeTabs に save を渡す）。app-04 EPナビ：`_EpnKakudoBox`（計算フォーム・💾の上・直上VAP入力）/`_EpnKakudoCard`（早見カードのEPの下・A/B/C切替と割合）・item.kakudo/bRatio/ceTopPx。株数は扱わない。
- 2026-11-20 v665：記録フォームの並べ替え（ユーザー指示）。VAPの日は VAP値の欄（VAP値・補正・RN補正・→予定EP・VAP分析）を `_vapBoxEls()`、VAPメモを `_alphaMemoEl()`（どちらも EntryRecordForm 本体の return 直前の関数宣言・`_vapInOs`）にして OS欄の確度の下へ（B は ①基準ラインの中・①②は縦並び・②に直上VAPのオンオフと入力欄・C と既存の確定待ちオンは②と同じ形の箱）。VAP値の説明文と分足欄右の水準線値（_lvPriceBox "lv_mb"）を撤去。確度ボタンは A/B/C の文字だけ（_KakudoSeg の letters）。確定待ちの理由の分足を理由ごとに（state `fCeRTf`・保存 signal.ceReasonTf={理由:"1"/"5"/"1,5"}・ceTf は理由ごとの和＝`_fCeTfU()`・新規は全理由に必須・旧記録は ceTf を全理由に当てて読む）。記録カードの理由に（5分）等を付ける。
- 2026-11-20 v666：記録フォーム・EPナビの B の欄に「⚖ 割合のデータを見る」（app-05 `_BSplitLinkBtn`・`_snOpenBSplit`＝`_snBSplitReq` を立てて window イベント "sn-open-bsplit"）。app-08 App が受けて記録帳を開く・app-06 EntryLogViewBody は初期値/イベントで view "ce"・全体・記録フォームを閉じる・`_ElCeTabs` は「⚖ Bの割合」サブタブへ。記録フォームは閉じる（入力中は保存されない）。
- 2026-11-20 v667：画面表示の「水準線値」「水準線」を全部「EP基準ライン」に（app-01/04/05/06 の文字列だけ・保存データ/旧シグナル名「…水準線OS」は不変・シグナル詳細の「①EP基準ライン」もそのまま）。記録フォームの OS見出しから EP基準ライン欄と予定EPを外し、確度を選んでから確度の下に出す（既存記録を開いたときは出す＝`_kdOpen`）。VAPの欄を `_vapParts()`（vap/adj/rn/ep/ana）に分け、補正・RN補正・VAP分析は共通として上、VAP値と→予定EPは B では「EP①（基準ライン）」の中・A/C では単独の行。B の②は「EP②（確定待ちor直上VAP）」。EPナビも EP①/EP② 表記。
- 2026-11-20 v668：画面表示の「予定EP」を全部「最終EP」に（app-04/05/06/08 の文字列・\u エスケープ含む）。VAPメモを廃止（記録フォームの欄を出さない・記録カードの「αメモ」は8/20より前の記録だけ・保存済みの signal.alphaMemo は消さない）。8/20より前の記録の αメモ欄は残す。
- 2026-11-20 v669：VAP分析（app-05 `_VapAnaPanel`）の対象を全記録だけに（切替の4ピルを撤去・state scope は "all" 固定・EPナビも同じ）。記録フォームでは補正・RN補正の右に横並び（props.inline＝ボタンだけ行に入れ、開いた中身は flexBasis 100% で次の行いっぱい）。
- 2026-11-20 v670：記録フォームの確定待ちの約定表示を「最終EP②」（Bのとき・ほかは「最終EP」）＋「基準ライン±〇円」（約定値−最終EP①＝_fAlpha との差・損益ではない）に。「α約定比」を撤去（終値がα以下で入らない場合も）。Bの割合の表示を10基準「3:7」に（`_bRatioLbl`・`_BRatioCtl`・⚖表の行・EPナビのカード。保存は①の%のまま）。
- 2026-11-20 v671：🎯 確定待ち vs 直上VAP（⏳タブのサブタブ "cetop"）。対象＝記録に直上VAP（ceTopPx）がありα（最終EP）より上の記録・確度で絞れる（全て/B/C/未設定）。EP②の分だけの想定損益を3通り＝確定待ちだけ（ceTopPx外し）／直上VAPだけ（ceOn外しで α=直上VAP として計算＝OS1〜3で上抜けた足で約定・届かなければ0円）／併用（今の規約）。app-05 `_elCeTopRow`（`_elBSplitRow` の直前・`_elHoldFinalParts0` を使う）・app-06 `_CETOP_MODES`/`_CETOP_SKIP`/`_ceTopAgg`/`_ElCeTopSection`（KPI3枚・★合計最大・届いた件数・1件ずつの勝ち負け・記録ごとの4列・CA終値補完）。
- 2026-11-20 v672：シグナル詳細の①EP基準ライン（1・5分共通の①＝`_elBShared` のシグナル全部・起点が①の寄り足ラインは除く）の分足を線ごとに選ぶ形に（確定待ちの理由と同じ）。記録フォームの state `fBTfMap`（{シグナル:{線:"1"/"5"/"1,5"}}・旧 fBTf を置き換え）・`_bLineTfRows`（①の選択肢の下に線ごとの1分足/5分足）。保存は tf[分足].b へ線ごとに（合併 b/bs は従来どおり）・新規は選んだ線すべてに必須・minBar の自動も線ごとの分足から。①の左の共通「1分/5分」切替（指標線底抜けの bTfOne）は撤去。分析（app-06）の①の分け方は変えていない。
- 2026-11-20 v673：記録フォームのBの箱＝割合→点線→EP①→点線→EP②（直上VAP・→最終EP②・基準ライン+〇円）→点線→「Bにした理由」（Cは確定待ちの箱の中で「Cにした理由」・確度なしの旧記録は「確定待ちの理由」）＝IIFE内の `_reasonEl`。最終EP②は EP①の「→ 最終EP①」と同じ青文字の見た目。VAP値の入力欄を小さく。直上VAPは新規の初期値オン（fCeTopOn）。点線の div は alignSelf stretch・width 100%（幅0で見えなかった）。
- 2026-11-20 v674：「B・Cにした理由」（`_reasonEl`）をエントリー確度の直下へ（水色の箱・EP基準ラインの行より上）。Bの箱・Cの確定待ちの箱からは外した。
- 2026-11-20 v675：記録フォームのEP①は VAP値の下に「→ 最終EP①」（`_vapRow` を縦並び・A/Cも同じ）。EP②（`_ceRow`）は 1段目＝名前＋直上VAPオンオフ／2段目＝直上VAP入力＋OS時刻／3段目＝最終EP②・基準ライン+〇円（`_topFrag` を配列 `_topP` に）。
- 2026-11-20 v688〜v692：売/買の右にEP基準ライン欄（`_lvPriceBox("lv_tt")`）・ボタン高さ揃え／表のBのひっ算を11px・中央（`_elHold2AmtNode`）／損益表の合計行のcolSpanを1つ減らす（app-04 `__subtot__`/`__trtot__`・app-02 `__estot__`）／エントリー確度 D（v692）＝Aと同じ計算（確定待ちしない）で損益は株数の分だけ（app-05 `_snKFac`＝Dは×株数/100・ほかは×`_SN_K`、`_elKWrap` で適用）。株数 signal.dShares（100株刻み）・初期値 custom.dSharesDef（既定200・フォームの「この株数を初期値に」で保存）。部品 app-05 `_dSharesClamp`/`_dSharesDef`/`_dSharesOf`/`_DSharesCtl`/`_dSharesSetDefFn`。EPナビも同じ（app-04 nDShares・item.dShares・`_EpnKakudoBox`/`_EpnKakudoCard`）。
- 2026-11-20 v696：エントリー確度B の段（EP・H1・H2・3段目以降）を ①のEP足を起点に足ごとにそろえる（ユーザー指示）。app-05 `_elBMixWrap(fn, kind, stageOf)`（num の段は w×①段n＋(1−w)×②段(n−Δ)・②未エントリーは0）・`_elBStageRaw`/`_elBStageC`/`_elBSplitStage`（フォームの ①＋② の枚）・`_elBView`/`_elBReal`（表示用の仮の記録＝ceOn を外し _bOrig に元の記録・`_elDetailFlowStack` と `_elHoldFinalParts` 入口で使う）。フォームは `_mkEpFS(useCe)`→`_epFormState`（Bは①）／`_epFormStateCe`（②の確定待ちの表示）・`_fBForm`。
- 2026-11-20 v697〜v699：確度をB・Cに切り替えたら直上VAPを初期オン（`_pickKakudo`）／Bのひっ算を3列 grid（`_elBSumNode` "hissan"・未エントリーは「ー円」）／⏳の「⏭ 次の足：基準ライン vs 直上VAP」（app-05 `_elNextTopRow`・app-06 `_ElNextTopSection`/`_NXTOP_MODES`/`_NXTOP_SKIP`・`_CE_SUBTABS` に "nexttop"）。
- 2026-11-20 v700：明細表（日の記録・週の明細・本日/今週・OS値分析の明細・記録一覧）のレイアウト変更（ユーザー指示）。VAP値列を撤去（合計の行・展開行の colSpan を1つ減らす・app-06 `_recTable` の extra.at は旧4番目より右なら −1＝`_exAt`）。分足の札は時間欄→シグナル名の下（app-05 `_elSigCell(s, align, true)`＋`_minBarTfBadge`＝1分/5分/両分）・シグナル名の下の「1・5分:大RN」は撤去。ライン欄は 基準ラインの種類（`_elBJoin` の「1・5分:」を外す・分足付きはそのまま）＋基準ライン（levelPrice）の縦並びだけ（`_elLineInner`）。取引欄は app-05 `_elTradeLbl`（〇／見＝見送り／ス＝スルー／審・見送り/スルーと要審議は縦で審が下）。想定損益欄の括弧の額は下に（`_elRefBelow`・合計の行も）。
- 2026-11-20 v701：明細表（v700と同じ6表）のE欄と取引欄を「エントリー」欄に統合（app-05 `_elEntryCell`＝上に `_elTradeLbl` の言葉 エントリー/見送り/スルー/要審議・下に `_epECell` の印。確度の札は `_EL_NO_KD` で `_elCeBadge` から外す）。シグナルの右に「E確度」欄（`_elKakudoCell`＝A〜Dの文字だけ・`_elKakudoTd`）。ライン欄の数値は最終EP①（EP基準ライン＋採用VAP/α）・確度Bで直上VAPがあれば①②の2段（`_elLineInner`・②＝基準ライン＋`_epCeTopRel`）。列の数は変わらず（colSpan そのまま）・app-06 `_recTable` の `_exAt` は旧取引より右（at>6）だけ −1。
- 2026-11-20 v702：エントリー欄はEの印（○など）を上・言葉を下に（`_elEntryCell`）。明細表のライン欄の見出しを「Eライン」に（6表）。シグナル欄の分足の札は欄の中央ぞろえ（`_minBarTfBadge` の alignSelf stretch）。
- 2026-11-20 v703：明細表（6表）の時間欄から「スルー」の札を外す（エントリー欄に出るため）。不算入・データのみ・VAP未設定の札は残す。app-06 `_recTable` の day モードは残す。
- 2026-11-20 v704：明細表の合計の行（app-02 日・週、app-04 本日/今週）：想定損益欄の「想定損益」の小見出しを撤去。OS・損益詳細の合計セルは中央ぞろえ・EP：/H１：/H２：の見出しを幅26pxにそろえてバッジを縦ぞろえ（週の明細は元から grid）。
- 2026-11-20 v705：日の画面で再読み込みするとニュースのタブへ飛ぶ不具合を修正。app-08 の selTab 初期値を scalping_view_v1.tab（app-04 DayView が開いているタブを保存）優先に。
- 2026-11-20 v706：再読み込みの直前の画面に戻す（ユーザー要望）。app-01 末尾 `_snUseSess(key, init)`（useState の代わり・sessionStorage "sn_sess_v1" に書き続け、navigation が reload のときだけ1回戻す・unmount で消す・90秒で捨てる）/`_snSessSet`/`_snSessTake`。対象：app-08 の画面（設定 app.settings・記録帳 app.entrylog・銘柄履歴/ニュース一覧/メモ一覧）とスクロール位置（"__scrollY"・読み込み後に最大8秒かけて戻す・触ったらやめる・scrollRestoration=manual）、app-06 記録帳のタブ類 elv.*（view/stockFil/expKey/gran/ovExp/mwGran/mwSel/sumMode/listStk/alphaSub/sigSub/rnSub/ukiSub/selSig/ceSub）、app-04 設定のタブ set.tab・本日/今週の開いた行 dv.*、app-02 日の記録・週の明細の開いた行 cs.*。入力途中のフォームは戻さない。
- 2026-11-20 v707：表のEライン欄の種類を分足ごとに改行（app-05 `_elLineInner` の _kinds）。v708：表のエントリー欄から確定待ち・直上VAPの札と(+16)を撤去・確度Bは ①：〇／②：未達 の2行（app-05 `_elEntryCell`・印は `_epEJudge`＝`_epECell` から切り出し）。v709：指値同値は「×（同値）」でなく「同値」だけ。
- 2026-11-22 v710：エントリー確度を A〜E に。新D＝Cの分割（①確定待ちor直上VAP＋②さらに上の直上VAP＝signal.ce2TopPx・株価・指値・①が入った足から①を持っている間だけ待つ＝OS5まで）。旧D（株数）→E（app-01 一回性 `_migKakudoDE1122` が記録と EPナビの保存EPの kakudo を書き換え・dShares/custom.dSharesDef はそのまま）。ボタンは文字だけ。
  - 計算：app-05 `_elSplitDef(s, α)`（B・D の分け方を一本化＝{kd, w, sA/aA(①), sC/aC(②)}・WeakMap キャッシュ・分けた片方は `_splitPart` で再び混ぜない）を `_elHoldFinalParts`/`_elBMixWrap`/`_elBStageC`/`_elBSplitStage`/`_elBSplit` が使う。②の EP 解決は `_epResolve` の `_epFrom`（その足から・次足期待度○△の間・OS5まで）。②の値は `_epCe2Rel`（直上VAPと同じくVAP補正）。`_kdSplit(k)`＝B/D。割合の初期値は `_bRatioDef(data, kd)`（D＝custom.dRatioDef）。E の株数倍率は `_snKFac`。
  - 表示：記録フォームの D の箱（割合・EP①＝Cと同じ欄・EP②＝さらに上の直上VAP 入力 `fCe2Px`/`_fCe2Rel`/`_ce2Step`・→最終EP②とOSnで約定/届かず・🛑推奨損切り値＝Bと同じ式で①＝直上VAP）。`_fSplitForm` で EP/H1/H2 のひっ算。表は `_elEntryCell`（①②）・`_elLineInner`（D は①＝直上VAP・②＝さらに上）・`_elBSumNode` の説明。⚖ は「⚖ 分割の割合」＝app-06 `_ElBSplitSection` に B／D 切替（D は app-05 `_elDSplitRow`＝確度Dで②がある記録だけ）。🎯/⏭ の確度の絞りに D(①)。EPナビ app-04 `_EpnKakudoBox`/`_EpnKakudoCard`（D＝割合＋EP①直上VAP＋EP②・E＝株数）。記録フォームの仮の記録 `_fVSig` に vapVal/vapAdj を追加（直上VAPの補正が保存後と一致）。
- 2026-11-22 v711：仮シグナルだけの記録の行を半透明（opacity 0.55）に（app-05 `_elNotInclRowStyle`・明細表すべて）。
- 2026-11-22 v712：⏸ 終値で入る vs 待つ（最初の足で直上VAPに届かず終値＞EP → 終値で入る／入らずに次の足1本だけ直上VAPまで待つ・②の分だけ）。app-05 `_elCloseWaitRow`（⏭ `_elNextTopRow` と同じ返り値・待つ側は `_epFrom` で次の足がOS4/5でも可）・記録フォームの直上VAPトグルの右に `_CloseWaitLine`（結論の一行＋詳しく見る＝重ね窓・入力中はCAを読まない）・母数 `_snAllAmtRecs`（⚖ の重ね窓と共通）。app-06 `_ElCloseWaitSection`・⏳ のサブタブ 🎯/⏭ を "topvap"＝`_ElTopVapTabs`（中で 🎯/⏭/⏸ 切替・`_TOPVAP_SUBS`）にまとめた。
- 2026-11-22 v713：シグナルの分足（signal.sigTf・チップを押すと 1分足/5分足/両方 の小窓＝①の線・理由と同じ形・新規は必須・仮シグナルも）。記録の minBar（表の 1分/5分/両分 の札）は sigTf の和（無ければ従来の詳細からの自動）。app-05 EntryRecordForm `fSigTf`/`fSigTfPop`/`_sigTfPopEl`/`_sigTfChipLbl`・保存 sigTf/minBar・改名 `_elSignalRenameData`（sigTf キー）とフォームの `_rekey(setFSigTf)`。
- 2026-11-22 v714：①EP基準ラインの線の分足をシグナルの分足に揃える（シグナルが1分/5分なら線は押すだけでその分足・小窓なし／「両方」・未選択のときだけ線ごとに小窓）。app-05 `_sigTfOne`/`_bTfMapOf`（フォーム内で fBTfMap を読む所は全部これ経由）。1分/5分→両方に変えたら線は前の分足を初期値に残す。
- 2026-11-22 v715：確度Dの②を「EP①の約定値より〇円上」に（ユーザー指示・EP①は確定待ちで値が決まらないため）。signal.ce2Off（EPナビ item.ce2Off）・初期値 custom.ce2OffDef（既定10円・`_ce2OffDef`/`_ce2OffOf`/`_ce2OffClamp`）。app-05 `_elSplitDef` の D：a2＝①の px＋ce2Off・開始足＝①が終値約定なら次の足／それ以外は同じ足・`_epHold0`＝①のEP足（そこから先は次足期待度○△の間だけ）。Eライン `_elLineInner`：D は①②とも約定値・②未約定は「①+〇」。フォームは `fCe2Off`（▲▼・↺・この円数を初期値に）。推奨損切り値の②＝①＋〇円。旧形式 ce2TopPx は一回性 app-01 `_migKakudoD2Off1122` で ce2Off（②の株価−①の直上VAP）へ。
- 2026-11-22 v716：シグナルの分足（sigTf）を選んでいない記録は、表のシグナル欄の札を灰色の「分足不明」に（詳細から自動で決めた 1分/5分/両分 は出さない）。app-05 `_sigTfSet`/`_minBarTfBadge`。
- 2026-11-22 v717：記録フォーム（EntryRecordForm）を開いている間は後ろの画面をスクロールさせない（冒頭の useEffect で body/html の overflow を hidden・window.__snFormLock で重なりを数える・閉じたら元に戻す）＋背景と本体の overscrollBehavior "contain"。
- 2026-11-24 v728：集計タブ（月のデータ早見の下）の「確定待ち」「確定待ちの理由」「スルー理由」「要審議の理由」の帯を撤去（ユーザー指定・全期間を数えていて月の早見と紛らわしい）。app-06 の `_ceNote`/`_rsnNoteOf` ごと削除（state `thruOpen` は未使用で残置）。記録・他タブの分析は不変。
- 2026-11-25 v729：EPナビの選定銘柄の列の並べ替え（ドラッグ・▽での列どうしの入れ替え）を「その日以降」の日にも反映（ユーザー報告「別の日にすると並びが戻る」・並びは dailyStock[日付] の順で日ごとに保存されていたため）。app-04 `_dsTrioReorderFrom`（その日は `_dsTrioSet`・後の日は銘柄はそのままで順番だけ揃える・前の日は触らない）を `_epnStockReorder`／`_trioPick`（入れ替えのとき）から呼ぶ。日別ページの銘柄タブは番号順のまま（ユーザー決定＝EPナビだけ）。
- 2026-11-25 v730：①EPナビの計算フォームの確度（`_EpnKakudoBox`）を EP基準ラインの上へ（記録フォームと同じ「確度が先」の順・ユーザー決定。旧＝青いEP欄の下・保存ボタンの直前）②確度Dの説明文を今の決まり（②＝直上VAP②）に直した：app-05 `_KAKUDO` のD・app-06 ⚖ 分割の割合のDの説明。
- 2026-11-25 v731：EPナビの計算フォームを記録フォームに合わせた（ユーザー指示）。app-04 `_EpnCalcForm`：①直上VAPの初期値＝EP基準ライン＋採用VAP（1円以上のとき）＋10円・触るまで追従（state `nCeTopPxRaw`＝null が未編集・`_nCeTopAuto`）②直上VAP①②に VAP補正（`_nTopFin`→app-05 `_ceTopVapAdj`・①の例外とは別判定）を当てた「→ 最終EP①/②（EP基準ライン+〇）」表示（保存は株価のまま）③確度B・Dの「🛑 推奨損切り値」（記録フォームと同じ式）④RN補正（`_nRnK`・EPがRNで設定に補正があるとき）を青いEP欄に「→ 最終EP」で表示・確度の箱のEP①もRN補正込み（保存するEPは補正前）。早見カード `_EpnKakudoCard` の直上VAPも「株価→補正後」表示（prop vap）。VAP補正の例外の文言に中RN。
- 2026-11-25 v732：選定外の記録に橙の「選定外」バッジ（ユーザー要望・「不算入」が出る所すべて）。選定銘柄方式の日（11/1〜）で合計に入らない記録のうち、銘柄がその日の選定に無いもの（スルー・仮シグナルは従来どおり）。app-05 `_elSelOutRec(data, r)`/`_elSelOutSig(s)`（記録→銘柄・日付は `_SN_SEL_DATA`＝app-08 がレンダー時に書く data の charts から WeakMap とidで引く）・`_elNotInclBadge` が判定。app-06 記録帳の集計外の内訳ラベル（`_extraLbl`）も「選定外」。行の色・薄さは今のまま。
- 2026-11-25 v733：スルー・仮シグナルの記録でも選定外なら橙の「選定外」を元の印と並べて出す（ユーザー指示・ユーザー決定＝両方）。app-05 `_elSelOutBadge(s)`/`_elSelOutDiv(s)` を新設・`_elNotInclBadge`（スルー＋選定外は両方・元の中身は `_elNotInclBadge0`）・`_elOutOfTotalBadge`（仮＋選定外）・カード。スルーで時間欄の印を出していなかった所（app-02 日の記録・週の明細、app-04 本日/今週、app-06 `_recTable` の full）にも選定外だけ出す。`_elSelOutRec`/`_elSelOutSig` からスルー・仮・不算入の条件を外した（＝選定銘柄方式の日で銘柄が選定に無いか、だけ）。
- 2026-11-25 v734：選定銘柄は最大3つ＋「スポット銘柄」（ユーザー指示）。①app-04 `_DS_TRIO_MAX` 4→3。銘柄タブで3つ選んだ状態で〇すると「どれと入れ替えるか」の小窓（DayView state `pickRepl`）。②スポット銘柄＝data.spotStock[日付]（配列・空配列＝明示的に無し・指定の無い日は直前の指定日を引き継ぐ・選定に入っている銘柄は数えない）。app-04 `_spotRaw`/`_spotList`/`_spotHas`/`_spotFreezeAfter`/`_spotSetIn`/`_spotSet`/`_spotToggle`。合計には入る＝`_dsInTotal`（選定＋スポット）を `_dsSyncAllTrio`・app-05 `_elAmtRecOk` 系・`_isDataOnly`・`_elSelOutRec`・記録フォームで使う。選定に入れたらスポットから外す（`_dsTrioSet`）・◇でスポットにしたら選定から外す。③銘柄タブ（app-03 StockTabs `spotPicked`/`onToggleSpot`）＝〇の右に◇（塗り＝スポット）・並びは選定→スポット→その他。④EPナビの右端に「◇ スポット銘柄」列（`_spotColTop`/`_spotColForm`・＋の選択で追加・銘柄名を押すと下の計算フォームがその銘柄・×で外す）。⑤銘柄の早見表に「選定」列（〇選定・ス スポット・×どちらでもない・今日まで・平日・11/1以降）。⑥一回性 app-01 `_migSpot1125`：11/1以降で選定が4つ以上の日は4つ目以降をスポットへ（合計は不変）。日別ページの「算入:」にスポットも併記。
- 2026-11-25 v735：銘柄タブの列の右端に「⚙ 並べる銘柄」（ユーザー指示・選んだ日以降に効く）。data.tabHidden[日付]＝その日以降の非表示の銘柄名（その日以前で最も近い指定・無ければ設定の custom.pickHidden）。指定するとその日より後の指定は消す。app-04 `_tabHiddenOf`/`_tabHiddenSetFrom`（DayView の `_pickHidT`・EPナビの `_pickHid`）・app-03 StockTabs `tabVisAll`/`tabHidden`/`onSetTabHidden`（チェック一覧の小窓・state `tabVisDraft`）。選定・スポットは非表示でも出る。銘柄名の変更にも追従。
- 2026-11-25 v736：銘柄タブの✎（名前変更）と×（削除）をタブから消し、「⚙ 並べる銘柄」の小窓の各行の右へ（ユーザー指示・横幅節約）。app-03 StockTabs `_icoRn`/`_icoDel`（⚙がある所＝選定銘柄方式の日の日別ページだけタブに出さない）・`_doRenameStock`（名前変更はすぐ反映）・×は既存の削除確認（`setStockDelTarget`）。選定/スポットのボタンのデザイン変更は保留（ユーザー「いったんいい」・モック4案は出した）。
- 2026-11-25 v737：確度Dで直上VAP①オフのとき、EP②＝「EP①の約定値＋〇円」（signal.ce2Off・初期値＝設定 custom.ce2OffDef 既定10円）・オンなら今どおり直上VAP②（ユーザー指示）。記録フォーム app-05 `_fCe2Top`＝D かつ（fCeTopOn または `_fCe2Keep`）：既存の記録で直上VAP①オフ＋直上VAP②保存済みは、直上VAP①を触るまで直上VAP②のまま（ユーザー選択「そのまま」）。見出しは「EP②（EP①の約定値＋〇円）」。計算は既存の `_elSplitDef` の ce2Off 経路（①が入った足から・終値なら次の足から・①を持っている間だけ）。EPナビ app-04 `nCeTopOn`/`nCe2Off`/`_nD2Off`・`_EpnKakudoBox` の ceTopOn/ce2Off（Dだけ「直上VAP① オン/オフ」ボタン・オフで ceTopPx は保存しない）。
- 2026-11-25 v738：表示の「EP基準ライン」をアプリ全体で「基準ライン」に（app-01/04/05/06 の文字列・コメントを一括置換・\u エスケープも・保存データは変更なし）。記録フォームの確度C・Dでは「→ 最終EP（基準ライン＋α）」と「OS1＝時刻」を出さない（app-05 `_vapRow`・`_lvRow` の VAPなし版・`_topP[2]`）。「最終EP①」の名前はそのまま（ユーザー選択）。
- 2026-11-25 v739：シグナル「確定浮き足残り」＝OS1（5分足の確定足の最後の1分足・例 9:49）の確定を待って必ず終値で入る（ユーザー指示）。app-05 `_SN_CLOSE_SIG`/`_snCloseSig`（シグナルに含まれていれば）/`_snCloseEp`（計算に効くのは signal.closeEp===true だけ）/`_SN_CLOSE_KD`＝C・D。計算：`_epResolve` 冒頭で epIdx=0・px=OS1の終値（α判定・直上VAPなし）、`_elSplitDef` のDの②は「①の約定値＋〇円」だけ（ce2TopPx 無視）、VAP補正の一括反映 `_vapAdjTargets` から除外。フォーム：`fCsOn`（既存で closeEp なしは「OS1の終値に合わせる」を押すまで従来）・`_fCloseSig`・`_fCsNoAdj`（VAP補正/RN補正0）・`_csClose`/`_csGap`/`_csApply`（基準ライン＝CAの1分足のOS1終値・VAP値0、新規は自動）・直上VAP①は強制オフ・確度は `_KakudoSeg` の only で C/D・`_mkEpFS` も同じ規約・見出し「OS1の確定待ち（終値で入る）」。①基準ラインの欄は一回性 app-01 `_migBHideKfu1125`（bHide）。EPナビは未対応。
- 2026-11-25 v740：確度F＝Eの分割（Bの株数版・ユーザー指示）。入り方はBと同じ（①基準ライン＋②確定待ちor直上VAP・②は次の足1本だけ）・損益は×株数/1000（株数＝signal.dShares・初期値はEと共通 custom.dSharesDef）・割合の初期値はF専用 custom.fRatioDef。app-05 `_kdBLike`（B・F）/`_kdShares`（E・F）/`_kdSplit` に F・`_KAKUDO`/`_KAKUDO_COL`（ピンク）・`_elSplitDef`/`_elBView`/`_epResolve`/`_snKFac`・フォームはBの箱（背景ピンク）＋確度の右に株数。推奨損切り値はBと同じ15円。app-06 `_ElBSplitSection` の切替に F（Fの記録だけ）・直上VAPの比較3つの絞り込みに確度F。EPナビ app-04 `_EpnKakudoBox`/`_EpnKakudoCard`（fRDef）。確定浮き足残りでは選べない（C・Dだけ）。
- 2026-11-25 v741：記録フォームの確定待ちで最初の足に入らなかったとき、「OS1で直上VAPに届かず…」の説明文を撤去し、その後（撤退前）に入れていれば「→ 最終EP②（B・F）／最終EP①（D）／最終EP（C）〇円 基準ライン+〇円」、入れていなければ「→ ②は未エントリー（0円）」（ユーザー指示）。app-05 の確定待ちの `_ciNode`（skipIdx の枝・`_elSplitDef`＋`_epResolve` の結果）。
- 2026-11-25 v742：表のE確度欄で E・F は文字の下に株数（例「200株」）（ユーザー指示）。app-05 `_elKakudoCell`。
- 2026-11-25 v743：起点の足を選んだ／変えたら起点を自動で選ぶ（ユーザー指示）。指標線（EMA・VWAP・POC＝その足の値）は 安値≦線＋5円 かつ 線≦実体の下端、RN（大RN・中RN）は 安値≦RN＋10円 かつ RN≦実体の下端。当てはまるもの全部・無ければ「無し」（株価＝実体の安値）。候補は custom.sigKitenList の名前だけ。開いた直後は変えない・手で変えるのは自由。app-05 EntryRecordForm `_kitenAutoNames`/`_kitenTRef` の useEffect（fKitenAt の足の時刻の変化を見る）。
- 2026-11-25 v744：③通過ラインの並びで、起点が複数のときは線ごとに値の高い順に縦に並べ矢印でつなぐ・一番下（安い線）だけ●と「起点」札・時刻（ユーザー指示）。app-05 `_snlPassInfo` の kList（RN＝起点の足の安値に一番近いRN・指標線＝起点の足の値）・`_snlFlowNode` の o.kList。
- 2026-11-25 v745：起点が複数のときの「起点」札・●・時刻は一番上（高い線）に（ユーザー指示・表示だけ・通過ラインの計算は従来どおり）。app-05 `_snlFlowNode`。
- 2026-11-25 v746：起点が複数のときの「起点」札は 200EMA→50EMA→VWAP の順で強い線を優先・どれも無ければ一番上（ユーザー指示・並びは値の高い順のまま・表示だけ）。app-05 `_snlFlowNode` の `_kPri`。
- 2026-11-25 v747：記録フォームのOS欄で5分足の確定足（「5分確定」バッジの欄）の背景をほんのり薄緑 #F0FDF4 に（EPの欄は青枠のまま・ユーザー指示）。app-05 `_legCol` の `_c5`。
- 2026-11-25 v748：📈 EP①の次の足（📊集計の⏳タブのサブタブ `_CE_SUBTABS` に "nexthi"・ユーザー要望「分割エントリーでEP①から次の足で最高値を何円上げることが多いか」）。対象＝確度B・D・Fの記録（確度で絞り込み）。①＝`_elSplitDef` の sA/aA（無ければ記録そのまま）で `_epResolve`、EP①が入った足の次の足1本（legs[epIdx+1].h）−①の約定値（px）。0円以下＝上げず・次の足の高値なしは除外。表示＝件数・最頻（1円きざみ）・中央値/平均・上げず／〇円以上上げた割合（1〜30円・Dの初期値 custom.ce2OffDef の行を紫）／分布（1円きざみ・31円以上はまとめ）／記録ごと（たたみ）。app-06 `_elNextHiRow`/`_NEXTHI_TH`/`_ElNextHiSection`（`_CE_SUBTABS` の直前）。
- 2026-11-25 v749：銘柄タブの〇（選定）と◇（スポット）を▾ボタン1つに（ユーザー指示「押し間違えやすい」）。▾を押すとすぐ下に小窓＝●選定にする／◆スポットにする／○外す（今の状態に✓）。状態はタブの色（選定＝青・スポット＝橙・開いているタブは枠の色）。処理は従来の onTogglePick／onToggleSpot をそのまま呼ぶ（選定が3つなら入れ替えの小窓・選定⇔スポットは互いに外れる）。app-03 StockTabs の `stMenu`/`setStMenu`（小窓は position:fixed・画面端で左に寄せる）。
- 2026-11-25 v750：早見表の選定列で選定外の日は×を出さず空欄（〇＝選定・ス＝スポットだけ・ユーザー指示）。app-04 早見表の選定列（`_dailyStockHas`/`_spotHas` の直後で return null）。土日祝日の行は薄い灰色（tr の背景 #F1F1EF・開いている日は青のまま）。
- 2026-11-25 v751：銘柄タブの▾を銘柄名の左→右へ（ユーザー指示）。app-03 StockTabs。
- 2026-11-25 v752：早見表の地合い（終値・前日比・激弱〜激強）が空の平日を、早見表を開いたら CA から自動で読んで保存（ユーザー指示「タブに出していなかった期間でもチャートがある日は表示」）。その日の銘柄ページと同じ app-05 `_macroLocalDetectFromCa` を1日ずつ順に・charts[銘柄_日付] に prevDayPct/dayClose（macroLocal は空のときだけ）。読み込み中は「…」・読めなかった日は起動中は読み直さない。日経平均・土日祝日・今日より後は対象外。app-04 StockQuickRefTable の useEffect（`qrtBusy`・モジュール変数 `_qrtCaTried`）。
- 2026-11-25 v753：確度Dで直上VAP①オンでも EP②を「EP①の約定値＋〇円」（ce2Off）にできる（ユーザー指示）。記録フォームのEP②の見出しに2択「直上VAP②｜EP①の約定値＋〇円」（直上VAP①オフ・確定浮き足残りは従来どおり＋〇円だけ・2択なし）。新規の初期は＋〇円・既存は保存どおり（ce2TopPx があれば直上VAP②）。計算は従来の `_elSplitDef`（ce2TopPx が無ければ①の約定値＋ce2Off）のまま。app-05 `fCe2UseOff`/`_fCe2CanTop`/`_fCe2Top`。EPナビも同じ2択「EP②の方式」＝app-04 `nCe2UseOff`/`_nD2Off`・`_EpnKakudoBox` の `_d2Mode`（p.ce2UseOff/onCe2UseOff）。
- 2026-11-25 v754：確度DのEP②の2択の初期を直上VAP②に戻した（ユーザー指示「やっぱり初期は直上VAP」）。既存は保存どおり（ce2Off だけ保存＝＋〇円）。app-05 `fCe2UseOff` の初期値・app-04 `nCe2UseOff`（初期 false・リセット false・読み込みは ce2Off 保存で true）・`_EpnKakudoBox` の `_d2Mode`（ce2UseOff===true）。
- 2026-11-26 v755：銘柄タブの日ごとの非表示（v735 の「⚙ 並べる銘柄」）をやめた（ユーザー指示）。⚙は「⚙ 銘柄の管理」＝各行の✎名前変更・×削除だけ（チェック・適用ボタンなし）。非表示は設定の「選定の候補に出す銘柄」（custom.pickHidden）だけ効く＝app-04 `_tabHiddenOf` が data.tabHidden を無視（データは消さない）。`_tabHiddenSetFrom`/onSetTabHidden は残っているが呼ばれない。app-03 StockTabs の ⚙ 小窓。
- 2026-11-26 v756：設定で非表示（custom.pickHidden）の銘柄も銘柄タブの右端に薄く出す（点線・薄い灰色・番号順）。日を移ったとき見ていた銘柄が消えて別の銘柄に切り替わる件（ユーザー指示）。app-04 DayView `_trioTabDim`（`_trioTabs` の末尾）→ StockTabs の `dimStocks`（app-03 のタブの色分け）。EPナビの▽は従来どおり非表示。
- 2026-11-26 v757：銘柄の「削除」（custom.stocks から外す・チャート/記録は残る）を「非表示」という名前に（ユーザー指示「特定の銘柄を完全に非表示に」・動きは従来どおり）。⚙ 銘柄の管理の×→「🚫 非表示」・確認窓「非表示にしますか？（記録は残り、右端の🚫 非表示から戻せる）」・右端の「🗑 N」→「🚫 非表示 N」（中は従来の 復活／完全削除）。app-02 DeleteDlg に okLabel/icon を追加（ボタンは折り返さない）・app-03 StockTabs の stockDelTarget の確認窓。
- 2026-11-26 v758：⚙ 銘柄の管理の「🚫 非表示」は確認なしで即非表示・小窓は開いたまま（続けて非表示にできる・ユーザー指示）。app-03 StockTabs の⚙小窓のボタンが onDel を直接呼ぶ。
- 2026-11-26 v759：銘柄の非表示は「開いていた日から後」だけ（ユーザー指示）。非表示にすると custom.stockHideFrom[銘柄]＝開いていた日（すでに早い日があればそのまま）。それより前の日を開くと普通のタブで出る（DayView の allStocks に足すだけ・custom.stocks には戻さない）。日付の無い既存の非表示は全部の日で非表示のまま。復活・完全削除で消え、改名で付け替え。app-04 DayView `_baseStocks`/`_hideFromM`/`_pastExtra`（allStocks＝_baseStocks＋_pastExtra）・addStock／handleRestoreStock／hiddenStocks は _baseStocks・handleDelStock／handleRestoreStock／handlePurgeStock／handleRenameStock が stockHideFrom を更新。
- 2026-11-26 v760：指値同値のバグ修正（ユーザー指摘）。記録フォームの `_mkEpFS` だけが高値＝α（同値）を届いた扱い（>=）にしていて、EP位置と確定待ちの足（ceIdx）を同値の足で保存していた（計算 `_epHit` は同値＝届かない・実エントリー「あり」だけ届く）。フォームを `_epHit` と同じ規約に（fEntered のときだけ同値で届く）。計算側 `_epResolve` は、保存済みの ceIdx の足が同値で届いていなければ、実際に最初に届いた足を確定待ちの足として扱う（`_ceShift`/`_ceSeen`）＝過去の同じ形の記録の②（確定待ちor直上VAP）が正しくなる（想定損益も変わる）。
- 2026-11-26 v761：①実エントリー「あり」で同値の足があるとき「同値で約定：した｜しなかった」（signal.eqFill＝false で同値も入らない扱い・初期は「した」・E の判定の横に出す）＝app-05 `_epHit`（eqFill）・フォーム `fEqFill`/`_mkEpFS` の `_eqHit`・`_fVSig` に entered/eqFill。②分割（B・D・F）は補正欄を EP①・EP② の箱へ（ユーザー指示）：EP① の箱＝従来の VAP補正・RN補正（上の行は VAP分析だけ）、EP② の箱＝EP② の株価（B・F＝直上VAP・D＝直上VAP②）の VAP補正（signal.ep2VapAdj・無ければ従来の自動）と RN補正（signal.ep2RnAdj・新規は設定のRN補正を株価の区分で自動・既存は0）。計算 app-05 `_ep2VapAdjOf`/`_ep2RnOf`/`_epTopRelEp2`（`_epCeTopRel` の B・F／`_epCe2Rel`）・フォーム `fEp2Adj`/`fEp2Rn`/`_fEp2Of`/`_ep2AdjEl`/`_adj1Row`。EPナビは未対応。
- 2026-11-26 v762：カレンダーの日のマスの損益を 1万円未満も k 表記に（3,000円＝+3k・0.1k 単位・0円は「0」）。カレンダーだけ（ユーザー指定）＝app-05 カレンダーの損益帯 `_k`。
- 2026-11-26 v763：記録帳（全銘柄）に「🌱 仮シグナル」タブを新設し、📊集計にあった 🌱 仮シグナル別 成功度・🌱 仮シグナルの損益（月別）を移した（view "prov"・中身は `_provMonSection`）。🏷 銘柄別の損益割合と 🌱 仮シグナルの損益は月を縦に並べず「＜ ＞」で1か月ずつ（欄ごとに別々の月・state `stkYM`/`provYM`・部品 `_ymPager`/`_ymPick`・記録のある月だけを移る・初期は最新の月）。🎯 グレード別の件数の①日単位に Z 列（記録の無い営業日・土日祝日と今日より後は除く・合計と%には入れない＝`_zM`）。銘柄タブの月間・週間の一番上の 🌱 仮シグナルの損益はそのまま。
- 2026-11-26 v764：グレード別の件数の Z 列の見出しを「記録なしの営業日」の文字から Z の丸バッジ（`_GRADE_STYLE.Z`）＋下に「取引なし」（ほかの列と同じ形・v765・ユーザー指定）。
- 2026-11-26 v766：グレード別の件数の②週単位の表を撤去（ユーザー指定）・トレード単位を②に（週の集計 wkM は残っているが表示しない）。
- 2026-11-26 v767：時間被り（ユーザー指示）。①銘柄の優先順（SBG→フジクラ）での自動算入を廃止＝未選択のグループは早い時刻の記録（損益の出た記録を先）を仮に算入（app-05 `_elCollisionExcludedSet` の `_elCollAutoPickKey`・旧の優先順は `_EL_COLL_USE_PRI` が true のときだけ）。②今優先順で決まっていたグループは一回性 app-01 `_migCollPri1126` が選ばれている記録を data.collPick に書き込んで固定（過去の合計は変わらない）。③記録フォームの時刻の下に「⏱ 時間被りあり」の欄（同じ日の全銘柄で、今の中身で枠が重なる記録＋この記録を並べ、どれを合計に入れるか選ぶ・必須ではない・保存で反映）＝app-05 `_elCollPreview`/`_elCollApplyPick`/`_ElCollFormBox`・フォーム `fCollSel`/`_fCollPv`。スルー・仮シグナル・選定外の記録では出ない。共通部品 `_elCollEntry`/`_elCollChains`/`_elCollSort`、set に byDay を追加。
- 2026-11-26 v768：📅 月別シグナル分析のマスを4段→2段（上＝件数＋想定損益・下＝勝率・分け率・負率＝分母はエントリーできた記録）。損なし率は撤去（ユーザー指示）＝app-06 `_ElSigMonthBoard` の `_cell`。下の記録一覧（`_elSigRecList`・🌱仮シグナル別 成功度と共用）は従来のまま。
- 2026-11-26 v769：📅 月別シグナル分析の月の列は直近3か月だけ・「＜ ＞」で1か月ずつずらす（合計の列・シグナル名を押した全月の一覧は全期間のまま）＝app-06 `_ElSigMonthBoard` の `mOff`/`ymsAll`/`_SHOW`。
- 2026-11-26 v770：時間被りで優先されなかった記録の時間欄の札を「被り除外」→「被り選外」（合計に算入しない）。銘柄別の表（app-02 日の記録など scope＝銘柄）でも、全銘柄で見て選ばれなかった記録はこの札を出す＝app-05 `_elCollMarkNode` の先頭で scope を null に切り替え。
- 2026-11-26 v771：①早見表の想定損益・実現損益の時間被りの除外を「全銘柄で見たグループがあればそれ・無ければ銘柄の中」に（app-05 `_elCollExclMixed`）・想定損益の下に「被り選外N件」「選定外の被りN件」の札（`_elCollDayMiniNode`）。②選定外（合計に入らない）記録が、合計に入る記録の保有中に出ていたら時間欄に点線の「被り（選定外）」（`_elCollOutHit`・`_elCollMarkNode` のグループ無しの枝）。合計・優先の選択には影響しない。スルー・仮シグナルは見ない。
- 2026-11-26 v772：時間被りで合計に入らない記録（被り選外）の行を薄く（opacity 0.55）。要審議・指値同値などほかの色の行でも薄くし、銘柄別の表でも全銘柄で見て判定＝app-05 `_elRowStyleWithColl`（本体は `_elRowStyleWithColl0` に改名して包む）。
- 2026-11-29 v773：🛡 大損失回避（ユーザー要望）。もう一方の入り方の想定損益（1000株換算）が −線（custom.bigLossYen・既定20000円・🛡タブで変更）以下なのに、実際（今の想定損益・スルー/×見送り/未達は0円）は線より上の記録。もう一方＝ふつうの記録は確度A（ceOn・分割・直上VAP・株数を外す）、スルーは記録の確度どおり（E→A・F→B・1000株）。どちらもEPより手前の×は○に読み替え。全記録が対象。app-05 `_elBigLossTh`/`_elBigAvoidVals`（保存記録ごとに WeakMap で覚える）/`_elBigAvoid`/`_elBigAvoidTip`/`_elBigAvoidBadge`/`_elBigAvoidDayMap`/`_elBigAvoidMark`。出す場所：時間欄の札（`_elCollMarkNode` が `_elCollMarkNode0`＋札をまとめる）・記録フォーム（時間被りの欄の上）・早見表（`_elCollDayMiniNode` に件数）・カレンダー（日付の横に🛡N）・記録帳の全銘柄に「🛡 大損失回避」タブ（app-06 `_ElBigAvoidBoard`・view "bigav"・母数は期間選択の全記録・合計に入る記録とそれ以外を分けて件数と回避額＝実際−もう一方、月ごと、記録の一覧）。
- 2026-11-29 v774：🛡 大損失回避の表示名を「🛡 危機一髪」に（札・タブ・フォーム・早見表・カレンダー・文言すべて・ユーザー選択）。関数名（_elBigAvoid* など）と view "bigav"・custom.bigLossYen はそのまま。
- 2026-11-29 v775：🛡 危機一髪を手で選ぶ方式に（ユーザー指定）。signal.kiki＝["kd","miss"]（複数可）。kd＝確度を間違えれば大損失（確度Aなら・`_elKikiAltOf(s,a,"A",false)`）、miss＝スルー／見逃し（見送り）したが実エントリーしていたら大損失（スルーか実エントリーなしの記録で、記録の確度どおり E→A・F→B・1000株・×無視＝`_elKikiAltOf(s,a,kdM,true)`）。計算は候補の案内だけ（`_elBigAvoidVals`→{kdAlt,missAlt,act}・`_elBigAvoid`→{kd,miss}）。札は kd＝E確度欄の下（`_elKakudoCell` が `_elKakudoCell0`＋`_elKikiBadge`）、miss＝エントリー欄の下（`_elEntryCell(…, date)` が `_elEntryCell0`＋札）。時間欄の札は撤去。記録フォームは時刻の下に種類のチップ（候補の金額つき・候補か選択済みのときだけ出る・`fKiki`）。早見表・カレンダー・🛡タブは選んだ記録で数える（タブには候補（未選択）の一覧もたたんで出す）。②12/1以降の実エントリー「なし」（スルー以外）は表のエントリー欄で「見逃し」（`_EL_MISS_SINCE`/`_elMissWord`・中身は見送りと同じで合計に入る・11月までは見送りのまま・×見送りの呼び名はそのまま）。`_elEntryCell` の呼び出し6か所に日付を渡す。
- 2026-11-29 v776：見逃し（ユーザー決定）。記録フォームの実エントリー4択の「見送り」は日付が12/1以降なら「見逃し」（`_fMw`）・説明文と「〇〇の理由」見出し・必須の文言も同じ（理由は見逃しでも必須のまま）。スルーの説明文を「エントリーできると分かったうえで入らなかった記録」に（扱い＝合計・分析に入れないは今のまま・スルーの理由もそのまま）。
- 2026-11-29 v777：記録フォームの🛡 危機一髪のチップを入力欄ごとに（ユーザー指示）。「確度を間違えれば大損失」＝エントリー確度の選択欄の右（株数の右）・「スルー／見逃し（見送り）したが実エントリーしていたら大損失」＝実エントリーの4択の真下（実エントリー「あり」以外のとき）。どちらも常に出す（金額と赤字の「候補」つき）＝app-05 `_fKikiChip`。時刻の下の箱は撤去。見送り（見逃し）を選んだときの青い説明の文も撤去。
- 2026-11-29 v778：危機一髪のロゴ＝ひびの入った緑の盾（案A・SVG）＝app-05 `_elKikiLogo(sz,title)`。表のE確度欄・エントリー欄、カレンダー、早見表、記録帳のタブ（`_lbl` を差し替え）・🛡タブの見出しはロゴだけ（文字なし・指を置くと説明）。記録フォームはロゴ＋「危機一髪」＋チェック欄だけ（長い文と金額は撤去・金額は指を置くと出る・候補はうすい赤の背景）＝`_fKikiChip`。
- 2026-11-29 v779：「見逃し」の表示は11/1からに（`_EL_MISS_SINCE`＝2026-11-01・表のエントリー欄と記録フォームの4択）。見逃しの分析は12/1以降の記録だけ（`_EL_MISS_ANA_SINCE`＝2026-12-01）：📅 月間・週間の「見逃し」件数・＋未達・理由なし・④見逃しコスト（app-06 `_mwCore`・見出しも見逃しに）、🛡 危機一髪タブのスルー以外の「見逃し」種類の件数・候補（`_ElBigAvoidBoard` の `_missNg`）。これから作る見逃しの分析も12/1以降に絞る（決まり）。
- 2026-11-29 v780：実エントリーを5択に（全記録・ユーザー決定）：あり／見送り（入りたかったが自信がなくやめた・仮想で合計に入る）／見逃し（気づかなかった・signal.missed＝true・仮想で合計に入る）／スルー（可能性を認識したうえで失敗しそうと判断してやめた・合計に入らない）／要審議。日付での見逃し表示（`_EL_MISS_SINCE`）は廃止＝既存の実エントリーなしは全部「見送り」・見逃しは手で選ぶ。新規は5択のどれかを押すのが必須（`fEntPicked`）。app-05 `fMissed`/`_elMissWord`。月間・週間は見送りと見逃しを別の列（`_mwCore` の mis/misMiss/misNoMemo/misCost…・どちらも12/1以降）・④は「見送り・見逃しコスト」で2段・表2の開いた行の colSpan 16。
- 2026-11-29 v781：実エントリー5択の並びを あり／見逃し／見送り／スルー／要審議 に（見逃しを見送りの左へ・ユーザー指示）。
- 2026-11-29 v782：要審議を4択とは別のチェック欄に（ユーザー決定）。実エントリーは あり／見逃し／見送り／スルー の4択＋その真下に「要審議 ☐」（4つどれとでも併用可・あり＋要審議も可・その右に危機一髪のチェック）。`_fSkipOn`＝実エントリーなし＆スルーでない（要審議に関係なく）・fRevSkip は使わない（保存の reviewSkip＝要審議＆_fSkipOn）。既存の要審議だけの記録は一回性 app-01 `_migReviewSkip1129` が reviewSkip を立てて「見送り＋要審議」に（合計の扱いは不変）。表のエントリー欄は言葉＋その下に「要審議」（あり＋要審議も）＝app-05 `_elTradeLbl`。月間・週間の要審議は別に数える（内訳と重なる）・見送り/見逃しコストに要審議も入る。
- 2026-11-30 v783：確定待ちで入るとき（確定足の終値＞基準ライン・確定浮き足残り）の約定値を「次の足の始値」に・EP足も次の足（ユーザー決定・過去の記録も全部・直上VAPに届いた／確定足で入らず次の足でα値は今のまま）。始値は記録の signal.legOpen＝{t:OS1の時刻, o:[OS1〜OS5の始値（株価）]}＝CAの1分足から（フォームは caLine から `_legOpenFromCa` で保存・過去の記録は app-08 の useEffect が同期の後に app-05 `_legOpenFill` で日ごとに読んで埋める・20日ごとにまとめて保存・CAが無い日は起動中は読み直さない）。始値が無い記録・時刻が変わった記録は従来どおり確定足の終値。計算 app-05 `_epResolve`（`_epNxOpenAt`/`_epLegOpen`・結果に nx/ceBar・×宣言の判定は確定を待った足より前だけ）／`_epCeView`（確定を待った足は入らない扱い・`_epTo` で EP足が OS4 でも解決）。確度Dの②は①が始値で入った足から待つ（`!r1.nx`）。フォーム `_mkEpFS`（nx・EP足がOS4/OS5のときは hold 欄の値）・必須の次足期待度は確定を待った足だけ不要・表示「E：○（EP=OS2・次の足の始値）」「OS2の始値で約定」・札の説明 `_elCeBadgeCore`。
- 2026-12-02 v784：実エントリーに5つ目の「選定外」（選定外の銘柄＝11/1以降でその日の選定＋スポットに入っていない銘柄の記録だけ・ユーザー決定）。保存せず毎回判定＝app-05 `_elSelOutSkip`（実エントリーなし＆スルーでない＆selOutNoでない＆`_elSelOutSig`）。選定を入れ替えると自動で切り替わる・既存の見送り／見逃しもまとめて選定外。フォームは初めから選定外が選ばれる（橙・新規の必須もこれで満たす）・見送り／見逃しを押すと signal.selOutNo=true（その選択を優先）・あり／スルーにも切り替えられる・選定外では見送りの理由欄を出さない・要審議と危機一髪のチェックは出す（`_fSelOutCand`/`fSelOutNo`/`_fSelOutOn`）。表のエントリー欄の言葉は橙の「選定外」（`_elTradeLbl`・`_elMissWord`）・橙の札はそのまま。見送り・見逃しの件数・コスト・理由・判断の精度から抜く（`_snIsSkipRec`・app-06 `_mwCore`）。列は足していない。
- 2026-12-02 v785：v784を作り直し（ユーザー決定）。「選定外」は5つ目の選択肢をやめ、フォームの「実エントリー」見出しの右の橙の札に（外せない・`_fSelOutCand`＝`_elSelOutRec`）。実エントリーは あり（本当に入った＝今までどおり件数・実現損益に入る）／見送り（理由は必須＝`_skipMemoReq` に `_fSelOutCand` を加えた）／スルーから選ぶ・見逃しは opacity 0.35 で押せない（`_dis`）・新規は選択必須（今までどおり）。selOutNo は廃止。`_elSelOutSkip`＝実エントリーなし＆選定外（スルーも含む）→ 選定銘柄の集計に入れない（`_snIsSkipRec`・app-06 `_mwCore` の内訳はスルー・見送り・見逃しとも数えない）。表の言葉は選んだ言葉（`_elMissWord`/`_elTradeLbl` は元どおり）・橙の札は今のまま。既存の選定外の見逃しは一回性 app-01 `_migSelOutMiss1202` で見送りに（元値 `_missedOrig`）。
- 2026-12-02 v786：選定外の銘柄の実エントリーを3択に（ユーザー決定）＝あり／選定外のためEできず（mode "n"＝見送りと同じ状態・entered:false）／スルー。見逃し・見送りのボタンは出さない。「選定外のためEできず」は理由不要＝`_skipMemoReq` から `_fSelOutCand` を外し、理由欄も出さない。表の言葉は `_elMissWord` が「Eできず」（`_elSelOutSkip`）。既存の選定外の見送りは書き換えなしでこの扱い。
- 2026-12-02 v787：原因調べ（記録の確度を変えて保存した後に全画面が Maximum call stack size exceeded）。app-08 `_SNErrorBoundary` のエラー画面に err.stack（先頭40行）と componentStack を表示・`Error.stackTraceLimit = 60`。
- 2026-12-02 v788：Maximum call stack の原因＝app-05 `_epPnlCell` の×見送り枝が `_epPnlCell(_epAsTraded(s))` を呼び、`_epAsTraded` が記録のα（`_epOwnAlpha`）で決めたEP位置までしか×を消さないため、判定のαが違う記録（αを変えた・確度の分割の②など）では×が残って無限に呼び直していた。`_epAsTraded(s, alpha)` に α を渡すとそのαのEP位置（次の足の始値なら確定を待った足）まで消し、旧フィールドの読み替えで残る×は○扱い。`_epPnlCell` は消しきれなければ「—」で止める。呼び出し元（app-05 6880/6953/7748/7940 付近・app-06 1105/6519 付近）も α を渡す。
- 2026-12-05 v789：⏳ に「💹 EP②は＋何円か」サブタブ（app-06 `_elOffSimRow`/`_ElOffSimSection`・`_OFFSIM_XS`＝1〜20円）。確度B・D・Fの記録で①はそのまま（`_elSplitDef` の sA/aA・Dは②未設定でも ce2Off=10 を仮に入れて①を得る）、②だけ「①の約定値＋X円」（Dの②と同じ：①の足から・終値なら次の足から・`_epFrom`/`_epHold0`）にして記録の割合で混ぜた想定損益。表＝今の方式／各X（届いた件数・率・合計★・1件あたり・②の分★・今の方式との差）・記録ごと（たたみ・+5/10/15/20・いちばん良いX）。
- 2026-12-07 v790：直上VAP（指値）の同値は未約定に（ユーザー指摘「分割のEP②で指値同値が合計に入っている」）。app-05 `_epTopHit`（高値＞直上VAPで約定・同値は実エントリー「あり」＋同値で約定した＋記録の採用αのときだけ＝`_epHit` と同じ規約）を `_epResolve` の直上VAP判定・`_elNextTopRow`/`_elCloseWaitRow` の topk0・記録フォーム `_mkEpFS`（`_eqHit`）で使う。B・F の②（直上VAP）と C・D の①（直上VAP①）が対象＝過去の合計も変わる。確度Dの②は `_elSplitDef` の sC に `_eqOwn2`（記録の採用αで分けたとき）を付け、`_epHit` で「あり」の同値の例外を効かせる。
- 2026-12-07 v791：⏳ に「🚪 5分確定足で撤退か」サブタブ（app-06 `_elExit5Row`/`_ElExit5Section`・`_EXIT5_XP`）。対象＝EP足（分割は①＝`_elSplitDef` の sA のEP足・次の足の始値で入ったらその足）が5分確定足（`_epIs5mConf`）の記録・合計損益と同じ母数（props.recs）。撤退＝EP足の終値（`_elDynPlanned`＝EP損益・分割は混ぜた値）・ホールド＝今の想定損益（`_elHoldFinalParts`）。カード（合計・1件あたり・差・ホールド/撤退/同じの件数）・EP足の次足期待度ごと・EP足の位置（OSn）ごとの表・記録ごと（たたみ）。EP足の終値が無く額が出ない記録は除外件数に。
- 2026-12-07 v792：確度Fの合計株数をAと同じ1000株に（ユーザー指示「Aが10なら、FでEP①が2割なら②は8割」）。株数欄（signal.dShares）＝EP①の株数・②＝1000−①・割合は株数から（app-05 `_bRatioOf` が F は `_fRatioOfSh(dShares)`＝株数÷10%・保存の bRatio より優先＝過去のFも変わる）。損益の株数換算は E だけ（`_snKFac`・フォームの `_fKf`）。フォームは `_fBR`（F の割合）・Fの箱の割合欄は「①N株：②M株（合計1000株）」の表示に・確度の右の株数欄は「EP①の株数」（最大1000・初期値は `_fShDef`＝custom.fRatioDef×10・「初期値に」は `_fShSetDefFn` が fRatioDef へ）。`_DSharesCtl` に lbl/max/kd。EPナビ app-04 `_EpnKakudoBox`/`_EpnKakudoCard` も同じ（割合欄なし・株数で割合も更新）。表のE確度欄・印は「①200株」。
- 2026-12-07 v793：銘柄別（scope あり）の時間被りの合計除外も、全銘柄で見た被りの組があればその結果に（ユーザー指摘「被り選外も合計に入るの？」＝日の記録の表で、ほかの銘柄の記録が優先された記録が銘柄の合計に入っていた）。app-05 新規 `_elCollExclAt(data, stock, date, s, scope)`（全銘柄の groupOf にあれば全銘柄の excluded・無ければ scope の excluded＝早見表の `_elCollExclMixed` と同じ）を `_elCollExcluded`/`_elCollExcludedSig` が使う＝日の記録・週の明細・記録帳の銘柄別の集計など scope=銘柄の全経路。札・件数（marked/pending/na/groupOf）はそのまま。
- 2026-12-08 v794：記録フォームで実エントリー「見逃し」のときは理由欄（選択肢・詳細）を出さず必須からも外す（ユーザー指示「見逃しの理由は見逃し以外にない」）＝app-05 `_skipMemoReq` に `!fMissed`・理由欄の表示条件・記録カードの「見送り理由 未記入」も見逃しは出さない・app-06 `_mwCore` の見逃しの「理由なし」件数を撤去。保存済みの skipReasons/skipMemo は消さない。要審議の理由：選択肢をチェック欄の真下へ移し、理由詳細（reviewMemo）の入力欄を撤去（保存済みの文章は残す・カードの表示もそのまま）・説明の帯は選択肢の下。
- 2026-12-08 v795：シグナル詳細の①基準ラインをシグナルごとにオンオフ（ユーザー指示「シグナルによって基準ラインは不要・トグルで」）＝記録フォームの「└ ○○ の詳細」見出しの右に「基準ライン あり/なし」のトグル（custom.sigSecLabels[シグナル].bHide を切り替え・全記録共通・過去記録の値は残す・bName/detHide のシグナルには出さない）。9EMA-OS は一回性 app-01 `_migBHide9ema1208` で「なし」に。
- 2026-12-08 v796：⏸ を「分割の②：確定待ちか直上VAPで待つか」に作り替え（ユーザー指示）＝確度B・Fだけ・EP①の足の終値が基準ラインより上／以下の両方（絞り込みボタンあり）・確定待ち側は今の決まり（上＝次の足の始値（legOpen 無しは終値）・以下＝次の足でα値）・待つ側は次の足1本だけ直上VAP（`_epTopHit`＝同値は未約定）・金額は②の分×記録の割合（(100−`_bRatioOf`)/100）。app-05 `_elCloseWaitRow`（返り値に up/w2/lineHow）/`_elCwLineSub`/`_CloseWaitLine`・app-06 `_ElCloseWaitSection`/`_CWAIT_MODES`/`_TOPVAP_SUBS`。
- 2026-12-08 v797：確度の刷新（ユーザー指示）。表示名だけ A→A+・E→A−・B→B+・D→B−（保存値はそのまま・app-05 `_KAKUDO` の2番目＝表示名・`_kdLbl`）。C・Fは廃止＝「旧C」「旧F」表示・新規には選べない（`_KakudoSeg` は今その確度の記録だけ出す・`_kdOld`）。新しい確度C＝3分割（保存値 "G"・`_KAKUDO_COL.G`）：①基準ライン200株（Aと同じ・確定待ちなし）＋②直上VAP①（signal.g2Px）300株＋③直上VAP②（signal.g3Px）500株・②③は指値だけで①の足と次の足だけ（`_epResolve` の `_epToX`）・①を持っている間だけ・同値は未約定・①の約定値以下は入らない。計算は `_elTriDef`/`_elTriMix`/`_elTriStageVals`/`_elTriSp`（`_elHoldFinalParts`・`_elBMixWrap`・`_elBSplit`・`_elBSplitStage` の G の枝・B/Dの式は不変）・`_elBSumNode` が ③ の行を出す。記録フォームの G の箱（`fG2Px`/`fG3Px`・新規は②③必須）。🎚 確度確認（`_KakudoGuideBtn`/`_KakudoGuideTable`）＝記録フォームの確度の右・app-02 日の「🎯 エントリー記録」見出しの下：確度の表＋旧C・旧Fの記録の付け直し（`_kdReassign`・元の確度は signal._kdOrig）。EPナビは C（3分割）未対応（app-04 `_EPN_KD_ONLY`）。app-06 の確度の絞り込みの文字も新しい名前に。
- 2026-12-08 v798：確度B−（保存値D）で直上VAP①オフでも EP②を「直上VAP②｜EP①の約定値＋〇円」の2択に（ユーザー指示）。①をオフにしたときの初期は従来どおり＋〇円・既存の①オフの記録も保存どおり。app-05 `_fCe2CanTop`（D なら常に）・`fCe2UseOff` の初期値・`_ce2TopOnRef` の useEffect／EPナビ app-04 `_d2Mode`/`_nD2Off`/onCeTopOn。計算（`_elSplitDef` の top2）は元から①の状態によらない。
- 2026-12-08 v799：確度C（3分割）の②③：初期値を自動に（②＝最終EP①＋10円・③＝②＋10円・触るまで追従＝app-05 `fG2Raw`/`fG3Raw`/`_gEp1`）・入力を直上VAP②と同じ形（枠・▲▼・＝基準ライン+〇・`_gStep`）・同値は実エントリー「あり」で同値約定した記録だけ約定（`_elTriDef` の脚に `_eqOwn2`）。補正は今の自動（直上VAPと同じVAP補正・RN補正なし・ユーザー選択）。
- 2026-12-08 v800：確度Cの②③の初期値の起点を最終EP①→基準ラインに（②＝基準ライン＋10円・③＝②＋10円）。最終EP①から足すとVAP補正が二重にかかり実質の差が縮んでいたため。app-05 `_gLv0`（`_gEp1` は撤去）。
- 2026-12-09 v801：EPナビで確度C（3分割・保存値 G）を選べるように（計算フォームに②直上VAP①・③直上VAP②の欄＝初期値は基準ライン+10・+20・▲▼・最終値はVAP補正後・保存 item.g2Px/g3Px）。早見カードは分割（B+/B−/C/旧F）を EP①②③ 1行ずつ「値段・入り方・〇割・〇株」（合計1000株）。B+のEP②・B−のEP①②は直上VAPの最終値（無ければ「確定待ち」）。app-04 `_EpnKakudoCard`（`_leg`）/`_EpnKakudoBox`（k==="G"）/`_EpnCalcForm`（nG2Px/nG3Px）・`_EPN_KD_ONLY`。
- 2026-12-09 v802：記録フォームの確度C（3分割）の箱を ①②③ 1行ずつのグリッドに（項目名・株数・入力欄・最終EP）。②③の入力欄は①の基準ラインの欄と同じ大きさ・最終EPは各行の右・「＝基準ライン+〇」「基準ライン+〇円（VAP補正後）」の表記は撤去・①が入らないときは「未達」。app-05 EntryRecordForm の fKakudo==="G" の枝（`_pxIn`/`_finEl`/`_legCells`）。①の最終EPの文言は「最終EP①」。
- 2026-12-09 v803：記録帳の全銘柄に「🟰 指値同値」タブ（🔢 RN補正の右）。EPを脚ごと（EP①＝基準ラインの指値／直上VAP＝B+のEP②・B−の①②・CのEP②③）に分け、「同値でも約定とみなすと、より早く（または初めて）約定する」脚を同値として、最終EPのRN区分（特大・大・中・小RN・RN以外）／基準ラインのRN区分／VAP補正／RN補正／シグナル／確度ごとに「同値／脚の数（割合）」。全体の1.5倍以上（2件以上）は黄色。同値の脚の一覧つき。母数は⏳と同じ。判定 app-05 `_elEqLegs`/`_elEqLegJudge`/`_eqRnTier`・画面 app-06 `_ElEqSection`（view "eq"）。
- 2026-12-09 v804：⏳→🚪 に切替「EP足が5分確定足｜OS1が5分確定足」。OS1＝OS1（記録の時刻）が5分確定足でE成立の記録すべて・撤退＝OS1の終値で手じまい（OS1で入っていなければ0円）vs ホールド＝今の想定損益・次足期待度はOS1の。app-06 `_elExit5Row(s, alpha, cut, mode)`／`_ElExit5Section`（`elv.exit5Mode`）。
- 2026-12-09 v805：🟰 指値同値は切替をRN区分（最終EP／基準ライン）の2つだけに・表の「RN以外」の行と一覧のRN以外の脚を外した（「すべて」とカードは全体のまま＝比べる基準）。app-06 `_EQ_AXES`/`_ElEqSection`。
- 2026-12-09 v806：🟰 指値同値は最終EPが中RN（…50円）の脚だけ・切替と表（「すべて」の行も）を撤去＝カード2枚（EP①／直上VAPの「同値／脚の数」）と同値の脚の一覧だけ。app-06 `_ElEqSection`（`_EQ_AXES` は未使用で残置）。
- 2026-12-10 v807：EPナビの早見カードの並びを シグナル名（14px）→基準ライン（旧「EP」）→確度（選んだものだけ＋割合の文字・押すと切替が開く）→EP①→EP②（16px・補足は「〇割・〇株」だけ）に。割合・株数の調整欄はカードから撤去（編集から）。app-04 `_EpnKakudoCard`（kdOpen）・EpNaviPanel のカード。
- 2026-12-10 v808：早見カードの続き＝分足の札12px・編集/済/×のボタンを一回り大きく・確度を基準ラインの右へ（基準ラインの行は `_EpnKakudoCard` の lead で渡す）・起点の行を撤去・EP①②の補足は株数だけ（分割は「〇株/全体(1000株)」）。app-04 `_EpnKakudoCard`（`_shTxt`）・EpNaviPanel のカード。
- 2026-12-10 v809：カレンダーの日のマスで、全体メモ・アイディア（trades[日付].summaryHtml）がある日は＋の左に📝。押すとポップアップでメモを表示・その場で編集（MemoEditableField）。app-05 Calendar の `memoPop`/`_dayMemoHtml`/`memoPopModal`。
- 2026-12-10 v810：🛑 推奨損切りライン（全確度・損切り上限 15,000円→20,000円）。全部の脚が入った前提で 平均建値（株数で加重）＋2万円÷合計株数・小数第1位で切り捨て・値段が決まらない脚（確定待ちの②など）は除いて計算。表示「🛑 推奨損切りライン：〇円」。共通部品 app-05 `_snStopLineEl`（`_SN_STOP_ALLOW_YEN`=20000）。記録フォームは確度の箱のいちばん下（A+/A−は基準ライン・VAPの下）、EPナビは計算フォームの確度の箱（`_EpnKakudoBox`）と早見カード（`_EpnKakudoCard`）のEPの下。旧「推奨損切り値（基準ライン+〇円）」は置き換え。
- 2026-12-10 v811：推奨損切りラインは1円単位（1円未満は切り捨て）。app-05 `_snStopLineEl`。
- 2026-12-10 v812：A−（保存値 E）の株数を400株に。既存の記録と EPナビの保存EP は一回性 app-01 `_migKakudoE400_1210` で dShares=400（元値 `_dSharesOrig`）・設定 custom.dSharesDef も400・未設定時の初期値 app-05 `_dSharesDef` も400。F（旧F）は触らない。
- 2026-12-10 v813：表のEライン欄に分割の確度（B+/B−/旧F＝①②・C＝①②③）のEPを全部出し、届かなかったEPは薄く（app-05 `_elLineInner`・不透明度0.35）。⏳→⚖ 分割の割合に「C（3分割）」を追加＝確度Cの記録だけで①②③を1割刻み（36通り）で混ぜた想定損益を比較（app-05 `_elGSplitRow`・app-06 `_ElGSplitSection`・上位10＋今の2:3:5＋最大負けが浅い組・36通りすべての切替・記録ごとは③まで/②まで/①だけで絞り込み）。⚖ の見出し・切替を B+/B−/旧F の新しい名前に。
- 2026-12-10 v814：分割のEPは上から高い順（買いは③②①・後のEPが①より安い＝売りのときは並べ替えず①が上）。表のEライン欄（app-05 `_elLineInner` の items）・EPナビの早見カード（app-04 `_EpnKakudoCard` の `_legV`）・EPナビ計算フォームのCの欄（`_EpnKakudoBox`）・記録フォームのCの箱（app-05 G の枝の並び）。記録フォームのB+/B−の箱（EP①の箱→EP②の箱）は従来どおり。
- 2026-12-10 v815：記録帳（全銘柄）に「🎚 確度採点」タブ（危機一髪の右）。同じ記録を A+・A−・B+・B−・C で入っていたらの想定損益（1000株換算・各確度の株数のまま＝A−は株数の初期値）を出し、いちばん良い確度＝正解（同額は全部正解・全部同額は「差なし」）。選んだ確度は記録そのまま・ほかは `_kdReassign` と同じ付け直し（app-05 `_kdAltSig`：割合・株数・②の＋〇円は設定の初期値／Cの②③が無ければ ②＝直上VAP（無ければ基準ライン+10円）・③＝②+10円）。×宣言・見送りは記録のまま（×見送りは0円）。計算 app-05 `_elKdScoreVals`（`_KD_SC_KEYS`・WeakMap）・画面 app-06 `_ElKdScoreSection`（カード4枚：対象・正解率・実際の合計→毎回正解なら・1つの確度に決めていたら／表：選んだ確度ごとの採点・全部この確度で入っていたら／記録ごと：不正解・正解・差なしで絞り込み・5確度の額＝正解は黄色・選んだ確度は枠・取りこぼし）。母数＝合計損益と同じ線引き＋スルー除く・旧C/旧F/確度なしは除く。
- 2026-12-11 v816：EPナビの計算フォーム：③（起点・基準ラインのチップ・`_bSecE`）を出さない（保存の b は残す）・VAP値の右の説明文を撤去し、そこに「VAP分析」ボタン（重ね窓で開く＝app-05 `_VapAnaPanel` の props.modal/label）。VAP値の下にあった VAP分析の欄は撤去。
- 2026-12-11 v817：EPナビの計算フォームで基準ラインをエントリー確度（`_EpnKakudoBox`）の上へ（2026-11-25 の「確度が上」を戻した）。
- 2026-12-11 v818：EPナビの計算フォーム（入力中）のCの欄は上から①→②→③に戻した（`_EpnKakudoBox` の G）。早見カード・表のEライン欄・記録フォームのCの箱は高い順のまま。
- 2026-12-11 v819：⚖ 分割の割合→C（3分割）のカードの下に「📶 ②③の到達」（①が約定した記録で ①だけ／②まで／③まで の帯・②③それぞれの到達率・届いた足（①の足／次の足）・届かずの「あと何円」（①の足と次の足の高値の高い方から・①をEP足で手じまいなら①の足だけ）の平均・中央値と幅ごとの件数）。app-05 `_elGSplitRow` が at/short/st（hit/miss/cond/le1/nopx）を返す・app-06 `_ElGSplitSection` の reach。
- 2026-12-14 v820：日の画面（取引）の「📊 本日の損益データ」は合計の行を最初から開く（銘柄が1つならその銘柄の行）・中は時間順（並び順の既定は従来から時間順）。閉じたらその日の間だけ閉じたまま（pnlTableExpandSet に false と __d＝日付）・別の日や開き直しでまた開く。app-04 `_pbDefOpenKey`/`_pbOpen`（_pbRow の isExp・開閉）。
- 2026-12-14 v821：仮シグナルの記録も時間被りの枠を占める（通常の記録と一緒に判定・ユーザー決定）。仮の記録が選ばれる（未選択なら早い時刻）と同じ時間の通常の記録が合計から外れる＝過去の合計も変わりうる。仮の記録自身の額は今までどおり合計に入らない。スルー・データ算入オフ・選定外・VAP未設定の仮は占めない。app-05 `_elCollProvOk`（`_elCollEntry` の算入判定）。
- 2026-12-14 v822：🎚 確度採点の「📝 選んだ確度ごとの採点」の下に「🔀 確度Cを B+ にしていたら」。確度Cの記録を B+（設定の割合・待ち方は今のB+）で、EP①＝元の①／②／③の3通り（EP②＝EP①の1つ上の値段：①→②・②→③・③→③＋10円）。表＝実際のCと3通りの合計・1件平均・勝ち/負け・勝率・いちばん良かった件数（①②③で比べ差なし除く・★＝合計最大）＋記録ごと（黄色＝いちばん良い置き場所）。app-05 `_elCtoBVals`・app-06 `_ElKdScoreSection` の ctob。
- 2026-12-14 v823：🎚 確度採点の「📝 選んだ確度ごとの採点」の下に「🔄 選んだ確度を別の確度にしていたら」（行＝選んだ確度の記録・列＝5確度で入っていたらの合計と実際との差・枠＝実際・黄色＝行で最大）。A−→B+ などを1マスで見る。app-06 `_ElKdScoreSection` の cross（値は `_elKdScoreVals` の vals）。
- 2026-12-14 v824：VAP補正の中RN（50円単位）の例外をやめた（v686を取り消し・ユーザー指示）＝マイナス補正なしは大RN（100円単位）×VAP0円だけ。直上VAP（EP②・Cの②③）の「株価が50円単位ならマイナス補正なし」も100円単位だけに。過去の記録は一回性 app-01 `_migVapAdjNoMid1214`（中RN×VAP0円・実エントリー以外・補正未設定に設定の補正値を一括反映扱いで付ける・元値 `_vapNoMidOrig`）。app-05 `_vapLvBigRn`。
- 2026-12-14 v825：確定浮き足残り×確度C（3分割）は確定浮き足残りの決まり（OS1の終値で入る・VAP補正なし・確度の制限）を当てない（ユーザー「確度Cで確定待ちなくない？」）＝ふつうの指値で①②③ともVAP補正（大RN×VAP0円・…00円ちょうどの直上VAPは補正なし）。app-05 `_snCloseEp`（kakudo G を除く）・フォーム `_fCloseSig`（fKakudo !== "G"・fKakudo の useState をその前へ移動）・`_SN_CLOSE_KD` に G。既存の確定浮き足残り×Cの記録（vapAdj なし）は書き換えていない。
- 2026-12-16 v826：EPナビの早見カードのEPを上から①②③の順に戻した（v814 の高い順＝買いは③②①をやめた・B+/B−/C/D すべて）。app-04 `_EpnKakudoCard` の rows.reverse() を撤去。表のEライン欄（app-05 `_elLineInner` の items.reverse() を撤去）と記録フォームの確度Cの箱（EP①の行を②③の上へ）も①②③に（ユーザー「EPナビだけじゃなくていい」）。
- 2026-12-16 v827：「同値で約定していたら」の参考額（`_elFillEqLoose`）で、確定待ちの記録（B+/B−の②など）の確定待ちの足が空（同値を数えずに保存＝届いた足なし）や後ろの足だと、同値で届いた足で確定待ちをせず基準ラインで入っていた。app-05 `_epResolve` で、仮の計算のときだけ同値で届いた最初の足を確定待ちの足に（`_ceShift`）。例：12/16 10:18 村田 B+ 見逃し＝参考 21,000円→10,500円（②0円）。合計には入らない額なので合計損益は不変。
- 2026-12-16 v828：①確度Cの①に「①確定待ち」オンオフ（記録の ceOn・新規/既存はオフ＝従来どおり基準ラインの指値）と直上VAP（オンオフ＋株価＝ceTopPx・初期値は最終EP①＋10円）。オンのときはB+の②と同じ入り方（届いた足で直上VAPに届けばその値・届かなければ確定を待ち、終値が基準ラインより上なら次の足の始値〔無ければ終値〕・以下なら次の足1本だけ基準ラインで待つ）。②③は①が入った足から2本・①の約定値以下は入らない（従来どおり）。app-05 `_elTriDef` の sA（ceOn を残す）・`_epResolve` の次の足1本の決まりに G・記録フォームの G の箱の key "ce0" の行（`_topP`/`_ciNode` を流用）。EPナビは未対応。②EP②③の▲▼を押したままの連続増減が1円で止まっていた（古い値に足していた）のを直した：app-05 `_gStep`（前の値から足す）・EPナビの `_gsb` も押したままで連続増減に。
- 2026-12-16 v829：EPナビの確度Cにも「①確定待ち」オンオフと直上VAP（オンオフ＋株価・▲▼は押したままで連続）。保存は EPナビの項目の gCe（true）と ceTopPx（①の直上VAP）。早見カードは EP①の下に「└ 確定待ち・直上VAP 〇円」。app-04 `nGCeOn`/`_EpnKakudoBox` の G の枝/`_EpnKakudoCard` の G（key 1ce）。
- 2026-12-16 v830：選定外の銘柄の新規記録は実エントリー「選定外のためEできず」を初期で選択（そのまま保存できる）。手で選ぶ前に銘柄・日を選定銘柄に変えたら未選択に戻す（選定銘柄は今までどおり必須）。app-05 EntryRecordForm の `_selOutAutoRef` の useEffect（`_fSelOutCand` が変わったとき）。
- 2026-12-16 v831：①シグナルを複数選んだら、チャート・起点・通過ライン（全シグナルで同じ値）は最初のシグナルの詳細の上に共通の箱1つ（「└ チャート・起点・通過ライン（A・B 共通）」・分足は選んだシグナルの分足を全部＝未選択なら両方）。各シグナルの「└ ○○ の詳細」は①基準ライン・その他などシグナルごとの欄だけ（分足ごとの小見出し・チャートなし）。1つのときは今までどおり。app-05 シグナル詳細の IIFE（`_cmTags`/`_isCm`/`_own`/`_cmBoxOut`）。②選定外の銘柄の表の合計（本日の損益データの銘柄の展開・日の記録の表・週の明細）にも選定外の記録を入れる（スルー除く）。全銘柄・カレンダー・月間などは今までどおり入れない。app-05 `_elInclTotalStk`・app-04 `_amtOkPb`（amtScope=false）・app-02 `_recsForTot`/`_detailTotRowFor`/`_fqFootFor`/`_sumRow`。
- 2026-12-16 v832：選定外銘柄の表で、合計に入れた記録がすべて選定外なら合計の行（本日の損益データの銘柄の展開・日の記録の表と上の合計の帯・週の明細の合計とまとめの行）の字を薄く（不透明度0.45）。app-05 `_elSelOutAllRecs`/`_elSelOutFade`。
- 2026-12-17 v833：EPナビの早見カードで、B+（EP②）と B−（EP①）も直上VAPを入れたとき下に「└ 確定待ち・直上VAP 〇円」（Cと同じ形・直上VAPなしは今どおり「確定待ち」）。app-04 `_EpnKakudoCard` の `_ceSub`。→ v834：2行をやめ1行で「EP② 確定待ち(直上VAP：〇円)」（C の①確定待ちオンも同じ形・`_ceSub` は撤去・`_leg` の引数 ce）。→ v835：分割（B+/B−/C・旧F）の EP の行の「〇株/全体(1000株)」を撤去（上に割合があるため・`_shTxt` が空を返す）。A+/A−の「〇株」は残す。→ v836：確度の右の割合（3:7・2:3:5 など）を11.5px→16px（EPの値段と同じ）。→ v837：早見カードの「基準ライン 〇円」の色を青（応用αは赤）→黒（済は灰のまま）。→ v838：EP①②③の字を全確度で青の濃さに（①#3B82F6→②#1D4ED8→③#1E3A8A・app-04 `_EPN_LEG_COL`）。
- 2026-12-17 v839：確度Cの②③の待つ範囲を「①の足と次の足の2本」→「①が入った足から次足期待度を×にした足まで（その足も含む）」に（ユーザー指示・過去の記録も変わる）。app-05 `_elTriDef` で `_epToX` を渡さない（`_epHold0` の保有判定だけ）・`_elGSplitRow` の待つ足 `_wk`・app-06 📶 ②③の到達に「うち2本後以降」列・説明文を更新。
- 2026-12-21 v840：EPナビの早見カードの「基準ライン 〇円」を e.ep（最終EP①）→ e.level（基準ライン）に修正（level の無い古いカードは「EP 〇円」）。
- 2026-12-21 v841：EPナビの早見カードのシグナル名を「【名前】」に・字を14→16px（app-04 `_EpnKakudoCard` の e.tag の div）。
- 2026-12-21 v842：今日の総株数。EPナビ見出しの右に入力（app-04・`_DSharesCtl` に col を追加）＋「🧮 配分の分析」（app-05 `_SnAllocAnaBtn` の重ね窓→app-06 `_ElAllocSection`）。保存 custom.epnTotalSh{日付:株数}・読み app-05 `_snTotalShOf`（無い日は直前の日・初期1000）・書き `_snTotalShSet`。配分 `_snAlloc(total, 割合, mode)`（lr＝端数の大きい脚へ・同点は後ろの脚／last／first）・確度ごと `_snKdLegSh`（A−＝総株数×A−の株数/1000・100株未満切り捨て）。早見カード（各EPの右に〇株・F/A−の株数・推奨損切りライン）と計算フォーム（各確度の株数の文言・B+/B−に「①〇株：②〇株（合計〇株）」・推奨損切りライン）が `_lsh` を使う。分析：分割の記録（`_snAllAmtRecs`）の脚ごとの1000株換算の額（app-05 `_elLegFullVals`）×配分株数÷1000 を総株数1000〜2000で方法ごとに合計・★・行を押すと割合ごとの配分の例。
- 2026-12-21 v843：総株数の端数は「①へ寄せる」に決定（ユーザーが 🧮 配分の分析を見て選んだ）＝app-05 `_SN_ALLOC_MODE` を "lr"→"first"・分析の「（仮）」を外した。
- 2026-12-21 v844：推奨損切りラインの損切り額＝2万円×総株数÷1000（app-05 `_snStopAllow`・`_snStopLineEl` の opt.allow）。A−も総株数の額。EPナビ（早見カード・計算フォーム）と記録フォーム（EntryRecordForm の `_fTot`＝`_snTotalShOf(data, fDate)`・`_fLsh` で株数も配分・`_fStopAl`）。損益計算は変えない。
- 2026-12-30 v845：B+（保存値B）のEP②に「直上VAPだけ」の切替（ユーザー指示「EP②をそのラインでしかエントリーしない・Cに近い」）。signal.b2TopOnly／EPナビ item.b2TopOnly（新規・既存とも初期は今までどおり＝確定待ちor直上VAP）。計算 app-05 `_b2TopOnly`（B・ceOn・直上VAPあり・確定浮き足残りでない）→ `_elSplitDef` の B の枝で②＝確定待ちを外した記録・α＝直上VAP（`_epCeTopRel`）・`_epFrom`/`_epHold0`＝①のEP足（Cの②③と同じく①が入った足から次足期待度を×にした足まで）・①の約定値以下は le1 で入らない・同値は `_eqOwn2`。①が入らなければ②も0円。記録フォーム：EP②の見出しの右に2択（`fB2TopOnly`/`_fB2Top`・`_b2Seg`/`_b2Res`）・直上VAPだけのときは直上VAPのオンオフ・⏸の一行・OS時刻・確定待ちの結果を隠し「→ 最終EP② 〇円 OSnで約定／届かず」。EPナビ app-04 `nB2Top`・`_EpnKakudoBox` の「EP②の入り方」・早見カードは値段の1行（確定待ちの1行にしない）。⏳ の比較タブ（確定待ち vs 直上VAP など）は記録の切替を見ずに従来の計算のまま。
- 2026-12-30 v846：記録フォームの EP・H1・H2 の右に H3（＝OS4）・H4（＝OS5）の欄（ユーザー指示「4本以上ホールドしても表示されない」）。出すのは持っている足まで（EP足から次足期待度が○△の間・×の足も含む・OS5まで）＝app-05 `_fHx`（`_epNextExpAt`）。中身は H2 と同じ：結果損益（`_elDynHoldAt(…, n)`・分割は `_elBSplitStage` のひっ算）＋損益変化（1つ前の段と比べて自動・その足の次足期待度が×なら撤退・手で変えられる・`_hxCmp`）。保存は signal.holdProfitN＝{段:値}（表示だけ・計算には使わない）。既存の記録を開いたときは保存した値のまま（`_fHxSigRef`）。欄の部品は `_fHxPanel`（横並びの行の中・折り返し）。
