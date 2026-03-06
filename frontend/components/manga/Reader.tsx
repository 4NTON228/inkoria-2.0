// components/manga/Reader.tsx
"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Chapter } from "../../types";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, MessageCircle, Settings } from "lucide-react";
import { api } from "../../lib/api";

interface ReaderProps {
  chapter: Chapter;
  mangaSlug: string;
  mangaTitle: string;
  onOpenChat?: () => void;
}

export function Reader({ chapter, mangaSlug, mangaTitle, onOpenChat }: ReaderProps) {
  const [loadedPages, setLoadedPages] = useState<Set<number>>(new Set());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const pages = chapter.pages as string[];

  // Lazy loading с IntersectionObserver
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const pageIndex = parseInt(entry.target.getAttribute("data-page") || "0");
            setLoadedPages((prev) => new Set([...prev, pageIndex]));
            setCurrentPage(pageIndex);
          }
        });
      },
      { rootMargin: "200px 0px", threshold: 0.1 }
    );

    return () => observerRef.current?.disconnect();
  }, []);

  const pageRef = useCallback((node: HTMLDivElement | null) => {
    if (node && observerRef.current) {
      observerRef.current.observe(node);
    }
  }, []);

  // Отметить прочитанной при достижении конца
  useEffect(() => {
    if (currentPage >= pages.length - 1) {
      api.post(`/chapters/${chapter.id}/read`).catch(() => {});
    }
  }, [currentPage, pages.length, chapter.id]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Hide controls on scroll
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    const handleScroll = () => {
      setShowControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowControls(false), 3000);
    };

    const container = containerRef.current;
    container?.addEventListener("scroll", handleScroll);
    return () => {
      container?.removeEventListener("scroll", handleScroll);
      clearTimeout(timeout);
    };
  }, []);

  const progress = pages.length > 0 ? ((currentPage + 1) / pages.length) * 100 : 0;

  return (
    <div ref={containerRef} className="relative bg-gray-950 min-h-screen">
      {/* Top bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ${
          showControls ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="bg-black/80 backdrop-blur-md text-white px-4 py-3">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div className="flex items-center gap-3">
              <a href={`/main/manga/${mangaSlug}`} className="p-1 hover:bg-white/10 rounded">
                <ChevronLeft className="w-5 h-5" />
              </a>
              <div>
                <h1 className="text-sm font-medium line-clamp-1">{mangaTitle}</h1>
                <p className="text-xs text-gray-400">
                  Глава {chapter.number}{chapter.title ? ` — ${chapter.title}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">
                {currentPage + 1}/{pages.length}
              </span>
              <button onClick={toggleFullscreen} className="p-1.5 hover:bg-white/10 rounded">
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              {onOpenChat && (
                <button onClick={onOpenChat} className="p-1.5 hover:bg-white/10 rounded">
                  <MessageCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          {/* Progress bar */}
          <div className="h-0.5 bg-gray-700 mt-2 rounded-full max-w-4xl mx-auto">
            <div
              className="h-full bg-ink-fuchsia rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Pages (vertical scroll) */}
      <div className="max-w-4xl mx-auto pt-16 pb-20">
        {pages.map((url, index) => (
          <div
            key={index}
            ref={pageRef}
            data-page={index}
            className="w-full"
          >
            {loadedPages.has(index) || index < 3 ? (
              <img
                src={url}
                alt={`Page ${index + 1}`}
                className="w-full h-auto"
                loading={index < 3 ? "eager" : "lazy"}
              />
            ) : (
              <div className="w-full aspect-[2/3] bg-gray-900 flex items-center justify-center">
                <div className="animate-pulse text-gray-600">Загрузка страницы {index + 1}...</div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom navigation */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 transition-transform duration-300 ${
          showControls ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="bg-black/80 backdrop-blur-md text-white px-4 py-3">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <button className="flex items-center gap-1 px-3 py-1.5 bg-white/10 rounded hover:bg-white/20 text-sm">
              <ChevronLeft className="w-4 h-4" /> Пред.
            </button>
            <span className="text-sm text-gray-400">+10 XP при завершении</span>
            <button className="flex items-center gap-1 px-3 py-1.5 bg-ink-purple rounded hover:bg-ink-purple/80 text-sm">
              След. <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
