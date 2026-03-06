'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '../lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const [manga, setManga] = useState([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    Promise.all([
      api.get('/manga?author=me'),
      api.get('/gamify/streak')
    ]).then(([mangaRes, statsRes]) => {
      setManga(mangaRes.data);
      setStats(statsRes.data);
    }).catch(() => {
      router.push('/login');
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen bg-gray-900 text-white p-8">Загрузка...</div>;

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
        <h1 className="text-3xl font-bold mb-6">Дашборд автора</h1>

        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gray-800 p-4 rounded-xl">
            <p className="text-gray-400">Манги</p>
            <p className="text-2xl font-bold">{manga.length}</p>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl">
            <p className="text-gray-400">Всего глав</p>
            <p className="text-2xl font-bold">0</p>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl">
            <p className="text-gray-400">Просмотров</p>
            <p className="text-2xl font-bold">0</p>
          </div>
          <div className="bg-gray-800 p-4 rounded-xl">
            <p className="text-gray-400">Уровень</p>
            <p className="text-2xl font-bold">{stats?.level || 1}</p>
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-xl">
          <h2 className="text-xl font-bold mb-4">Моя манга</h2>
          {manga.length === 0 ? (
            <p className="text-gray-400">У вас пока нет манги</p>
          ) : (
            <div className="space-y-3">
              {manga.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-gray-700 rounded">
                  <span>{item.title}</span>
                  <Link href={`/manga/${item.slug}`} className="text-purple-400 text-sm">
                    Просмотр
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
