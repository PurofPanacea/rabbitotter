import { useState, useEffect } from "react";
import axios from "axios";
import {
  Home,
  Bell,
  Mail,
  Bookmark,
  User,
  LogOut,
  MessageCircle,
  Repeat2,
  Heart,
  Share,
  Image,
  Smile,
  Trash2,
} from "lucide-react";

// Setup our backend base link string matching your Express instance port
const API_URL = "http://localhost:5001/api/tweets";

export default function App() {
  const [tweetText, setTweetText] = useState("");
  const [tweets, setTweets] = useState([]); // Real database feed array
  const [loading, setLoading] = useState(true);

  // 📡 1. SYNCHRONIZE WITH THE DATABASE ON COMPONENT MOUNT
  useEffect(() => {
    fetchTweets();
  }, []);

  const fetchTweets = async () => {
    try {
      const response = await axios.get(API_URL);
      setTweets(response.data);
    } catch (error) {
      console.error("Error loading tweet timeline feed:", error);
    } finally {
      setLoading(false);
    }
  };

  // 📬 2. TRANSMIT NEW COMPOSER ENTRY BACK TO POSTGRES
  const handlePostTweet = async () => {
    if (!tweetText.trim() || tweetText.length > 280) return;

    try {
      const response = await axios.post(API_URL, {
        content: tweetText,
        username: "danz", // Attaches to the seed profile record we provisioned on startup
      });

      // Prepend the real database record directly into local state for instant snappiness
      setTweets([response.data, ...tweets]);
      setTweetText("");
    } catch (error) {
      console.error("Failed to broadcast tweet entry:", error);
    }
  };

  // 🗑️ 3. DELETE A TWEET FROM THE DATABASE
  const handleDeleteTweet = async (tweetId) => {
    try {
      await axios.delete(`http://localhost:5001/api/tweets/${tweetId}`);

      // Instantly drop the deleted tweet from state to update the UI
      setTweets(tweets.filter((t) => t.id !== tweetId));
    } catch (error) {
      console.error("Failed to remove tweet entry:", error);
    }
  };

  return (
    <div className="min-h-screen bg-black text-slate-100 flex justify-center selection:bg-sky-500/30">
      <div className="flex w-full max-w-7xl px-4 gap-2">
        {/* ========================================== */}
        {/* 🏛️ LEFT SIDEBAR NAVIGATION                  */}
        {/* ========================================== */}
        <aside className="w-20 xl:w-64 h-screen sticky top-0 flex flex-col justify-between py-4 border-r border-slate-800 pr-2">
          <div className="flex flex-col gap-2 items-center xl:items-start">
            {/* Logo Wrapper */}
            <div className="w-12 h-12 flex items-center justify-center rounded-full hover:bg-slate-900 cursor-pointer transition-colors duration-200">
              <span className="text-2xl font-bold tracking-tighter text-sky-400">
                🐧
              </span>
            </div>

            {/* Menu Buttons Block */}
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

          {/* Profile Identity Foot Container */}
          <div className="flex items-center justify-between p-2 rounded-full hover:bg-slate-900 cursor-pointer transition-colors duration-200 xl:w-full">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-sky-600 rounded-full flex items-center justify-center font-bold text-white text-lg shadow-inner">
                D
              </div>
              <div className="hidden xl:flex flex-col leading-tight">
                <span className="font-bold text-sm text-slate-200">danz</span>
                <span className="text-xs text-slate-500">@danz</span>
              </div>
            </div>
            <LogOut className="hidden xl:block w-5 h-5 text-slate-400 hover:text-red-400 transition-colors" />
          </div>
        </aside>

        {/* ========================================== */}
        {/* 📬 CENTER TIMELINE AND STREAM              */}
        {/* ========================================== */}
        <main className="flex-1 max-w-2xl border-r border-slate-800 min-h-screen pb-24">
          {/* Sticky Home Navigation header strip */}
          <header className="sticky top-0 bg-black/80 backdrop-blur-md border-b border-slate-800 p-4 z-10 flex flex-col gap-4">
            <h1 className="text-xl font-bold tracking-tight text-slate-100">
              Home
            </h1>
            <div className="flex text-sm text-slate-400 font-semibold border-t border-slate-900 pt-2 -mx-4">
              <div className="flex-1 text-center py-2 hover:bg-slate-900/50 cursor-pointer text-slate-100 border-b-4 border-sky-500">
                For you
              </div>
              <div className="flex-1 text-center py-2 hover:bg-slate-900/50 cursor-pointer">
                Following
              </div>
            </div>
          </header>

          {/* 📝 Interactive Tweet Composer Container */}
          <div className="p-4 border-b border-slate-800 flex gap-4">
            <div className="w-10 h-10 rounded-full bg-sky-600 flex items-center justify-center font-bold text-white shadow-inner flex-shrink-0">
              D
            </div>
            <div className="flex-1 flex flex-col gap-3">
              <textarea
                value={tweetText}
                onChange={(e) => setTweetText(e.target.value)}
                placeholder="What is happening?!"
                className="w-full bg-transparent text-lg text-slate-100 placeholder-slate-500 focus:outline-none resize-none min-h-[80px] pt-1"
                maxLength={320}
              />

              <div className="flex items-center justify-between border-t border-slate-900 pt-3">
                {/* Visual attachments toolkit shortcuts */}
                <div className="flex items-center gap-1 text-sky-400">
                  <button className="p-2 rounded-full hover:bg-sky-500/10 transition-colors">
                    <Image className="w-5 h-5" />
                  </button>
                  <button className="p-2 rounded-full hover:bg-sky-500/10 transition-colors">
                    <Smile className="w-5 h-5" />
                  </button>
                </div>

                {/* Submittal execution group */}
                <div className="flex items-center gap-3">
                  {tweetText.length > 0 && (
                    <span
                      className={`text-xs font-semibold tracking-wider ${280 - tweetText.length < 0 ? "text-red-500 font-bold" : 280 - tweetText.length <= 20 ? "text-amber-500" : "text-slate-500"}`}
                    >
                      {280 - tweetText.length}
                    </span>
                  )}
                  <button
                    onClick={handlePostTweet}
                    disabled={!tweetText.trim() || tweetText.length > 280}
                    className="bg-sky-500 text-white font-bold px-5 py-2 rounded-full hover:bg-sky-600 transition-all duration-200 disabled:opacity-50 disabled:hover:bg-sky-500 cursor-pointer disabled:cursor-not-allowed shadow-md shadow-sky-500/5"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 🌊 Render Dynamic Stream Feed */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
              <div className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm font-medium tracking-wide">
                Pulsing timelines...
              </span>
            </div>
          ) : tweets.length === 0 ? (
            <div className="text-center py-12 px-4 text-slate-500">
              <p className="text-lg font-bold text-slate-400">
                Your network timeline is empty
              </p>
              <p className="text-sm mt-1">
                Compose your very first post up above to seed the thread state
                engine!
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {tweets.map((tweet) => (
                <article
                  key={tweet.id}
                  className="p-4 border-b border-slate-800 hover:bg-slate-900/20 transition-colors duration-150 flex gap-3 group cursor-pointer"
                >
                  {/* Avatar box initialization check */}
                  <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white uppercase shadow-sm flex-shrink-0">
                    {tweet.author?.avatar || tweet.author?.name?.[0] || "𝕏"}
                  </div>

                  {/* Tweet Content Envelope */}
                  <div className="flex flex-col gap-1 flex-1">
                    {/* ✨ Trash Icon */}
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-bold text-slate-200 hover:underline">
                          {tweet.author?.name || "User"}
                        </span>
                        <span className="text-slate-500">
                          @{tweet.author?.username || "user"}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-500 hover:underline text-xs">
                          {new Date(tweet.createdAt).toLocaleDateString(
                            undefined,
                            {
                              weekday: "short",
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                              timeZoneName: "long",
                            },
                          )}
                        </span>
                      </div>

                      {/* 🗑️ Trash button explicitly matching current posting profile */}
                      {tweet.author?.username === "danz" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Prevents click events from triggering bubble-up behaviors
                            handleDeleteTweet(tweet.id);
                          }}
                          className="text-slate-600 hover:text-red-500 p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
                          title="Delete Tweet"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    {/* ✨ END OF NEW CONTAINER */}

                    {/* Post Copy */}
                    <p className="text-slate-200 whitespace-pre-wrap leading-normal break-words text-[15px]">
                      {tweet.content}
                    </p>

                    {/* Social Interaction Buttons Dock */}
                    <div className="flex items-center justify-between text-slate-500 max-w-md mt-3 -ml-2 text-xs font-medium">
                      <button className="flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors group/btn">
                        <MessageCircle className="w-4 h-4" />
                        <span>0</span>
                      </button>
                      <button className="flex items-center gap-2 p-2 rounded-full hover:bg-green-500/10 hover:text-green-400 transition-colors group/btn">
                        <Repeat2 className="w-4 h-4" />
                        <span>0</span>
                      </button>
                      <button className="flex items-center gap-2 p-2 rounded-full hover:bg-pink-500/10 hover:text-pink-400 transition-colors group/btn">
                        <Heart className="w-4 h-4" />
                        <span>0</span>
                      </button>
                      <button className="flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors group/btn">
                        <Share className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>

        {/* ========================================== */}
        {/* 🔍 RIGHT COLUMN: EXPLORE & RECOMMENDATIONS */}
        {/* ========================================== */}
        <aside className="hidden lg:block w-80 h-screen sticky top-0 py-2 flex flex-col gap-4 pl-4">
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
                <p className="font-bold text-sm text-slate-200 mt-0.5">
                  #React19
                </p>
                <span className="text-slate-500">42.5K posts</span>
              </div>
              <div className="cursor-pointer hover:bg-white/5 p-1 rounded transition">
                <span className="text-slate-500">Trending in Database</span>
                <p className="font-bold text-sm text-slate-200 mt-0.5">
                  Prisma v7
                </p>
                <span className="text-slate-500">18.9K posts</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
