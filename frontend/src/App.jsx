import { useState, useEffect, useRef } from "react";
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
  fetchCurrentUser,
} from "./services/api";

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [tweetText, setTweetText] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaUrl, setMediaUrl] = useState("");
  const [tweets, setTweets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const searchDebounceRef = useRef(null);

  // 🛡️ INITIALIZE & VERIFY ACTIVE SESSION ON BOOT
  const initAuth = async () => {
    setIsInitializing(true);
    try {
      const currentUser = await fetchCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        setToken(localStorage.getItem("token"));
      } else {
        setUser(null);
        setToken(null);
      }
    } catch (err) {
      console.error("Auth initialization failed:", err);
      setUser(null);
      setToken(null);
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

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

  // 🔍 DEBOUNCED SEARCH HANDLER
  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    if (!query.trim()) {
      setIsSearching(false);
      fetchTweets();
      return;
    }

    setIsSearching(true);
    searchDebounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchTweets(query);
        setTweets(data || []);
      } catch (error) {
        console.error("Search query execution failed:", error);
      } finally {
        setLoading(false);
      }
    }, 300);
  };

  const clearSearch = () => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    setSearchQuery("");
    setIsSearching(false);
    fetchTweets();
  };

  // 📬 POST TWEET HANDLER
  const handlePostTweet = async (incomingPayload) => {
    if (isPosting) return;

    setIsPosting(true);
    try {
      let payload = incomingPayload;

      // Fallback construction if payload was not passed directly from TweetComposer
      if (!payload) {
        const trimmedText = tweetText.trim();
        if (mediaFile) {
          const formData = new FormData();
          if (trimmedText) formData.append("content", trimmedText);
          formData.append("media", mediaFile);
          payload = formData;
        } else {
          payload = {
            content: trimmedText || null,
            mediaUrl: mediaUrl.trim() || null,
          };
        }
      }

      // 🧪 DEBUG LOGS
      console.log("=== [App.jsx handlePostTweet] START ===");
      console.log("Is payload FormData?", payload instanceof FormData);
      if (payload instanceof FormData) {
        for (let [key, val] of payload.entries()) {
          console.log(`FormData key: ${key} ->`, val);
        }
      } else {
        console.log("Payload Object:", payload);
      }

      const newTweet = await createTweet(payload);
      console.log("=== [App.jsx handlePostTweet] SUCCESS ===", newTweet);

      if (newTweet) {
        setTweets((prev) => [newTweet, ...prev]);
      }

      // Reset composer state
      setTweetText("");
      setMediaFile(null);
      setMediaUrl("");
    } catch (error) {
      console.error("Failed to broadcast tweet entry:", error);
      alert(
        "Failed to send tweet. Please check browser dev console for details.",
      );
    } finally {
      setIsPosting(false);
    }
  };

  // 🗑️ DELETE TWEET HANDLER
  const handleDeleteTweet = async (tweetId) => {
    try {
      await deleteTweet(tweetId);
      setTweets((prev) => prev.filter((t) => String(t.id) !== String(tweetId)));
    } catch (error) {
      console.error("Failed to remove tweet entry:", error);
    }
  };

  // ❤️ OPTIMISTIC UI LIKE HANDLER WITH ROLLBACK
  const handleLikeTweet = async (tweetId) => {
    setTweets((prevTweets) =>
      prevTweets.map((tweet) => {
        if (String(tweet.id) === String(tweetId)) {
          const currentlyLiked = Boolean(tweet.isLiked || tweet.is_liked);
          const currentLikes = Number(
            tweet.likesCount ?? tweet.likes_count ?? 0,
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
      if (updatedTweet) {
        setTweets((prevTweets) =>
          prevTweets.map((t) =>
            String(t.id) === String(tweetId)
              ? {
                  ...t,
                  ...updatedTweet,
                  isLiked: updatedTweet.isLiked ?? updatedTweet.is_liked,
                  is_liked: updatedTweet.isLiked ?? updatedTweet.is_liked,
                  likesCount:
                    updatedTweet.likesCount ?? updatedTweet.likes_count,
                  likes_count:
                    updatedTweet.likesCount ?? updatedTweet.likes_count,
                }
              : t,
          ),
        );
      }
    } catch (error) {
      console.error("Failed to persist like interaction:", error);
      fetchTweets();
    }
  };

  // 🔄 OPTIMISTIC UI REPOST HANDLER WITH ROLLBACK
  const handleRepostTweet = async (tweetId) => {
    setTweets((prevTweets) =>
      prevTweets.map((tweet) => {
        if (String(tweet.id) === String(tweetId)) {
          const currentlyReposted = Boolean(
            tweet.is_reposted || tweet.isReposted,
          );
          const currentReposts = Number(
            tweet.repostsCount ?? tweet.reposts_count ?? 0,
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
      if (updatedTweet) {
        setTweets((prevTweets) =>
          prevTweets.map((t) =>
            String(t.id) === String(tweetId)
              ? {
                  ...t,
                  ...updatedTweet,
                  isReposted:
                    updatedTweet.isReposted ?? updatedTweet.is_reposted,
                  is_reposted:
                    updatedTweet.isReposted ?? updatedTweet.is_reposted,
                  repostsCount:
                    updatedTweet.repostsCount ?? updatedTweet.reposts_count,
                  reposts_count:
                    updatedTweet.repostsCount ?? updatedTweet.reposts_count,
                }
              : t,
          ),
        );
      }
    } catch (error) {
      console.error("Failed to persist repost interaction:", error);
      fetchTweets();
    }
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setToken(null);
    setTweets([]);
  };

  // ⏳ INITIAL LOADING STATE
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-black text-slate-400 flex items-center justify-center">
        <p className="animate-pulse text-sm font-medium">
          Verifying session...
        </p>
      </div>
    );
  }

  // 🔒 AUTH GUARD
  if (!token || !user) {
    return (
      <div className="min-h-screen bg-black text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
          <h1 className="text-2xl font-bold mb-6 text-center text-sky-400">
            RabbitOtter
          </h1>
          <AuthModal onLoginSuccess={initAuth} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-slate-100 flex justify-center selection:bg-sky-500/30">
      <div className="flex w-full max-w-7xl px-4 gap-2">
        {/* LEFT SIDEBAR NAVIGATION */}
        <Sidebar user={user} onLogout={handleLogout} />

        {/* CENTER TIMELINE */}
        <main className="flex-1 max-w-2xl border-r border-slate-800 min-h-screen pb-24">
          <header className="sticky top-0 bg-black/80 backdrop-blur-md border-b border-slate-800 p-4 z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-100">
                  {isSearching ? `Search results for "${searchQuery}"` : "Home"}
                </h1>
                {user?.username && (
                  <p className="text-xs text-slate-400">
                    Logged in as @{user.username}
                  </p>
                )}
              </div>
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
            mediaFile={mediaFile}
            setMediaFile={setMediaFile}
            mediaUrl={mediaUrl}
            setMediaUrl={setMediaUrl}
            onPostTweet={handlePostTweet}
            currentUser={user}
            isPosting={isPosting}
          />

          <TweetFeed
            tweets={tweets}
            loading={loading}
            currentUser={user}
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
