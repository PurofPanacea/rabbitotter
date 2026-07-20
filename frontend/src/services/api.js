import axios from "axios";

const API_BASE_URL = "http://localhost:5001/api/tweets";

export const getTweets = async () => {
  const response = await axios.get(API_BASE_URL);
  return response.data;
};

export const searchTweets = async (query) => {
  const response = await axios.get(
    `${API_BASE_URL}/search?q=${encodeURIComponent(query)}`,
  );
  return response.data;
};

export const createTweet = async (content, username = "danz") => {
  const response = await axios.post(API_BASE_URL, {
    content,
    username,
  });
  return response.data;
};

export const deleteTweet = async (tweetId) => {
  const response = await axios.delete(`${API_BASE_URL}/${tweetId}`);
  return response.data;
};

export const likeTweet = async (tweetId) => {
  const response = await axios.post(`${API_BASE_URL}/${tweetId}/like`);
  return response.data;
};

export const repostTweet = async (tweetId) => {
  const response = await axios.post(`${API_BASE_URL}/${tweetId}/repost`);
  return response.data;
};
