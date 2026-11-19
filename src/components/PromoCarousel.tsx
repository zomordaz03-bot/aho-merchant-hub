import { useEffect, useState } from "react";
import { PROMOS } from "@/lib/promo-images";

/** Auto-rotating AHO partner banners, cropped to a wide card. */
export function PromoCarousel({ start = 0, className = "" }: { start?: number; className?: string }) {
  const [i, setI] = useState(start % PROMOS.length);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % PROMOS.length), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <section className={`relative mb-4 overflow-hidden rounded-2xl bg-card shadow-md ${className}`} aria-label="عروض أهو">
      <div className="relative aspect-[16/9]">
        {PROMOS.map((p, n) => (
          <img key={p.src} src={p.src} alt={p.alt} loading={n === start ? "eager" : "lazy"}
            className={`absolute inset-0 size-full object-cover object-[50%_20%] transition-opacity duration-700 ${n === i ? "opacity-100" : "opacity-0"}`} />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {PROMOS.map((p, n) => (
          <button key={p.src} type="button" aria-label={`صورة ${n + 1}`} onClick={() => setI(n)}
            className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-brand-accent" : "w-1.5 bg-card/80"}`} />
        ))}
      </div>
    </section>
  );
}
