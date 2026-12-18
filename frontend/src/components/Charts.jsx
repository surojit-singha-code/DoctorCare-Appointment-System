export function BarChart({ data = [], labelKey = "month", valueKey = "count", color = "var(--primary)", height = 180 }) {
  if (!data.length) {
    return <p className="muted chart-empty">No chart data available yet.</p>;
  }

  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1);

  return (
    <div className="chart-wrap">
      <div className="bar-chart" style={{ height }}>
        {data.map((item) => {
          const val = Number(item[valueKey]) || 0;
          const pct = Math.max(Math.round((val / max) * 100), val > 0 ? 8 : 2);
          return (
            <div className="bar-col" key={item[labelKey]} title={`${item[labelKey]}: ${val}`}>
              <span className="bar-val">{val}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ height: `${pct}%`, background: color }} />
              </div>
              <span className="bar-label">{item[labelKey]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const COLORS = ["#0f766e", "#0284c7", "#15803d", "#d97706", "#b91c1c", "#64748b"];

export function DonutChart({ data = [], labelKey = "label", valueKey = "count" }) {
  const total = data.reduce((sum, item) => sum + (Number(item[valueKey]) || 0), 0);
  if (!total) {
    return <p className="muted chart-empty">No distribution data available yet.</p>;
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const segments = data.reduce((acc, item, idx) => {
    const val = Number(item[valueKey]) || 0;
    const len = (val / total) * circumference;
    const prevOffset = acc.length ? acc[acc.length - 1].nextOffset : 0;
    acc.push({
      ...item,
      val,
      len,
      offset: prevOffset,
      nextOffset: prevOffset + len,
      color: COLORS[idx % COLORS.length],
    });
    return acc;
  }, []);

  return (
    <div className="donut-layout">
      <svg width="140" height="140" viewBox="0 0 140 140" className="donut-svg" aria-hidden="true">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--bg)" strokeWidth="18" />
        {segments.map((seg) => (
          <circle
            key={seg[labelKey]}
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth="18"
            strokeDasharray={`${seg.len} ${circumference - seg.len}`}
            strokeDashoffset={-seg.offset}
            transform="rotate(-90 70 70)"
          />
        ))}
        <text x="70" y="68" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="70" y="85" textAnchor="middle" className="donut-sub">
          Total
        </text>
      </svg>

      <ul className="donut-legend">
        {segments.map((seg) => (
          <li key={seg[labelKey]}>
            <span className="legend-dot" style={{ background: seg.color }} />
            <span className="legend-label">{seg[labelKey]}</span>
            <strong>{seg.val}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
