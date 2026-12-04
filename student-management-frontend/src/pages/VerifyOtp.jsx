import { useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { verifyOtp } from "../api/authApi";
import toast from "react-hot-toast";

const verifyOtpSchema = z.object({
  username: z.string().min(1, "Username is required"),
  otpCode: z.string().min(6, "OTP must be 6 digits").max(6, "OTP must be 6 digits"),
  type: z.string().min(1, "Type is required"),
});

const VerifyOtp = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  const username = searchParams.get("username") || "";
  const otpCode = searchParams.get("otp") || "";
  const type = searchParams.get("type") || "PASSWORD_RESET";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      username,
      otpCode,
      type,
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      await verifyOtp(data);

      toast.success("OTP verified successfully!");

      if (data.type === "PASSWORD_RESET") {
        setTimeout(() => {
          navigate(`/reset-password?username=${data.username}&otp=${data.otpCode}`);
        }, 1000);
      } else if (data.type === "LOGIN_VERIFICATION") {
        setTimeout(() => {
          navigate("/login");
        }, 1000);
      } else {
        setVerified(true);
      }
    } catch (err) {
      console.error("Verify OTP error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 400) {
        toast.error(serverMessage || "Invalid or expired OTP");
      } else {
        toast.error(serverMessage || "Unable to verify OTP. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (verified) {
    return (
      <div className="login-page">
        <div className="login-container">
          <div className="login-brand">
            <div className="login-logo">SMS</div>
            <h1>Student Management System</h1>
            <p>OTP verified successfully!</p>
          </div>
          <div className="login-card">
            <div className="alert alert-success">OTP verified successfully!</div>
            <p style={{ textAlign: "center", marginTop: "16px" }}>
              <Link to="/login" className="btn btn-primary">
                Continue to Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">SMS</div>
          <h1>Student Management System</h1>
          <p>Verify the OTP sent to your email.</p>
        </div>

        <div className="login-card">
          <div className="login-card-header">
            <h2>Verify OTP</h2>
            <p>Enter the 6-digit code sent to your email.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="form-group">
              <label htmlFor="verify-username">Username</label>
              <input
                id="verify-username"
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
              <label htmlFor="verify-otp">OTP Code</label>
              <input
                id="verify-otp"
                type="text"
                placeholder="Enter 6-digit OTP"
                autoComplete="one-time-code"
                disabled={loading}
                {...register("otpCode")}
              />
              {errors.otpCode && (
                <span className="text-red-600 text-sm mt-1">{errors.otpCode.message}</span>
              )}
            </div>

            <input type="hidden" {...register("type")} />

            <div className="login-actions">
              <button
                type="submit"
                className="btn btn-primary login-button"
                disabled={loading}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </div>
          </form>

          <p style={{ marginTop: "18px", textAlign: "center" }}>
            <Link to="/forgot-password">Resend OTP</Link>
          </p>
        </div>

        <div className="login-footer">Student Management System</div>
      </div>
    </div>
  );
};

export default VerifyOtp;