import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  getTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
} from "../api/authApi";
import toast from "react-hot-toast";

const verifyTwoFactorSchema = z.object({
  code: z
    .string()
    .min(6, "2FA code must be 6 digits")
    .max(6, "2FA code must be 6 digits"),
});

const TwoFactorSetup = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [disabling, setDisabling] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(verifyTwoFactorSchema),
    defaultValues: {
      code: "",
    },
  });

  const fetchSetup = async () => {
    try {
      setLoading(true);
      const data = await getTwoFactorSetup();
      setSetupData(data);
    } catch (err) {
      console.error("Fetch 2FA setup error:", err);
      if (err.response?.status === 400) {
        toast.error(err.response?.data?.message || "2FA is already enabled");
        setEnabled(true);
      } else {
        toast.error("Unable to load 2FA setup");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchStatus = async () => {
    try {
      const data = await getTwoFactorSetup();
      if (data.secret) {
        setSetupData(data);
      } else {
        setEnabled(true);
      }
    } catch (err) {
      if (err.response?.status === 400) {
        setEnabled(true);
      }
    }
  };

  const onConfirm = async (data) => {
    setLoading(true);

    try {
      if (!user?.username) {
        toast.error("Unable to identify the logged-in user.");
        return;
      }

      await confirmTwoFactorSetup(data.code);

      toast.success("Two-Factor Authentication enabled successfully!");
      setEnabled(true);
      setSetupData(null);
      reset();
    } catch (err) {
      console.error("Confirm 2FA error:", err);

      toast.error(err.response?.data?.message || "Invalid 2FA code");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to disable Two-Factor Authentication?",
    );
    if (!confirmed) return;

    setDisabling(true);

    try {
      await disableTwoFactor();
      toast.success("Two-Factor Authentication disabled.");
      setEnabled(false);
      fetchSetup();
    } catch (err) {
      console.error("Disable 2FA error:", err);
      toast.error("Unable to disable 2FA");
    } finally {
      setDisabling(false);
    }
  };

  const copySecret = () => {
    if (setupData?.secret) {
      navigator.clipboard.writeText(setupData.secret);
      toast.success("Secret copied to clipboard!");
    }
  };

  if (loading && !setupData && !enabled) {
    return (
      <div className="page-container">
        <div className="loading-container">Loading 2FA setup...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Two-Factor Authentication</h1>
        <p>Secure your account with an authenticator app.</p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
      </div>

      {enabled && !setupData ? (
        <div className="content-card">
          <div className="content-card-header">
            <h2>Two-Factor Authentication Enabled</h2>
          </div>
          <div className="alert alert-success">
            Two-Factor Authentication is currently enabled for your account.
          </div>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDisable}
            disabled={disabling}
          >
            {disabling ? "Disabling..." : "Disable 2FA"}
          </button>
        </div>
      ) : setupData ? (
        <div className="content-card">
          <div className="content-card-header">
            <h2>Setup Two-Factor Authentication</h2>
            <p style={{ marginTop: "5px", color: "#64748b", fontSize: "14px" }}>
              Scan the QR code with your authenticator app (Google
              Authenticator, Authy, Microsoft Authenticator, etc.)
            </p>
          </div>

          <div className="alert alert-success" style={{ marginBottom: "20px" }}>
            <strong>Important:</strong> Save the secret key below in a secure
            place (password manager, printed copy). You'll need it if you lose
            access to your authenticator app.
          </div>

          <div style={{ textAlign: "center", marginBottom: "24px" }}>
            <img
              src={`data:image/png;base64,${setupData.qrCodeBase64}`}
              alt="2FA QR Code"
              style={{
                width: "200px",
                height: "200px",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
              }}
            />
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                fontWeight: 600,
                color: "#334155",
              }}
            >
              Secret Key (manual entry):
            </label>
            <div
              style={{
                display: "flex",
                gap: "8px",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <code
                style={{
                  background: "#f1f5f9",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  fontSize: "14px",
                  letterSpacing: "2px",
                  fontFamily: "monospace",
                  flex: 1,
                  minWidth: 200,
                }}
              >
                {setupData.manualEntryKey}
              </code>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={copySecret}
                style={{ whiteSpace: "nowrap" }}
              >
                Copy
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit(onConfirm)}>
            <div className="form-group">
              <label htmlFor="2fa-code">Enter 2FA Code from App</label>
              <input
                id="2fa-code"
                type="text"
                placeholder="Enter 6-digit code"
                autoComplete="one-time-code"
                disabled={loading}
                {...register("code")}
              />
              {errors.code && (
                <span className="text-red-600 text-sm mt-1">
                  {errors.code.message}
                </span>
              )}
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? "Verifying..." : "Enable 2FA"}
              </button>
            </div>
          </form>

          <p
            style={{
              marginTop: "18px",
              textAlign: "center",
              color: "#64748b",
              fontSize: "14px",
            }}
          >
            <Link
              to="/profile"
              onClick={(e) => {
                e.preventDefault();
                navigate("/profile");
              }}
            >
              ← Back to Profile
            </Link>
          </p>
        </div>
      ) : (
        <div className="content-card">
          <div className="content-card-header">
            <h2>Two-Factor Authentication</h2>
          </div>
          <p style={{ color: "#64748b", marginBottom: "16px" }}>
            Two-Factor Authentication adds an extra layer of security to your
            account.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={fetchSetup}
            disabled={loading}
          >
            {loading ? "Loading..." : "Enable 2FA"}
          </button>
        </div>
      )}
    </div>
  );
};

export default TwoFactorSetup;
