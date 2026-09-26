export default function HeroSkeleton() {
  return (
    <div className="w-full h-[400px] md:h-[500px] rounded-2xl bg-gray-200 dark:bg-gray-800 animate-pulse p-6 md:p-10 flex flex-col justify-between relative overflow-hidden">
      <div className="space-y-4 max-w-lg z-10">
        <div className="h-6 w-28 bg-gray-300 dark:bg-gray-700 rounded-full" />
        <div className="h-10 w-3/4 bg-gray-300 dark:bg-gray-700 rounded-lg" />
        <div className="h-10 w-1/2 bg-gray-300 dark:bg-gray-700 rounded-lg" />
        <div className="space-y-2 pt-2">
          <div className="h-4 w-full bg-gray-300 dark:bg-gray-700 rounded" />
          <div className="h-4 w-5/6 bg-gray-300 dark:bg-gray-700 rounded" />
        </div>
      </div>

      <div className="flex gap-4 z-10 pt-6">
        <div className="w-16 h-24 bg-gray-300 dark:bg-gray-700 rounded-md" />
        <div className="w-16 h-24 bg-gray-300 dark:bg-gray-700 rounded-md" />
        <div className="w-16 h-24 bg-gray-300 dark:bg-gray-700 rounded-md" />
      </div>
    </div>
  );
}