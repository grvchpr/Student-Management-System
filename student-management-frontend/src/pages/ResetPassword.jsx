import { useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { resetPassword } from "../api/authApi";
import toast from "react-hot-toast";

const resetPasswordSchema = z.object({
  username: z.string().min(1, "Username is required"),
  otpCode: z.string().min(6, "OTP must be 6 digits").max(6, "OTP must be 6 digits"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100, "New password cannot exceed 100 characters")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).{8,100}$/, "Password must contain uppercase, lowercase, number, and special character"),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const username = searchParams.get("username") || "";
  const otpCode = searchParams.get("otp") || "";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      username,
      otpCode,
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      await resetPassword({
        username: data.username,
        otpCode: data.otpCode,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      toast.success("Password reset successful. Please login with your new password.");
      navigate("/login");
    } catch (err) {
      console.error("Reset password error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 400) {
        toast.error(serverMessage || "Invalid OTP or password");
      } else {
        toast.error(serverMessage || "Unable to reset password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">SMS</div>
          <h1>Student Management System</h1>
          <p>Reset your password using the OTP sent to your email.</p>
        </div>

        <div className="login-card">
          <div className="login-card-header">
            <h2>Reset Password</h2>
            <p>Enter the OTP and your new password.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="form-group">
              <label htmlFor="reset-username">Username</label>
              <input
                id="reset-username"
                type="text"
                placeholder="Enter username"
                autoComplete="username"
                disabled
                value={username}
                {...register("username")}
              />
            </div>

            <br />

            <div className="form-group">
              <label htmlFor="reset-otp">OTP Code</label>
              <input
                id="reset-otp"
                type="text"
                placeholder="Enter 6-digit OTP"
                autoComplete="one-time-code"
                disabled
                value={otpCode}
                {...register("otpCode")}
              />
            </div>

            <br />

            <div className="form-group">
              <label htmlFor="reset-new-password">New Password</label>
              <input
                id="reset-new-password"
                type="password"
                placeholder="Enter new password"
                autoComplete="new-password"
                disabled={loading}
                {...register("newPassword")}
              />
              {errors.newPassword && (
                <span className="text-red-600 text-sm mt-1">{errors.newPassword.message}</span>
              )}
            </div>

            <br />

            <div className="form-group">
              <label htmlFor="reset-confirm-password">Confirm New Password</label>
              <input
                id="reset-confirm-password"
                type="password"
                placeholder="Confirm new password"
                autoComplete="new-password"
                disabled={loading}
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <span className="text-red-600 text-sm mt-1">{errors.confirmPassword.message}</span>
              )}
            </div>

            <div className="login-actions">
              <button
                type="submit"
                className="btn btn-primary login-button"
                disabled={loading}
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </div>
          </form>

          <p style={{ marginTop: "18px", textAlign: "center" }}>
            <Link to="/login">Back to Login</Link>
          </p>
        </div>

        <div className="login-footer">Student Management System</div>
      </div>
    </div>
  );
};

export default ResetPassword;