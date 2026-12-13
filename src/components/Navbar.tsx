import { Gamepad2, Menu, Play, X } from "lucide-react";
import { useState } from "react";
import type { CategoryDTO } from "../types";

interface NavbarProps {
  categories: CategoryDTO[];
  activeCategorySlug: string;
  onNavigateHome: () => void;
  onSelectCategory: (slug: string) => void;
  onPlayFeatured: () => void;
}

export default function Navbar({
  categories,
  activeCategorySlug,
  onNavigateHome,
  onSelectCategory,
  onPlayFeatured,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const topCategories = categories.slice(0, 3);

  return (
    <header className="sticky top-0 z-40 bg-[#0B0E14]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
            setMobileOpen(false);
          }}
          className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          <Gamepad2 className="w-5 h-5 text-[#B8FF2C]" aria-hidden="true" />
          <span>SMA Arcade</span>
        </a>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary Categories"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory("all");
            }}
            className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
              activeCategorySlug === "all"
                ? "text-[#F1F5F9] border-[#B8FF2C]"
                : "text-[#94A3B8] border-transparent hover:text-[#F1F5F9]"
            }`}
          >
            All Games
          </a>
          {topCategories.map((cat) => (
            <a
              key={cat.id}
              href={`/category/${cat.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onSelectCategory(cat.slug);
              }}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeCategorySlug === cat.slug
                  ? "text-[#F1F5F9] border-[#B8FF2C]"
                  : "text-[#94A3B8] border-transparent hover:text-[#F1F5F9]"
              }`}
            >
              {cat.name}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onPlayFeatured}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-xs font-bold hover:brightness-95 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>Play Featured</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="md:hidden p-2 rounded-lg bg-[#131823] border border-white/10 text-[#F1F5F9] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#131823] px-4 py-3 space-y-1">
          <button
            onClick={() => {
              onSelectCategory("all");
              setMobileOpen(false);
            }}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#F1F5F9] hover:bg-white/5 cursor-pointer"
          >
            All Games
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                onSelectCategory(cat.slug);
                setMobileOpen(false);
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/5 cursor-pointer"
            >
              {cat.name}
            </button>
          ))}
          <button
            onClick={() => {
              onPlayFeatured();
              setMobileOpen(false);
            }}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#B8FF2C] text-[#0B0E14] text-sm font-bold cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Featured</span>
          </button>
        </div>
      )}
    </header>
  );
}
