import axios from "axios";

const API_BASE_URL = "http://localhost:5001/api/tweets";

// 1. Fetch all tweets for the feed
export const getTweets = async () => {
  const response = await axios.get(API_BASE_URL);
  return response.data;
};

// 2. Search tweets by keyword query
export const searchTweets = async (query) => {
  const response = await axios.get(
    `${API_BASE_URL}/search?q=${encodeURIComponent(query)}`,
  );
  return response.data;
};

// 3. Create a new tweet (defaults to username "danz")
export const createTweet = async (content, username = "danz") => {
  const response = await axios.post(API_BASE_URL, {
    content,
    username,
  });
  return response.data;
};

// 4. Delete a tweet by ID
export const deleteTweet = async (tweetId) => {
  const response = await axios.delete(`${API_BASE_URL}/${tweetId}`);
  return response.data;
};

// 5. Toggle like status on a tweet
export const likeTweet = async (tweetId) => {
  const response = await axios.post(`${API_BASE_URL}/${tweetId}/like`);
  return response.data;
};

// Alias so both likeTweet() and toggleTweetLike() can be imported and used interchangeably
export const toggleTweetLike = likeTweet;

// 6. Repost a tweet
export const repostTweet = async (tweetId) => {
  const response = await axios.post(`${API_BASE_URL}/${tweetId}/repost`);
  return response.data;
};
