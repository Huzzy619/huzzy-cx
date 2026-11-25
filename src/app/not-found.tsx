import Link from "next/link";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center px-6">
      <div className="max-w-md space-y-5 text-center">
        <Brand className="justify-center" />
        <p className="text-brand text-sm font-semibold tracking-widest">404</p>
        <h1 className="text-3xl font-semibold tracking-tight">We can’t find that page.</h1>
        <p className="text-muted-foreground text-sm">
          The link may be out of date, or you may not have access to it. Check the address, or use one of these.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/app">Open the console</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Back to kora.cx</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/contact">Contact us</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
