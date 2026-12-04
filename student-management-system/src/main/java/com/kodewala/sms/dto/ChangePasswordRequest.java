package com.kodewala.sms.dto;

import com.kodewala.sms.validator.PasswordStrength;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChangePasswordRequest {

    @NotBlank(message = "Current password is required")
    private String currentPassword;

    @NotBlank(message = "New password is required")
    @PasswordStrength
    private String newPassword;

    @NotBlank(message = "Confirm password is required")
    private String confirmPassword;
}