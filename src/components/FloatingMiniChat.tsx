import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Minimize2, Sparkles, Maximize2 } from 'lucide-react';
import { ChatMessage, ChatRoom } from '../types/game';
import { sound } from '../utils/audio';

interface FloatingMiniChatProps {
  messages: ChatMessage[];
  onlineCount: number;
  connected: boolean;
  senderName: string;
  senderHr: number;
  onSendMessage: (text: string, id?: string, room?: ChatRoom) => ChatMessage;
  onOpenFullChat: () => void;
}

const MINI_ROOMS: Array<{ id: ChatRoom; label: string }> = [
  { id: 'ALL', label: '全体' },
  { id: 'TALK', label: '雑談' },
  { id: 'GUIDE', label: '攻略情報' },
  { id: 'FARM', label: '周回募集' },
  { id: 'BLESSING', label: '祝福の報告' },
];

const ROOM_TAG: Record<ChatRoom, string> = {
  ALL: '全体',
  TALK: '雑談',
  GUIDE: '攻略',
  FARM: '周回',
  BLESSING: '祝福',
};

export const FloatingMiniChat: React.FC<FloatingMiniChatProps> = ({
  messages,
  onlineCount,
  connected,
  senderName,
  onSendMessage,
  onOpenFullChat,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [room, setRoom] = useState<ChatRoom>('ALL');
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const visibleMessages = messages
    .filter(m => {
      const isBlessingMsg = m.room === 'BLESSING' || Boolean(m.isBlessing);
      if (room === 'BLESSING') return isBlessingMsg;
      if (room === 'ALL') return !isBlessingMsg;
      return (m.room || 'ALL') === room || (m.isSystem && !isBlessingMsg);
    })
    .slice(-35);

  const latestNonBlessing = [...messages]
    .reverse()
    .find(m => m.room !== 'BLESSING' && !m.isBlessing);

  useEffect(() => {
    if (expanded) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [visibleMessages.length, expanded, room]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    sound.playClick();
    setInput('');
    onSendMessage(text, undefined, room);
  };

  if (!expanded) {
    return (
      <div className="fixed bottom-3 left-3 z-40">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setExpanded(true);
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0e0c09]/95 border border-[#c9a44c]/60 shadow-2xl backdrop-blur-md hover:border-[#f0d88d] transition-colors max-w-[270px]"
        >
          <span className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          <MessageSquare className="w-3.5 h-3.5 text-[#dfbc67] shrink-0" />
          <span className="text-[11px] font-bold text-[#f3e4b8] truncate">
            {latestNonBlessing
              ? `${latestNonBlessing.senderName}: ${latestNonBlessing.text}`
              : `オンラインチャット (${onlineCount}人)`}
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-3 left-3 z-40 w-[290px] sm:w-[335px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#0c0a08]/95 border border-[#c9a44c]/55 shadow-2xl backdrop-blur-md flex flex-col overflow-hidden">
      {/* Compact Header */}
      <div className="px-2.5 py-1.5 bg-[#15110b] border-b border-[#c9a44c]/25 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${connected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          <span className="text-[11px] font-bold text-[#f3e4b8] truncate">
            チャット ({onlineCount})
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenFullChat();
            }}
            className="p-1 text-stone-400 hover:text-[#f3e4b8]"
            title="大きなチャットを開く"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setExpanded(false);
            }}
            className="p-1 text-stone-400 hover:text-[#f3e4b8]"
            title="最小化"
          >
            <Minimize2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Horizontally Scrollable Room Tabs */}
      <div className="flex items-center gap-1 px-2 py-1.5 bg-[#100d09] border-b border-[#c9a44c]/20 overflow-x-auto no-scrollbar">
        {MINI_ROOMS.map(r => {
          const active = room === r.id;
          const isBless = r.id === 'BLESSING';
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                sound.playClick();
                setRoom(r.id);
              }}
              className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors flex items-center gap-0.5 ${
                active
                  ? isBless
                    ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 text-slate-950'
                    : 'bg-[#c9a44c] text-stone-950'
                  : isBless
                  ? 'bg-indigo-950/70 text-cyan-300 border border-cyan-500/35 hover:text-cyan-100'
                  : 'bg-stone-900 text-stone-400 border border-stone-800 hover:text-stone-200'
              }`}
            >
              {isBless && <Sparkles className="w-2.5 h-2.5" />}
              <span>{r.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Timeline */}
      <div className="h-[135px] sm:h-[155px] overflow-y-auto px-2.5 py-2 space-y-1.5 text-[11px] bg-black/30">
        {visibleMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-[10px] text-stone-500">
            {room === 'BLESSING'
              ? 'まだ祝福の報告はありません。'
              : `${MINI_ROOMS.find(r => r.id === room)?.label}にメッセージはありません。`}
          </div>
        ) : (
          visibleMessages.map(msg => {
            const isOwn = !msg.isSystem && msg.senderName === senderName;
            const showTag = room === 'ALL' && msg.room && msg.room !== 'ALL' && msg.room !== 'BLESSING';
            if (msg.isBlessing) {
              return (
                <div
                  key={msg.id}
                  className="px-2 py-1 rounded-lg bg-gradient-to-r from-indigo-950/90 via-cyan-950/75 to-fuchsia-950/85 border border-cyan-400/50 text-cyan-100 text-[10px] leading-snug"
                >
                  <span className="font-black text-cyan-300 mr-1">[祝福]</span>
                  {msg.text}
                </div>
              );
            }
            if (msg.isSystem) {
              return (
                <div
                  key={msg.id}
                  className="px-2 py-1 rounded bg-amber-950/40 border border-amber-700/35 text-amber-200 text-[10px] leading-snug"
                >
                  {msg.text}
                </div>
              );
            }
            return (
              <div key={msg.id} className="leading-snug break-words">
                <span className={`font-bold mr-1 ${isOwn ? 'text-amber-300' : 'text-sky-300'}`}>
                  {msg.senderName}
                </span>
                <span className="text-[9px] text-stone-500 font-mono mr-1">
                  HR{msg.senderHr}
                </span>
                {showTag && (
                  <span className="text-[9px] px-1 py-0 mr-1 rounded bg-indigo-950/80 border border-indigo-500/40 text-indigo-300 font-bold">
                    #{ROOM_TAG[msg.room!]}
                  </span>
                )}
                <span className="text-stone-100">{msg.text}</span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Send Input */}
      <form onSubmit={handleSubmit} className="p-1.5 border-t border-[#c9a44c]/25 bg-[#0e0c09] flex items-center gap-1.5">
        <input
          type="text"
          maxLength={200}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={`#${MINI_ROOMS.find(r => r.id === room)?.label} に送信…`}
          className="flex-1 min-w-0 bg-stone-950 border border-stone-700 rounded-lg px-2 py-1 text-[11px] text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-[#d4af57]"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="p-1.5 rounded-lg bg-[#c9a44c] hover:bg-[#e1be68] disabled:opacity-40 text-stone-950 shrink-0"
          aria-label="送信"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
