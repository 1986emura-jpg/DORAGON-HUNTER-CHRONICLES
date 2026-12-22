import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Radio, Hash } from 'lucide-react';
import { ChatMessage, ChatRoom } from '../types/game';
import { sound } from '../utils/audio';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseReady } from '../firebase';
import { subscribeFirestoreChat } from '../utils/firestoreChat';

interface ChatViewProps {
  messages: ChatMessage[];
  onlineCount: number;
  connected: boolean;
  senderName: string;
  senderHr: number;
  onSendMessage: (text: string, id?: string, room?: ChatRoom) => ChatMessage;
  onFirestoreMessages?: (msgs: ChatMessage[]) => void;
}

const ROOMS: Array<{ id: ChatRoom; label: string; desc: string }> = [
  { id: 'ALL', label: '全体', desc: '全体トーク（祝福の報告は専用タブのみに表示）' },
  { id: 'TALK', label: '雑談', desc: '自由な交流スペース' },
  { id: 'GUIDE', label: '攻略情報', desc: '装備・ボス攻略の共有' },
  { id: 'FARM', label: '周回募集', desc: 'クエスト・ダンジョン周回仲間探し' },
  { id: 'BLESSING', label: '祝福の報告', desc: '固有スキル・武器・防具・スキル・カジノ大勝利の自動報告' },
];

const ROOM_BADGE: Record<ChatRoom, string> = {
  ALL: '全体',
  BLESSING: '祝福の報告',
  FARM: '周回募集',
  GUIDE: '攻略情報',
  TALK: '雑談',
};

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onlineCount,
  connected,
  senderName,
  senderHr,
  onSendMessage,
  onFirestoreMessages,
}) => {
  const [activeRoom, setActiveRoom] = useState<ChatRoom>('ALL');
  const [input, setInput] = useState('');
  const [fbReady, setFbReady] = useState<boolean>(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onFirestoreMessages || !isFirebaseReady() || !auth) {
      setFbReady(false);
      return;
    }
    let unsubChat: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, user => {
      if (unsubChat) {
        unsubChat();
        unsubChat = null;
      }
      if (user) {
        setFbReady(true);
        unsubChat = subscribeFirestoreChat(activeRoom, onFirestoreMessages);
      } else {
        setFbReady(false);
      }
    });
    return () => {
      if (unsubChat) unsubChat();
      unsubAuth();
    };
  }, [activeRoom, onFirestoreMessages]);

  const visibleMessages = messages.filter(m => {
    const isBlessingMsg = m.room === 'BLESSING' || Boolean(m.isBlessing);
    if (activeRoom === 'BLESSING') return isBlessingMsg;
    if (isBlessingMsg) return false;
    return (m.room || 'ALL') === activeRoom || Boolean(m.isSystem);
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [visibleMessages.length, activeRoom]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    sound.playClick();
    setInput('');
    onSendMessage(text, undefined, activeRoom);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 py-6 space-y-4">
      <div className="royal-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-[#dfbc67]">
            <MessageSquare className="w-4 h-4" />
            <span>ONLINE FARMING CHAT</span>
          </div>
          <h1 className="text-2xl font-black font-serif royal-text-gold">周回オンラインチャット</h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {fbReady && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/50 bg-amber-950/50 text-amber-200 text-[11px] font-bold">
              ⚡ Firebase超高速同期中
            </span>
          )}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold ${
              connected
                ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300'
                : 'bg-rose-950/60 border-rose-600/50 text-rose-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{connected ? `${onlineCount}人 オンライン` : '再接続中…'}</span>
          </div>
        </div>
      </div>

      {/* Room Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {ROOMS.map(room => (
          <button
            key={room.id}
            type="button"
            onClick={() => {
              sound.playClick();
              setActiveRoom(room.id);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 transition-all ${
              activeRoom === room.id
                ? 'bg-[#c9a44c] text-stone-950 border-[#f5e3b0]'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-[#c9a44c]/50'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            <span>{room.label}</span>
          </button>
        ))}
      </div>

      {/* Chat Timeline */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden h-[520px] sm:h-[580px]">
        <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 text-[11px] text-slate-400">
          {ROOMS.find(r => r.id === activeRoom)?.desc}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-950/35">
          {visibleMessages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              このルームにはまだ投稿がありません。気軽に話しかけてみましょう！
            </div>
          ) : (
            visibleMessages.map(msg => {
              const isOwn = !msg.isSystem && msg.senderName === senderName;
              const rTag = msg.room && msg.room !== 'ALL' ? ROOM_BADGE[msg.room] : null;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.isSystem ? 'items-center' : isOwn ? 'items-end' : 'items-start'
                  }`}
                >
                  {msg.isSystem ? (
                    <div
                      className={`max-w-[94%] px-3.5 py-2 rounded-xl text-xs text-center ${
                        msg.isBlessing
                          ? 'rarity-inf-card text-cyan-50 font-bold'
                          : 'bg-amber-950/40 border border-amber-700/40 text-amber-200'
                      }`}
                    >
                      {msg.isBlessing && (
                        <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded rarity-inf-badge text-[10px] font-black align-middle">
                          祝福
                        </span>
                      )}
                      <span>{msg.text}</span>
                    </div>
                  ) : (
                    <div className={`max-w-[85%] flex flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}>
                      <div className="flex items-center gap-1.5 text-[11px] px-1">
                        <span className="font-bold text-slate-200">{msg.senderName}</span>
                        <span className="text-amber-400 font-mono text-[10px]">HR{msg.senderHr}</span>
                        {rTag && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-500/40 text-indigo-300 font-bold">
                            #{rTag}
                          </span>
                        )}
                        <span className="text-slate-500 font-mono text-[10px]">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div
                        className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed break-words shadow-sm ${
                          isOwn
                            ? 'bg-amber-400 text-slate-950 font-medium rounded-tr-sm'
                            : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-tl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2">
          <input
            type="text"
            maxLength={500}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={`#${ROOMS.find(r => r.id === activeRoom)?.label} に投稿…`}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs rounded-xl shrink-0 flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>送信</span>
          </button>
        </form>
      </div>
    </div>
  );
};
