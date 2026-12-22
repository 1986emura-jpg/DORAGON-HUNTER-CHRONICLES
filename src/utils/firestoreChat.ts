import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseReady,
  OperationType,
} from '../firebase';
import { ChatMessage, ChatRoom } from '../types/game';

const ALLOWED_ROOMS = new Set<ChatRoom>(['ALL', 'TALK', 'GUIDE', 'FARM', 'BLESSING']);

/**
 * Subscribe to real-time Firestore chat messages for a given room.
 * Uses a single-field where('room', '==', room) query + client-side sort by timestamp
 * so no composite Firestore index is required.
 */
export function subscribeFirestoreChat(
  room: ChatRoom,
  onMessages: (messages: ChatMessage[]) => void
): () => void {
  if (!isFirebaseReady() || !db || !auth?.currentUser) {
    return () => {};
  }
  const safeRoom: ChatRoom = ALLOWED_ROOMS.has(room) ? room : 'ALL';
  const q = query(
    collection(db, 'chatMessages'),
    where('isPublic', '==', true),
    where('room', '==', safeRoom),
    limit(80)
  );

  try {
    return onSnapshot(
      q,
      snapshot => {
        const list: ChatMessage[] = [];
        snapshot.forEach(docSnap => {
          const d = docSnap.data();
          if (!d || typeof d.text !== 'string') return;
          const msgRoom: ChatRoom = ALLOWED_ROOMS.has(d.room as ChatRoom) ? (d.room as ChatRoom) : 'ALL';
          list.push({
            id: typeof d.id === 'string' ? d.id : docSnap.id,
            senderName: typeof d.senderName === 'string' ? d.senderName : '名無しの狩人',
            senderHr: typeof d.senderHr === 'number' ? d.senderHr : 1,
            text: d.text,
            timestamp: typeof d.timestamp === 'number' ? d.timestamp : Date.now(),
            source: 'CHAT',
            room: msgRoom,
            isBlessing: Boolean(d.isBlessing),
            isSystem: Boolean(d.isBlessing),
          });
        });
        list.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        onMessages(list.slice(-80));
      },
      err => {
        // Non-fatal fallback: keep WebSocket chat running smoothly even if Firestore denies/offline
        console.warn('[firestoreChat] onSnapshot warning:', err?.message || err);
      }
    );
  } catch (err) {
    console.warn('[firestoreChat] subscribe error:', err);
    return () => {};
  }
}

export async function sendFirestoreChatMessage(msg: ChatMessage): Promise<boolean> {
  if (!isFirebaseReady() || !db || !auth?.currentUser) return false;
  const user = auth.currentUser;
  if (!user.emailVerified) return false;

  const safeId = (msg.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  const safeRoom: ChatRoom = ALLOWED_ROOMS.has(msg.room as ChatRoom) ? (msg.room as ChatRoom) : 'ALL';
  const safeName = (msg.senderName || '名無しの狩人').trim().slice(0, 40) || '名無しの狩人';
  const safeHr = Math.max(1, Math.min(9999, Math.floor(Number(msg.senderHr) || 1)));
  const safeText = (msg.text || '').trim().slice(0, 400);
  if (!safeText) return false;

  const ref = doc(db, 'chatMessages', safeId);
  try {
    await setDoc(ref, {
      id: safeId,
      authorUid: user.uid,
      senderName: safeName,
      senderHr: safeHr,
      text: safeText,
      room: safeRoom,
      timestamp: Math.max(1, Math.min(9999999999999, Math.floor(msg.timestamp || Date.now()))),
      isPublic: true,
      isBlessing: Boolean(msg.isBlessing),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.CREATE, `chatMessages/${safeId}`);
    } catch {
      // Do not break WebSocket fallback chat
    }
    return false;
  }
}
