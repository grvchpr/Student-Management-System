import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "../utils/validationSchemas";
import { registerUser, verifyOtp } from "../api/authApi";
import toast from "react-hot-toast";
import PasswordStrengthMeter from "../components/PasswordStrengthMeter";

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [registeredUsername, setRegisteredUsername] = useState("");

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const password = useWatch({
    control,
    name: "password",
  });

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      await registerUser(
        data.username.trim(),
        data.email.trim().toLowerCase(),
        data.password
      );

      setRegisteredUsername(data.username.trim());
      setRegistrationComplete(true);

      toast.success(
        "Registration successful. Please check your email for the OTP."
      );
    } catch (err) {
      console.error("Registration error:", err);

      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;

      if (status === 409) {
        toast.error(
          serverMessage ||
            "Username or email is already registered. Please use different details."
        );
      } else if (status === 400) {
        toast.error(
          serverMessage ||
            "Please check the registration details and try again."
        );
      } else if (!err.response) {
        toast.error(
          "Unable to connect to the server. Please try again."
        );
      } else {
        toast.error(
          serverMessage ||
            "Unable to complete registration. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const onVerifyOtp = async (event) => {
    event.preventDefault();

    const otpCode = event.currentTarget.otpCode.value.trim();

    if (!/^\d{6}$/.test(otpCode)) {
      toast.error("OTP must be exactly 6 digits.");
      return;
    }

    setOtpLoading(true);

    try {
      await verifyOtp({
        username: registeredUsername,
        otpCode,
        type: "EMAIL_VERIFICATION",
      });

      setOtpVerified(true);

      toast.success(
        "Email verified successfully. Your account is waiting for administrator approval."
      );
    } catch (err) {
      console.error("OTP verification error:", err);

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
      setOtpLoading(false);
    }
  };

  const handleStartOver = () => {
    setRegistrationComplete(false);
    setOtpVerified(false);
    setRegisteredUsername("");
    reset();
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">SMS</div>

          <h1>Student Management System</h1>

          <p>
            Create an account and wait for administrator approval.
          </p>
        </div>

        <div className="login-card">
          {!registrationComplete ? (
            <>
              <div className="login-card-header">
                <h2>Create Account</h2>

                <p>Your account will be created as a USER.</p>
              </div>

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
              >
                <div className="form-group">
                  <label htmlFor="register-username">
                    Username
                  </label>

                  <input
                    id="register-username"
                    type="text"
                    placeholder="Enter username"
                    autoComplete="username"
                    disabled={loading}
                    {...register("username")}
                  />

                  {errors.username && (
                    <span className="text-red-600 text-sm mt-1">
                      {errors.username.message}
                    </span>
                  )}
                </div>

                <br />

                <div className="form-group">
                  <label htmlFor="register-email">
                    Email
                  </label>

                  <input
                    id="register-email"
                    type="email"
                    placeholder="Enter email address"
                    autoComplete="email"
                    disabled={loading}
                    {...register("email")}
                  />

                  {errors.email && (
                    <span className="text-red-600 text-sm mt-1">
                      {errors.email.message}
                    </span>
                  )}
                </div>

                <br />

                <div className="form-group">
                  <label htmlFor="register-password">
                    Password
                  </label>

                  <input
                    id="register-password"
                    type="password"
                    placeholder="Enter password"
                    autoComplete="new-password"
                    disabled={loading}
                    {...register("password")}
                  />

                  {errors.password && (
                    <span className="text-red-600 text-sm mt-1">
                      {errors.password.message}
                    </span>
                  )}

                  <PasswordStrengthMeter
                    password={password}
                  />
                </div>

                <br />

                <div className="form-group">
                  <label htmlFor="register-confirm-password">
                    Confirm Password
                  </label>

                  <input
                    id="register-confirm-password"
                    type="password"
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    disabled={loading}
                    {...register("confirmPassword")}
                  />

                  {errors.confirmPassword && (
                    <span className="text-red-600 text-sm mt-1">
                      {errors.confirmPassword.message}
                    </span>
                  )}
                </div>

                <div className="login-actions">
                  <button
                    type="submit"
                    className="btn btn-primary login-button"
                    disabled={loading}
                  >
                    {loading ? "Registering..." : "Register"}
                  </button>
                </div>
              </form>

              <p
                style={{
                  marginTop: "18px",
                  textAlign: "center",
                }}
              >
                Already have an account?{" "}
                <Link to="/login">Login</Link>
              </p>
            </>
          ) : (
            <>
              <div className="login-card-header">
                <h2>Verify Your Email</h2>

                {!otpVerified ? (
                  <p>
                    We sent a 6-digit OTP to your registered
                    email address. Enter it below to verify your
                    email.
                  </p>
                ) : (
                  <p>
                    Your email has been verified successfully.
                  </p>
                )}
              </div>

              {!otpVerified ? (
                <form onSubmit={onVerifyOtp} noValidate>
                  <div className="form-group">
                    <label htmlFor="register-otp">
                      OTP
                    </label>

                    <input
                      id="register-otp"
                      name="otpCode"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      autoComplete="one-time-code"
                      disabled={otpLoading}
                      onInput={(event) => {
                        event.currentTarget.value =
                          event.currentTarget.value.replace(
                            /\D/g,
                            ""
                          );
                      }}
                    />
                  </div>

                  <div className="login-actions">
                    <button
                      type="submit"
                      className="btn btn-primary login-button"
                      disabled={otpLoading}
                    >
                      {otpLoading
                        ? "Verifying..."
                        : "Verify Email"}
                    </button>
                  </div>
                </form>
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    marginTop: "20px",
                  }}
                >
                  <p>
                    <strong>
                      Email verified successfully.
                    </strong>
                  </p>

                  <p style={{ marginTop: "10px" }}>
                    Your account is now waiting for
                    administrator approval.
                  </p>

                  <p style={{ marginTop: "10px" }}>
                    You can log in after an administrator
                    approves your account.
                  </p>

                  <div className="login-actions">
                    <Link
                      to="/login"
                      className="btn btn-primary login-button"
                    >
                      Go to Login
                    </Link>
                  </div>
                </div>
              )}

              {!otpVerified && (
                <p
                  style={{
                    marginTop: "18px",
                    textAlign: "center",
                  }}
                >
                  Entered the wrong registration details?{" "}
                  <button
                    type="button"
                    onClick={handleStartOver}
                    disabled={otpLoading}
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
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;