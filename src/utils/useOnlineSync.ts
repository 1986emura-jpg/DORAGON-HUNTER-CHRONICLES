import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChatMessage,
  ChatRoom,
  LeaderboardEntry,
  MarketListing,
  RtPvpInvite,
  RtPvpLobbyPlayer,
  RtPvpRoomState,
  WorldNewsItem,
  WorldRaidStatePayload,
} from '../types/game';
import { sendFirestoreChatMessage } from './firestoreChat';

const CHAT_CACHE_KEY = 'dhc_chat_history_v2';

function trimChatMessages(list: ChatMessage[]): ChatMessage[] {
  const map = new Map<string, ChatMessage>();
  for (const m of list) {
    if (m && m.id && typeof m.text === 'string' && m.text.trim()) {
      map.set(m.id, m);
    }
  }
  const sorted = [...map.values()].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  const normal: ChatMessage[] = [];
  const blessing: ChatMessage[] = [];
  for (const m of sorted) {
    if (m.room === 'BLESSING' || m.isBlessing) blessing.push(m);
    else normal.push(m);
  }
  return [...normal.slice(-1000), ...blessing.slice(-250)].sort(
    (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
  );
}

function loadCachedMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? trimChatMessages(parsed) : [];
  } catch {
    return [];
  }
}

