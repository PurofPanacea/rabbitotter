import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import TweetComposer from "./components/TweetComposer";
import TweetFeed from "./components/TweetFeed";
import RightSidebar from "./components/RightSidebar";
import AuthModal from "./components/AuthModal";
import {
  getTweets,
  searchTweets,
  createTweet,
  deleteTweet,
  likeTweet,
  repostTweet,
  logoutUser,
} from "./services/api";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [tweetText, setTweetText] = useState("");
  const [tweets, setTweets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  // 📡 SYNCHRONIZE WITH DATABASE ON MOUNT OR TOKEN CHANGE
  useEffect(() => {
    if (token) {
      fetchTweets();
    }
  }, [token]);

  const fetchTweets = async () => {
    setLoading(true);
    try {
      const data = await getTweets();
      setTweets(data || []);
    } catch (error) {
      console.error("Error loading tweet timeline feed:", error);
    } finally {
      setLoading(false);
    }
  };

  // 🔍 SEARCH HANDLER
  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (!query.trim()) {
      setIsSearching(false);
      fetchTweets();
      return;
    }

    setIsSearching(true);
    setLoading(true);
    try {
      const data = await searchTweets(query);
      setTweets(data || []);
    } catch (error) {
      console.error("Search query execution failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
    fetchTweets();
  };

  // 📬 POST TWEET HANDLER
  const handlePostTweet = async () => {
    if (!tweetText.trim() || tweetText.length > 280) return;

    try {
      const newTweet = await createTweet(tweetText);
      setTweets([newTweet, ...tweets]);
      setTweetText("");
    } catch (error) {
      console.error("Failed to broadcast tweet entry:", error);
    }
  };

  // 🗑️ DELETE TWEET HANDLER
  const handleDeleteTweet = async (tweetId) => {
    try {
      await deleteTweet(tweetId);
      setTweets(tweets.filter((t) => String(t.id) !== String(tweetId)));
    } catch (error) {
      console.error("Failed to remove tweet entry:", error);
    }
  };

  // ❤️ OPTIMISTIC UI LIKE HANDLER WITH DATABASE PERSISTENCE & ROLLBACK
  const handleLikeTweet = async (tweetId) => {
    setTweets((prevTweets) =>
      prevTweets.map((tweet) => {
        if (String(tweet.id) === String(tweetId)) {
          const currentlyLiked = Boolean(tweet.isLiked || tweet.is_liked);
          const currentLikes = Number(
            tweet.likesCount || tweet.likes_count || 0,
          );

          const nextLiked = !currentlyLiked;
          const nextLikesCount = currentlyLiked
            ? Math.max(0, currentLikes - 1)
            : currentLikes + 1;

          return {
            ...tweet,
            is_liked: nextLiked,
            isLiked: nextLiked,
            likes_count: nextLikesCount,
            likesCount: nextLikesCount,
          };
        }
        return tweet;
      }),
    );

    try {
      const updatedTweet = await likeTweet(tweetId);
      setTweets((prevTweets) =>
        prevTweets.map((t) =>
          String(t.id) === String(tweetId) ? { ...t, ...updatedTweet } : t,
        ),
      );
    } catch (error) {
      console.error("Failed to persist like interaction:", error);
      fetchTweets();
    }
  };

  // 🔄 OPTIMISTIC UI REPOST HANDLER WITH DATABASE PERSISTENCE & ROLLBACK
  const handleRepostTweet = async (tweetId) => {
    setTweets((prevTweets) =>
      prevTweets.map((tweet) => {
        if (String(tweet.id) === String(tweetId)) {
          const currentlyReposted = Boolean(
            tweet.is_reposted || tweet.isReposted,
          );
          const currentReposts = Number(
            tweet.reposts_count || tweet.repostsCount || 0,
          );

          const nextReposted = !currentlyReposted;
          const nextRepostsCount = currentlyReposted
            ? Math.max(0, currentReposts - 1)
            : currentReposts + 1;

          return {
            ...tweet,
            is_reposted: nextReposted,
            isReposted: nextReposted,
            reposts_count: nextRepostsCount,
            repostsCount: nextRepostsCount,
          };
        }
        return tweet;
      }),
    );

    try {
      const updatedTweet = await repostTweet(tweetId);
      setTweets((prevTweets) =>
        prevTweets.map((t) =>
          String(t.id) === String(tweetId) ? { ...t, ...updatedTweet } : t,
        ),
      );
    } catch (error) {
      console.error("Failed to persist repost interaction:", error);
      fetchTweets();
    }
  };

  const handleLogout = () => {
    logoutUser();
    setToken(null);
    setTweets([]);
  };

  // 🔒 AUTH GUARD: If no active token, display authentication modal
  if (!token) {
    return (
      <div className="min-h-screen bg-black text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
          <h1 className="text-2xl font-bold mb-6 text-center text-sky-400">
            RabbitOtter
          </h1>
          <AuthModal
            onLoginSuccess={() => setToken(localStorage.getItem("token"))}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-slate-100 flex justify-center selection:bg-sky-500/30">
      <div className="flex w-full max-w-7xl px-4 gap-2">
        {/* LEFT SIDEBAR NAVIGATION */}
        <Sidebar />

        {/* CENTER TIMELINE */}
        <main className="flex-1 max-w-2xl border-r border-slate-800 min-h-screen pb-24">
          <header className="sticky top-0 bg-black/80 backdrop-blur-md border-b border-slate-800 p-4 z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold tracking-tight text-slate-100">
                {isSearching ? `Search results for "${searchQuery}"` : "Home"}
              </h1>
              <div className="flex items-center gap-3">
                {isSearching && (
                  <button
                    onClick={clearSearch}
                    className="text-xs font-semibold text-sky-400 hover:underline"
                  >
                    Back to timeline
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  className="text-xs font-semibold text-rose-400 hover:text-rose-300 border border-rose-500/30 px-3 py-1 rounded-full transition"
                >
                  Log out
                </button>
              </div>
            </div>
            <div className="flex text-sm text-slate-400 font-semibold border-t border-slate-900 pt-2 -mx-4">
              <div className="flex-1 text-center py-2 hover:bg-slate-900/50 cursor-pointer text-slate-100 border-b-4 border-sky-500">
                For you
              </div>
              <div className="flex-1 text-center py-2 hover:bg-slate-900/50 cursor-pointer">
                Following
              </div>
            </div>
          </header>

          <TweetComposer
            tweetText={tweetText}
            setTweetText={setTweetText}
            onPostTweet={handlePostTweet}
          />

          <TweetFeed
            tweets={tweets}
            loading={loading}
            isSearching={isSearching}
            searchQuery={searchQuery}
            onDeleteTweet={handleDeleteTweet}
            onLikeTweet={handleLikeTweet}
            onRepostTweet={handleRepostTweet}
          />
        </main>

        {/* RIGHT COLUMN */}
        <RightSidebar
          searchQuery={searchQuery}
          onSearchChange={handleSearch}
          onClearSearch={clearSearch}
        />
      </div>
    </div>
  );
}
