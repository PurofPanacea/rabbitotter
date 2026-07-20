import { MessageCircle, Repeat2, Heart, Share, Trash2 } from "lucide-react";

export default function TweetCard({
  tweet,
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

  return (
    <article className="p-4 border-b border-slate-800 hover:bg-slate-900/20 transition-colors duration-150 flex gap-3 group cursor-pointer">
      {/* Avatar box initialization check */}
      <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white uppercase shadow-sm flex-shrink-0">
        {tweet?.author?.avatar || tweet?.author?.name?.[0] || "𝕏"}
      </div>

      {/* Tweet Content Envelope */}
      <div className="flex flex-col gap-1 flex-1">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-bold text-slate-200 hover:underline">
              {tweet?.author?.name || "User"}
            </span>
            <span className="text-slate-500">
              @{tweet?.author?.username || "user"}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-500 hover:underline text-xs">
              {formatDate(tweet?.createdAt)}
            </span>
          </div>

          {/* Trash button explicitly matching current posting profile */}
          {tweet?.author?.username === "danz" && (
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
              tweet?.is_reposted ? "text-green-400 font-bold" : ""
            }`}
          >
            <Repeat2 className="w-4 h-4" />
            <span>{tweet?.reposts_count || 0}</span>
          </button>

          {/* Like Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onLikeTweet?.(tweet.id);
            }}
            className={`flex items-center gap-2 p-2 rounded-full hover:bg-pink-500/10 hover:text-pink-400 transition-colors group/btn ${
              tweet?.is_liked ? "text-pink-400 font-bold" : ""
            }`}
          >
            <Heart
              className="w-4 h-4"
              fill={tweet?.is_liked ? "currentColor" : "none"}
            />
            <span>{tweet?.likes_count || 0}</span>
          </button>

          <button className="flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors group/btn">
            <Share className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
