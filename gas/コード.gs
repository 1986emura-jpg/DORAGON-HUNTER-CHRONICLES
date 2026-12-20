/**
 * DORAGON HUNTER CHRONICLES - Google Apps Script 完全再現版バックエンド
 *
 * 【セットアップ手順】
 * 1. 新しいGoogleスプレッドシートを開く（または既存のものを使用）
 * 2. 「拡張機能」→「Apps Script」を開く
 * 3. 「コード.gs」の中身をすべて消して、このファイルの内容を貼り付ける
 * 4. 左メニュー「ファイル」→「＋」→「HTML」→ 名前を `index` にして、
 *    `/gas/index.html` の内容をすべて貼り付ける
 * 5. （任意・外部API同期を使う場合のみ）左の歯車「プロジェクトの設定」→
 *    「スクリプト プロパティ」に キー `GAS_API_TOKEN` / 値: 任意の長い文字列 を登録
 * 6. 右上「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *    ・実行ユーザー: 自分
 *    ・アクセスできるユーザー: 全員
 * 7. 発行されたウェブアプリURLを開くだけで、ゲーム全体がそのまま遊べます！
 *
 * ※初回アクセス時に自動作成されるシート:
 *   accounts / saves / sessions / market / friends / friendRequests / chat / ranking
 */

const SHEET_ACCOUNTS = 'accounts';
const SHEET_SAVES = 'saves';
const SHEET_SESSIONS = 'sessions';
const SHEET_MARKET = 'market';
const SHEET_FRIENDS = 'friends';
const SHEET_FRIEND_REQS = 'friendRequests';
const SHEET_CHAT = 'chat';
const SHEET_RANKING = 'ranking';

const CHUNK_SIZE = 42000; // Google Sheets 1セル50,000文字上限への安全マージン
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7日間

const JOB_LABELS = {
  WARRIOR: '戦士',
  MARTIAL_ARTIST: '武闘家',
  MAGE: '魔法使い',
  PRIEST: '僧侶',
  THIEF: '盗賊',
  DANCER: '踊り子',
  BATTLEMASTER: 'バトルマスター',
  SAGE: '賢者',
  RANGER: 'レンジャー',
  ARMAMENTALIST: '魔法戦士',
  PALADIN: 'パラディン',
  SUPERSTAR: 'スーパースター',
  PIRATE: '海賊',
  GODHAND: 'ゴッドハンド',
  ARCHMAGE: '大魔道士',
  HIGH_PRIEST: '大神官',
  NINJA: 'ニンジャ',
  SPELLBLADE: '魔剣士',
  GUARDIAN: '守り人',
  DRAGON: 'ドラゴン',
  THUNDER_SAGE: '天地雷鳴士',
  MAJIN: '魔人',
};

const DEFAULT_MESSAGES = [
  {
    id: 'sys_welcome',
    senderName: 'ギルド受付',
    senderHr: 99,
    text: 'DORAGON HUNTER CHRONICLES へようこそ！右上のアカウントから登録すると自動保存・市場・ランキング・フレンドが解放されます。',
    timestamp: Date.now(),
    isSystem: true,
    source: 'CHAT',
  },
];

// ==================== 初期HTML配信 & 外部JSON API ====================

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : '';

  if (action === 'chat') {
    if (!verifyExternalToken_(e.parameter.token)) {
      return jsonOut_({ ok: false, error: 'Unauthorized' });
    }
    return jsonOut_({ ok: true, messages: readChatMessages_() });
  }

  if (action === 'ranking') {
    if (!verifyExternalToken_(e.parameter.token)) {
      return jsonOut_({ ok: false, error: 'Unauthorized' });
    }
    return jsonOut_({ ok: true, ranking: buildTop50Ranking_(readAccountsMap_()) });
  }

  // 1. GASエディタ内に index.html がある場合はそれをそのまま配信
  try {
    return HtmlService.createHtmlOutputFromFile('index')
      .setTitle('DORAGON HUNTER CHRONICLES')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
  } catch (_) {
    // ローカルに index.html が無い場合は GitHub Raw URL から直接読み込む（スマホ完結対応）
  }

  // 2. スクリプト プロパティ GITHUB_INDEX_URL から index.html を直接読み込む
  const props = PropertiesService.getScriptProperties();
  const githubIndexUrl = (props.getProperty('GITHUB_INDEX_URL') || '').trim();
  if (githubIndexUrl) {
    if (!/^https:\/\/raw\.githubusercontent\.com\/[^\s]+$/i.test(githubIndexUrl)) {
      return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px;">GITHUB_INDEX_URL は https://raw.githubusercontent.com/ で始まるURLを指定してください。</p>')
        .setTitle('設定エラー');
    }
    try {
      const ghToken = (props.getProperty('GITHUB_TOKEN') || '').trim();
      const fetchOpts = { muteHttpExceptions: true };
      if (ghToken) {
        fetchOpts.headers = { Authorization: 'Bearer ' + ghToken };
      }
      const res = UrlFetchApp.fetch(githubIndexUrl, fetchOpts);
      if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) {
        return HtmlService.createHtmlOutput(res.getContentText('UTF-8'))
          .setTitle('DORAGON HUNTER CHRONICLES')
          .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
          .addMetaTag('viewport', 'width=device-width, initial-scale=1.0');
      }
      return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px;">GitHubからindex.htmlを取得できませんでした (HTTP ' + res.getResponseCode() + ')。</p>')
        .setTitle('読み込みエラー');
    } catch (err) {
      return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px;">GitHub読み込みに失敗しました。URLと公開設定（非公開の場合は GITHUB_TOKEN）を確認してください。</p>')
        .setTitle('読み込みエラー');
    }
  }

  return HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;padding:24px;line-height:1.7;">' +
    '<h2>DORAGON HUNTER CHRONICLES 初期設定</h2>' +
    '<p>GASの「プロジェクトの設定」→「スクリプト プロパティ」に、次を登録してください：</p>' +
    '<ul><li>キー: <b>GITHUB_INDEX_URL</b></li>' +
    '<li>値: GitHub上の <code>gas/index.html</code> の Raw URL（<code>https://raw.githubusercontent.com/.../gas/index.html</code>）</li></ul>' +
    '<p>※非公開リポジトリの場合は <b>GITHUB_TOKEN</b> も登録してください。</p>' +
    '</div>'
  ).setTitle('DORAGON HUNTER CHRONICLES 初期設定');
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : '{}');
    if (!verifyExternalToken_(body.token)) {
      return jsonOut_({ ok: false, error: 'Unauthorized' });
    }
    if (body.action === 'addChat') {
      const saved = appendChatMessage_(body.message || {});
      return jsonOut_({ ok: true, message: saved });
    }
    return jsonOut_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function verifyExternalToken_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty('GAS_API_TOKEN') || '';
  if (!expected) return false;
  return typeof token === 'string' && constantTimeEquals_(token, expected);
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==================== HTML側から呼ばれる統合APIゲートウェイ ====================

