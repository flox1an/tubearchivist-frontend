type StatsInfoBoxItemType = {
  title: string;
  card: Record<string, string | number | undefined>;
};

const StatsInfoBoxItem = ({ title, card }: StatsInfoBoxItemType) => {
  const entries = Object.entries(card);
  return (
    <div className="stat-tile">
      <h3>{title.replace(/:\s*$/, '')}</h3>
      <div className="stat-value">{entries[0]?.[1]}</div>
      <div className="stat-sub">{entries.slice(1).map(([key, value]) => <div key={key}>{key}: {value}</div>)}</div>
    </div>
  );
};

export default StatsInfoBoxItem;
