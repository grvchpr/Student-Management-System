import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "../utils/validationSchemas";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const Login = () => {
  const { login } = useAuth();

  const [loading, setLoading] = useState(false);
  const [show2fa, setShow2fa] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      twoFactorCode: "",
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      if (show2fa) {
        // This shouldn't happen in normal flow, but just in case
        await login(data.username.trim(), data.password);
      } else {
        await login(data.username.trim(), data.password);
      }

      toast.success("Welcome back!");
      window.location.href = "/dashboard";
    } catch (err) {
      console.error("Login error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 401) {
        // Check if the error indicates 2FA is required
        if (serverMessage?.includes("2FA") || serverMessage?.includes("two-factor")) {
          setShow2fa(true);
          toast.info("Please enter your 2FA code from your authenticator app.");
        } else {
          toast.error(serverMessage || "Invalid username or password.");
        }
      } else if (status === 403) {
        toast.error(serverMessage || "Your account does not have permission to login.");
      } else if (status === 400) {
        toast.error(serverMessage || "Please check your login details.");
      } else if (!err.response) {
        toast.error("Unable to connect to the server. Please try again.");
      } else {
        toast.error(serverMessage || "Unable to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const on2faSubmit = async (data) => {
    setLoading(true);

    try {
      const { loginWith2fa } = await import("../api/authApi");
      await loginWith2fa(data.username.trim(), data.password, data.twoFactorCode);
      toast.success("Welcome back!");
      window.location.href = "/dashboard";
    } catch (err) {
      console.error("2FA Login error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 401) {
        toast.error(serverMessage || "Invalid 2FA code. Please try again.");
      } else if (status === 403) {
        toast.error(serverMessage || "Your account does not have permission to login.");
      } else if (!err.response) {
        toast.error("Unable to connect to the server. Please try again.");
      } else {
        toast.error(serverMessage || "Unable to sign in. Please try again.");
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
          <p>Manage students, courses and enrollments in one place.</p>
        </div>

        <div className="login-card">
          <div className="login-card-header">
            <h2>{show2fa ? "Two-Factor Authentication" : "Welcome Back"}</h2>
            <p>{show2fa ? "Enter the 6-digit code from your authenticator app." : "Sign in to continue to your dashboard."}</p>
          </div>

          {!show2fa ? (
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  autoComplete="username"
                  disabled={loading}
                  {...register("username")}
                />
                {errors.username && (
                  <span className="text-red-600 text-sm mt-1">{errors.username.message}</span>
                )}
              </div>

              <br />

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  disabled={loading}
                  {...register("password")}
                />
                {errors.password && (
                  <span className="text-red-600 text-sm mt-1">{errors.password.message}</span>
                )}
              </div>

              <div className="login-actions">
                <button
                  type="submit"
                  className="btn btn-primary login-button"
                  disabled={loading}
                >
                  {loading ? "Signing in..." : "Sign In"}
                </button>
              </div>

              <div className="login-signup">
                <span>Don't have an account?</span>{" "}
                <Link to="/register">Sign Up</Link>
              </div>

              <div className="login-signup" style={{ marginTop: "12px" }}>
                <Link to="/forgot-password">Forgot Password?</Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit(on2faSubmit)}>
              <input type="hidden" {...register("username")} />
              <input type="hidden" {...register("password")} />

              <div className="form-group">
                <label htmlFor="twoFactorCode">2FA Code</label>
                <input
                  id="twoFactorCode"
                  type="text"
                  placeholder="Enter 6-digit code"
                  autoComplete="one-time-code"
                  disabled={loading}
                  {...register("twoFactorCode")}
                />
              </div>

              <div className="login-actions">
                <button
                  type="submit"
                  className="btn btn-primary login-button"
                  disabled={loading}
                >
                  {loading ? "Verifying..." : "Verify"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShow2fa(false)}
                  disabled={loading}
                >
                  Back
                </button>
              </div>
            </form>
          )}

          <div className="login-signup">
            <span>Don't have an account?</span>{" "}
            <Link to="/register">Sign Up</Link>
          </div>
        </div>

        <div className="login-footer">Student Management System</div>
      </div>
    </div>
  );
};

export default Login;