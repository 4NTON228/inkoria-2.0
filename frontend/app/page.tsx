// app/page.tsx
import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-ink-deep via-purple-900 to-ink-purple overflow-hidden">
      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-1">
          <span className="text-2xl font-display font-bold text-white">INK</span>
          <span className="text-2xl font-body font-light text-white/70">ORIA</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/auth/login"
            className="px-4 py-2 text-sm text-white/80 hover:text-white transition-colors"
          >
            Войти
          </Link>
          <Link
            href="/auth/register"
            className="px-5 py-2 text-sm bg-ink-fuchsia text-white rounded-full font-medium hover:bg-ink-fuchsia/90 transition-colors"
          >
            Начать
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32">
        <div className="text-center">
          <h1 className="text-5xl md:text-7xl font-display font-bold text-white mb-6 leading-tight">
            Читай. Общайся.
            <br />
            <span className="bg-gradient-to-r from-ink-fuchsia to-ink-gold bg-clip-text text-transparent">
              Прокачивайся.
            </span>
          </h1>
          <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10 font-body">
            Гибридная манга-платформа нового поколения. Публикуй свои работы,
            обсуждай в реальном времени, зарабатывай XP и открывай достижения.
          </p>

          <div className="flex items-center justify-center gap-4 mb-16">
            <Link
              href="/auth/register"
              className="px-8 py-3.5 bg-ink-fuchsia text-white rounded-full font-medium text-lg hover:bg-ink-fuchsia/90 transition-all hover:scale-105 shadow-lg shadow-ink-fuchsia/30"
            >
              Начать бесплатно
            </Link>
            <Link
              href="/main/catalog"
              className="px-8 py-3.5 bg-white/10 text-white rounded-full font-medium text-lg hover:bg-white/20 transition-colors backdrop-blur-sm"
            >
              Каталог манги
            </Link>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { icon: "📖", title: "Читалка", desc: "Вертикальный скролл, lazy loading, оптимизация WebP" },
              { icon: "💬", title: "Real-time чат", desc: "Обсуждай главы в реальном времени с другими читателями" },
              { icon: "⭐", title: "XP и уровни", desc: "Зарабатывай XP, прокачивай уровень, открывай достижения" },
            ].map((f) => (
              <div
                key={f.title}
                className="p-6 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 hover:bg-white/10 transition-colors"
              >
                <span className="text-3xl mb-3 block">{f.icon}</span>
                <h3 className="text-white font-semibold mb-2">{f.title}</h3>
                <p className="text-white/50 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Decorative gradient blobs */}
      <div className="fixed top-1/4 -left-32 w-96 h-96 bg-ink-fuchsia/20 rounded-full blur-3xl" />
      <div className="fixed bottom-1/4 -right-32 w-96 h-96 bg-ink-gold/10 rounded-full blur-3xl" />
    </div>
  );
}
