interface FooterProps {
  onOpenAdmin: () => void;
  onNavigateHome: () => void;
}

export default function Footer({ onOpenAdmin, onNavigateHome }: FooterProps) {
  return (
    <footer className="mt-16 border-t border-white/10 bg-[#0B0E14]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#F1F5F9]">
            Developed by Syed Muneeb (SMA Technology)
          </p>
          <p className="text-xs text-[#94A3B8] mt-1">
            Instant browser gaming with zero registration required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#94A3B8]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className="hover:text-[#F1F5F9] transition-colors whitespace-nowrap"
          >
            All Games
          </a>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              onOpenAdmin();
            }}
            className="text-[#B8FF2C] hover:underline whitespace-nowrap"
          >
            Admin Console
          </a>
        </div>
      </div>
    </footer>
  );
}
