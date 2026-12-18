import { useState } from "react";
import { Check, Copy, ExternalLink, QrCode, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const APP_URL = "https://monumental-heart-sync-love.base44.app";
const JOIN_URL = `${APP_URL}/register`;
const QR_SRC = `https://api.qrserver.com/v1/create-qr-code/?size=440x440&margin=16&data=${encodeURIComponent(JOIN_URL)}`;

export default function AdminInvite() {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(JOIN_URL);
    } catch {
      // Clipboard can be unavailable in some browsers.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
      <div className="rounded-3xl border border-border bg-card p-5 text-center">
        <img
          src={QR_SRC}
          alt="QR code that opens the HeartSync AI sign-up page"
          width={220}
          height={220}
          className="mx-auto h-[220px] w-[220px] rounded-2xl bg-white p-2"
        />
        <p className="mt-3 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Scan to join</p>
      </div>

      <div className="space-y-4">
        <div className="rounded-3xl border border-border bg-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
            <QrCode className="h-3.5 w-3.5" /> Invite link
          </p>
          <h2 className="mt-1.5 font-display text-2xl">Let new members join in one scan</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Print this code on posters, flyers or a laptop at college events. Scanning it opens the HeartSync AI sign-up
            page on the member's phone.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-full border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
              {JOIN_URL}
            </code>
            <Button size="sm" variant="outline" className="rounded-full" onClick={copyLink}>
              {copied ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <Button asChild size="sm" variant="outline" className="rounded-full">
              <a href={JOIN_URL} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Open
              </a>
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-secondary">
            <Share2 className="h-3.5 w-3.5" /> How members join
          </p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>They scan the code with their phone camera.</li>
            <li>They create an account and confirm they are 18 or older.</li>
            <li>They finish their profile and start discovering.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}