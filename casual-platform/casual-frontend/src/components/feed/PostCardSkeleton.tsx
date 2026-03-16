export default function PostCardSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden card-surface animate-pulse">
      <div className="aspect-[3/4] bg-bg-elevated" />
      <div className="p-3.5 flex flex-col gap-2">
        <div className="h-3 bg-bg-elevated rounded w-3/4" />
        <div className="h-3 bg-bg-elevated rounded w-1/2" />
        <div className="flex justify-between mt-1">
          <div className="h-2.5 bg-bg-elevated rounded w-1/3" />
          <div className="h-2.5 bg-bg-elevated rounded w-1/4" />
        </div>
      </div>
    </div>
  )
}
