import axios from "axios";

// 🌐 Target the host dynamic IP on port 5001 (e.g. http://172.20.10.4:5001/api/tweets)
const API_BASE_URL = `http://${window.location.hostname}:5001/api/tweets`;

// Helper to format Axios network errors clearly
const handleAxiosError = (error, actionName) => {
  const message =
    error.response?.data?.error ||
    error.response?.data?.message ||
    error.message ||
    "Network connection error";

  const formattedError = new Error(
    `[${actionName}] ${message} (Target: ${API_BASE_URL})`,
  );
  console.error(formattedError);
  throw formattedError;
};

// 1. Fetch all tweets for the feed
export const getTweets = async () => {
  try {
    const response = await axios.get(API_BASE_URL);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "GET Feed");
  }
};

// 2. Search tweets by keyword query
export const searchTweets = async (query) => {
  try {
    const response = await axios.get(
      `${API_BASE_URL}/search?q=${encodeURIComponent(query)}`,
    );
    return response.data;
  } catch (error) {
    handleAxiosError(error, "SEARCH");
  }
};

// 3. Create a new tweet (defaults to username "danz")
export const createTweet = async (content, username = "danz") => {
  try {
    const response = await axios.post(API_BASE_URL, {
      content,
      username,
    });
    return response.data;
  } catch (error) {
    handleAxiosError(error, "POST Tweet");
  }
};

// 4. Delete a tweet by ID
export const deleteTweet = async (tweetId) => {
  try {
    const response = await axios.delete(`${API_BASE_URL}/${tweetId}`);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "DELETE Tweet");
  }
};

// 5. Toggle like status on a tweet
export const likeTweet = async (tweetId) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/${tweetId}/like`);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "LIKE Tweet");
  }
};

// Alias so both likeTweet() and toggleTweetLike() can be imported
export const toggleTweetLike = likeTweet;

// 6. Repost a tweet
export const repostTweet = async (tweetId) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/${tweetId}/repost`);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "REPOST Tweet");
  }
};
