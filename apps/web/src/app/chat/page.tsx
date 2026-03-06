'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '../lib/api';

export default function ChatPage() {
  const router = useRouter();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    api.get('/chat/rooms')
      .then(res => {
        // Проверяем что приходит
        console.log('Чаты:', res.data);
        // Если данные приходят как объект с полем data
        if (res.data?.data && Array.isArray(res.data.data)) {
          setRooms(res.data.data);
        } 
        // Если приходит сразу массив
        else if (Array.isArray(res.data)) {
          setRooms(res.data);
        }
        // Если приходит объект с другим полем
        else {
          setRooms([]);
        }
      })
      .catch(() => router.push('/login'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <nav className="border-b border-gray-800 p-4">
        <div className="container mx-auto flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text">
            Inkoria
          </Link>
          <div className="space-x-4">
            <Link href="/catalog" className="hover:text-purple-400">Каталог</Link>
            <Link href="/profile" className="hover:text-purple-400">Профиль</Link>
          </div>
        </div>
      </nav>

      <div className="container mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">Мои чаты</h1>
        
        {loading ? (
          <p>Загрузка...</p>
        ) : rooms.length === 0 ? (
          <p className="text-gray-400">У вас пока нет чатов</p>
        ) : (
          <div className="grid gap-4 max-w-2xl">
            {rooms.map((room: any) => (
              <Link 
                key={room.id}
                href={`/chat/${room.id}`}
                className="bg-gray-800 p-4 rounded-xl hover:bg-gray-700 transition"
              >
                <h3 className="font-bold">{room.name}</h3>
                <p className="text-sm text-gray-400">
                  {room.type === 'DIRECT' ? 'Личный чат' : 
                   room.type === 'GROUP' ? 'Группа' : 
                   room.type === 'MANGA_DISCUSSION' ? 'Обсуждение манги' : 'Чат по жанру'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}