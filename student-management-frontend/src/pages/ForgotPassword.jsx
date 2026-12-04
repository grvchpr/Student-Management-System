import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  forgotPassword,
  verifyOtp,
  resetPassword,
} from "../api/authApi";
import toast from "react-hot-toast";

const forgotPasswordSchema = z.object({
  usernameOrEmail: z
    .string()
    .trim()
    .min(1, "Username or email is required"),
});

const otpSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required"),

  otpCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
});

const passwordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(100, "New password cannot exceed 100 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).{8,100}$/,
        "Password must contain uppercase, lowercase, number, and special character"
      ),

    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [otpCode, setOtpCode] = useState("");

  const {
    register: registerForgot,
    handleSubmit: handleForgotSubmit,
    formState: { errors: forgotErrors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      usernameOrEmail: "",
    },
  });

  const {
    register: registerOtp,
    handleSubmit: handleOtpSubmit,
    formState: { errors: otpErrors },
  } = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      username: "",
      otpCode: "",
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSendOtp = async (data) => {
    setLoading(true);

    try {
      const value = data.usernameOrEmail.trim();

      await forgotPassword(value);

      setIdentifier(value);

      toast.success(
        "If the account exists, a password reset OTP has been sent to your email."
      );

      /*
       * The backend accepts username OR email for forgot-password,
       * but OTP verification currently requires the username.
       *
       * If the user entered an email, ask for the username on
       * the next step.
       */
      if (value.includes("@")) {
        setUsername("");
      } else {
        setUsername(value);
      }

      setStep(2);
    } catch (err) {
      console.error("Forgot password error:", err);

      const serverMessage = err.response?.data?.message;

      toast.error(
        serverMessage ||
          "Unable to process request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const onVerifyOtp = async (data) => {
    setLoading(true);

    try {
      const cleanUsername = data.username.trim();
      const cleanOtp = data.otpCode.trim();

      await verifyOtp({
        username: cleanUsername,
        otpCode: cleanOtp,
        type: "PASSWORD_RESET",
      });

      setUsername(cleanUsername);
      setOtpCode(cleanOtp);
      setStep(3);

      toast.success(
        "OTP verified successfully. Enter your new password."
      );
    } catch (err) {
      console.error("Password reset OTP verification error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 400) {
        toast.error(
          serverMessage || "Invalid or expired OTP. Please try again."
        );
      } else if (!err.response) {
        toast.error(
          "Unable to connect to the server. Please try again."
        );
      } else {
        toast.error(
          serverMessage || "Unable to verify OTP. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const onResetPassword = async (data) => {
    setLoading(true);

    try {
      await resetPassword({
        username,
        otpCode,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      toast.success(
        "Password reset successful. Please login with your new password."
      );

      navigate("/login");
    } catch (err) {
      console.error("Reset password error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 400) {
        toast.error(
          serverMessage || "Invalid OTP or password."
        );
      } else if (!err.response) {
        toast.error(
          "Unable to connect to the server. Please try again."
        );
      } else {
        toast.error(
          serverMessage ||
            "Unable to reset password. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartOver = () => {
    setStep(1);
    setIdentifier("");
    setUsername("");
    setOtpCode("");
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">SMS</div>

          <h1>Student Management System</h1>

          <p>
            Reset your password using OTP sent to your email.
          </p>
        </div>

        <div className="login-card">

          {/* ========================= */}
          {/* STEP 1 - SEND OTP */}
          {/* ========================= */}

          {step === 1 && (
            <>
              <div className="login-card-header">
                <h2>Forgot Password</h2>

                <p>
                  Enter your username or email to receive a
                  password reset OTP.
                </p>
              </div>

              <form
                onSubmit={handleForgotSubmit(onSendOtp)}
                noValidate
              >
                <div className="form-group">
                  <label htmlFor="usernameOrEmail">
                    Username or Email
                  </label>

                  <input
                    id="usernameOrEmail"
                    type="text"
                    placeholder="Enter username or email"
                    autoComplete="username"
                    disabled={loading}
                    {...registerForgot("usernameOrEmail")}
                  />

                  {forgotErrors.usernameOrEmail && (
                    <span className="text-red-600 text-sm mt-1">
                      {forgotErrors.usernameOrEmail.message}
                    </span>
                  )}
                </div>

                <div className="login-actions">
                  <button
                    type="submit"
                    className="btn btn-primary login-button"
                    disabled={loading}
                  >
                    {loading
                      ? "Sending..."
                      : "Send Reset OTP"}
                  </button>
                </div>
              </form>

              <p
                style={{
                  marginTop: "18px",
                  textAlign: "center",
                }}
              >
                Remember your password?{" "}
                <Link to="/login">Login</Link>
              </p>
            </>
          )}

          {/* ========================= */}
          {/* STEP 2 - VERIFY OTP */}
          {/* ========================= */}

          {step === 2 && (
            <>
              <div className="login-card-header">
                <h2>Verify OTP</h2>

                <p>
                  Enter the 6-digit OTP sent to your registered
                  email address.
                </p>

                {identifier && (
                  <p
                    style={{
                      marginTop: "8px",
                      fontSize: "14px",
                      color: "#64748b",
                    }}
                  >
                    Request sent for: {identifier}
                  </p>
                )}
              </div>

              <form
                onSubmit={handleOtpSubmit(onVerifyOtp)}
                noValidate
              >
                <div className="form-group">
                  <label htmlFor="reset-username">
                    Username
                  </label>

                  <input
                    id="reset-username"
                    type="text"
                    placeholder="Enter your username"
                    autoComplete="username"
                    defaultValue={username}
                    disabled={loading || !!username}
                    {...registerOtp("username")}
                  />

                  {otpErrors.username && (
                    <span className="text-red-600 text-sm mt-1">
                      {otpErrors.username.message}
                    </span>
                  )}
                </div>

                <br />

                <div className="form-group">
                  <label htmlFor="reset-otp">
                    OTP Code
                  </label>

                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    autoComplete="one-time-code"
                    disabled={loading}
                    {...registerOtp("otpCode")}
                    onInput={(event) => {
                      event.currentTarget.value =
                        event.currentTarget.value.replace(
                          /\D/g,
                          ""
                        );
                    }}
                  />

                  {otpErrors.otpCode && (
                    <span className="text-red-600 text-sm mt-1">
                      {otpErrors.otpCode.message}
                    </span>
                  )}
                </div>

                <div className="login-actions">
                  <button
                    type="submit"
                    className="btn btn-primary login-button"
                    disabled={loading}
                  >
                    {loading
                      ? "Verifying..."
                      : "Verify OTP"}
                  </button>
                </div>
              </form>

              <p
                style={{
                  marginTop: "18px",
                  textAlign: "center",
                }}
              >
                Entered the wrong account?{" "}
                <button
                  type="button"
                  onClick={handleStartOver}
                  disabled={loading}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  Start over
                </button>
              </p>
            </>
          )}

          {/* ========================= */}
          {/* STEP 3 - RESET PASSWORD */}
          {/* ========================= */}

          {step === 3 && (
            <>
              <div className="login-card-header">
                <h2>Reset Password</h2>

                <p>
                  OTP verified successfully. Enter your new
                  password below.
                </p>
              </div>

              <form
                onSubmit={handlePasswordSubmit(
                  onResetPassword
                )}
                noValidate
              >
                <div className="form-group">
                  <label htmlFor="reset-new-password">
                    New Password
                  </label>

                  <input
                    id="reset-new-password"
                    type="password"
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    disabled={loading}
                    {...registerPassword("newPassword")}
                  />

                  {passwordErrors.newPassword && (
                    <span className="text-red-600 text-sm mt-1">
                      {passwordErrors.newPassword.message}
                    </span>
                  )}
                </div>

                <br />

                <div className="form-group">
                  <label htmlFor="reset-confirm-password">
                    Confirm New Password
                  </label>

                  <input
                    id="reset-confirm-password"
                    type="password"
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    disabled={loading}
                    {...registerPassword("confirmPassword")}
                  />

                  {passwordErrors.confirmPassword && (
                    <span className="text-red-600 text-sm mt-1">
                      {passwordErrors.confirmPassword.message}
                    </span>
                  )}
                </div>

                <div className="login-actions">
                  <button
                    type="submit"
                    className="btn btn-primary login-button"
                    disabled={loading}
                  >
                    {loading
                      ? "Resetting..."
                      : "Reset Password"}
                  </button>
                </div>
              </form>

              <p
                style={{
                  marginTop: "18px",
                  textAlign: "center",
                }}
              >
                <Link to="/login">Back to Login</Link>
              </p>
            </>
          )}

        </div>

        <div className="login-footer">
          Student Management System
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;