'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../lib/api';

export default function LeaderboardPage() {
  const [users, setUsers] = useState([]);
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/gamify/leaderboard?period=${period}`)
      .then(res => {
        if (res.data?.data) setUsers(res.data.data);
        else if (Array.isArray(res.data)) setUsers(res.data);
        else setUsers([]);
      })
      .finally(() => setLoading(false));
  }, [period]);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <nav className="border-b border-gray-800 p-4">
        <div className="container mx-auto flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text">
            Inkoria
          </Link>
          <div className="space-x-4">
            <Link href="/catalog" className="hover:text-purple-400">Каталог</Link>
            <Link href="/chat" className="hover:text-purple-400">Чаты</Link>
            <Link href="/profile" className="hover:text-purple-400">Профиль</Link>
          </div>
        </div>
      </nav>

      <div className="container mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">Таблица лидеров</h1>

        <div className="flex gap-2 mb-6">
          <button 
            onClick={() => setPeriod('week')}
            className={`px-4 py-2 rounded ${period === 'week' ? 'bg-purple-600' : 'bg-gray-800'}`}
          >
            Неделя
          </button>
          <button 
            onClick={() => setPeriod('month')}
            className={`px-4 py-2 rounded ${period === 'month' ? 'bg-purple-600' : 'bg-gray-800'}`}
          >
            Месяц
          </button>
          <button 
            onClick={() => setPeriod('all')}
            className={`px-4 py-2 rounded ${period === 'all' ? 'bg-purple-600' : 'bg-gray-800'}`}
          >
            Всё время
          </button>
        </div>

        {loading ? (
          <p>Загрузка...</p>
        ) : users.length === 0 ? (
          <p className="text-gray-400">Пока нет участников</p>
        ) : (
          <div className="bg-gray-800 rounded-xl overflow-hidden">
            {users.map((user: any, i: number) => (
              <div key={user.id} className="flex items-center p-4 border-b border-gray-700 last:border-0">
                <span className="w-8 text-2xl font-bold text-gray-500">#{i+1}</span>
                <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center mr-4">
                  {user.username?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="font-bold">{user.displayName || user.username}</p>
                  <p className="text-sm text-gray-400">Уровень {user.level}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{user.xp} XP</p>
                  <p className="text-sm text-gray-400">{user._count?.badges || 0} бейджей</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}