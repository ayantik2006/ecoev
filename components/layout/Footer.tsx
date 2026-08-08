import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-teal-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="EcoEV"
              width={28}
              height={28}
              quality={100}
              className="rounded-sm bg-white/95 p-0.5"
            />
            <span className="font-display text-[19px] font-semibold">EcoEV</span>
          </div>
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-white/70">
            Trust infrastructure for India&apos;s retired EV batteries — grading,
            certifying, and warrantying second-life packs for stationary storage.
          </p>
        </div>
        <div>
          <p className="eyebrow text-white/50">Platform</p>
          <ul className="mt-3 space-y-2 text-[14px]">
            <li><Link href="/marketplace" className="text-white/80 hover:text-mint">Marketplace</Link></li>
            <li><Link href="/health-score" className="text-white/80 hover:text-mint">Health Score</Link></li>
            <li><Link href="/sell" className="text-white/80 hover:text-mint">Sell a Battery</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-white/50">Account</p>
          <ul className="mt-3 space-y-2 text-[14px]">
            <li><Link href="/sign-in" className="text-white/80 hover:text-mint">Sign in</Link></li>
            <li><Link href="/sign-in" className="text-white/80 hover:text-mint">Create account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-6 py-5 text-[12px] text-white/50">
        © {new Date().getFullYear()} EcoEV. Certified second-life battery infrastructure.
      </div>
    </footer>
  );
}
