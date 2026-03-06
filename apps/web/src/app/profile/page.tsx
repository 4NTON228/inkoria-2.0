'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '../lib/api';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    Promise.all([
      api.get('/auth/me'),
      api.get('/gamify/streak')
    ]).then(([userRes, streakRes]) => {
      setUser(userRes.data);
      setStats(streakRes.data);
    }).catch((error) => {
      console.error('Ошибка загрузки профиля:', error);
      router.push('/login');
    }).finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return <div className="min-h-screen bg-gray-900 text-white p-8">Загрузка...</div>;
  }

  const xpProgress = stats?.xpToNextLevel && stats?.xp ? 
    Math.round((stats.xp / stats.xpToNextLevel) * 100) : 0;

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
            <Link href="/leaderboard" className="hover:text-purple-400">Лидеры</Link>
          </div>
        </div>
      </nav>

      <div className="container mx-auto p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">Профиль</h1>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-gray-800 p-6 rounded-xl">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-20 h-20 bg-purple-600 rounded-full flex items-center justify-center text-3xl">
                  {user?.username?.[0]?.toUpperCase() || '?'}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{user?.displayName || user?.username || 'Пользователь'}</h2>
                  <p className="text-gray-400">@{user?.username || 'username'}</p>
                </div>
              </div>

              <div className="space-y-3">
                <p><span className="text-gray-400">Email:</span> {user?.email || 'не указан'}</p>
                <p><span className="text-gray-400">Роль:</span> {user?.role || 'user'}</p>
                <p><span className="text-gray-400">Дата регистрации:</span> {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'не указана'}</p>
              </div>
            </div>

            <div className="bg-gray-800 p-6 rounded-xl">
              <h3 className="text-xl font-bold mb-4">Статистика</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-gray-400">Уровень</p>
                  <p className="text-2xl font-bold">{stats?.level || 1}</p>
                </div>
                <div>
                  <p className="text-gray-400">XP</p>
                  <p className="text-2xl font-bold">{stats?.xp || 0}</p>
                  {stats?.xpToNextLevel && (
                    <div className="w-full bg-gray-700 h-2 rounded mt-2">
                      <div 
                        className="bg-purple-600 h-2 rounded" 
                        style={{ width: xpProgress + '%' }}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-gray-400">Стрик</p>
                  <p className="text-2xl font-bold">{stats?.currentDays || 0} дней</p>
                  <p className="text-sm text-gray-400">Макс: {stats?.maxDays || 0}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
