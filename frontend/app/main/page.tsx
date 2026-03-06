// app/main/page.tsx
"use client";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Manga } from "../../types";
import { MangaCard } from "../../components/manga/MangaCard";
import { useAuthStore } from "../../store/authStore";
import { StreakBadge } from "../../components/gamification/StreakBadge";
import { Flame, TrendingUp, Clock, Sparkles } from "lucide-react";

export default function HomePage() {
  const { user, isAuthenticated } = useAuthStore();
  const [trending, setTrending] = useState<Manga[]>([]);
  const [recent, setRecent] = useState<Manga[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [trendingRes, recentRes] = await Promise.all([
          api.get("/manga/trending"),
          api.get("/manga?sort=createdAt&limit=8"),
        ]);
        setTrending(trendingRes.data.data || []);
        setRecent(recentRes.data.data || []);
      } catch (err) {
        console.error("Fetch error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <div className="space-y-10 pb-20">
      {/* Welcome section */}
      {isAuthenticated && user && (
        <div className="bg-gradient-to-r from-ink-deep to-ink-purple rounded-2xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-display font-bold mb-1">
                Привет, {user.displayName || user.username}!
              </h2>
              <p className="text-white/60 text-sm">Что будем читать сегодня?</p>
            </div>
            <StreakBadge streak={user.streak} />
          </div>
        </div>
      )}

      {/* Trending */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-ink-red" />
          <h2 className="text-lg font-bold">Trending</h2>
          <Flame className="w-4 h-4 text-orange-500" />
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] bg-gray-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {trending.slice(0, 10).map((m) => (
              <MangaCard key={m.id} manga={m} />
            ))}
          </div>
        )}
      </section>

      {/* Новинки */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-ink-gold" />
          <h2 className="text-lg font-bold">Новинки</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {recent.map((m) => (
            <MangaCard key={m.id} manga={m} />
          ))}
        </div>
      </section>

      {/* CTA for non-authenticated */}
      {!isAuthenticated && (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
          <h2 className="text-2xl font-display font-bold text-ink-deep mb-3">
            Присоединяйся к Inkoria!
          </h2>
          <p className="text-gray-500 mb-6">
            Читай мангу, общайся в чате, зарабатывай XP и открывай достижения.
          </p>
          <a href="/auth/register" className="btn-primary px-8 py-3">
            Создать аккаунт
          </a>
        </div>
      )}
    </div>
  );
}
