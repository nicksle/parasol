import type { Image } from "~/content/types";

/* One <picture>, two formats, one srcset each.
 *
 * The photographs are local now (public/img/, derived by
 * scripts/derive-images.py), which is the whole reason this can be a real
 * <picture>: with hotlinked Unsplash URLs the format was whatever the CDN
 * negotiated and there was nothing to declare. WebP first, JPEG second; a
 * browser takes the first <source> it understands, so the fallback needs no
 * feature detection and no JavaScript.
 *
 * `sizes` is not optional in practice. Without it the browser assumes the
 * image fills the viewport and downloads the widest candidate every time,
 * which turns a 480px carousel tile into a 1067px one. Every call site that
 * is not full-bleed passes its own. */
export default function Picture({
  image,
  priority = false,
  loading,
  sizes = "(max-width: 820px) 100vw, 34vw",
  alt,
  className,
}: {
  image: Image;
  /** The LCP candidate: eager, high priority, decoded synchronously. Exactly
   *  one per route. */
  priority?: boolean;
  /** Override the lazy default WITHOUT claiming priority.
   *
   *  This exists because of the carousel. Its tiles live in a strip that is
   *  much wider than the viewport and is moved by a transform — so the
   *  browser's lazy heuristic decides they are off-screen, never fetches
   *  them, and the panel plays an animation of eight empty frames. They are
   *  on screen; the layout just does not look like it. They are still not
   *  `priority`: eight high-priority fetches would elbow the hero out of the
   *  way for pictures that arrive blurred. */
  loading?: "eager" | "lazy";
  sizes?: string;
  /** Override for a decorative use. "" is meaningful — it tells a screen
   *  reader to skip the image rather than to guess at it. */
  alt?: string;
  className?: string;
}) {
  const base = `${import.meta.env.BASE_URL}img/`;
  const srcset = (ext: "webp" | "jpg") =>
    image.widths.map((w) => `${base}${image.name}-${w}.${ext} ${w}w`).join(", ");

  /* The plain `src` is the fallback for anything that ignores srcset, so it
     is the widest JPEG rather than the smallest: a browser old enough to need
     it is not one to hand a 480px picture to. */
  const widest = image.widths[image.widths.length - 1];

  return (
    <picture>
      <source type="image/webp" srcSet={srcset("webp")} sizes={sizes} />
      <img
        className={className}
        src={`${base}${image.name}-${widest}.jpg`}
        srcSet={srcset("jpg")}
        sizes={sizes}
        /* width and height are most of the CLS budget: without them the
           browser reserves no space and every panel below jumps on decode */
        width={image.width}
        height={image.height}
        alt={alt ?? image.alt}
        loading={loading ?? (priority ? "eager" : "lazy")}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
      />
    </picture>
  );
}
