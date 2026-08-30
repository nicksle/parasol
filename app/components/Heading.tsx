/* Exactly one heading per panel, and it is the panel's accessible name —
 * VerticalPager points aria-labelledby at this id. The first panel on a route
 * owns the document h1; every other panel is an h2, so the outline reads as
 * one page with sections rather than six unrelated documents. */
export default function Heading({
  id,
  isFirst,
  className,
  children,
}: {
  id: string;
  isFirst: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const Tag = isFirst ? "h1" : "h2";
  return (
    <Tag id={`${id}-heading`} className={className}>
      {children}
    </Tag>
  );
}
