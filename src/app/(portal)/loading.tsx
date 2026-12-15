export default function Loading() {
  return (
    <div className="loading-state" role="status">
      <div className="loading-line" />
      <div className="loading-block" />
      <p>Loading your workspace…</p>
    </div>
  );
}
