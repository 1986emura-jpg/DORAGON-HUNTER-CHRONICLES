import { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, ChatRoom, LeaderboardEntry, MarketListing } from '../types/game';

export function useOnlineSync() {
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [ranking, setRanking] = useState<LeaderboardEntry[]>([]);
  const [friendUpdateTick, setFriendUpdateTick] = useState<number>(0);
  const [pvpUpdateTick, setPvpUpdateTick] = useState<number>(0);
  const [connected, setConnected] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);

  const connect = useCallback(() => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'INIT_STATE') {
            setOnlineCount(data.payload.onlineCount || 1);
            if (Array.isArray(data.payload.messages)) {
              setMessages(data.payload.messages);
            }
            if (Array.isArray(data.payload.listings)) {
              setListings(data.payload.listings);
            }
            if (Array.isArray(data.payload.ranking)) {
              setRanking(data.payload.ranking);
            }
          } else if (data.type === 'INIT_MESSAGES') {
            if (Array.isArray(data.payload.messages)) {
              setMessages(data.payload.messages);
            }
          } else if (data.type === 'ONLINE_COUNT') {
            setOnlineCount(data.payload.onlineCount || 1);
          } else if (data.type === 'NEW_CHAT_MESSAGE') {
            const incoming: ChatMessage = data.payload;
            setMessages((prev) => {
              if (prev.some(m => m.id === incoming.id)) return prev;
              return [...prev, incoming].slice(-200);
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
    return msg;
  };

  return {
    onlineCount,
    messages,
    listings,
    setListings,
    ranking,
    setRanking,
    friendUpdateTick,
    pvpUpdateTick,
    connected,
    sendChatMessage,
  };
}
