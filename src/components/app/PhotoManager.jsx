import { useRef, useState } from "react";
import { Camera, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

const MAX_PHOTOS = 6;
const MAX_MB = 5;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export default function PhotoManager({ photos = [], onChange }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);

  async function addFiles(event) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (!files.length) return;

    const next = [...photos];
    setBusy(true);
    try {
      for (const file of files) {
        if (next.length >= MAX_PHOTOS) {
          toast.error(`You can add up to ${MAX_PHOTOS} photos`);
          break;
        }
        if (!ALLOWED.includes(file.type)) {
          toast.error(`${file.name} is not a JPG, PNG or WebP image`);
          continue;
        }
        if (file.size > MAX_MB * 1024 * 1024) {
          toast.error(`${file.name} is larger than ${MAX_MB}MB`);
          continue;
        }
        const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
        if (file_url) next.push(file_url);
      }
      onChange(next);
    } catch (error) {
      toast.error(error?.message ?? "That upload did not work. Try another photo.");
    } finally {
      setBusy(false);
    }
  }

  function remove(url) {
    onChange(photos.filter((p) => p !== url));
  }

  function makeMain(url) {
    onChange([url, ...photos.filter((p) => p !== url)]);
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {photos.map((url, index) => (
          <div key={url} className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-muted">
            <Image src={url} alt={`Profile photo ${index + 1}`} className="h-full w-full object-cover" fittingType="fill" />
            {index === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wide text-white">
                Main
              </span>
            )}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              {index !== 0 && (
                <button
                  type="button"
                  onClick={() => makeMain(url)}
                  className="grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  aria-label="Make main photo"
                >
                  <Star className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(url)}
                className="ml-auto grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white hover:bg-destructive"
                aria-label="Remove photo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}

        {photos.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/40 text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
            <span className="px-2 text-center text-[0.7rem] font-medium leading-tight">
              {busy ? "Uploading" : "Add photo"}
            </span>
          </button>
        )}
      </div>

      <input ref={inputRef} type="file" accept={ALLOWED.join(",")} multiple className="hidden" onChange={addFiles} />
      <p className="mt-3 text-xs text-muted-foreground">
        JPG, PNG or WebP, up to {MAX_MB}MB each. Your first photo is your main one. Photos are stored publicly — anyone
        with the link can open them.
      </p>
    </div>
  );
}