/**
 * フロントエンド(index.html)の fetch('/api/...') から呼ばれる唯一の入り口
 * @param {string} method HTTPメソッド ('GET' | 'POST' | 'PUT' | 'DELETE')
 * @param {string} path   APIパス ('/api/...')
 * @param {Object|null} body リクエストボディ
 * @param {string|null} authHeader Authorizationヘッダー ('Bearer ...')
 */
function gasApi(method, path, body, authHeader) {
  const m = String(method || 'GET').toUpperCase();
  const cleanPath = String(path || '').split('?')[0];
  const payload = (body && typeof body === 'object') ? body : {};
  const token = extractBearerToken_(authHeader);

  const lock = LockService.getScriptLock();
  const needsLock = (m !== 'GET');

  try {
    if (needsLock) {
      lock.waitLock(15000);
    }

    // ---------- 初期一括同期（WebSocket代替ポーリング） ----------
    if (m === 'GET' && cleanPath === '/api/state') {
      const accountsMap = readAccountsMap_();
      const ranking = buildTop50Ranking_(accountsMap);
      return ok_({
        onlineCount: Math.max(1, countActiveSessions_()),
        messages: readChatMessages_(),
        listings: readMarketListings_().map(publicListing_),
        ranking: ranking,
      });
    }

    // ---------- チャット送信（WebSocket代替） ----------
    if (m === 'POST' && cleanPath === '/api/chat') {
      const saved = appendChatMessage_(payload);
      return ok_({ ok: true, message: saved });
    }

    // ---------- チャット Sheets 同期 ----------
    if (m === 'POST' && cleanPath === '/api/chat/sync-sheets') {
      const rows = Array.isArray(payload.messages) ? payload.messages : [];
      const existing = readChatMessages_();
      const seen = {};
      existing.forEach(function (msg) { seen[msg.id] = true; });
      let added = 0;
      rows.forEach(function (r) {
        if (!r || typeof r.text !== 'string' || !r.text.trim()) return;
        const id = (typeof r.id === 'string' && r.id) ? r.id : ('sheet_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
        if (seen[id]) return;
        appendChatMessage_({
          id: id,
          senderName: r.senderName || '名無しの狩人',
          senderHr: r.senderHr || 1,
          text: r.text,
          timestamp: r.timestamp || Date.now(),
          source: 'SHEETS',
        });
        seen[id] = true;
        added++;
      });
      const updated = readChatMessages_();
      return ok_({ ok: true, added: added, total: updated.length, messages: updated });
    }

    // ---------- 認証: 新規登録 ----------
    if (m === 'POST' && cleanPath === '/api/auth/register') {
      const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
      const rawPassword = typeof payload.password === 'string' ? payload.password : '';
      const initialHunterState = (payload.hunterState && typeof payload.hunterState === 'object') ? payload.hunterState : null;

      if (rawName.length < 2 || rawName.length > 20) {
        return err_(400, '名前は2〜20文字で入力してください。');
      }
      if (rawPassword.length < 4 || rawPassword.length > 64) {
        return err_(400, 'パスワードは4〜64文字で入力してください。');
      }

      const nameKey = normalizeName_(rawName);
      const accountsMap = readAccountsMap_();
      if (accountsMap[nameKey]) {
        return err_(409, 'その名前はすでに登録されています。');
      }

      const salt = Utilities.getUuid().replace(/-/g, '');
      const passwordHash = hashPassword_(rawPassword, salt);
      const now = Date.now();
      const stateCopy = initialHunterState ? Object.assign({}, initialHunterState, { name: rawName }) : null;

      const record = {
        name: rawName,
        nameKey: nameKey,
        passwordHash: passwordHash,
        salt: salt,
        avatarUrl: '',
        pendingGold: 0,
        pendingGems: 0,
        createdAt: now,
        updatedAt: now,
      };
      upsertAccount_(record);
      if (stateCopy) {
        writeHunterState_(nameKey, stateCopy);
      }
      syncRankingSheet_(readAccountsMap_());

      const sessToken = createSession_(nameKey);
      return okStatus_(201, {
        token: sessToken,
        account: publicAccount_(record),
        hunterState: stateCopy,
        payout: { gold: 0, gems: 0 },
      });
    }

    // ---------- 認証: ログイン ----------
    if (m === 'POST' && cleanPath === '/api/auth/login') {
      const rawName = typeof payload.name === 'string' ? payload.name.trim() : '';
      const rawPassword = typeof payload.password === 'string' ? payload.password : '';
      if (!rawName || !rawPassword) {
        return err_(400, '名前とパスワードを入力してください。');
      }

      const nameKey = normalizeName_(rawName);
      const accountsMap = readAccountsMap_();
      const record = accountsMap[nameKey];
      if (!record) {
        return err_(401, '名前またはパスワードが正しくありません。');
      }

      const expected = hashPassword_(rawPassword, record.salt);
      if (!constantTimeEquals_(expected, record.passwordHash)) {
        return err_(401, '名前またはパスワードが正しくありません。');
      }

      const hunterState = readHunterState_(nameKey);
      const payout = flushPendingPayouts_(record, hunterState);
      const sessToken = createSession_(nameKey);

      return ok_({
        token: sessToken,
        account: publicAccount_(record),
        hunterState: hunterState,
        payout: payout,
      });
    }

    // ---------- 公開: ランキング ----------
    if (m === 'GET' && cleanPath === '/api/ranking') {
      return ok_({ ranking: buildTop50Ranking_(readAccountsMap_()) });
    }

    // ---------- 公開: マーケット一覧 ----------
    if (m === 'GET' && cleanPath === '/api/market') {
      return ok_({ listings: readMarketListings_().map(publicListing_) });
    }

    // ---------- 以下はログイン必須 ----------
    const auth = requireAuth_(token);
    if (!auth.ok) {
      return err_(401, auth.error);
    }
    const account = auth.account;

    // ログアウト
    if (m === 'POST' && cleanPath === '/api/auth/logout') {
      deleteSession_(token);
      return ok_({ ok: true });
    }

    // アカウント情報取得
    if (m === 'GET' && cleanPath === '/api/auth/me') {
      const hunterState = readHunterState_(account.nameKey);
      const payout = flushPendingPayouts_(account, hunterState);
      return ok_({
        account: publicAccount_(account),
        hunterState: hunterState,
        payout: payout,
      });
    }

    // アイコンURL更新
    if (m === 'PUT' && cleanPath === '/api/account/avatar') {
      const checked = sanitizeAvatarUrl_(payload.avatarUrl);
      if (!checked.ok) {
        return err_(400, checked.error);
      }
      account.avatarUrl = checked.url;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      syncRankingSheet_(readAccountsMap_());
      return ok_({
        ok: true,
        account: publicAccount_(account),
      });
    }

    // オートセーブ
    if (m === 'PUT' && cleanPath === '/api/save') {
      const hunterState = payload.hunterState;
      if (!hunterState || typeof hunterState !== 'object') {
        return err_(400, '無効なセーブデータです。');
      }
      const payout = {
        gold: Number(account.pendingGold) || 0,
        gems: Number(account.pendingGems) || 0,
      };
      const nextState = Object.assign({}, hunterState, {
        name: account.name,
        gold: Math.max(0, Number(hunterState.gold) || 0) + payout.gold,
        gems: Math.max(0, Number(hunterState.gems) || 0) + payout.gems,
      });
      account.pendingGold = 0;
      account.pendingGems = 0;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, nextState);
      syncRankingSheet_(readAccountsMap_());
      return ok_({
        ok: true,
        updatedAt: account.updatedAt,
        payout: payout,
      });
    }

    // ランキング報酬受取
    if (m === 'POST' && cleanPath === '/api/ranking/claim') {
      const hunterState = readHunterState_(account.nameKey);
      if (!hunterState) {
        return err_(400, '先にセーブデータを同期してください。');
      }
      const ranking = buildTop50Ranking_(readAccountsMap_());
      const mine = ranking.find(function (r) { return normalizeName_(r.name) === account.nameKey; });
      if (!mine) {
        return err_(400, '現在ランキング圏外（51位以下）のため受け取れません。');
      }
      const todayStr = new Date().toISOString().slice(0, 10);
      if (hunterState.claimedRankKey === todayStr) {
        return err_(400, '本日のランキング報酬はすでに受け取り済みです。');
      }
      hunterState.gold = (Number(hunterState.gold) || 0) + mine.rewardGold;
      hunterState.gems = (Number(hunterState.gems) || 0) + mine.rewardGems;
      hunterState.claimedRankKey = todayStr;
      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, hunterState);
      return ok_({
        ok: true,
        rank: mine.rank,
        rewardGold: mine.rewardGold,
        rewardGems: mine.rewardGems,
        hunterState: hunterState,
      });
    }

    // マーケット出品
    if (m === 'POST' && cleanPath === '/api/market/list') {
      const itemType = payload.itemType;
      const itemId = payload.itemId;
      const currency = payload.currency;
      const numPrice = Math.floor(Number(payload.price));

      if (itemType !== 'WEAPON' && itemType !== 'ARMOR' && itemType !== 'SKILL' && itemType !== 'MONSTER') {
        return err_(400, '出品できるのは武器・防具・技・魔物のみです。');
      }
      if (typeof itemId !== 'string' || !itemId) {
        return err_(400, 'アイテムが選択されていません。');
      }
      if (currency !== 'GOLD' && currency !== 'GEMS') {
        return err_(400, '通貨はゴールドまたは竜晶石を選択してください。');
      }
      if (!isFinite(numPrice) || numPrice < 1 || numPrice > 9999999) {
        return err_(400, '価格は1〜9,999,999の整数で指定してください。');
      }

      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, '先にセーブデータを同期してください。');

      let itemData = null;
      if (itemType === 'WEAPON') {
        const owned = Array.isArray(state.ownedWeapons) ? state.ownedWeapons : [];
        const idx = owned.findIndex(function (w) { return w.id === itemId; });
        if (idx === -1) return err_(404, '指定された武器を所持していません。');
        if ((state.equippedWeapon && state.equippedWeapon.id === itemId) || (state.subWeapon && state.subWeapon.id === itemId)) {
          return err_(400, '現在装備中の武器は出品できません。先に装備を外してください。');
        }
        if ((state.recruitedMonsters || []).some(function (pet) { return pet.equippedWeapon && pet.equippedWeapon.id === itemId; })) {
          return err_(400, 'オトモ魔物が装備中の武器は出品できません。');
        }
        itemData = owned[idx];
        state.ownedWeapons = owned.filter(function (_, i) { return i !== idx; });
      } else if (itemType === 'ARMOR') {
        const owned = Array.isArray(state.ownedArmors) ? state.ownedArmors : [];
        const idx = owned.findIndex(function (a) { return a.id === itemId; });
        if (idx === -1) return err_(404, '指定された防具を所持していません。');
        if (state.equippedArmor && state.equippedArmor.id === itemId) {
          return err_(400, '現在装備中の防具は出品できません。先に装備を外してください。');
        }
        if ((state.recruitedMonsters || []).some(function (pet) { return pet.equippedArmor && pet.equippedArmor.id === itemId; })) {
          return err_(400, 'オトモ魔物が装備中の防具は出品できません。');
        }
        itemData = owned[idx];
        state.ownedArmors = owned.filter(function (_, i) { return i !== idx; });
      } else if (itemType === 'SKILL') {
        const owned = Array.isArray(state.ownedSkills) ? state.ownedSkills : [];
        const idx = owned.findIndex(function (s) { return s.id === itemId; });
        if (idx === -1) return err_(404, '指定された技を所持していません。');
        itemData = owned[idx];
        state.ownedSkills = owned.filter(function (_, i) { return i !== idx; });
        state.equippedSkills = (state.equippedSkills || []).filter(function (s) { return s.id !== itemId; });
      } else if (itemType === 'MONSTER') {
        const owned = Array.isArray(state.recruitedMonsters) ? state.recruitedMonsters : [];
        const idx = owned.findIndex(function (mon) { return mon.id === itemId; });
        if (idx === -1) return err_(404, '指定された魔物を所持していません。');
        if (owned[idx].equippedWeapon || owned[idx].equippedArmor) {
          return err_(400, '魔物が装備中の武器・防具を外してから出品してください。');
        }
        itemData = owned[idx];
        state.recruitedMonsters = owned.filter(function (_, i) { return i !== idx; });
        state.activePartyIds = (state.activePartyIds || []).filter(function (id) { return id !== itemId; });
      }

      const listing = {
        id: 'mkt_' + Date.now() + '_' + Utilities.getUuid().slice(0, 8),
        sellerName: account.name,
        sellerKey: account.nameKey,
        itemType: itemType,
        itemData: itemData,
        currency: currency,
        price: numPrice,
        createdAt: Date.now(),
      };
      const listings = readMarketListings_();
      listings.unshift(listing);
      writeMarketListings_(listings);

      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);

      return okStatus_(201, {
        listing: publicListing_(listing),
        hunterState: state,
      });
    }

    // マーケット購入
    const buyMatch = cleanPath.match(/^\/api\/market\/buy\/(.+)$/);
    if (m === 'POST' && buyMatch) {
      const listingId = safeDecode_(buyMatch[1]);
      const listings = readMarketListings_();
      const idx = listings.findIndex(function (l) { return l.id === listingId; });
      if (idx === -1) {
        return err_(404, 'この出品はすでに売却または取り下げられています。');
      }
      const listing = listings[idx];
      if (listing.sellerKey === account.nameKey) {
        return err_(400, '自分の出品は購入できません。');
      }
      const state = readHunterState_(account.nameKey);
      if (!state) return err_(400, 'セーブデータが読み込まれていません。');

      flushPendingPayouts_(account, state);

      if (listing.currency === 'GOLD') {
        if ((Number(state.gold) || 0) < listing.price) return err_(400, 'ゴールドが不足しています。');
        state.gold = Number(state.gold) - listing.price;
      } else {
        if ((Number(state.gems) || 0) < listing.price) return err_(400, '竜晶石が不足しています。');
        state.gems = Number(state.gems) - listing.price;
      }

      const uniqueItem = Object.assign({}, listing.itemData, {
        id: listing.itemData.id + '_t_' + Date.now() + '_' + Utilities.getUuid().slice(0, 4),
      });
      if (listing.itemType === 'WEAPON') {
        state.ownedWeapons = (state.ownedWeapons || []).concat([uniqueItem]);
      } else if (listing.itemType === 'ARMOR') {
        state.ownedArmors = (state.ownedArmors || []).concat([uniqueItem]);
      } else if (listing.itemType === 'SKILL') {
        state.ownedSkills = (state.ownedSkills || []).concat([uniqueItem]);
      } else if (listing.itemType === 'MONSTER') {
        state.recruitedMonsters = (state.recruitedMonsters || []).concat([uniqueItem]);
      }

      const accountsMap = readAccountsMap_();
      const seller = accountsMap[listing.sellerKey];
      if (seller) {
        if (listing.currency === 'GOLD') {
          seller.pendingGold = (Number(seller.pendingGold) || 0) + listing.price;
        } else {
          seller.pendingGems = (Number(seller.pendingGems) || 0) + listing.price;
        }
        seller.updatedAt = Date.now();
        upsertAccount_(seller);
      }

      listings.splice(idx, 1);
      writeMarketListings_(listings);

      account.updatedAt = Date.now();
      upsertAccount_(account);
      writeHunterState_(account.nameKey, state);

      appendChatMessage_({
        id: 'msg_mkt_' + Date.now(),
        senderName: 'マーケット報知',
        senderHr: 99,
        text: '「' + listing.sellerName + '」が出品した「' + listing.itemData.name + '」が ' + listing.price.toLocaleString() + ' ' + (listing.currency === 'GOLD' ? 'G' : '竜晶石') + ' で成立しました！',
        timestamp: Date.now(),
        isSystem: true,
        source: 'CHAT',
      });

      return ok_({
        ok: true,
        boughtItem: uniqueItem,
        hunterState: state,
      });
    }

    // マーケット出品取り下げ
    const delMktMatch = cleanPath.match(/^\/api\/market\/(.+)$/);
    if (m === 'DELETE' && delMktMatch) {
      const listingId = safeDecode_(delMktMatch[1]);
      const listings = readMarketListings_();
      const idx = listings.findIndex(function (l) { return l.id === listingId; });
      if (idx === -1) return err_(404, '出品が見つかりません。');
      const listing = listings[idx];
      if (listing.sellerKey !== account.nameKey) {
        return err_(403, '他のプレイヤーの出品は取り下げできません。');
      }
      const state = readHunterState_(account.nameKey);
      if (state) {
        if (listing.itemType === 'WEAPON') state.ownedWeapons = (state.ownedWeapons || []).concat([listing.itemData]);
        else if (listing.itemType === 'ARMOR') state.ownedArmors = (state.ownedArmors || []).concat([listing.itemData]);
        else if (listing.itemType === 'SKILL') state.ownedSkills = (state.ownedSkills || []).concat([listing.itemData]);
        else if (listing.itemType === 'MONSTER') state.recruitedMonsters = (state.recruitedMonsters || []).concat([listing.itemData]);
        writeHunterState_(account.nameKey, state);
      }
      listings.splice(idx, 1);
      writeMarketListings_(listings);
      account.updatedAt = Date.now();
      upsertAccount_(account);
      return ok_({ ok: true, hunterState: state });
    }

    // フレンド一覧取得
    if (m === 'GET' && cleanPath === '/api/friends') {
      return ok_(buildFriendsState_(account.nameKey));
    }

    // フレンド申請
    if (m === 'POST' && cleanPath === '/api/friends/request') {
      const rawTarget = typeof payload.targetName === 'string' ? payload.targetName.trim() : '';
      if (!rawTarget) return err_(400, 'フレンド申請するプレイヤー名を入力してください。');
      const targetKey = normalizeName_(rawTarget);
      if (targetKey === account.nameKey) return err_(400, '自分自身にはフレンド申請できません。');

      const accountsMap = readAccountsMap_();
      const targetAcc = accountsMap[targetKey];
      if (!targetAcc) return err_(404, '「' + rawTarget + '」というプレイヤーは見つかりませんでした。');

      const friendsMap = readFriendsMap_();
      const myFriends = friendsMap[account.nameKey] || [];
      if (myFriends.indexOf(targetKey) !== -1) {
        return err_(400, '「' + targetAcc.name + '」とはすでにフレンドです。');
      }

      const reqs = readFriendRequests_();
      const revIdx = reqs.findIndex(function (r) { return r.fromKey === targetKey && r.toKey === account.nameKey; });
      if (revIdx !== -1) {
        reqs.splice(revIdx, 1);
        writeFriendRequests_(reqs);
        addFriendshipBothWays_(account.nameKey, targetKey);
        return ok_(Object.assign({
          ok: true,
          autoAccepted: true,
          message: '「' + targetAcc.name + '」からの申請を承認し、フレンドになりました！',
        }, buildFriendsState_(account.nameKey)));
      }

      const dup = reqs.some(function (r) { return r.fromKey === account.nameKey && r.toKey === targetKey; });
      if (dup) return err_(400, '「' + targetAcc.name + '」にはすでにフレンド申請済みです。');

      reqs.push({
        id: 'fr_' + Date.now() + '_' + Utilities.getUuid().slice(0, 8),
        fromKey: account.nameKey,
        toKey: targetKey,
        createdAt: Date.now(),
      });
      writeFriendRequests_(reqs);

      return okStatus_(201, Object.assign({
        ok: true,
        autoAccepted: false,
        message: '「' + targetAcc.name + '」にフレンド申請を送りました！',
      }, buildFriendsState_(account.nameKey)));
    }

    // フレンド申請承認
    const accFrMatch = cleanPath.match(/^\/api\/friends\/accept\/(.+)$/);
    if (m === 'POST' && accFrMatch) {
      const reqId = safeDecode_(accFrMatch[1]);
      const reqs = readFriendRequests_();
      const idx = reqs.findIndex(function (r) { return r.id === reqId; });
      if (idx === -1) return err_(404, 'フレンド申請が見つかりません。');
      const fReq = reqs[idx];
      if (fReq.toKey !== account.nameKey) return err_(403, 'この申請を承認する権限がありません。');
      reqs.splice(idx, 1);
      writeFriendRequests_(reqs);
      addFriendshipBothWays_(fReq.fromKey, fReq.toKey);
      return ok_(Object.assign({ ok: true }, buildFriendsState_(account.nameKey)));
    }

    // フレンド申請拒否・取り消し
    const rejFrMatch = cleanPath.match(/^\/api\/friends\/reject\/(.+)$/);
    if (m === 'POST' && rejFrMatch) {
      const reqId = safeDecode_(rejFrMatch[1]);
      const reqs = readFriendRequests_();
      const idx = reqs.findIndex(function (r) { return r.id === reqId; });
      if (idx === -1) return err_(404, 'フレンド申請が見つかりません。');
      const fReq = reqs[idx];
      if (fReq.toKey !== account.nameKey && fReq.fromKey !== account.nameKey) {
        return err_(403, 'この申請を操作する権限がありません。');
      }
      reqs.splice(idx, 1);
      writeFriendRequests_(reqs);
      return ok_(Object.assign({ ok: true }, buildFriendsState_(account.nameKey)));
    }

    // フレンド解除
    const rmFrMatch = cleanPath.match(/^\/api\/friends\/(.+)$/);
    if (m === 'DELETE' && rmFrMatch) {
      const targetKey = normalizeName_(safeDecode_(rmFrMatch[1]));
      if (!targetKey || targetKey === account.nameKey) return err_(400, '無効な指定です。');
      removeFriendshipBothWays_(account.nameKey, targetKey);
      return ok_(Object.assign({ ok: true }, buildFriendsState_(account.nameKey)));
    }

    return err_(404, 'Not Found: ' + m + ' ' + cleanPath);
  } catch (err) {
    return err_(500, 'サーバーエラー: ' + String(err.message || err));
  } finally {
    if (needsLock) {
      try { lock.releaseLock(); } catch (_) {}
    }
  }
}

