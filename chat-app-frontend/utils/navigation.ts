export const navigateToLogin = () => {
    localStorage.removeItem("username");
    window.location.href = "/login";
  };
  