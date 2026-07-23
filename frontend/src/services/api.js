import axios from "axios";

// 🌐 Target the host dynamic IP on port 5001 root API base
const API_BASE_URL = `http://${window.location.hostname}:5001/api`;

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

// Helper to attach Authorization Bearer token automatically
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ============================================================================
// AUTHENTICATION API CALLS
// ============================================================================

export const loginUser = async (emailOrUsername, password) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, {
      emailOrUsername,
      password,
    });
    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
    }
    return response.data;
  } catch (error) {
    handleAxiosError(error, "LOGIN");
  }
};

export const signupUser = async (userData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/signup`, userData);
    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
    }
    return response.data;
  } catch (error) {
    handleAxiosError(error, "SIGNUP");
  }
};

export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

// ============================================================================
// TWEET API CALLS
// ============================================================================

// 1. Fetch all tweets for the feed (secured with token so user tracking/permissions align)
export const getTweets = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/tweets`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    handleAxiosError(error, "GET Feed");
  }
};

// 2. Search tweets by keyword query
export const searchTweets = async (query) => {
  try {
    const response = await axios.get(
      `${API_BASE_URL}/tweets/search?q=${encodeURIComponent(query)}`,
      { headers: getAuthHeaders() },
    );
    return response.data;
  } catch (error) {
    handleAxiosError(error, "SEARCH");
  }
};

// 3. Create a new tweet (secured with token)
export const createTweet = async (content) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/tweets`,
      { content },
      { headers: getAuthHeaders() },
    );
    return response.data;
  } catch (error) {
    handleAxiosError(error, "POST Tweet");
  }
};

// 4. Delete a tweet by ID (secured with token)
export const deleteTweet = async (tweetId) => {
  try {
    const response = await axios.delete(`${API_BASE_URL}/tweets/${tweetId}`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error) {
    handleAxiosError(error, "DELETE Tweet");
  }
};

// 5. Toggle like status on a tweet
export const likeTweet = async (tweetId) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/tweets/${tweetId}/like`,
      {},
      {
        headers: getAuthHeaders(),
      },
    );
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
    const response = await axios.post(
      `${API_BASE_URL}/tweets/${tweetId}/repost`,
      {},
      { headers: getAuthHeaders() },
    );
    return response.data;
  } catch (error) {
    handleAxiosError(error, "REPOST Tweet");
  }
};
