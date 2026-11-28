import { HeroProductLoop } from "@/components/marketing/hero-product-loop";

/** The landing hero backdrop with a looping product illustration (ACT-50). */
export function HeroScene() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Atmospheric light */}
      <div className="animate-drift absolute -top-[20%] left-[10%] size-[70vmax] rounded-full bg-[radial-gradient(circle,rgba(244,118,74,0.32)_0%,transparent_62%)] blur-2xl" />
      <div className="animate-breathe absolute right-[-10%] bottom-[-15%] size-[55vmax] rounded-full bg-[radial-gradient(circle,rgba(244,118,74,0.18)_0%,transparent_65%)] blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(231,235,222,0.4) 1px, transparent 0)",
          backgroundSize: "32px 32px",
          maskImage: "radial-gradient(ellipse 80% 70% at 70% 45%, black 20%, transparent 75%)",
        }}
      />

      {/* Readability scrim for copy on the left */}
      <div className="absolute inset-y-0 left-0 w-full bg-[linear-gradient(90deg,#0f181d_0%,#0f181d_30%,transparent_52%)] max-md:bg-[linear-gradient(180deg,#0f181d_0%,#0f181d_38%,rgba(15,24,29,0.72)_52%,transparent_78%)]" />

      {/* Full-bleed product plane — edge-to-edge, fades into the ink */}
      <div className="absolute inset-y-[12%] right-0 w-[min(78%,920px)] max-md:inset-x-[-6%] max-md:top-[48%] max-md:bottom-[-12%] max-md:w-auto max-md:opacity-55">
        <div
          className="animate-soft-float absolute inset-0 origin-center"
          style={{
            maskImage:
              "linear-gradient(90deg, transparent 0%, black 8%, black 82%, transparent 100%), linear-gradient(180deg, transparent 0%, black 12%, black 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, black 8%, black 82%, transparent 100%), linear-gradient(180deg, transparent 0%, black 12%, black 88%, transparent 100%)",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        >
          <div className="absolute inset-0 rounded-l-[28px] border border-white/10 bg-[#121c22]/90 shadow-[0_40px_120px_rgba(0,0,0,0.35)] backdrop-blur-sm max-md:rounded-[24px]">
            <HeroProductLoop />
          </div>
        </div>
      </div>
    </div>
  );
}
