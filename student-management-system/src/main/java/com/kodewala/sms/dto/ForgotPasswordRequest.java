package com.kodewala.sms.dto;

import com.kodewala.sms.validator.PasswordStrength;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ForgotPasswordRequest {

    @NotBlank(message = "Username or email is required")
    private String usernameOrEmail;
}