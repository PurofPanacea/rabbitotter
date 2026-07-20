import { Search, X } from "lucide-react";

export default function RightSidebar({
  searchQuery,
  onSearchChange,
  onClearSearch,
}) {
  return (
    <aside className="hidden lg:block w-80 h-screen sticky top-0 py-2 flex flex-col gap-4 pl-4">
      {/* 🔍 Search Input Widget */}
      <div className="relative group">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500 group-focus-within:text-sky-400 transition-colors" />
        <input
          type="text"
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Search posts..."
          className="w-full bg-slate-900 text-slate-100 placeholder-slate-500 text-sm rounded-full py-2 px-4 pl-10 pr-8 border border-slate-800 focus:outline-none focus:border-sky-500 focus:bg-black transition-all duration-200"
        />
        {searchQuery && (
          <button
            onClick={onClearSearch}
            className="absolute right-3 top-2.5 p-0.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="bg-slate-900/60 border border-slate-800/50 p-4 rounded-2xl flex flex-col gap-2">
        <h2 className="text-lg font-black text-slate-100 tracking-tight">
          Fuck that clown tesl0n
        </h2>
        <p className="text-sm text-slate-400 leading-snug">
          this is a small ass server for shippers only with the exception of
          certain biased-shippers
        </p>
        <button className="bg-sky-500 text-white font-bold py-2 px-4 rounded-full mt-2 hover:bg-sky-600 transition-colors text-sm">
          who?
        </button>
      </div>

      <div className="bg-slate-900/40 border border-slate-800/30 rounded-2xl p-4 flex flex-col gap-4">
        <h2 className="text-lg font-black text-slate-100 tracking-tight">
          What's happening
        </h2>
        <div className="flex flex-col gap-3 text-xs">
          <div className="cursor-pointer hover:bg-white/5 p-1 rounded transition">
            <span className="text-slate-500">Trending in Tech</span>
            <p className="font-bold text-sm text-slate-200 mt-0.5">#React19</p>
            <span className="text-slate-500">42.5K posts</span>
          </div>
          <div className="cursor-pointer hover:bg-white/5 p-1 rounded transition">
            <span className="text-slate-500">Trending in Database</span>
            <p className="font-bold text-sm text-slate-200 mt-0.5">Prisma v7</p>
            <span className="text-slate-500">18.9K posts</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