// ==================== レスポンス & 共通ヘルパー ====================

function ok_(data) {
  return { status: 200, body: data };
}

function okStatus_(status, data) {
  return { status: status, body: data };
}

function err_(status, message) {
  return { status: status, body: { error: message } };
}

function safeDecode_(str) {
  try {
    return decodeURIComponent(String(str || ''));
  } catch (_) {
    return '';
  }
}

function normalizeName_(name) {
  return String(name || '').trim().toLowerCase();
}

function extractBearerToken_(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') return '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function sanitizeAvatarUrl_(raw) {
  if (raw === undefined || raw === null || raw === '') return { ok: true, url: '' };
  if (typeof raw !== 'string') return { ok: false, error: '画像URLの形式が正しくありません。' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, url: '' };
  if (trimmed.length > 500) return { ok: false, error: '画像URLは500文字以内で入力してください。' };
  if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) {
    return { ok: false, error: '画像URLは http:// または https:// で始まるURLを指定してください。' };
  }
  return { ok: true, url: trimmed };
}

function hashPassword_(password, salt) {
  let digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + password, Utilities.Charset.UTF_8);
  // 簡易ストレッチング
  for (let i = 0; i < 32; i++) {
    const hex = bytesToHex_(digest);
    digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + hex, Utilities.Charset.UTF_8);
  }
  return bytesToHex_(digest);
}

