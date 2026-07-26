import { useState, useEffect, useRef } from "react";
import {
  MessageCircle,
  Repeat2,
  Heart,
  Share,
  Trash2,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { replyToTweet, getTweetById, getMediaUrl } from "../services/api";

export default function TweetCard({
  tweet,
  currentUser,
  onDeleteTweet,
  onLikeTweet,
  onRepostTweet,
}) {
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replies, setReplies] = useState([]);
  const [hasFetchedReplies, setHasFetchedReplies] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [repliesCount, setRepliesCount] = useState(
    tweet?.replies_count ?? tweet?.repliesCount ?? tweet?.replies?.length ?? 0,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "info",
  });

  const toastTimerRef = useRef(null);

  // Sync replies count if the parent tweet prop changes
  useEffect(() => {
    const updatedCount =
      tweet?.replies_count ??
      tweet?.repliesCount ??
      tweet?.replies?.length ??
      0;
    setRepliesCount(updatedCount);
  }, [tweet]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Helper to trigger floating toast notifications
  const triggerToast = (message, type = "info") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast({ show: false, message: "", type: "info" });
    }, 3000);
  };

  // Date formatter helper
  const formatDate = (dateString) => {
    if (!dateString) return "Just now";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Just now";
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Author check logic
  const currentId = currentUser?.id ?? currentUser?.userId;
  const tweetAuthorId = tweet?.authorId ?? tweet?.author?.id;
  const isAuthor =
    (currentId &&
      tweetAuthorId &&
      String(currentId) === String(tweetAuthorId)) ||
    (currentUser?.username &&
      tweet?.author?.username &&
      currentUser.username === tweet.author.username);

  const isLiked = Boolean(tweet?.is_liked || tweet?.isLiked);
  const likesCount = tweet?.likes_count ?? tweet?.likesCount ?? 0;

  const isReposted = Boolean(tweet?.is_reposted || tweet?.isReposted);
  const repostsCount = tweet?.reposts_count ?? tweet?.repostsCount ?? 0;

  // Extract and format post media URL safely using getMediaUrl helper
  const rawMedia =
    tweet?.mediaUrl ||
    tweet?.media_url ||
    tweet?.image ||
    tweet?.imageUrl ||
    tweet?.image_url;
  const fullMediaUrl = getMediaUrl(rawMedia);

  // Extract author avatar with fallback formatting
  const authorAvatarUrl = getMediaUrl(tweet?.author?.avatar);

  // 1. Fetch Replies
  useEffect(() => {
    if (showReplyBox && tweet?.id && !hasFetchedReplies) {
      setLoadingReplies(true);
      getTweetById(tweet.id)
        .then((data) => {
          if (Array.isArray(data?.replies)) {
            setReplies(data.replies);
            setRepliesCount(data.replies.length);
          }
          setHasFetchedReplies(true);
        })
        .catch((err) => {
          console.error("Error fetching replies:", err);
          triggerToast("Failed to load replies", "error");
        })
        .finally(() => setLoadingReplies(false));
    }
  }, [showReplyBox, tweet?.id, hasFetchedReplies]);

  // 2. Reply Submission
  const handleReplySubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const content = replyText.trim();
    if (!content || isSubmitting) return;

    setIsSubmitting(true);
    setReplyText("");

    // Optimistic payload
    const tempReply = {
      id: `temp-${Date.now()}-${Math.random()}`,
      content,
      createdAt: new Date().toISOString(),
      author: {
        name: currentUser?.name || currentUser?.username || "You",
        username: currentUser?.username || "you",
        avatar: currentUser?.avatar || null,
      },
    };

    setReplies((prev) => [tempReply, ...prev]);
    setRepliesCount((prev) => prev + 1);

    try {
      const serverReply = await replyToTweet(tweet.id, content);
      if (serverReply?.id) {
        setReplies((prev) =>
          prev.map((r) => (r.id === tempReply.id ? serverReply : r)),
        );
      }
      triggerToast("Reply posted!", "success");
    } catch (err) {
      console.error("Failed to post reply:", err);
      // Rollback optimistic state
      setReplies((prev) => prev.filter((r) => r.id !== tempReply.id));
      setRepliesCount((prev) => Math.max(0, prev - 1));
      setReplyText(content);
      triggerToast("Failed to post reply. Try again.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Web Share API with Clipboard Fallback
  const handleShare = async (e) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/tweet/${tweet?.id}`;
    const shareData = {
      title: `Post by ${tweet?.author?.name || "User"}`,
      text: tweet?.content,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled share action
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        triggerToast("Link copied to clipboard!", "success");
      } catch {
        triggerToast("Could not copy link", "error");
      }
    }
  };

  return (
    <article className="p-4 border-b border-slate-800 hover:bg-slate-900/20 transition-colors duration-150 flex gap-3 group relative">
      {/* Floating Toast Notification */}
      {toast.show && (
        <div
          className={`absolute top-2 right-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg backdrop-blur-md transition-all duration-200 ${
            toast.type === "error"
              ? "bg-rose-500/90 text-white"
              : "bg-sky-500/90 text-white"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white uppercase shadow-sm flex-shrink-0 select-none overflow-hidden">
        {authorAvatarUrl ? (
          <img
            src={authorAvatarUrl}
            alt={tweet?.author?.name || "User"}
            className="w-full h-full object-cover"
          />
        ) : (
          tweet?.author?.name?.[0] || tweet?.author?.username?.[0] || "𝕏"
        )}
      </div>

      {/* Main Container */}
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-sm truncate">
            <span className="font-bold text-slate-200 hover:underline truncate">
              {tweet?.author?.name || tweet?.author?.username || "User"}
            </span>
            <span className="text-slate-500 truncate">
              @{tweet?.author?.username || "user"}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-500 hover:underline text-xs flex-shrink-0">
              {formatDate(tweet?.createdAt || tweet?.created_at)}
            </span>
          </div>

          {/* Delete Icon */}
          {isAuthor && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteTweet?.(tweet.id);
              }}
              className="text-slate-600 hover:text-red-500 p-1.5 rounded-full hover:bg-red-500/10 transition-colors"
              title="Delete Tweet"
              aria-label="Delete tweet"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Post Copy */}
        {tweet?.content && (
          <p className="text-slate-200 whitespace-pre-wrap leading-normal break-words text-[15px]">
            {tweet.content}
          </p>
        )}

        {/* Media Attachments */}
        {fullMediaUrl && (
          <div className="mt-2 rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-900/40">
            <img
              src={fullMediaUrl}
              alt="Tweet attachment"
              className="w-full h-auto max-h-96 object-cover"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.parentElement.style.display = "none";
              }}
            />
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between text-slate-500 max-w-md mt-3 -ml-2 text-xs font-medium">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowReplyBox(!showReplyBox);
            }}
            className={`flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors ${
              showReplyBox ? "text-sky-400" : ""
            }`}
            aria-label="Replies"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{repliesCount}</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onRepostTweet?.(tweet.id);
            }}
            className={`flex items-center gap-2 p-2 rounded-full hover:bg-green-500/10 hover:text-green-400 transition-colors ${
              isReposted ? "text-green-400 font-bold" : "text-slate-500"
            }`}
            aria-label="Repost"
          >
            <Repeat2 className="w-4 h-4" />
            <span>{repostsCount}</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onLikeTweet?.(tweet.id);
            }}
            className={`flex items-center gap-2 p-2 rounded-full hover:bg-rose-500/10 hover:text-rose-500 transition-colors ${
              isLiked ? "text-rose-500 font-bold" : "text-slate-500"
            }`}
            aria-label="Like"
          >
            <Heart
              className="w-4 h-4 transition-all duration-150"
              fill={isLiked ? "currentColor" : "none"}
            />
            <span>{likesCount}</span>
          </button>

          <button
            onClick={handleShare}
            className="flex items-center gap-2 p-2 rounded-full hover:bg-sky-500/10 hover:text-sky-400 transition-colors"
            title="Share"
            aria-label="Share"
          >
            <Share className="w-4 h-4" />
          </button>
        </div>

        {/* Reply Section Drawer */}
        {showReplyBox && (
          <div
            className="mt-3 flex flex-col gap-3 pt-3 border-t border-slate-800/60"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleReplySubmit}
              className="flex gap-2 items-center"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Post your reply..."
                disabled={isSubmitting}
                className="flex-1 bg-slate-800/80 border border-slate-700 text-slate-100 text-sm rounded-full px-4 py-2 focus:outline-none focus:border-sky-500 placeholder-slate-500 disabled:opacity-50"
                autoFocus
              />
              <button
                type="submit"
                disabled={!replyText.trim() || isSubmitting}
                className="bg-sky-500 text-white p-2 rounded-full hover:bg-sky-600 transition-colors disabled:opacity-50 flex items-center justify-center min-w-[36px] min-h-[36px]"
                aria-label="Send reply"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>

            {/* Loading / Empty / Reply list states */}
            {loadingReplies ? (
              <div className="flex flex-col gap-2 mt-2">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="p-3 bg-slate-900/40 border border-slate-800/60 rounded-lg flex gap-3 animate-pulse"
                  >
                    <div className="w-7 h-7 rounded-full bg-slate-800 flex-shrink-0" />
                    <div className="flex flex-col gap-2 flex-1">
                      <div className="h-3 bg-slate-800 rounded w-24" />
                      <div className="h-3 bg-slate-800/60 rounded w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : replies.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-3">
                No replies yet. Be the first to join the conversation!
              </p>
            ) : (
              <div className="flex flex-col gap-2 mt-1">
                {replies.map((reply, idx) => {
                  const replyKey = reply.id || `reply-${idx}`;
                  const replyAvatar = getMediaUrl(reply.author?.avatar);

                  return (
                    <div
                      key={replyKey}
                      className="p-3 bg-slate-900/60 border border-slate-800 rounded-lg flex gap-2"
                    >
                      <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs text-white uppercase flex-shrink-0 overflow-hidden select-none">
                        {replyAvatar ? (
                          <img
                            src={replyAvatar}
                            alt={reply.author?.name || "User"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          reply.author?.name?.[0] ||
                          reply.author?.username?.[0] ||
                          "U"
                        )}
                      </div>
                      <div className="flex flex-col text-xs min-w-0 flex-1">
                        <div className="flex items-center gap-1 justify-between">
                          <div className="flex items-center gap-1 truncate">
                            <span className="font-bold text-slate-200 truncate">
                              {reply.author?.name ||
                                reply.author?.username ||
                                "User"}
                            </span>
                            <span className="text-slate-500 truncate">
                              @{reply.author?.username || "user"}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {formatDate(reply.createdAt || reply.created_at)}
                          </span>
                        </div>
                        <p className="text-slate-300 mt-1 break-words">
                          {reply.content}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
