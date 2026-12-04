package com.kodewala.sms.dto;

import com.kodewala.sms.validator.PasswordStrength;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ResetPasswordRequest {

    @NotBlank(message = "Username is required")
    private String username;

    @NotBlank(message = "OTP code is required")
    @Size(min = 6, max = 6, message = "OTP must be 6 digits")
    private String otpCode;

    @NotBlank(message = "New password is required")
    @PasswordStrength
    private String newPassword;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;
}