function bytesToHex_(bytes) {
  return bytes.map(function (b) {
    const v = b < 0 ? b + 256 : b;
    return ('0' + v.toString(16)).slice(-2);
  }).join('');
}

function constantTimeEquals_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }
  return sheet;
}

// ==================== アカウント & セーブデータ（チャンク分割対応） ====================

function readAccountsMap_() {
  const sheet = getSheet_(SHEET_ACCOUNTS, ['nameKey', 'name', 'passwordHash', 'salt', 'avatarUrl', 'pendingGold', 'pendingGems', 'createdAt', 'updatedAt']);
  const lastRow = sheet.getLastRow();
  const map = {};
  if (lastRow <= 1) return map;
  const rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  rows.forEach(function (r) {
    const key = String(r[0] || '');
    if (!key) return;
    map[key] = {
      nameKey: key,
      name: String(r[1] || ''),
      passwordHash: String(r[2] || ''),
      salt: String(r[3] || ''),
      avatarUrl: String(r[4] || ''),
      pendingGold: Number(r[5]) || 0,
      pendingGems: Number(r[6]) || 0,
      createdAt: Number(r[7]) || 0,
      updatedAt: Number(r[8]) || 0,
    };
  });
  return map;
}

function upsertAccount_(acc) {
  const sheet = getSheet_(SHEET_ACCOUNTS, ['nameKey', 'name', 'passwordHash', 'salt', 'avatarUrl', 'pendingGold', 'pendingGems', 'createdAt', 'updatedAt']);
  const lastRow = sheet.getLastRow();
  const rowVals = [
    acc.nameKey,
    acc.name,
    acc.passwordHash,
    acc.salt,
    acc.avatarUrl || '',
    Number(acc.pendingGold) || 0,
    Number(acc.pendingGems) || 0,
    Number(acc.createdAt) || Date.now(),
    Number(acc.updatedAt) || Date.now(),
  ];
  if (lastRow > 1) {
    const keys = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < keys.length; i++) {
      if (String(keys[i][0]) === acc.nameKey) {
        sheet.getRange(i + 2, 1, 1, 9).setValues([rowVals]);
        return;
      }
    }
  }
  sheet.appendRow(rowVals);
}

