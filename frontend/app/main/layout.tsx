// app/main/layout.tsx
"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "../../store/authStore";
import { useNotificationStore } from "../../store/notificationStore";
import { getSocket } from "../../lib/socket";
import { XPBar } from "../../components/gamification/XPBar";
import { Home, Search, BookOpen, MessageCircle, User, Bell, Crown } from "lucide-react";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, refreshAuth, isLoading } = useAuthStore();
  const { unreadCount, addNotification } = useNotificationStore();
  const pathname = usePathname();

  // Auto-refresh auth on mount
  useEffect(() => {
    refreshAuth();
  }, []);

  // Listen for notifications via socket
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handler = (notification: any) => {
      addNotification(notification);
    };

    socket.on("notification", handler);
    return () => { socket.off("notification", handler); };
  }, [isAuthenticated]);

  const navItems = [
    { href: "/main", icon: Home, label: "Дом" },
    { href: "/main/catalog", icon: Search, label: "Каталог" },
    { href: "/main/dashboard", icon: BookOpen, label: "Читаю" },
    { href: "/main/chat", icon: MessageCircle, label: "Чат" },
    { href: `/main/profile/${user?.username || ""}`, icon: User, label: "Профиль" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop header */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/main" className="flex items-center gap-1">
            <span className="text-xl font-display font-bold text-ink-deep">INK</span>
            <span className="text-xl font-body font-light text-gray-400">ORIA</span>
          </Link>

          {/* Search */}
          <div className="hidden md:flex items-center w-96">
            <input
              type="search"
              placeholder="Поиск манги..."
              className="w-full px-4 py-2 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-ink-purple/20"
            />
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <>
                <XPBar xp={user.xp} level={user.level} compact />

                {/* Notifications */}
                <Link href="/main/dashboard" className="relative p-2 hover:bg-gray-100 rounded-full">
                  <Bell className="w-5 h-5 text-gray-600" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-ink-red text-white text-[10px] font-bold flex items-center justify-center rounded-full">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Link>

                {/* VIP badge */}
                {user.isVIP && (
                  <Crown className="w-5 h-5 text-ink-gold" />
                )}

                {/* Avatar */}
                <Link href={`/main/profile/${user.username}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    user.isVIP ? "ring-2 ring-ink-gold" : ""
                  } bg-ink-purple/10 text-ink-purple`}>
                    {user.avatar ? (
                      <img src={user.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      user.username[0].toUpperCase()
                    )}
                  </div>
                </Link>
              </>
            ) : (
              <Link href="/auth/login" className="btn-primary text-sm">
                Войти
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-50">
        <div className="flex items-center justify-around h-14">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/main" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 p-1 ${
                  isActive ? "text-ink-purple" : "text-gray-400"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
