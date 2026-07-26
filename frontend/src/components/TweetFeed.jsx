import TweetCard from "./TweetCard";

export default function TweetFeed({
  tweets = [],
  loading = false,
  currentUser,
  isSearching = false,
  searchQuery = "",
  onDeleteTweet,
  onLikeTweet,
  onRepostTweet,
}) {
  const safeTweets = Array.isArray(tweets) ? tweets : [];

  // Loading State
  if (loading) {
    return (
      <div className="flex flex-col">
        {/* Top Loading Status Spinner */}
        <div className="flex flex-col items-center justify-center py-8 gap-2 text-slate-500">
          <div className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium tracking-wide">
            {isSearching ? "Searching posts..." : "Pulsing timelines..."}
          </span>
        </div>

        {/* Timeline Skeleton Pulse Effect */}
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-4 border-b border-slate-800 flex gap-3 animate-pulse"
          >
            <div className="w-10 h-10 rounded-full bg-slate-800 flex-shrink-0" />
            <div className="flex flex-col gap-2 flex-1">
              <div className="h-4 bg-slate-800 rounded w-1/3" />
              <div className="h-4 bg-slate-800/70 rounded w-3/4" />
              <div className="h-4 bg-slate-800/40 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Empty State
  if (safeTweets.length === 0) {
    return (
      <div className="text-center py-12 px-4 text-slate-500">
        <p className="text-lg font-bold text-slate-400">
          {isSearching
            ? `No posts found matching "${searchQuery}"`
            : "Your network timeline is empty"}
        </p>
        <p className="text-sm mt-1">
          {isSearching
            ? "Try searching for a different keyword or topic."
            : "Compose your very first post up above to seed the thread state engine!"}
        </p>
      </div>
    );
  }

  // Timeline List Render
  return (
    <div className="flex flex-col">
      {safeTweets.map((tweet, index) => (
        <TweetCard
          key={tweet?.id || tweet?._id || index}
          tweet={tweet}
          currentUser={currentUser}
          onDeleteTweet={onDeleteTweet}
          onLikeTweet={onLikeTweet}
          onRepostTweet={onRepostTweet}
        />
      ))}
    </div>
  );
}
