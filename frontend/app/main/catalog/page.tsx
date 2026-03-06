// app/main/catalog/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "../../../lib/api";
import { Manga, Genre } from "../../../types";
import { MangaCard } from "../../../components/manga/MangaCard";
import { Search, Filter, ChevronDown } from "lucide-react";

export default function CatalogPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [manga, setManga] = useState<Manga[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [activeGenre, setActiveGenre] = useState(searchParams.get("genre") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "createdAt");
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get("/user/achievements").then(() => {}).catch(() => {});
    // Fetch genres
    api.get("/manga?limit=1").catch(() => {});
    // Simple genre fetch from a separate approach
    setGenres([
      { id: "1", name: "Shounen", slug: "shounen" },
      { id: "2", name: "Shoujo", slug: "shoujo" },
      { id: "3", name: "Seinen", slug: "seinen" },
      { id: "4", name: "Action", slug: "action" },
      { id: "5", name: "Romance", slug: "romance" },
      { id: "6", name: "Fantasy", slug: "fantasy" },
      { id: "7", name: "Horror", slug: "horror" },
      { id: "8", name: "Comedy", slug: "comedy" },
      { id: "9", name: "Isekai", slug: "isekai" },
      { id: "10", name: "Sci-Fi", slug: "sci-fi" },
    ]);
  }, []);

  useEffect(() => {
    fetchManga();
  }, [activeGenre, sort, page]);

  async function fetchManga() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "20");
      params.set("sort", sort);
      if (activeGenre) params.set("genre", activeGenre);
      if (search) params.set("search", search);

      const { data } = await api.get(`/manga?${params.toString()}`);
      setManga(data.data || []);
      setTotal(data.meta?.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchManga();
  };

  return (
    <div className="space-y-6 pb-20">
      <h1 className="text-2xl font-display font-bold">Каталог манги</h1>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по названию..."
            className="input pl-10"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => { setSort(e.target.value); setPage(1); }}
          className="input w-auto"
        >
          <option value="createdAt">Новые</option>
          <option value="rating">По рейтингу</option>
          <option value="views">По просмотрам</option>
        </select>
      </form>

      {/* Genres */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setActiveGenre(""); setPage(1); }}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            !activeGenre ? "bg-ink-purple text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Все
        </button>
        {genres.map((g) => (
          <button
            key={g.slug}
            onClick={() => { setActiveGenre(g.slug); setPage(1); }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeGenre === g.slug ? "bg-ink-purple text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] bg-gray-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : manga.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg">Ничего не найдено</p>
          <p className="text-sm mt-1">Попробуйте изменить фильтры</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500">Найдено: {total}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {manga.map((m) => (
              <MangaCard key={m.id} manga={m} />
            ))}
          </div>

          {/* Pagination */}
          {total > 20 && (
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary text-sm disabled:opacity-50"
              >
                Назад
              </button>
              <span className="px-4 py-2 text-sm text-gray-500">
                Стр. {page} из {Math.ceil(total / 20)}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= Math.ceil(total / 20)}
                className="btn-secondary text-sm disabled:opacity-50"
              >
                Далее
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
