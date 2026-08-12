// Fixed, full-screen decorative background (Goa sunset vibe).

function Palm({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 150" className={className} aria-hidden="true">
      <g fill="currentColor">
        <path d="M48 150 Q43 110 50 74 Q57 110 52 150 Z" />
        <path d="M50 74 Q22 60 4 78 Q26 66 50 80 Z" />
        <path d="M50 74 Q78 60 96 78 Q74 66 50 80 Z" />
        <path d="M50 74 Q30 50 14 30 Q40 50 52 78 Z" />
        <path d="M50 74 Q70 50 86 30 Q60 50 48 78 Z" />
        <path d="M50 74 Q44 46 40 16 Q52 46 53 78 Z" />
        <path d="M50 74 Q16 70 0 92 Q26 74 50 80 Z" />
        <path d="M50 74 Q84 70 100 92 Q74 74 50 80 Z" />
      </g>
    </svg>
  );
}

export default function Background() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* base gradient */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#0d0620_0%,#1b0b3a_42%,#3a1158_72%,#5a1660_100%)]" />

      {/* sun glow */}
      <div className="absolute left-1/2 top-[-18%] h-[70vh] w-[70vh] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,180,80,0.55)_0%,rgba(255,122,61,0.22)_38%,transparent_68%)] blur-2xl animate-pulse-glow" />
      <div className="absolute left-1/2 top-[-6%] h-[34vh] w-[34vh] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#ffd778_0%,#ff9d4d_55%,rgba(255,122,61,0)_72%)] blur-md" />

      {/* color washes */}
      <div className="absolute -left-32 top-1/3 h-[55vh] w-[55vh] rounded-full bg-[radial-gradient(circle,rgba(192,31,134,0.4),transparent_65%)] blur-3xl" />
      <div className="absolute -right-24 bottom-[-10%] h-[60vh] w-[60vh] rounded-full bg-[radial-gradient(circle,rgba(11,182,201,0.32),transparent_65%)] blur-3xl" />

      {/* palms */}
      <Palm className="absolute -left-6 bottom-[-2%] h-[42vh] w-auto text-[#0d0620]/80 animate-floaty" />
      <Palm className="absolute -right-8 bottom-[-3%] h-[34vh] w-auto text-[#0d0620]/70 animate-floaty [animation-delay:1.5s]" />

      {/* floating particles */}
      {[...Array(18)].map((_, i) => (
        <span
          key={i}
          className="absolute rounded-full bg-cream/40"
          style={{
            left: `${(i * 53) % 100}%`,
            top: `${(i * 37) % 90}%`,
            width: `${2 + (i % 3)}px`,
            height: `${2 + (i % 3)}px`,
            opacity: 0.25 + (i % 4) * 0.12,
            animation: `floaty ${5 + (i % 5)}s ease-in-out ${i * 0.4}s infinite`,
          }}
        />
      ))}

      {/* vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.55)_100%)]" />
    </div>
  );
}
