'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '../../../../lib/api';

export default function ReaderPage() {
  const { mangaId, chapter } = useParams();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/manga/${mangaId}/chapters/${chapter}`)
      .then(res => setPages(res.data.pages || []))
      .finally(() => setLoading(false));
  }, [mangaId, chapter]);

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="fixed top-0 left-0 right-0 bg-gray-900 p-4 z-10">
        <div className="container mx-auto flex justify-between items-center">
          <Link href={`/manga/${mangaId}`} className="text-purple-400">
            ← Назад к манге
          </Link>
          <span className="text-lg">Глава {chapter}</span>
        </div>
      </div>

      <div className="container mx-auto pt-20 pb-10">
        {loading ? (
          <p className="text-center">Загрузка...</p>
        ) : (
          <div className="flex flex-col items-center gap-4">
            {pages.map((page: string, i: number) => (
              <img 
                key={i} 
                src={page} 
                alt={`Страница ${i+1}`}
                className="max-w-full"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
