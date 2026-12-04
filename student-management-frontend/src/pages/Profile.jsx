import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { changePasswordSchema } from "../utils/validationSchemas";
import { useAuth } from "../context/AuthContext";
import { changePassword } from "../api/authApi";
import toast from "react-hot-toast";
import PasswordStrengthMeter from "../components/PasswordStrengthMeter";

const Profile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [loading, setLoading] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  
  const newPassword = useWatch({
    control,
    name: "newPassword",
  });

  const onSubmit = async (data) => {
    setLoading(true);

    try {
      await changePassword(data);

      toast.success("Password changed successfully. Please login again.");

      reset();

      setTimeout(() => {
        logout();
        window.location.href = "/login";
      }, 1500);
    } catch (err) {
      console.error("Change password error:", err);

      if (err.response?.status === 400) {
        toast.error(err.response?.data?.message || "Invalid password request.");
      } else if (err.response?.status === 401) {
        toast.error("Your login session has expired. Please login again.");
      } else {
        toast.error("Unable to change password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>My Profile</h1>
        <p>View your account information.</p>
        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="profile-card">
        <div className="profile-avatar">
          {(user?.username || "U").charAt(0).toUpperCase()}
        </div>

        <div className="profile-info">
          <div className="profile-field">
            <span className="profile-label">Username</span>
            <span className="profile-value">{user?.username || "-"}</span>
          </div>

          <div className="profile-field">
            <span className="profile-label">Role</span>
            <span className="profile-role">{user?.role || "USER"}</span>
          </div>

          <div className="profile-field">
            <span className="profile-label">Account Status</span>
            <span className="profile-status">APPROVED</span>
          </div>
        </div>
      </div>

      <div className="content-card profile-password-card">
        <div className="content-card-header">
          <div>
            <h2>Change Password</h2>
            <p style={{ marginTop: "5px", color: "#64748b", fontSize: "14px" }}>
              Update your account password securely.
            </p>
          </div>
        </div>

        <form className="profile-password-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="form-group">
            <label htmlFor="currentPassword">Current Password</label>
            <input
              id="currentPassword"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              {...register("currentPassword")}
            />
            {errors.currentPassword && (
              <span className="text-red-600 text-sm mt-1">{errors.currentPassword.message}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="newPassword">New Password</label>
            <input
              id="newPassword"
              name="newPassword"
              type="password"
              required
              autoComplete="new-password"
              {...register("newPassword")}
            />
            {errors.newPassword && (
              <span className="text-red-600 text-sm mt-1">{errors.newPassword.message}</span>
            )}
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm New Password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <span className="text-red-600 text-sm mt-1">{errors.confirmPassword.message}</span>
            )}
          </div>

          <div className="profile-password-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Changing Password..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;