function publicAccount_(acc) {
  return {
    name: acc.name,
    avatarUrl: acc.avatarUrl || '',
    createdAt: acc.createdAt,
    updatedAt: acc.updatedAt,
  };
}

function writeHunterState_(nameKey, state) {
  const sheet = getSheet_(SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']);
  const json = JSON.stringify(state);
  const chunks = [];
  for (let i = 0; i < json.length; i += CHUNK_SIZE) {
    chunks.push(json.slice(i, i + CHUNK_SIZE));
  }
  if (chunks.length === 0) chunks.push('{}');

  const lastRow = sheet.getLastRow();
  const keepRows = [];
  if (lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
    rows.forEach(function (r) {
      if (String(r[0]) !== nameKey) keepRows.push(r);
    });
  }
  chunks.forEach(function (c, idx) {
    keepRows.push([nameKey, idx, c]);
  });

  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 3).clearContent();
  }
  if (keepRows.length > 0) {
    sheet.getRange(2, 1, keepRows.length, 3).setValues(keepRows);
  }
}

function readHunterState_(nameKey) {
  const sheet = getSheet_(SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;
  const rows = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  const mine = rows
    .filter(function (r) { return String(r[0]) === nameKey; })
    .sort(function (a, b) { return (Number(a[1]) || 0) - (Number(b[1]) || 0); });
  if (mine.length === 0) return null;
  try {
    const raw = mine.map(function (r) { return String(r[2] || ''); }).join('');
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function readAllHunterStatesMap_() {
  const sheet = getSheet_(SHEET_SAVES, ['nameKey', 'chunkIndex', 'chunkData']);
  const lastRow = sheet.getLastRow();
  const grouped = {};
  if (lastRow <= 1) return grouped;
  const rows = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  rows.forEach(function (r) {
    const k = String(r[0] || '');
    if (!k) return;
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push({ idx: Number(r[1]) || 0, data: String(r[2] || '') });
  });
  const out = {};
  Object.keys(grouped).forEach(function (k) {
    try {
      const joined = grouped[k].sort(function (a, b) { return a.idx - b.idx; }).map(function (x) { return x.data; }).join('');
      out[k] = JSON.parse(joined);
    } catch (_) {}
  });
  return out;
}

function flushPendingPayouts_(account, hunterState) {
  const gold = Number(account.pendingGold) || 0;
  const gems = Number(account.pendingGems) || 0;
  if (hunterState && (gold > 0 || gems > 0)) {
    hunterState.gold = (Number(hunterState.gold) || 0) + gold;
    hunterState.gems = (Number(hunterState.gems) || 0) + gems;
    account.pendingGold = 0;
    account.pendingGems = 0;
    account.updatedAt = Date.now();
    upsertAccount_(account);
    writeHunterState_(account.nameKey, hunterState);
    return { gold: gold, gems: gems };
  }
  return { gold: 0, gems: 0 };
}

// ==================== セッション管理 ====================

function createSession_(nameKey) {
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
  sheet.appendRow([token, nameKey, now, expiresAt]);
  try {
    CacheService.getScriptCache().put('sess_' + token, nameKey, 21600);
  } catch (_) {}
  return token;
}

function requireAuth_(token) {
  if (!token) return { ok: false, error: 'ログインが必要です。' };
  const accountsMap = readAccountsMap_();
  let nameKey = '';
  try {
    nameKey = CacheService.getScriptCache().get('sess_' + token) || '';
  } catch (_) {}

  if (!nameKey) {
    const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
      const now = Date.now();
      for (let i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][0]) === token) {
          if ((Number(rows[i][3]) || 0) < now) {
            return { ok: false, error: 'セッションが期限切れです。再ログインしてください。' };
          }
          nameKey = String(rows[i][1] || '');
          try { CacheService.getScriptCache().put('sess_' + token, nameKey, 21600); } catch (_) {}
          break;
        }
      }
    }
  }

  if (!nameKey || !accountsMap[nameKey]) {
    return { ok: false, error: 'セッションが無効です。再ログインしてください。' };
  }
  return { ok: true, account: accountsMap[nameKey] };
}

