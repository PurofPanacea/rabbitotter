import { Home, Bell, Mail, Bookmark, User, LogOut } from "lucide-react";

export default function Sidebar({ user, onLogout }) {
  // Extract initial for avatar fallback
  const userInitial = user?.name
    ? user.name.charAt(0).toUpperCase()
    : user?.username
      ? user.username.charAt(0).toUpperCase()
      : "U";

  return (
    <aside className="w-20 xl:w-64 h-screen sticky top-0 flex flex-col justify-between py-4 border-r border-slate-800 pr-2">
      <div className="flex flex-col gap-2 items-center xl:items-start">
        {/* Logo */}
        <div className="w-12 h-12 flex items-center justify-center rounded-full hover:bg-slate-900 cursor-pointer transition-colors duration-200">
          <span className="text-2xl font-bold tracking-tighter text-sky-400">
            🐧
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 w-full mt-2">
          <button className="flex items-center gap-4 text-xl font-bold px-4 py-3 rounded-full hover:bg-slate-900 transition-colors duration-200 w-fit xl:w-full text-left">
            <Home className="w-7 h-7" />{" "}
            <span className="hidden xl:inline">Home</span>
          </button>
          <button className="flex items-center gap-4 text-xl font-normal px-4 py-3 rounded-full hover:bg-slate-900 transition-colors duration-200 w-fit xl:w-full text-left">
            <Bell className="w-7 h-7" />{" "}
            <span className="hidden xl:inline">Notifications</span>
          </button>
          <button className="flex items-center gap-4 text-xl font-normal px-4 py-3 rounded-full hover:bg-slate-900 transition-colors duration-200 w-fit xl:w-full text-left">
            <Mail className="w-7 h-7" />{" "}
            <span className="hidden xl:inline">Messages</span>
          </button>
          <button className="flex items-center gap-4 text-xl font-normal px-4 py-3 rounded-full hover:bg-slate-900 transition-colors duration-200 w-fit xl:w-full text-left">
            <Bookmark className="w-7 h-7" />{" "}
            <span className="hidden xl:inline">Bookmarks</span>
          </button>
          <button className="flex items-center gap-4 text-xl font-normal px-4 py-3 rounded-full hover:bg-slate-900 transition-colors duration-200 w-fit xl:w-full text-left">
            <User className="w-7 h-7" />{" "}
            <span className="hidden xl:inline">Profile</span>
          </button>
        </nav>

        <button className="w-12 xl:w-full bg-sky-500 text-white font-bold py-3 rounded-full mt-4 hover:bg-sky-600 transition-colors duration-200 shadow-md shadow-sky-500/10">
          <span className="hidden xl:inline">Post</span>
          <span className="xl:hidden block text-xl">+</span>
        </button>
      </div>

      {/* User Profile Footer - DYNAMIC */}
      <div
        onClick={onLogout}
        title="Click to logout"
        className="flex items-center justify-between p-2 rounded-full hover:bg-slate-900 cursor-pointer transition-colors duration-200 xl:w-full"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-600 rounded-full flex items-center justify-center font-bold text-white text-lg shadow-inner">
            {userInitial}
          </div>
          <div className="hidden xl:flex flex-col leading-tight">
            <span className="font-bold text-sm text-slate-200">
              {user?.name || user?.username || "User"}
            </span>
            <span className="text-xs text-slate-500">
              @{user?.username || "username"}
            </span>
          </div>
        </div>
        <LogOut className="hidden xl:block w-5 h-5 text-slate-400 hover:text-red-400 transition-colors" />
      </div>
    </aside>
  );
}
