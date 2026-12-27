function Bone({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
    />
  )
}

function TabSkeletonRekap() {
  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Bone className="w-64 h-10 rounded-xl" />
          <Bone className="w-24 h-10 rounded-xl" />
        </div>
        <Bone className="w-32 h-10 rounded-xl" />
      </div>

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <Bone className="w-20 h-3" />
              <Bone className="w-7 h-7 rounded-lg" />
            </div>
            <Bone className="w-16 h-7" />
            <Bone className="w-24 h-3" />
          </div>
        ))}
      </div>

      {/* 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-4 space-y-3"
          >
            <Bone className="w-40 h-4" />
            <Bone className="w-full h-48 rounded-xl" />
          </div>
        ))}
      </div>

      {/* Summary Strip + DataTable */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <Bone className="w-40 h-4" />
          <div className="flex flex-wrap gap-1.5">
            <Bone className="w-16 h-6 rounded-lg" />
            <Bone className="w-20 h-6 rounded-lg" />
            <Bone className="w-24 h-6 rounded-lg" />
            <Bone className="w-24 h-6 rounded-lg" />
            <Bone className="w-20 h-6 rounded-lg" />
          </div>
        </div>

        <div className="rounded-3xl border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="bg-[#F7F9FC] dark:bg-slate-900/50 border-b border-[#EAECF0] dark:border-slate-800 px-6 py-4 grid grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Bone className="w-20 h-3" />
                <Bone className="w-full h-8 rounded-lg" />
              </div>
            ))}
          </div>
          <div className="divide-y divide-[#EAECF0] dark:divide-slate-800">
            {Array.from({ length: 5 }).map((_, r) => (
              <div key={r} className="px-6 py-4 grid grid-cols-6 gap-4 items-center">
                <Bone className="w-36 h-4" />
                <Bone className="w-32 h-4" />
                <Bone className="w-24 h-4" />
                <Bone className="w-16 h-6 rounded-full" />
                <Bone className="w-12 h-4" />
                <Bone className="w-24 h-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function TabSkeletonTimeline() {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Bone className="w-64 h-10 rounded-xl" />
          <Bone className="w-56 h-10 rounded-xl" />
        </div>
        <Bone className="w-48 h-10 rounded-xl" />
      </div>
      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-4">
          <Bone className="w-56 h-5" />
          <Bone className="flex-1 h-5" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="p-4 flex items-center gap-4">
              <div className="w-56 space-y-1.5 shrink-0">
                <Bone className="w-44 h-4" />
                <Bone className="w-28 h-3" />
              </div>
              <Bone className="flex-1 h-7 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TabSkeletonStatus() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
      {Array.from({ length: 4 }).map((_, colIdx) => (
        <div
          key={colIdx}
          className="rounded-2xl p-3 bg-slate-100/60 dark:bg-slate-900/50 space-y-3 min-h-[340px]"
        >
          <div className="flex items-center justify-between px-1.5 pb-1">
            <div className="flex items-center gap-2">
              <Bone className="w-2.5 h-2.5 rounded-full" />
              <Bone className="w-24 h-4" />
              <Bone className="w-5 h-4" />
            </div>
            <div className="flex items-center gap-1">
              <Bone className="w-6 h-6 rounded-lg" />
              <Bone className="w-6 h-6 rounded-lg" />
            </div>
          </div>

          {Array.from({ length: colIdx === 0 ? 3 : 1 }).map((_, cardIdx) => (
            <div
              key={cardIdx}
              className="rounded-xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <Bone className="w-40 h-4" />
                <Bone className="w-6 h-6 rounded-lg" />
              </div>
              <div className="flex gap-1.5">
                <Bone className="w-16 h-5 rounded-full" />
                <Bone className="w-20 h-5 rounded-full" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <Bone className="w-24 h-3" />
                <div className="flex -space-x-1">
                  <Bone className="w-6 h-6 rounded-full" />
                  <Bone className="w-6 h-6 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function TabSkeletonMapping() {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Bone className="w-64 h-10 rounded-xl" />
          <Bone className="w-52 h-10 rounded-xl" />
        </div>
        <Bone className="w-60 h-10 rounded-xl" />
      </div>

      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 grid grid-cols-4 gap-4">
          <Bone className="w-28 h-5" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-center justify-between">
                <Bone className="w-32 h-4" />
                <div className="flex gap-1">
                  <Bone className="w-10 h-6 rounded-lg" />
                  <Bone className="w-6 h-6 rounded-lg" />
                </div>
              </div>
              <Bone className="w-24 h-3" />
            </div>
          ))}
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 3 }).map((_, r) => (
            <div key={r} className="p-4 grid grid-cols-4 gap-4 items-start">
              <Bone className="w-24 h-6 rounded-full" />
              {Array.from({ length: 3 }).map((_, c) => (
                <div key={c} className="space-y-2">
                  <Bone className="w-full h-11 rounded-xl" />
                  <Bone className="w-full h-9 rounded-xl" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TabSkeletonSchedule() {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Bone className="w-72 h-10 rounded-xl" />
          <Bone className="w-56 h-10 rounded-xl" />
          <Bone className="w-44 h-10 rounded-xl" />
        </div>
        <Bone className="w-48 h-10 rounded-xl" />
      </div>

      <div className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-4">
          <Bone className="w-56 h-5" />
          <Bone className="flex-1 h-5" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="px-4 py-3 flex items-center gap-4">
              <div className="w-56 flex items-center gap-2.5 shrink-0">
                <Bone className="w-8 h-8 rounded-lg" />
                <div className="space-y-1">
                  <Bone className="w-36 h-3.5" />
                  <Bone className="w-24 h-3" />
                </div>
              </div>
              <Bone className="flex-1 h-6 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TabSkeletonMember() {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <Bone className="w-80 h-10 rounded-xl" />
        <Bone className="w-72 h-10 rounded-xl" />
      </div>

      <div className="rounded-3xl border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="bg-[#F7F9FC] dark:bg-slate-900/50 border-b border-[#EAECF0] dark:border-slate-800 px-6 py-4 grid grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Bone className="w-24 h-3" />
              <Bone className="w-full h-8 rounded-lg" />
            </div>
          ))}
        </div>
        <div className="divide-y divide-[#EAECF0] dark:divide-slate-800">
          {Array.from({ length: 8 }).map((_, r) => (
            <div key={r} className="px-6 py-3.5 grid grid-cols-5 gap-4 items-center">
              <div className="flex items-center gap-3">
                <Bone className="w-9 h-9 rounded-xl shrink-0" />
                <div className="space-y-1.5">
                  <Bone className="w-32 h-3.5" />
                  <Bone className="w-24 h-3" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Bone className="w-36 h-3.5" />
                <Bone className="w-28 h-3" />
              </div>
              <Bone className="w-28 h-7 rounded-full" />
              <Bone className="w-40 h-9 rounded-xl" />
              <Bone className="w-36 h-9 rounded-xl" />
            </div>
          ))}
        </div>
        <div className="bg-[#F7F9FC] dark:bg-slate-900/30 px-6 py-4 border-t border-[#EAECF0] dark:border-slate-800 flex items-center justify-between">
          <Bone className="w-48 h-4" />
          <div className="flex gap-1.5">
            <Bone className="w-14 h-8 rounded-xl" />
            <Bone className="w-8 h-8 rounded-xl" />
            <Bone className="w-8 h-8 rounded-xl" />
            <Bone className="w-14 h-8 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function CatMappingSkeleton({ activeTab = 'rekap' }) {
  return (
    <div className="h-[100dvh] overflow-y-auto clean-scrollbar bg-[#F7F9FC] dark:bg-[#0B111E] px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      {/* Row 1: Top Context Bar Skeleton */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 px-1.5 py-1">
          <Bone className="w-4 h-4 rounded-md" />
          <Bone className="w-16 h-4" />
          <Bone className="w-2 h-4" />
          <Bone className="w-64 h-9 rounded-xl" />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Bone className="w-28 h-9 rounded-xl" />
          <Bone className="w-36 h-9 rounded-xl" />
          <Bone className="w-32 h-9 rounded-xl" />
        </div>
      </div>

      {/* Row 2: Title + Event Subtitle + Presence + Icon Utilities */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Bone className="w-44 h-7" />
          <Bone className="w-60 h-4" />
        </div>

        <div className="flex items-center gap-2 p-1 rounded-xl">
          <div className="hidden sm:flex items-center -space-x-1.5 mr-1">
            <Bone className="w-7 h-7 rounded-full border-2 border-white dark:border-slate-900" />
            <Bone className="w-7 h-7 rounded-full border-2 border-white dark:border-slate-900" />
          </div>
          {Array.from({ length: 5 }).map((_, idx) => (
            <Bone key={idx} className="w-8 h-8 rounded-lg" />
          ))}
        </div>
      </div>

      {/* Row 3: Underline Tab Bar Skeleton */}
      <div className="border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-6 overflow-x-auto clean-scrollbar pb-3">
        {[
          { id: 'rekap', w: 'w-24' },
          { id: 'timeline', w: 'w-24' },
          { id: 'status', w: 'w-24' },
          { id: 'mapping', w: 'w-32' },
          { id: 'schedule', w: 'w-28' },
          { id: 'member', w: 'w-28' },
        ].map((tab) => (
          <div key={tab.id} className="relative flex items-center gap-2 shrink-0">
            <Bone className="w-4 h-4 rounded-md" />
            <Bone className={`${tab.w} h-4`} />
            {activeTab === tab.id && (
              <span className="absolute left-0 right-0 -bottom-3 h-0.5 rounded-full bg-[#175CD3]/50" />
            )}
          </div>
        ))}
      </div>

      {/* Active Tab Content Skeleton */}
      {activeTab === 'rekap' && <TabSkeletonRekap />}
      {activeTab === 'timeline' && <TabSkeletonTimeline />}
      {activeTab === 'status' && <TabSkeletonStatus />}
      {activeTab === 'mapping' && <TabSkeletonMapping />}
      {activeTab === 'schedule' && <TabSkeletonSchedule />}
      {activeTab === 'member' && <TabSkeletonMember />}
    </div>
  )
}
