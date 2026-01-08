export const getAuthToken = (): string | null => localStorage.getItem("token");

export const clearAuthToken = () => {
    localStorage.removeItem("token");
  };
  