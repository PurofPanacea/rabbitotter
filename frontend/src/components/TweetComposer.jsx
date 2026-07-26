import { useState, useRef, useEffect } from "react";
import { Image, Link, X, Loader2 } from "lucide-react";

export default function TweetComposer({
  tweetText,
  setTweetText,
  mediaFile,
  setMediaFile,
  mediaUrl,
  setMediaUrl,
  onPostTweet,
  currentUser = null,
  isPosting = false,
}) {
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [objectPreviewUrl, setObjectPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  // Manage object URL memory lifecycle
  useEffect(() => {
    if (!mediaFile) {
      setObjectPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(mediaFile);
    setObjectPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [mediaFile]);

  // Trigger hidden native file picker
  const handleImageButtonClick = () => {
    fileInputRef.current?.click();
  };

  // Handle binary file selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setMediaFile(file);
      setMediaUrl(""); // Clear external URL if a file is uploaded
      setShowUrlInput(false);
    }
  };

  // Clear all media attachments
  const handleClearMedia = () => {
    setMediaFile(null);
    setMediaUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Construct payload (FormData vs JSON) and trigger post
  const handlePostSubmit = () => {
    const trimmedText = tweetText.trim();
    if (!trimmedText && !mediaFile && !mediaUrl.trim()) return;

    let payload;

    if (mediaFile) {
      // ⚠️ Send multipart FormData for uploaded local files
      payload = new FormData();
      if (trimmedText) payload.append("content", trimmedText);
      payload.append("media", mediaFile); // Field name must be "media" for Multer
    } else {
      // Send regular JSON for text or direct external image URLs
      payload = {
        content: trimmedText || null,
        mediaUrl: mediaUrl.trim() || null,
      };
    }

    onPostTweet(payload);
  };

  // Resolve preview URL from File object or direct URL string
  const previewSrc = objectPreviewUrl || mediaUrl?.trim() || null;

  const hasMedia = Boolean(mediaFile || mediaUrl?.trim());
  const isTextValid = tweetText.length <= 280;
  const canPost =
    (tweetText.trim().length > 0 || hasMedia) && isTextValid && !isPosting;

  // Resolve user avatar display
  const userInitial =
    currentUser?.name?.[0]?.toUpperCase() ||
    currentUser?.username?.[0]?.toUpperCase() ||
    "D";

  return (
    <div className="p-4 border-b border-slate-800 flex gap-4">
      {/* Dynamic Avatar Placeholder */}
      <div className="w-10 h-10 rounded-full bg-sky-600 flex items-center justify-center font-bold text-white shadow-inner flex-shrink-0">
        {userInitial}
      </div>

      <div className="flex-1 flex flex-col gap-3">
        <textarea
          value={tweetText}
          onChange={(e) => setTweetText(e.target.value)}
          placeholder="What is happening?!"
          disabled={isPosting}
          className="w-full bg-transparent text-lg text-slate-100 placeholder-slate-500 focus:outline-none resize-none min-h-[80px] pt-1 disabled:opacity-60"
          maxLength={320}
        />

        {/* Media Preview Box */}
        {previewSrc && (
          <div className="relative my-1 rounded-2xl overflow-hidden border border-slate-800 max-h-80 bg-slate-900/50">
            <img
              src={previewSrc}
              alt="Attachment preview"
              className="w-full h-auto object-cover max-h-80"
            />
            <button
              type="button"
              onClick={handleClearMedia}
              disabled={isPosting}
              className="absolute top-2 right-2 bg-black/70 hover:bg-black/90 text-white p-1.5 rounded-full transition-colors disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Optional GIF/Image URL Input Toggle */}
        {showUrlInput && !mediaFile && (
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl p-2">
            <input
              type="url"
              placeholder="Paste image or GIF URL..."
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              disabled={isPosting}
              className="flex-1 bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none px-1"
            />
            <button
              type="button"
              onClick={() => setShowUrlInput(false)}
              className="text-slate-400 hover:text-slate-200 text-xs px-2"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-900 pt-3">
          {/* Visual attachments toolkit shortcuts */}
          <div className="flex items-center gap-1 text-sky-400">
            {/* Native file upload input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleImageButtonClick}
              disabled={isPosting}
              title="Upload image"
              className="p-2 rounded-full hover:bg-sky-500/10 transition-colors disabled:opacity-50"
            >
              <Image className="w-5 h-5" />
            </button>

            {/* External URL / GIF input toggle */}
            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              disabled={isPosting}
              title="Add Image/GIF URL"
              className="p-2 rounded-full hover:bg-sky-500/10 transition-colors disabled:opacity-50"
            >
              <Link className="w-5 h-5" />
            </button>
          </div>

          {/* Submittal execution group */}
          <div className="flex items-center gap-3">
            {tweetText.length > 0 && (
              <span
                className={`text-xs font-semibold tracking-wider ${
                  280 - tweetText.length < 0
                    ? "text-red-500 font-bold"
                    : 280 - tweetText.length <= 20
                      ? "text-amber-500"
                      : "text-slate-500"
                }`}
              >
                {280 - tweetText.length}
              </span>
            )}
            <button
              type="button"
              onClick={handlePostSubmit}
              disabled={!canPost}
              className="bg-sky-500 text-white font-bold px-5 py-2 rounded-full hover:bg-sky-600 transition-all duration-200 disabled:opacity-50 disabled:hover:bg-sky-500 cursor-pointer disabled:cursor-not-allowed shadow-md shadow-sky-500/5 flex items-center gap-2"
            >
              {isPosting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Post</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
