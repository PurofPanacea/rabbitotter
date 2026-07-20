import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import TweetComposer from "./components/TweetComposer";
import TweetFeed from "./components/TweetFeed";
import RightSidebar from "./components/RightSidebar";
import {
  getTweets,
  searchTweets,
  createTweet,
  deleteTweet,
  likeTweet,
  repostTweet,
} from "./services/api";

export default function App() {
  const [tweetText, setTweetText] = useState("");
  const [tweets, setTweets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  // 📡 SYNCHRONIZE WITH DATABASE ON MOUNT
  useEffect(() => {
    fetchTweets();
  }, []);

  const fetchTweets = async () => {
    setLoading(true);
    try {
      const data = await getTweets();
      setTweets(data);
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
      setTweets(data);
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
      const newTweet = await createTweet(tweetText, "danz");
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
      setTweets(tweets.filter((t) => t.id !== tweetId));
    } catch (error) {
      console.error("Failed to remove tweet entry:", error);
    }
  };

  // ❤️ OPTIMISTIC UI LIKE HANDLER
  const handleLikeTweet = async (tweetId) => {
    setTweets((prevTweets) =>
      prevTweets.map((tweet) => {
        if (tweet.id === tweetId) {
          const isLiked = tweet.is_liked;
          return {
            ...tweet,
            is_liked: !isLiked,
            likes_count: isLiked
              ? Number(tweet.likes_count || 0) - 1
              : Number(tweet.likes_count || 0) + 1,
          };
        }
        return tweet;
      }),
    );

    try {
      await likeTweet(tweetId);
    } catch (error) {
      console.error("Failed to persist like interaction:", error);
      fetchTweets();
    }
  };

  // 🔄 OPTIMISTIC UI REPOST HANDLER
  const handleRepostTweet = async (tweetId) => {
    setTweets((prevTweets) =>
      prevTweets.map((tweet) => {
        if (tweet.id === tweetId) {
          const isReposted = tweet.is_reposted;
          return {
            ...tweet,
            is_reposted: !isReposted,
            reposts_count: isReposted
              ? Number(tweet.reposts_count || 0) - 1
              : Number(tweet.reposts_count || 0) + 1,
          };
        }
        return tweet;
      }),
    );

    try {
      await repostTweet(tweetId);
    } catch (error) {
      console.error("Failed to persist repost interaction:", error);
      fetchTweets();
    }
  };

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
              {isSearching && (
                <button
                  onClick={clearSearch}
                  className="text-xs font-semibold text-sky-400 hover:underline"
                >
                  Back to timeline
                </button>
              )}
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