function deleteSession_(token) {
  if (!token) return;
  try { CacheService.getScriptCache().remove('sess_' + token); } catch (_) {}
  const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  const keep = rows.filter(function (r) { return String(r[0]) !== token; });
  sheet.getRange(2, 1, lastRow - 1, 4).clearContent();
  if (keep.length > 0) sheet.getRange(2, 1, keep.length, 4).setValues(keep);
}

function countActiveSessions_() {
  const sheet = getSheet_(SHEET_SESSIONS, ['token', 'nameKey', 'createdAt', 'expiresAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;
  const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  const now = Date.now();
  const seen = {};
  rows.forEach(function (r) {
    if ((Number(r[3]) || 0) >= now && r[1]) seen[String(r[1])] = true;
  });
  return Math.max(1, Object.keys(seen).length);
}

// ==================== ランキング ====================

function getRankReward_(rank) {
  const BASE_GOLD = 50000;
  const BASE_GEMS = 10000;
  if (rank === 1) return { gold: BASE_GOLD, gems: BASE_GEMS };
  if (rank === 2) return { gold: Math.floor(BASE_GOLD / 2), gems: Math.floor(BASE_GEMS / 2) };
  if (rank === 3) return { gold: Math.floor(BASE_GOLD / 3), gems: Math.floor(BASE_GEMS / 3) };
  if (rank <= 10) return { gold: Math.floor(BASE_GOLD / 10), gems: Math.floor(BASE_GEMS / 10) };
  if (rank <= 50) return { gold: Math.floor(BASE_GOLD / 20), gems: Math.floor(BASE_GEMS / 20) };
  return { gold: 0, gems: 0 };
}

function computePowerScore_(state) {
  if (!state || typeof state !== 'object') return 0;
  const subAtk = (state.currentJobId === 'MAJIN' && state.subWeapon) ? Math.floor((Number(state.subWeapon.atk) || 0) * 0.85) : 0;
  const atk = (Number(state.baseAtk) || 0) + (Number(state.equippedWeapon && state.equippedWeapon.atk) || 0) + subAtk;
  const def = (Number(state.baseDef) || 0) + (Number(state.equippedArmor && state.equippedArmor.def) || 0);
  const spd = (Number(state.baseSpd) || 0) + (Number(state.equippedWeapon && state.equippedWeapon.spd) || 0) + (Number(state.equippedArmor && state.equippedArmor.spd) || 0);
  const maxHp = Number(state.maxHp) || 0;
  const maxMp = Number(state.maxMp) || 0;
  const activeIds = Array.isArray(state.activePartyIds) ? state.activePartyIds : [];
  const party = Array.isArray(state.recruitedMonsters) ? state.recruitedMonsters.filter(function (m) { return activeIds.indexOf(m.id) !== -1; }) : [];
  const partyPower = party.reduce(function (s, m) {
    return s + (Number(m.atk) || 0) * 2 + (Number(m.def) || 0) + Math.floor((Number(m.hp) || 0) / 20);
  }, 0);
  const questBonus = (Array.isArray(state.clearedQuestIds) ? state.clearedQuestIds.length : 0) * 120;
  const skillBonus = Array.isArray(state.equippedSkills) ? state.equippedSkills.reduce(function (s, sk) { return s + (Number(sk.power) || 0); }, 0) : 0;
  const jobHrs = (state.jobHrs && typeof state.jobHrs === 'object') ? Object.keys(state.jobHrs).map(function (k) { return state.jobHrs[k]; }) : [];
  const jobBonus = jobHrs.reduce(function (s, hr) { return s + (Number(hr) || 0) * 5; }, 0);
  return Math.max(0, Math.floor(atk * 4 + def * 3 + spd * 2 + maxHp / 8 + maxMp / 4 + partyPower + questBonus + skillBonus + jobBonus + (Number(state.level) || 1) * 50));
}

function buildTop50Ranking_(accountsMap) {
  const statesMap = readAllHunterStatesMap_();
  const entries = Object.keys(accountsMap)
    .map(function (k) {
      const a = accountsMap[k];
      const s = statesMap[k];
      if (!s) return null;
      return {
        name: a.name,
        avatarUrl: a.avatarUrl || '',
        powerScore: computePowerScore_(s),
        level: Math.max(1, Number(s.level) || 1),
        hr: Math.max(1, Number(s.hr) || 1),
        jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
        clearedQuests: Array.isArray(s.clearedQuestIds) ? s.clearedQuestIds.length : 0,
        updatedAt: a.updatedAt,
      };
    })
    .filter(Boolean)
    .sort(function (a, b) {
      return b.powerScore - a.powerScore || b.updatedAt - a.updatedAt;
    })
    .slice(0, 50);

  return entries.map(function (e, i) {
    const rank = i + 1;
    const rw = getRankReward_(rank);
    return Object.assign({ rank: rank }, e, {
      rewardGold: rw.gold,
      rewardGems: rw.gems,
    });
  });
}

function syncRankingSheet_(accountsMap) {
  const ranking = buildTop50Ranking_(accountsMap);
  const sheet = getSheet_(SHEET_RANKING, ['rank', 'name', 'powerScore', 'level', 'hr', 'jobName', 'clearedQuests', 'updatedAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 8).clearContent();
  }
  if (ranking.length > 0) {
    const rows = ranking.map(function (r) {
      return [r.rank, r.name, r.powerScore, r.level, r.hr, r.jobName, r.clearedQuests, r.updatedAt];
    });
    sheet.getRange(2, 1, rows.length, 8).setValues(rows);
  }
}

// ==================== マーケット ====================

function readMarketListings_() {
  const sheet = getSheet_(SHEET_MARKET, ['id', 'sellerName', 'sellerKey', 'itemType', 'itemJson', 'currency', 'price', 'createdAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
  const out = [];
  rows.forEach(function (r) {
    if (!r[0]) return;
    try {
      out.push({
        id: String(r[0]),
        sellerName: String(r[1] || ''),
        sellerKey: String(r[2] || ''),
        itemType: String(r[3] || 'WEAPON'),
        itemData: JSON.parse(String(r[4] || '{}')),
        currency: String(r[5] || 'GOLD'),
        price: Number(r[6]) || 0,
        createdAt: Number(r[7]) || 0,
      });
    } catch (_) {}
  });
  return out;
}

function writeMarketListings_(listings) {
  const sheet = getSheet_(SHEET_MARKET, ['id', 'sellerName', 'sellerKey', 'itemType', 'itemJson', 'currency', 'price', 'createdAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 8).clearContent();
  }
  if (listings.length > 0) {
    const rows = listings.map(function (l) {
      return [l.id, l.sellerName, l.sellerKey, l.itemType, JSON.stringify(l.itemData), l.currency, l.price, l.createdAt];
    });
    sheet.getRange(2, 1, rows.length, 8).setValues(rows);
  }
}

function publicListing_(l) {
  return {
    id: l.id,
    sellerName: l.sellerName,
    itemType: l.itemType,
    itemData: l.itemData,
    currency: l.currency,
    price: l.price,
    createdAt: l.createdAt,
  };
}

// ==================== フレンド ====================

function readFriendsMap_() {
  const sheet = getSheet_(SHEET_FRIENDS, ['keyA', 'keyB']);
  const lastRow = sheet.getLastRow();
  const map = {};
  if (lastRow <= 1) return map;
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  rows.forEach(function (r) {
    const a = String(r[0] || '');
    const b = String(r[1] || '');
    if (!a || !b) return;
    if (!map[a]) map[a] = [];
    if (!map[b]) map[b] = [];
    if (map[a].indexOf(b) === -1) map[a].push(b);
    if (map[b].indexOf(a) === -1) map[b].push(a);
  });
  return map;
}

function addFriendshipBothWays_(keyA, keyB) {
  const pair = [keyA, keyB].sort();
  const sheet = getSheet_(SHEET_FRIENDS, ['keyA', 'keyB']);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === pair[0] && String(rows[i][1]) === pair[1]) return;
    }
  }
  sheet.appendRow(pair);
}

function removeFriendshipBothWays_(keyA, keyB) {
  const pair = [keyA, keyB].sort();
  const sheet = getSheet_(SHEET_FRIENDS, ['keyA', 'keyB']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  const keep = rows.filter(function (r) {
    return !(String(r[0]) === pair[0] && String(r[1]) === pair[1]);
  });
  sheet.getRange(2, 1, lastRow - 1, 2).clearContent();
  if (keep.length > 0) sheet.getRange(2, 1, keep.length, 2).setValues(keep);
}

function readFriendRequests_() {
  const sheet = getSheet_(SHEET_FRIEND_REQS, ['id', 'fromKey', 'toKey', 'createdAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  return sheet.getRange(2, 1, lastRow - 1, 4).getValues()
    .filter(function (r) { return Boolean(r[0]); })
    .map(function (r) {
      return {
        id: String(r[0]),
        fromKey: String(r[1] || ''),
        toKey: String(r[2] || ''),
        createdAt: Number(r[3]) || 0,
      };
    });
}

function writeFriendRequests_(reqs) {
  const sheet = getSheet_(SHEET_FRIEND_REQS, ['id', 'fromKey', 'toKey', 'createdAt']);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, 4).clearContent();
  }
  if (reqs.length > 0) {
    const rows = reqs.map(function (r) { return [r.id, r.fromKey, r.toKey, r.createdAt]; });
    sheet.getRange(2, 1, rows.length, 4).setValues(rows);
  }
}

function buildFriendsState_(nameKey) {
  const accountsMap = readAccountsMap_();
  const statesMap = readAllHunterStatesMap_();
  const friendsMap = readFriendsMap_();
  const reqs = readFriendRequests_();

  function profile(acc) {
    const s = statesMap[acc.nameKey] || {};
    return {
      name: acc.name,
      nameKey: acc.nameKey,
      avatarUrl: acc.avatarUrl || '',
      level: Math.max(1, Number(s.level) || 1),
      hr: Math.max(1, Number(s.hr) || 1),
      jobName: JOB_LABELS[String(s.currentJobId || 'WARRIOR')] || '戦士',
      powerScore: computePowerScore_(s),
      updatedAt: acc.updatedAt,
    };
  }

  const friends = (friendsMap[nameKey] || [])
    .map(function (k) { return accountsMap[k]; })
    .filter(Boolean)
    .map(profile)
    .sort(function (a, b) { return b.powerScore - a.powerScore; });

  const incoming = reqs
    .filter(function (r) { return r.toKey === nameKey; })
    .map(function (r) {
      const fromAcc = accountsMap[r.fromKey];
      const toAcc = accountsMap[r.toKey];
      if (!fromAcc || !toAcc) return null;
      const p = profile(fromAcc);
      return {
        id: r.id,
        fromName: fromAcc.name,
        fromKey: fromAcc.nameKey,
        fromAvatarUrl: fromAcc.avatarUrl || '',
        toName: toAcc.name,
        toKey: toAcc.nameKey,
        toAvatarUrl: toAcc.avatarUrl || '',
        level: p.level,
        hr: p.hr,
        jobName: p.jobName,
        powerScore: p.powerScore,
        createdAt: r.createdAt,
      };
    })
    .filter(Boolean);

  const outgoing = reqs
    .filter(function (r) { return r.fromKey === nameKey; })
    .map(function (r) {
      const fromAcc = accountsMap[r.fromKey];
      const toAcc = accountsMap[r.toKey];
      if (!fromAcc || !toAcc) return null;
      const p = profile(toAcc);
      return {
        id: r.id,
        fromName: fromAcc.name,
        fromKey: fromAcc.nameKey,
        fromAvatarUrl: fromAcc.avatarUrl || '',
        toName: toAcc.name,
        toKey: toAcc.nameKey,
        toAvatarUrl: toAcc.avatarUrl || '',
        level: p.level,
        hr: p.hr,
        jobName: p.jobName,
        powerScore: p.powerScore,
        createdAt: r.createdAt,
      };
    })
    .filter(Boolean);

  return { friends: friends, incoming: incoming, outgoing: outgoing };
}

// ==================== チャット ====================

function readChatMessages_() {
  const sheet = getSheet_(SHEET_CHAT, ['id', 'senderName', 'senderHr', 'text', 'timestamp', 'source', 'isSystem']);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return DEFAULT_MESSAGES.slice();
  const rows = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  const msgs = rows
    .filter(function (r) { return String(r[3] || '').trim() !== ''; })
    .slice(-200)
    .map(function (r) {
      return {
        id: String(r[0] || ''),
        senderName: String(r[1] || '名無しの狩人'),
        senderHr: Number(r[2]) || 1,
        text: String(r[3] || ''),
        timestamp: Number(r[4]) || Date.now(),
        source: String(r[5] || 'CHAT'),
        isSystem: Boolean(r[6]),
      };
    });
  return msgs.length > 0 ? msgs : DEFAULT_MESSAGES.slice();
}

function appendChatMessage_(msg) {
  const text = String(msg.text || '').trim().slice(0, 500);
  if (!text) return null;
  const sheet = getSheet_(SHEET_CHAT, ['id', 'senderName', 'senderHr', 'text', 'timestamp', 'source', 'isSystem']);
  const entry = {
    id: msg.id ? String(msg.id) : ('gas_' + Date.now() + '_' + Utilities.getUuid().slice(0, 6)),
    senderName: String(msg.senderName || '名無しの狩人').trim().slice(0, 30),
    senderHr: Math.max(1, Math.min(999, Number(msg.senderHr) || 1)),
    text: text,
    timestamp: Number(msg.timestamp) || Date.now(),
    source: String(msg.source || 'CHAT'),
    isSystem: Boolean(msg.isSystem),
  };
  sheet.appendRow([entry.id, entry.senderName, entry.senderHr, entry.text, entry.timestamp, entry.source, entry.isSystem]);
  // 古い行を200件以内に整理
  const lastRow = sheet.getLastRow();
  if (lastRow > 220) {
    sheet.deleteRows(2, lastRow - 201);
  }
  return entry;
}

// ==================== スプレッドシート初期化（管理者・Apps Scriptエディタ実行用） ====================

/**
 * すべてのゲーム用シートのデータ行（2行目以降）を削除し、ヘッダー行だけを残して初期化します。
 * 実行方法: Apps Script エディタ上部の関数選択で「resetSpreadsheet」を選び「▶ 実行」
 */
function resetSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const targetSheets = [
    SHEET_ACCOUNTS,
    SHEET_SAVES,
    SHEET_SESSIONS,
    SHEET_MARKET,
    SHEET_FRIENDS,
    SHEET_FRIEND_REQS,
    SHEET_CHAT,
    SHEET_RANKING,
  ];

  // アクティブなセッションキャッシュを先に破棄
  const sessionSheet = ss.getSheetByName(SHEET_SESSIONS);
  if (sessionSheet && sessionSheet.getLastRow() > 1) {
    const tokens = sessionSheet
      .getRange(2, 1, sessionSheet.getLastRow() - 1, 1)
      .getValues()
      .map(function (r) { return String(r[0] || ''); })
      .filter(Boolean)
      .map(function (t) { return 'sess_' + t; });
    try {
      const cache = CacheService.getScriptCache();
      for (let i = 0; i < tokens.length; i += 100) {
        cache.removeAll(tokens.slice(i, i + 100));
      }
    } catch (_) {}
  }

  targetSheets.forEach(function (name) {
    const sheet = ss.getSheetByName(name);
    if (!sheet) return;
    const lastRow = sheet.getLastRow();
    const lastCol = Math.max(1, sheet.getLastColumn());
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
    }
  });

  Logger.log('スプレッドシートのデータを初期化しました（ヘッダー行は保持）。');
}

