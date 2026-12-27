import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true
});

export function getErrorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === "ERR_NETWORK" || (!error.response && error.request)) {
    return "Unable to connect to the RetailIntel API. Check that the backend is running.";
  }
  return error.message || "Something went wrong";
}
