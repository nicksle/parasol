export default function Nav({ sections, current, onJump, hidden = false }) {
  return (
    <nav className={`nav${hidden ? ' nav--hidden' : ''}`} aria-hidden={hidden || undefined}>
      <button className="brand" type="button" onClick={() => onJump(0)}>Parasol</button>
      <ul className="nav-links">
        {sections.slice(1).map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              className={current === i + 1 ? 'current' : undefined}
              onClick={() => onJump(i + 1)}
            >
              {s.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
