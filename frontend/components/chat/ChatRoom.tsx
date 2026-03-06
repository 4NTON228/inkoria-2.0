// components/chat/ChatRoom.tsx
"use client";
import { useState, useEffect, useRef } from "react";
import { useChatStore, ChatMessage } from "../../store/chatStore";
import { useAuthStore } from "../../store/authStore";
import { getSocket } from "../../lib/socket";
import { Send, Reply, ArrowDown, Crown } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";

interface ChatRoomProps {
  roomId: string;
}

export function ChatRoom({ roomId }: ChatRoomProps) {
  const [input, setInput] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { messages, onlineUsers, typingUsers, addMessage, setMessages, setOnlineUsers, addOnlineUser, removeOnlineUser, setTyping } = useChatStore();
  const { user } = useAuthStore();
  const socket = getSocket();

  const roomMessages = messages[roomId] || [];
  const roomOnline = onlineUsers[roomId] || [];
  const roomTyping = (typingUsers[roomId] || []).filter((id) => id !== user?.id);

  // Socket listeners
  useEffect(() => {
    if (!socket || !roomId) return;

    socket.emit("join_room", { roomId });

    const handleHistory = (msgs: ChatMessage[]) => setMessages(roomId, msgs);
    const handleNewMessage = (msg: ChatMessage) => addMessage(roomId, msg);
    const handleOnlineUsers = ({ users }: { users: string[] }) => setOnlineUsers(roomId, users);
    const handleUserOnline = ({ userId }: { userId: string }) => addOnlineUser(roomId, userId);
    const handleUserOffline = ({ userId }: { userId: string }) => removeOnlineUser(roomId, userId);
    const handleTyping = ({ userId }: { userId: string }) => setTyping(roomId, userId, true);
    const handleStopTyping = ({ userId }: { userId: string }) => setTyping(roomId, userId, false);

    socket.on("message_history", handleHistory);
    socket.on("new_message", handleNewMessage);
    socket.on("online_users", handleOnlineUsers);
    socket.on("user_online", handleUserOnline);
    socket.on("user_offline", handleUserOffline);
    socket.on("user_typing", handleTyping);
    socket.on("user_stopped_typing", handleStopTyping);

    return () => {
      socket.emit("leave_room", { roomId });
      socket.off("message_history", handleHistory);
      socket.off("new_message", handleNewMessage);
      socket.off("online_users", handleOnlineUsers);
      socket.off("user_online", handleUserOnline);
      socket.off("user_offline", handleUserOffline);
      socket.off("user_typing", handleTyping);
      socket.off("user_stopped_typing", handleStopTyping);
    };
  }, [socket, roomId]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [roomMessages.length]);

  // Scroll detection
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      setShowScrollBtn(scrollHeight - scrollTop - clientHeight > 100);
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  const sendMessage = () => {
    if (!input.trim() || !socket) return;

    socket.emit("send_message", {
      roomId,
      content: input.trim(),
      replyToId: replyTo?.id,
    });

    setInput("");
    setReplyTo(null);
    socket.emit("typing_stop", { roomId });
  };

  const handleInputChange = (value: string) => {
    setInput(value);

    if (!socket) return;
    socket.emit("typing_start", { roomId });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing_stop", { roomId });
    }, 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="px-4 py-3 border-b flex items-center justify-between bg-gray-50">
        <div>
          <h3 className="font-semibold text-sm">Чат</h3>
          <p className="text-xs text-gray-500">{roomOnline.length} онлайн</p>
        </div>
        <div className="flex -space-x-1">
          {roomOnline.slice(0, 5).map((_, i) => (
            <div key={i} className="w-6 h-6 rounded-full bg-ink-purple/20 border-2 border-white" />
          ))}
          {roomOnline.length > 5 && (
            <span className="text-xs text-gray-500 ml-2">+{roomOnline.length - 5}</span>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={containerRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {roomMessages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} isOwn={msg.user.id === user?.id} onReply={() => setReplyTo(msg)} />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      {roomTyping.length > 0 && (
        <div className="px-4 py-1 text-xs text-gray-400 animate-pulse">
          Кто-то печатает...
        </div>
      )}

      {/* Scroll to bottom */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-20 right-4 p-2 bg-ink-purple text-white rounded-full shadow-lg hover:bg-ink-purple/90"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Reply preview */}
      {replyTo && (
        <div className="px-4 py-2 bg-gray-50 border-t flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <Reply className="w-3 h-3 text-ink-purple" />
            <span className="text-gray-500">Ответ для</span>
            <span className="font-medium">{replyTo.user.username}</span>
            <span className="text-gray-400 truncate max-w-[200px]">{replyTo.content}</span>
          </div>
          <button onClick={() => setReplyTo(null)} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Написать сообщение..."
            className="flex-1 px-4 py-2 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-ink-purple/30"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            className="p-2 bg-ink-purple text-white rounded-full disabled:opacity-50 hover:bg-ink-purple/90 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Отдельный компонент сообщения ──
function MessageBubble({ message, isOwn, onReply }: { message: ChatMessage; isOwn: boolean; onReply: () => void }) {
  return (
    <div className={`flex gap-2 ${isOwn ? "flex-row-reverse" : ""}`}>
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold ${
        message.user.isVIP ? "ring-2 ring-ink-gold" : ""
      } bg-ink-purple/10 text-ink-purple`}>
        {message.user.avatar ? (
          <img src={message.user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
        ) : (
          message.user.username[0].toUpperCase()
        )}
      </div>

      <div className={`max-w-[70%] ${isOwn ? "items-end" : "items-start"}`}>
        {/* Username + level */}
        <div className={`flex items-center gap-1.5 mb-0.5 ${isOwn ? "justify-end" : ""}`}>
          <span className="text-xs font-medium text-gray-700">
            {message.user.displayName || message.user.username}
          </span>
          {message.user.isVIP && <Crown className="w-3 h-3 text-ink-gold" />}
          <span className="text-[10px] text-ink-purple font-medium">Ур.{message.user.level}</span>
          <span className="text-[10px] text-gray-400">
            {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true, locale: ru })}
          </span>
        </div>

        {/* Reply context */}
        {message.replyTo && (
          <div className="mb-1 pl-2 border-l-2 border-ink-purple/30 text-xs text-gray-400">
            <span className="font-medium">{message.replyTo.user.username}:</span>{" "}
            <span className="truncate">{message.replyTo.content}</span>
          </div>
        )}

        {/* Content */}
        <div
          className={`px-3 py-2 rounded-2xl text-sm ${
            isOwn
              ? "bg-ink-purple text-white rounded-br-sm"
              : "bg-gray-100 text-gray-800 rounded-bl-sm"
          }`}
          onClick={onReply}
        >
          {message.content}
        </div>
      </div>
    </div>
  );
}
