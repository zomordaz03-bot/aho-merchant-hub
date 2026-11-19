import { useEffect, useState } from "react";
import { PROMOS } from "@/lib/promo-images";

/** Auto-rotating AHO partner banners, shown whole (no cropping) over a blurred backdrop. */
export function PromoCarousel({ start = 0, className = "" }: { start?: number; className?: string }) {
  const [i, setI] = useState(start % PROMOS.length);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % PROMOS.length), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <section className={`relative mb-4 overflow-hidden rounded-2xl bg-card shadow-md ${className}`} aria-label="عروض أهو">
      <div className="relative mx-auto aspect-[9/16] max-h-[75vh] w-full overflow-hidden bg-brand">
        <img src={PROMOS[i]?.src} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />
        {PROMOS.map((p, n) => (
          <img key={p.src} src={p.src} alt={p.alt} loading={n === start ? "eager" : "lazy"}
            className={`absolute inset-0 size-full object-contain drop-shadow-xl transition-opacity duration-700 ${n === i ? "opacity-100" : "opacity-0"}`} />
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
