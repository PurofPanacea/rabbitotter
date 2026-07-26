import axios from "axios";

// 🌐 Target host dynamic IP on port 5001 root API base
const HOSTNAME = window.location.hostname || "localhost";
export const BACKEND_BASE_URL = `http://${HOSTNAME}:5001`;
const API_BASE_URL = `${BACKEND_BASE_URL}/api`;

// Create an Axios instance with base URL configuration
const api = axios.create({
  baseURL: API_BASE_URL,
});

// Automatically inject Authorization Bearer token into every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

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

// Helper to format relative image upload paths into absolute backend URLs
export const getMediaUrl = (url) => {
  if (!url) return null;
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  return `${BACKEND_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

// ============================================================================
// AUTHENTICATION API CALLS
// ============================================================================

export const loginUser = async (emailOrUsername, password) => {
  try {
    const response = await api.post("/auth/login", {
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
    const response = await api.post("/auth/signup", userData);
    if (response.data.token) {
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
    }
    return response.data;
  } catch (error) {
    handleAxiosError(error, "SIGNUP");
  }
};

// Fetch current user details & verify active token on page refresh
export const fetchCurrentUser = async () => {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const response = await api.get("/auth/me");

    if (response.data.user) {
      localStorage.setItem("user", JSON.stringify(response.data.user));
      return response.data.user;
    }
    return null;
  } catch (error) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return null;
  }
};

export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

// ============================================================================
// TWEET & REPLY API CALLS
// ============================================================================

// 1. Fetch all top-level tweets for the feed
export const getTweets = async () => {
  try {
    const response = await api.get("/tweets");
    return response.data;
  } catch (error) {
    handleAxiosError(error, "GET Feed");
  }
};

// 2. Search tweets by keyword query
export const searchTweets = async (query) => {
  try {
    const response = await api.get(
      `/tweets/search?q=${encodeURIComponent(query)}`,
    );
    return response.data;
  } catch (error) {
    handleAxiosError(error, "SEARCH");
  }
};

// 3. Create a new tweet (Accepts string, object, or FormData)
export const createTweet = async (payload) => {
  try {
    let requestData = payload;

    if (typeof payload === "string") {
      requestData = { content: payload };
    }

    // DEBUG DIAGNOSTICS
    console.log("🔍 [api.js createTweet] Sending payload:", requestData);
    console.log(
      "🔍 [api.js createTweet] Is FormData?",
      requestData instanceof FormData,
    );

    // Axios automatically handles boundary formatting when passing FormData
    const response = await api.post("/tweets", requestData);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "POST Tweet");
  }
};

// 4. Delete a tweet by ID
export const deleteTweet = async (tweetId) => {
  try {
    const response = await api.delete(`/tweets/${tweetId}`);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "DELETE Tweet");
  }
};

// 5. Toggle like status on a tweet
export const likeTweet = async (tweetId) => {
  try {
    const response = await api.post(`/tweets/${tweetId}/like`, {});
    return response.data;
  } catch (error) {
    handleAxiosError(error, "LIKE Tweet");
  }
};

export const toggleTweetLike = likeTweet;

// 6. Toggle repost status on a tweet
export const repostTweet = async (tweetId) => {
  try {
    const response = await api.post(`/tweets/${tweetId}/repost`, {});
    return response.data;
  } catch (error) {
    handleAxiosError(error, "REPOST Tweet");
  }
};

export const toggleTweetRepost = repostTweet;

// 7. Get single tweet with its complete reply thread
export const getTweetById = async (tweetId) => {
  try {
    const response = await api.get(`/tweets/${tweetId}`);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "GET Tweet Details");
  }
};

// 8. Post a reply to a tweet (Accepts string, object, or FormData payload)
export const replyToTweet = async (tweetId, payload) => {
  try {
    let requestData = payload;

    if (typeof payload === "string") {
      requestData = { content: payload };
    }

    // DEBUG DIAGNOSTICS
    console.log("🔍 [api.js replyToTweet] Sending payload:", requestData);
    console.log(
      "🔍 [api.js replyToTweet] Is FormData?",
      requestData instanceof FormData,
    );

    // Axios automatically handles boundary formatting when passing FormData
    const response = await api.post(`/tweets/${tweetId}/reply`, requestData);
    return response.data;
  } catch (error) {
    handleAxiosError(error, "POST Reply");
  }
};
