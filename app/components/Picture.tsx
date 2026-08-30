import type { Image } from "~/content/types";

/* Unsplash serves AVIF or WebP by content negotiation when `auto=format` is on
 * the URL, so one <img> covers the format rule in the skeleton's media budget.
 * A real shoot served from our own bucket needs a <picture> with explicit
 * AVIF/WebP sources instead — the props here do not change. */
const WIDTHS = [640, 960, 1280, 1600] as const;

export default function Picture({
  image,
  priority = false,
  sizes = "(max-width: 820px) 100vw, 34vw",
  className,
}: {
  image: Image;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const ratio = image.width / image.height;
  const at = (w: number) => `${image.src}&w=${w}&h=${Math.round(w / ratio)}`;

  return (
    <img
      className={className}
      src={at(1280)}
      srcSet={WIDTHS.map((w) => `${at(w)} ${w}w`).join(", ")}
      sizes={sizes}
      /* width and height are most of the CLS budget: without them the browser
         reserves no space and every panel below jumps when this decodes */
      width={image.width}
      height={image.height}
      alt={image.alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding={priority ? "sync" : "async"}
    />
  );
}
