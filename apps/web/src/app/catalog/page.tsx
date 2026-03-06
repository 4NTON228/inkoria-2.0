'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '../lib/api';

export default function CatalogPage() {
  const [manga, setManga] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/manga')
      .then(res => {
        if (res.data?.data) setManga(res.data.data);
        else if (Array.isArray(res.data)) setManga(res.data);
        else setManga([]);
      })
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
            <Link href="/chat" className="hover:text-purple-400">Чаты</Link>
            <Link href="/leaderboard" className="hover:text-purple-400">Лидеры</Link>
            <Link href="/profile" className="hover:text-purple-400">Профиль</Link>
          </div>
        </div>
      </nav>

      <div className="container mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">Каталог манги</h1>
        
        {loading ? (
          <p>Загрузка...</p>
        ) : manga.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 mb-4">Пока нет манги</p>
            <p className="text-sm text-gray-500">Авторы еще не загрузили ни одной манги</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {manga.map((item: any) => (
              <Link key={item.id} href={`/manga/${item.slug}`}>
                <div className="bg-gray-800 rounded-lg overflow-hidden hover:bg-gray-700 transition">
                  <div className="h-48 bg-gray-700"></div>
                  <div className="p-3">
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-sm text-gray-400">Глав: {item._count?.chapters || 0}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}