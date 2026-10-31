/** Decorative product plane for the landing hero — not interactive. */
export function HeroScene() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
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
      <div className="absolute inset-y-0 left-0 w-full bg-[linear-gradient(90deg,#0f181d_0%,#0f181d_34%,transparent_62%)] max-md:bg-[linear-gradient(180deg,#0f181d_0%,#0f181d_38%,rgba(15,24,29,0.72)_52%,transparent_78%)]" />

      {/* Full-bleed product plane — edge-to-edge, fades into the ink */}
      <div className="absolute inset-y-[12%] right-0 w-[min(78%,920px)] max-md:inset-x-[-6%] max-md:top-[48%] max-md:bottom-[-12%] max-md:w-auto max-md:opacity-55">
        <div
          className="animate-soft-float absolute inset-0 origin-center"
          style={{
            maskImage:
              "linear-gradient(90deg, transparent 0%, black 18%, black 78%, transparent 100%), linear-gradient(180deg, transparent 0%, black 12%, black 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, black 18%, black 78%, transparent 100%), linear-gradient(180deg, transparent 0%, black 12%, black 88%, transparent 100%)",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        >
          <div className="absolute inset-0 rounded-l-[28px] border border-white/10 bg-[#121c22]/90 shadow-[0_40px_120px_rgba(0,0,0,0.35)] backdrop-blur-sm max-md:rounded-[24px]">
            {/* Title bar */}
            <div className="flex h-11 items-center gap-2 border-b border-white/8 px-4">
              <span className="size-2 rounded-full bg-white/20" />
              <span className="size-2 rounded-full bg-white/20" />
              <span className="size-2 rounded-full bg-white/20" />
              <span className="ml-3 font-mono text-[10px] tracking-wide text-white/35">
                NORTHSTAR · AI AGENT
              </span>
              <span className="ml-auto flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-[#f4764a]">
                <i className="size-1.5 animate-pulse rounded-full bg-[#f4764a]" />
                IN PROGRESS
              </span>
            </div>

            <div className="grid h-[calc(100%-2.75rem)] grid-cols-[0.9fr_1.35fr] max-sm:grid-cols-1">
              {/* Conversation rail */}
              <div className="border-r border-white/8 p-5 max-sm:border-r-0 max-sm:border-b">
                <p className="mb-4 text-[10px] font-semibold tracking-[0.14em] text-white/35">
                  ACTIVE THREAD
                </p>
                <div className="space-y-3">
                  <div className="rounded-2xl rounded-tl-md bg-white/6 px-3.5 py-2.5 text-[12px] leading-relaxed text-white/75">
                    I need to move my payment date. Things are a little tight this month.
                  </div>
                  <div className="ml-4 rounded-2xl rounded-tr-md bg-[#f4764a]/18 px-3.5 py-2.5 text-[12px] leading-relaxed text-[#ffd0b2]">
                    I can help with that. I see two respectful options that keep your account in good standing.
                  </div>
                  <div className="rounded-2xl rounded-tl-md bg-white/6 px-3.5 py-2.5 text-[12px] leading-relaxed text-white/75">
                    What are they?
                  </div>
                </div>
              </div>

              {/* Voice + actions */}
              <div className="flex flex-col p-5">
                <p className="mb-4 text-[10px] font-semibold tracking-[0.14em] text-white/35">
                  VOICE CHANNEL
                </p>
                <div className="mb-6 flex h-16 items-end justify-center gap-1.5 px-6">
                  {Array.from({ length: 28 }).map((_, i) => (
                    <span
                      key={i}
                      className="animate-wave-live w-1 origin-bottom rounded-full bg-[#f4764a]/80"
                      style={{
                        height: `${18 + ((i * 37) % 42)}px`,
                        animationDelay: `${(i % 8) * 0.08}s`,
                      }}
                    />
                  ))}
                </div>
                <div className="mt-auto space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 px-3.5 py-2.5">
                    <span className="text-[12px] text-white/70">Verify identity</span>
                    <span className="font-mono text-[10px] text-white/30">01</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/4 px-3.5 py-2.5">
                    <span className="text-[12px] text-white/70">Escalate if needed</span>
                    <span className="font-mono text-[10px] text-white/30">02</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[#f4764a]/35 bg-[#f4764a]/12 px-3.5 py-2.5">
                    <span className="text-[12px] font-medium text-[#ffd0b2]">Confirm new date</span>
                    <span className="font-mono text-[10px] text-[#f4764a]">READY</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
