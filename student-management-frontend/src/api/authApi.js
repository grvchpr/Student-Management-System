import axiosClient from "./axiosClient";

export const loginUser = async (username, password) => {
  const response = await axiosClient.post("/auth/login", {
    username,
    password,
  });

  return response.data;
};

export const loginWith2fa = async (username, password, twoFactorCode) => {
  const response = await axiosClient.post("/auth/login/2fa", {
    username,
    password,
    twoFactorCode,
  });

  return response.data;
};

export const changePassword = async (passwordData) => {
  const response = await axiosClient.post(
    "/auth/change-password",
    passwordData
  );

  return response.data;
};

export const registerUser = async (username, email, password) => {
  const response = await axiosClient.post("/auth/register", {
    username,
    email,
    password,
    confirmPassword: password,
  });

  return response.data;
};

export const forgotPassword = async (usernameOrEmail) => {
  const response = await axiosClient.post("/auth/forgot-password", {
    usernameOrEmail,
  });
  return response.data;
};

export const verifyOtp = async (verifyData) => {
  const response = await axiosClient.post("/auth/verify-otp", verifyData);
  return response.data;
};

export const resetPassword = async (resetData) => {
  const response = await axiosClient.post("/auth/reset-password", resetData);
  return response.data;
};

export const getTwoFactorSetup = async () => {
  const response = await axiosClient.get("/auth/2fa/setup");
  return response.data;
};

export const confirmTwoFactorSetup = async (username, code) => {
  const response = await axiosClient.post("/auth/2fa/confirm", {
    username,
    code,
  });

  return response.data;
};

export const disableTwoFactor = async () => {
  const response = await axiosClient.post("/auth/2fa/disable");
  return response.data;
};