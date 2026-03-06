import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
      <nav className="border-b border-gray-800 p-4">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text">
            Inkoria
          </h1>
          <div className="space-x-4">
            <Link href="/catalog" className="hover:text-purple-400">Каталог</Link>
            <Link href="/leaderboard" className="hover:text-purple-400">Лидеры</Link>
            <Link href="/chat" className="hover:text-purple-400">Чаты</Link>
            <Link href="/profile" className="hover:text-purple-400">Профиль</Link>
            <Link href="/login" className="hover:text-purple-400">Войти</Link>
            <Link href="/register" className="bg-purple-600 px-4 py-2 rounded-lg hover:bg-purple-700">
              Регистрация
            </Link>
          </div>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-5xl font-bold mb-6">
          Читай мангу
          <span className="bg-gradient-to-r from-purple-400 to-pink-600 text-transparent bg-clip-text block">
            Общайся с фанатами
          </span>
        </h2>
        <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
          Inkoria — платформа для публикации и чтения манги с встроенным чатом и геймификацией
        </p>
        <Link href="/catalog" className="bg-purple-600 px-8 py-3 rounded-lg text-lg hover:bg-purple-700 inline-block">
          Начать читать
        </Link>
      </div>
    </div>
  );
}
