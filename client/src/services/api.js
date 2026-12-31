import axios from "axios";

const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "/api";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || defaultApiUrl,
  withCredentials: true
});

export function getErrorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === "ERR_NETWORK" || (!error.response && error.request)) {
    return "Unable to connect to the RetailIntel API. Check that the backend is running.";
  }
  return error.message || "Something went wrong";
}
