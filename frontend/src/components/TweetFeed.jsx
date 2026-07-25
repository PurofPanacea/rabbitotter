import TweetCard from "./TweetCard";

export default function TweetFeed({
  tweets,
  loading,
  currentUser, // 👈 Accept currentUser here
  isSearching,
  searchQuery,
  onDeleteTweet,
  onLikeTweet,
  onRepostTweet,
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
        <div className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm font-medium tracking-wide">
          {isSearching ? "Searching posts..." : "Pulsing timelines..."}
        </span>
      </div>
    );
  }

  if (tweets.length === 0) {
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

  return (
    <div className="flex flex-col">
      {tweets.map((tweet) => (
        <TweetCard
          key={tweet.id}
          tweet={tweet}
          currentUser={currentUser} // 👈 Pass to TweetCard
          onDeleteTweet={onDeleteTweet}
          onLikeTweet={onLikeTweet}
          onRepostTweet={onRepostTweet}
        />
      ))}
    </div>
  );
}
