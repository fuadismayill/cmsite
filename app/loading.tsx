export default function Loading(){
  return <div role="status" aria-busy="true" className="cm-journal grid gap-6 py-10 motion-safe:animate-pulse">
    <div className="h-12 w-2/3 rounded-xl bg-muted"/>
    <div className="h-5 w-1/2 rounded-xl bg-muted"/>
    <div className="grid gap-5 md:grid-cols-2">
      <div className="h-56 rounded-3xl bg-card"/><div className="h-56 rounded-3xl bg-card"/>
    </div>
  </div>
}
