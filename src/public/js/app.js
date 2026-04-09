(() => {
  const accessTokenInput = document.getElementById("accessTokenInput");
  const sessionTokenInput = document.getElementById("sessionTokenInput");
  const apiTokenInput = document.getElementById("apiTokenInput");
  const apiTokenValidateInput = document.getElementById("apiTokenValidateInput");
  const packagePassword = document.getElementById("packagePassword");
  const packageTemporaryPassword = document.getElementById("packageTemporaryPassword");

  if (window.__AUTH_STATE__) {
    if (window.__AUTH_STATE__.accessToken) {
      localStorage.setItem("accessToken", window.__AUTH_STATE__.accessToken);
      document.cookie = `portalAccessToken=${window.__AUTH_STATE__.accessToken}; path=/`;
      if (accessTokenInput && !accessTokenInput.value) {
        accessTokenInput.value = window.__AUTH_STATE__.accessToken;
      }
    }
    if (window.__AUTH_STATE__.sessionToken) {
      sessionStorage.setItem("sessionToken", window.__AUTH_STATE__.sessionToken);
      document.cookie = `portalSessionToken=${window.__AUTH_STATE__.sessionToken}; path=/`;
      if (sessionTokenInput && !sessionTokenInput.value) {
        sessionTokenInput.value = window.__AUTH_STATE__.sessionToken;
      }
    }
  } else {
    const localAccessToken = localStorage.getItem("accessToken");
    const localSessionToken = sessionStorage.getItem("sessionToken");
    if (accessTokenInput && localAccessToken) {
      accessTokenInput.value = localAccessToken;
    }
    if (sessionTokenInput && localSessionToken) {
      sessionTokenInput.value = localSessionToken;
    }
  }

  if (apiTokenInput) {
    const storedApiToken = localStorage.getItem("apiToken");
    if (!apiTokenInput.value && storedApiToken) {
      apiTokenInput.value = storedApiToken;
    }
    apiTokenInput.addEventListener("input", () => {
      localStorage.setItem("apiToken", apiTokenInput.value);
      document.cookie = `portalApiToken=${apiTokenInput.value}; path=/`;
    });
  }

  if (apiTokenValidateInput) {
    const storedApiToken = localStorage.getItem("apiToken");
    if (!apiTokenValidateInput.value && storedApiToken) {
      apiTokenValidateInput.value = storedApiToken;
    }
  }

  if (packagePassword && packageTemporaryPassword) {
    const storedPackagePassword = localStorage.getItem("packagePassword");
    const storedPackageTemporaryPassword = sessionStorage.getItem("packageTemporaryPassword");
    if (!packagePassword.value && storedPackagePassword) {
      packagePassword.value = storedPackagePassword;
    }
    if (!packageTemporaryPassword.value && storedPackageTemporaryPassword) {
      packageTemporaryPassword.value = storedPackageTemporaryPassword;
    }
    localStorage.setItem("packagePassword", packagePassword.value);
    sessionStorage.setItem("packageTemporaryPassword", packageTemporaryPassword.value);
    packagePassword.addEventListener("input", () => {
      localStorage.setItem("packagePassword", packagePassword.value);
    });
    packageTemporaryPassword.addEventListener("input", () => {
      sessionStorage.setItem("packageTemporaryPassword", packageTemporaryPassword.value);
    });
  }
})();
