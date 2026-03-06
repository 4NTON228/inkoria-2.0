// components/manga/MangaCard.tsx
"use client";
import Link from "next/link";
import { Manga } from "../../types";
import { Star, Eye, BookOpen } from "lucide-react";

interface MangaCardProps {
  manga: Manga;
}

export function MangaCard({ manga }: MangaCardProps) {
  return (
    <Link href={`/main/manga/${manga.slug}`}>
      <div className="group relative bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
        {/* Обложка */}
        <div className="relative aspect-[3/4] overflow-hidden">
          <img
            src={manga.cover}
            alt={manga.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          {/* Градиент снизу */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

          {/* Жанры */}
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {manga.genres.slice(0, 2).map((g) => (
              <span
                key={g.genre.id}
                className="px-2 py-0.5 text-[10px] font-medium bg-ink-purple/80 text-white rounded-full backdrop-blur-sm"
              >
                {g.genre.name}
              </span>
            ))}
          </div>

          {/* Статус */}
          {manga.status !== "ONGOING" && (
            <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-medium bg-ink-red/80 text-white rounded-full">
              {manga.status}
            </span>
          )}

          {/* Adult badge */}
          {manga.isAdult && (
            <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-bold bg-red-600 text-white rounded">
              18+
            </span>
          )}

          {/* Инфо внизу обложки */}
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <h3 className="text-white font-bold text-sm line-clamp-2 mb-1">
              {manga.title}
            </h3>
            <p className="text-white/70 text-xs">
              {manga.author.penName || manga.author.displayName}
            </p>
          </div>
        </div>

        {/* Метаданные */}
        <div className="p-3 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 text-ink-gold fill-ink-gold" />
            <span className="font-medium">{manga.rating.toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            <span>{manga.views >= 1000 ? `${(manga.views / 1000).toFixed(1)}K` : manga.views}</span>
          </div>
          <div className="flex items-center gap-1">
            <BookOpen className="w-3 h-3" />
            <span>{manga._count.chapters} гл.</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
