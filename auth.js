const ACCESS_PASSWORD = "pv2601";
const AUTH_STORAGE_KEY = "totalizzatori-authenticated-v1";
const isLoginPage =
  location.pathname.endsWith("/index.html") || location.pathname.endsWith("/");

if (!isLoginPage && localStorage.getItem(AUTH_STORAGE_KEY) !== "true") {
  document.documentElement.classList.add("auth-required");
  location.replace("./index.html");
}

if (isLoginPage && localStorage.getItem(AUTH_STORAGE_KEY) === "true") {
  location.replace("./totalizzatori.html");
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-logout]").forEach((button) => {
    button.addEventListener("click", () => {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      location.replace("./index.html");
    });
  });

  const loginForm = document.querySelector("#loginForm");
  if (!loginForm) return;

  const passwordInput = document.querySelector("#passwordInput");
  const loginError = document.querySelector("#loginError");

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (passwordInput.value !== ACCESS_PASSWORD) {
      loginError.hidden = false;
      passwordInput.focus();
      passwordInput.select();
      return;
    }

    localStorage.setItem(AUTH_STORAGE_KEY, "true");
    location.replace("./totalizzatori.html");
  });
});
