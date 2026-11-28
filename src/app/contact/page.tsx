import { Clock3, Mail, ShieldCheck } from "lucide-react";

import { DemoForm } from "@/components/demo-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Start a conversation" };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const source = type === "demo" ? "book_demo" : "contact";
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-[1440px] gap-10 px-[5%] py-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:px-[7%] lg:py-24">
          <div className="lg:pt-4">
            <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.16em]">
              <span className="text-brand mr-2">LET&apos;S TALK</span>
              A GOOD PLACE TO START
            </p>
            <h1 className="font-display mt-5 text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-[-0.03em] leading-[1.08]">
              Every good change starts with a{" "}
              <em className="text-brand not-italic">conversation.</em>
            </h1>
            <p className="text-muted-foreground mt-5 max-w-md text-sm leading-relaxed">
              Tell us a little about your team and what you&apos;re working toward. We&apos;ll bring
              thoughtful questions, not a pre-made pitch.
            </p>

            <ul className="mt-8 space-y-3">
              <li className="text-muted-foreground flex items-center gap-2.5 text-sm">
                <Clock3 size={16} className="text-brand shrink-0" />
                A focused 30-minute conversation
              </li>
              <li className="text-muted-foreground flex items-center gap-2.5 text-sm">
                <ShieldCheck size={16} className="text-brand shrink-0" />
                Your details stay private
              </li>
            </ul>

            <div className="border-border mt-10 flex items-start gap-3 rounded-xl border p-4">
              <span className="bg-brand/10 text-brand grid size-9 shrink-0 place-items-center rounded-lg">
                <Mail size={16} />
              </span>
              <div>
                <p className="text-sm font-semibold">What happens next</p>
                <p className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                  We save your request, email our team, and send you a confirmation. We reply within one business day.
                </p>
              </div>
            </div>
          </div>

          <Card className="gap-0 rounded-2xl border-border/80 shadow-[0_20px_70px_rgba(28,42,44,0.06)]">
            <CardHeader className="border-b border-border/60 px-6 py-5 sm:px-8">
              <div className="flex items-center justify-between">
                <CardTitle className="font-display text-lg font-semibold tracking-[-0.02em]">
                  Your details
                </CardTitle>
                <span className="text-muted-foreground text-xs">{source === "book_demo" ? "Book a demo" : "Contact"}</span>
              </div>
            </CardHeader>
            <CardContent className="px-6 py-6 sm:px-8 sm:py-8">
              <DemoForm source={source} />
            </CardContent>
          </Card>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
