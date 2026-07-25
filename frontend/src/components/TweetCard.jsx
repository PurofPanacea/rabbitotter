import { MessageCircle, Repeat2, Heart, Share, Trash2 } from "lucide-react";

export default function TweetCard({
  tweet,
  currentUser, // 👈 Added currentUser prop
  onDeleteTweet,
  onLikeTweet,
  onRepostTweet,
}) {
  // Safe date formatter helper
  const formatDate = (dateString) => {
    if (!dateString) return "Just now";
    const date = new Date(dateString);
    return isNaN(date.getTime())
      ? "Just now"
      : date.toLocaleDateString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "long",
          year: "numeric",
        });
  };

  // Check if active user is author of this post
  const isAuthor =
    (currentUser?.id && String(currentUser.id) === String(tweet?.authorId)) ||
    (currentUser?.userId &&
      String(currentUser.userId) === String(tweet?.authorId)) ||
    (currentUser?.username && currentUser.username === tweet?.author?.username);

  // Safe boolean & count checks (handles snake_case and camelCase)
  const isLiked = Boolean(tweet?.is_liked || tweet?.isLiked);
  const likesCount = tweet?.likes_count ?? tweet?.likesCount ?? 0;

  const isReposted = Boolean(tweet?.is_reposted || tweet?.isReposted);
  const repostsCount = tweet?.reposts_count ?? tweet?.repostsCount ?? 0;

  return (
    <article className="p-4 border-b border-slate-800 hover:bg-slate-900/20 transition-colors duration-150 flex gap-3 group cursor-pointer">
      {/* Avatar box initialization check */}
      <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white uppercase shadow-sm flex-shrink-0">
        {tweet?.author?.avatar ||
          tweet?.author?.name?.[0] ||
          tweet?.author?.username?.[0] ||
          "𝕏"}
      </div>

      {/* Tweet Content Envelope */}
      <div className="flex flex-col gap-1 flex-1">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-bold text-slate-200 hover:underline">
              {tweet?.author?.name || tweet?.author?.username || "User"}
            </span>
            <span className="text-slate-500">
              @{tweet?.author?.username || "user"}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-500 hover:underline text-xs">
              {formatDate(tweet?.createdAt || tweet?.created_at)}
            </span>
          </div>

          {/* Render trash icon dynamically if logged in user is the author */}
          {isAuthor && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteTweet?.(tweet.id);
              }}
              className="text-slate-600 hover:text-red-500 p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
              title="Delete Tweet"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Post Copy */}
        <p className="text-slate-200 whitespace-pre-wrap leading-normal break-words text-[15px]">
          {tweet?.content || ""}
        </p>

        {/* Social Interaction Buttons Dock */}
        <div className="flex items-center justify-between text-slate-500 max-w-md mt-3 -ml-2 text-xs font-medium">
          <button className="flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors group/btn">
            <MessageCircle className="w-4 h-4" />
            <span>0</span>
          </button>

          {/* Repost Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRepostTweet?.(tweet.id);
            }}
            className={`flex items-center gap-2 p-2 rounded-full hover:bg-green-500/10 hover:text-green-400 transition-colors group/btn ${
              isReposted ? "text-green-400 font-bold" : "text-slate-500"
            }`}
          >
            <Repeat2 className="w-4 h-4" />
            <span>{repostsCount}</span>
          </button>

          {/* Like Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onLikeTweet?.(tweet.id);
            }}
            className={`flex items-center gap-2 p-2 rounded-full hover:bg-rose-500/10 hover:text-rose-500 transition-colors group/btn ${
              isLiked ? "text-rose-500 font-bold" : "text-slate-500"
            }`}
          >
            <Heart
              className="w-4 h-4 transition-all duration-150"
              fill={isLiked ? "currentColor" : "none"}
            />
            <span>{likesCount}</span>
          </button>

          <button className="flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors group/btn">
            <Share className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
