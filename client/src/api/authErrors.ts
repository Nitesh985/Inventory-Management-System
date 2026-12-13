import axios from 'axios';

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return 'The request timed out. Please try again.';
      }
      return 'Unable to reach the server. Check your internet connection and try again.';
    }

    const status = error.response.status;
    const payload = error.response.data as
      | { message?: string; error?: string; data?: { message?: string } }
      | undefined;

    const serverMessage =
      payload?.message ||
      payload?.error ||
      payload?.data?.message;

    if (status === 400) {
      return serverMessage || 'Some details are invalid. Please check the form and try again.';
    }
    if (status === 401) {
      return serverMessage || 'Invalid email or password.';
    }
    if (status === 409) {
      return serverMessage || 'An account already exists with this email.';
    }
    if (status === 429) {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    if (status >= 500) {
      return 'The server is temporarily unavailable. Please try again shortly.';
    }

    if (serverMessage) return serverMessage;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}
