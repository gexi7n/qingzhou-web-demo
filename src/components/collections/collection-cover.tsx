"use client";

import Image from "next/image";
import cover01 from "./covers/cover-01.webp";
import cover02 from "./covers/cover-02.webp";
import cover03 from "./covers/cover-03.webp";
import cover04 from "./covers/cover-04.webp";
import cover05 from "./covers/cover-05.webp";
import cover06 from "./covers/cover-06.webp";
import cover07 from "./covers/cover-07.webp";
import cover08 from "./covers/cover-08.webp";
import cover09 from "./covers/cover-09.webp";
import cover10 from "./covers/cover-10.webp";
import cover11 from "./covers/cover-11.webp";
import cover12 from "./covers/cover-12.webp";
import cover13 from "./covers/cover-13.webp";
import cover14 from "./covers/cover-14.webp";
import cover15 from "./covers/cover-15.webp";
import cover16 from "./covers/cover-16.webp";

const v1Photos = [
  cover01, cover02, cover03, cover04, cover05, cover06, cover07, cover08,
  cover09, cover10, cover11, cover12, cover13, cover14, cover15, cover16,
] as const;

/** The v1 bucket count and hash are part of the visual identity contract. */
export function CollectionCover({ id, detail = false }: { id: string; detail?: boolean }) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  }
  const bucket = (hash >>> 0) % 16;
  const angle = 25 + bucket * 9;
  return (
    <span
      aria-hidden="true"
      data-cover-id={`v1-${bucket}`}
      className={`block shrink-0 overflow-hidden rounded-lg bg-muted ${detail ? "size-12" : "size-14 md:size-12"}`}
      style={{
        backgroundImage: `repeating-linear-gradient(${angle}deg, transparent 0 4px, color-mix(in srgb, var(--foreground) 9%, transparent) 5px, transparent 8px), linear-gradient(${angle + 75}deg, var(--border), var(--muted) 40%, var(--background) 54%, var(--border) 82%, var(--muted))`,
      }}
    >
      <Image
        key={bucket}
        src={v1Photos[bucket].src}
        alt=""
        width={192}
        height={192}
        loading="lazy"
        unoptimized
        className="size-full object-cover"
        onError={(event) => { event.currentTarget.hidden = true; }}
      />
    </span>
  );
}
