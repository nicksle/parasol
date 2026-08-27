export default function Pager({ sections, current, onJump }) {
  return (
    <aside className="pager" aria-label="Section navigation">
      {sections.map((s, i) => (
        <button
          key={s.id}
          type="button"
          aria-label={s.label}
          aria-current={current === i || undefined}
          className={current === i ? 'current' : undefined}
          onClick={() => onJump(i)}
        />
      ))}
    </aside>
  )
}
