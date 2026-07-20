import { Image, Smile } from "lucide-react";

export default function TweetComposer({
  tweetText,
  setTweetText,
  onPostTweet,
}) {
  return (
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
              onClick={onPostTweet}
              disabled={!tweetText.trim() || tweetText.length > 280}
              className="bg-sky-500 text-white font-bold px-5 py-2 rounded-full hover:bg-sky-600 transition-all duration-200 disabled:opacity-50 disabled:hover:bg-sky-500 cursor-pointer disabled:cursor-not-allowed shadow-md shadow-sky-500/5"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