export function useOnlineSync() {
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadCachedMessages());
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [ranking, setRanking] = useState<LeaderboardEntry[]>([]);
  const [friendUpdateTick, setFriendUpdateTick] = useState<number>(0);
  const [pvpUpdateTick, setPvpUpdateTick] = useState<number>(0);
  const [guildUpdateTick, setGuildUpdateTick] = useState<number>(0);
  const [mailUpdateTick, setMailUpdateTick] = useState<number>(0);
  const [lastMailEvent, setLastMailEvent] = useState<{
    recipientName?: string;
    senderName?: string;
    mailType?: string;
    timestamp: number;
  } | null>(null);
  const [arenaLiveData, setArenaLiveData] = useState<any | null>(null);
  const [raidLiveData, setRaidLiveData] = useState<WorldRaidStatePayload | null>(null);
  const [wsWorldNews, setWsWorldNews] = useState<WorldNewsItem[]>([]);
  const [connected, setConnected] = useState<boolean>(false);

  // Real-time PvP state (shared single WebSocket so onlineCount is never double-counted)
  const [rtLobby, setRtLobby] = useState<RtPvpLobbyPlayer[]>([]);
  const [rtQueueCount, setRtQueueCount] = useState<number>(0);
  const [rtRoom, setRtRoom] = useState<RtPvpRoomState | null>(null);
  const [rtRoomCode, setRtRoomCode] = useState<string | null>(null);
  const [rtInvite, setRtInvite] = useState<RtPvpInvite | null>(null);
  const [rtError, setRtError] = useState<string | null>(null);
  const [rtNotice, setRtNotice] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const authTokenRef = useRef<string | null>(null);

  const connect = useCallback(() => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        if (authTokenRef.current) {
          ws.send(JSON.stringify({ type: 'RTPVP_AUTH', token: authTokenRef.current }));
        } else {
          ws.send(JSON.stringify({ type: 'RTPVP_LOBBY_REQUEST' }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'INIT_STATE') {
            setOnlineCount(data.payload.onlineCount || 1);
            if (Array.isArray(data.payload.messages)) {
              setMessages(prev => {
                const merged = trimChatMessages([...prev, ...data.payload.messages]);
                try { localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(merged)); } catch {}
                return merged;
              });
            }
            if (Array.isArray(data.payload.listings)) {
              setListings(data.payload.listings);
            }
            if (Array.isArray(data.payload.ranking)) {
              setRanking(data.payload.ranking);
            }
          } else if (data.type === 'INIT_MESSAGES') {
            if (Array.isArray(data.payload.messages)) {
              setMessages(prev => {
                const merged = trimChatMessages([...prev, ...data.payload.messages]);
                try { localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(merged)); } catch {}
                return merged;
              });
            }
          } else if (data.type === 'ONLINE_COUNT') {
            setOnlineCount(data.payload.onlineCount || 1);
          } else if (data.type === 'NEW_CHAT_MESSAGE') {
            const incoming: ChatMessage = data.payload;
            setMessages(prev => {
              if (prev.some(m => m.id === incoming.id)) return prev;
              const merged = trimChatMessages([...prev, incoming]);
              try { localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(merged)); } catch {}
              return merged;
            });
          } else if (data.type === 'MARKET_UPDATE') {
            if (Array.isArray(data.payload.listings)) {
              setListings(data.payload.listings);
            }
          } else if (data.type === 'LEADERBOARD_UPDATE') {
            if (Array.isArray(data.payload.ranking)) {
              setRanking(data.payload.ranking);
            }
          } else if (data.type === 'FRIEND_UPDATE') {
            setFriendUpdateTick(t => t + 1);
          } else if (data.type === 'PVP_UPDATE') {
            setPvpUpdateTick(t => t + 1);
          } else if (data.type === 'GUILD_UPDATE') {
            setGuildUpdateTick(t => t + 1);
          } else if (data.type === 'MAIL_UPDATE') {
            setLastMailEvent(data.payload || { timestamp: Date.now() });
            setMailUpdateTick(t => t + 1);
          } else if (data.type === 'ARENA_UPDATE') {
            setArenaLiveData(data.payload || null);
          } else if (data.type === 'RAID_UPDATE') {
            setRaidLiveData(data.payload || null);
          } else if (data.type === 'WORLD_NEWS' && data.payload?.item) {
            const incoming = data.payload.item as WorldNewsItem;
            setWsWorldNews(prev => [incoming, ...prev.filter(x => x.id !== incoming.id)].slice(0, 15));
          } else if (data.type === 'RTPVP_LOBBY_STATE') {
            if (Array.isArray(data.payload?.onlinePlayers)) {
              setRtLobby(data.payload.onlinePlayers);
            }
            setRtQueueCount(Number(data.payload?.queueCount) || 0);
          } else if (data.type === 'RTPVP_ROOM_CREATED') {
            setRtRoomCode(data.payload?.code || null);
            setRtError(null);
          } else if (data.type === 'RTPVP_ROOM_UPDATE') {
            const nextRoom = data.payload as RtPvpRoomState;
            setRtRoom(nextRoom);
            if (nextRoom?.status === 'ACTIVE') {
              setRtRoomCode(null);
              setRtInvite(null);
              setRtNotice(null);
              setRtError(null);
            }
          } else if (data.type === 'RTPVP_INVITE_RECEIVED') {
            setRtInvite(data.payload as RtPvpInvite);
          } else if (data.type === 'RTPVP_INVITE_SENT') {
            setRtNotice(`${data.payload?.targetName || '相手'} に挑戦状を送りました！`);
          } else if (data.type === 'RTPVP_ERROR') {
            setRtError(data.payload?.message || 'リアルタイム対戦エラーが発生しました。');
          }
        } catch (e) {
          console.error('WS message error:', e);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        reconnectTimeoutRef.current = window.setTimeout(() => {
          connect();
        }, 3000);
      };

      ws.onerror = () => {
        setConnected(false);
      };
    } catch (e) {
      console.error('WS init error:', e);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [connect]);

  const sendRtEvent = useCallback((type: string, payload: Record<string, unknown> = {}) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, ...payload }));
    } else {
      setRtError('サーバーとのリアルタイム接続が切断されています。再接続をお待ちください。');
    }
  }, []);

  const setRtAuthToken = useCallback((token: string | null) => {
    authTokenRef.current = token;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'RTPVP_AUTH', token: token || '' }));
    }
    if (!token) {
      setRtRoom(null);
      setRtRoomCode(null);
      setRtInvite(null);
      setRtNotice(null);
    }
  }, []);

  const clearRtRoom = useCallback(() => setRtRoom(null), []);
  const clearRtRoomCode = useCallback(() => setRtRoomCode(null), []);
  const clearRtInvite = useCallback(() => setRtInvite(null), []);
  const clearRtError = useCallback(() => setRtError(null), []);
  const clearRtNotice = useCallback(() => setRtNotice(null), []);

  const mergeExternalMessages = useCallback((incomingList: ChatMessage[]) => {
    if (!Array.isArray(incomingList) || incomingList.length === 0) return;
    setMessages(prev => {
      const merged = trimChatMessages([...prev, ...incomingList]);
      try { localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(merged)); } catch {}
      return merged;
    });
  }, []);

  const sendChatMessage = (
    senderName: string,
    senderHr: number,
    text: string,
    id?: string,
    room: ChatRoom = 'ALL'
  ): ChatMessage => {
    const msgId = id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const msg: ChatMessage = {
      id: msgId,
      senderName,
      senderHr,
      text,
      timestamp: Date.now(),
      source: 'CHAT',
      room,
    };
    // 0ms optimistic local append + persist immediately
    setMessages(prev => {
      if (prev.some(m => m.id === msgId)) return prev;
      const merged = trimChatMessages([...prev, msg]);
      try { localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(merged)); } catch {}
      return merged;
    });
    // Dual-sync via WebSocket (always) and Firestore (when signed into Google)
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'CHAT_MESSAGE',
        id: msgId,
        senderName,
        senderHr,
        text,
        room,
      }));
    }
    void sendFirestoreChatMessage(msg);
    return msg;
  };

  return {
    onlineCount,
    messages,
    mergeExternalMessages,
    listings,
    setListings,
    ranking,
    setRanking,
    friendUpdateTick,
    pvpUpdateTick,
    guildUpdateTick,
    mailUpdateTick,
    lastMailEvent,
    arenaLiveData,
    raidLiveData,
    wsWorldNews,
    connected,
    sendChatMessage,
    rtLobby,
    rtQueueCount,
    rtRoom,
    rtRoomCode,
    rtInvite,
    rtError,
    rtNotice,
    sendRtEvent,
    setRtAuthToken,
    clearRtRoom,
    clearRtRoomCode,
    clearRtInvite,
    clearRtError,
    clearRtNotice,
  };
}
