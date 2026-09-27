export default function Metrics({
  items,
  label = "OBSERVATION",
}: {
  items: [string, number, string][];
  label?: string;
}) {
  return (
    <div className="metric-strip">
      {items.map(([title, value, color]) => (
        <div key={title}>
          <span>{title}</span>
          <strong className={color}>{String(value).padStart(2, "0")}</strong>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}
