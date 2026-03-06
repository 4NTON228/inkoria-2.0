'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import io from 'socket.io-client';
import api from '../../lib/api';

export default function ChatRoomPage() {
  const { id } = useParams();
  const router = useRouter();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef<any>(null);
  const messagesEndRef = useRef<any>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    // Загружаем информацию о комнате
    api.get(`/chat/rooms/${id}`)
      .then(res => setRoom(res.data))
      .catch(() => router.push('/chat'));

    // Загружаем историю сообщений
    api.get(`/chat/rooms/${id}/messages`)
      .then(res => setMessages(res.data))
      .finally(() => setLoading(false));

    // Подключаемся к WebSocket
    socketRef.current = io('http://localhost:3001', {
      auth: { token }
    });

    socketRef.current.emit('join_room', { roomId: id });

    socketRef.current.on('new_message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, [id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim()) return;

    socketRef.current.emit('send_message', {
      roomId: id,
      content: newMessage
    });

    setNewMessage('');
  };

  if (loading) return <div className="min-h-screen bg-gray-900 text-white p-8">Загрузка...</div>;

  return (
    <div className="h-screen bg-gray-900 text-white flex flex-col">
      {/* Шапка */}
      <div className="border-b border-gray-800 p-4">
        <div className="container mx-auto flex items-center gap-4">
          <Link href="/chat" className="text-purple-400 hover:text-purple-300">
            ← Назад
          </Link>
          <h1 className="text-xl font-bold">{room?.name || 'Чат'}</h1>
        </div>
      </div>

      {/* Сообщения */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg: any) => (
          <div key={msg.id} className="flex gap-3">
            <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
              {msg.user?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-sm text-gray-400">{msg.user?.username}</p>
              <p className="bg-gray-800 p-3 rounded-lg">{msg.content}</p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Ввод сообщения */}
      <div className="border-t border-gray-800 p-4">
        <div className="container mx-auto flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            className="flex-1 bg-gray-800 text-white p-3 rounded-lg"
            placeholder="Введите сообщение..."
          />
          <button
            onClick={sendMessage}
            className="bg-purple-600 px-6 py-3 rounded-lg hover:bg-purple-700"
          >
            Отправить
          </button>
        </div>
      </div>
    </div>
  );
}