package com.kodewala.sms.controller;

import java.security.Principal;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kodewala.sms.dto.ChangePasswordRequest;
import com.kodewala.sms.dto.ForgotPasswordRequest;
import com.kodewala.sms.dto.LoginRequest;
import com.kodewala.sms.dto.LoginResponse;
import com.kodewala.sms.dto.LoginWith2faRequest;
import com.kodewala.sms.dto.RegisterRequest;
import com.kodewala.sms.dto.ResetPasswordRequest;
import com.kodewala.sms.dto.TwoFactorSetupResponse;
import com.kodewala.sms.dto.UserResponse;
import com.kodewala.sms.dto.VerifyOtpRequest;
import com.kodewala.sms.dto.VerifyTwoFactorRequest;
import com.kodewala.sms.entity.Otp;
import com.kodewala.sms.entity.User;
import com.kodewala.sms.repository.UserRepository;
import com.kodewala.sms.service.AuthService;
import com.kodewala.sms.service.OtpService;
import com.kodewala.sms.service.UserRegistrationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(
    name = "Authentication",
    description = "Authentication and registration APIs"
)
public class AuthController {

    private final AuthService authService;
    private final UserRegistrationService userRegistrationService;
    private final UserRepository userRepository;
    private final OtpService otpService;

    @PostMapping("/login")
    @SecurityRequirements
    @Operation(summary = "Login")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Login successful"),
        @ApiResponse(responseCode = "401", description = "Invalid username or password"),
        @ApiResponse(responseCode = "403", description = "Account is pending or rejected")
    })
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        String token = authService.authenticateAndGenerateToken(
                request.getUsername(),
                request.getPassword()
        );

        return ResponseEntity.ok(new LoginResponse(token, "Bearer"));
    }

    @PostMapping("/login/2fa")
    @SecurityRequirements
    @Operation(summary = "Login with 2FA")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Login successful"),
        @ApiResponse(responseCode = "401", description = "Invalid credentials or 2FA code"),
        @ApiResponse(responseCode = "403", description = "Account is pending or rejected")
    })
    public ResponseEntity<LoginResponse> loginWith2fa(
            @Valid @RequestBody LoginWith2faRequest request) {

        String token = authService.authenticateWithTwoFactor(
                request.getUsername(),
                request.getPassword(),
                request.getTwoFactorCode()
        );

        return ResponseEntity.ok(new LoginResponse(token, "Bearer"));
    }

    @PostMapping("/register")
    @SecurityRequirements
    @Operation(
        summary = "Register user",
        description = "Create a pending USER account for administrator approval"
    )
    public ResponseEntity<UserResponse> register(
            @Valid @RequestBody RegisterRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(userRegistrationService.register(request));
    }

    @PostMapping("/forgot-password")
    @SecurityRequirements
    @Operation(summary = "Request password reset")
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "If account exists, reset email sent"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid request"
        )
    })
    public ResponseEntity<Void> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request) {

        authService.forgotPassword(request);

        return ResponseEntity.ok().build();
    }

    @PostMapping("/verify-otp")
    @SecurityRequirements
    public ResponseEntity<Void> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request) {

        User user = userRepository.findByUsername(
                request.getUsername().trim()
        ).orElseThrow(() ->
                new IllegalArgumentException("User account not found")
        );

        Otp.OtpType type = Otp.OtpType.PASSWORD_RESET;

        if (request.getType() != null
                && !request.getType().isBlank()) {

            try {
                type = Otp.OtpType.valueOf(
                        request.getType()
                                .trim()
                                .toUpperCase(Locale.ROOT)
                );
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException(
                        "Invalid OTP type: " + request.getType()
                );
            }
        }

        boolean verified = otpService.validateOtp(
                user.getId(),
                type,
                request.getOtpCode().trim()
        );

        if (!verified) {
            throw new IllegalArgumentException(
                    "Invalid or expired OTP"
            );
        }

        return ResponseEntity.ok().build();
    }

    @PostMapping("/reset-password")
    @SecurityRequirements
    @Operation(summary = "Reset password with OTP")
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Password reset successful"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid OTP or password"
        )
    })
    public ResponseEntity<Void> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {

        authService.resetPassword(request);

        return ResponseEntity.ok().build();
    }

    @GetMapping("/2fa/setup")
    @Operation(summary = "Get 2FA setup info (QR code + secret)")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "2FA setup info"),
        @ApiResponse(responseCode = "400", description = "2FA already enabled")
    })
    public ResponseEntity<TwoFactorSetupResponse> getTwoFactorSetup(
            Principal principal) {

        User user = userRepository.findByUsername(principal.getName())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );

        TwoFactorSetupResponse response =
                authService.setupTwoFactor(user.getId());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/2fa/confirm")
    @Operation(summary = "Confirm 2FA setup with code")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "2FA enabled"),
        @ApiResponse(responseCode = "400", description = "Invalid 2FA code")
    })
    public ResponseEntity<Void> confirmTwoFactorSetup(
            Principal principal,
            @Valid @RequestBody VerifyTwoFactorRequest request) {

        User user = userRepository.findByUsername(principal.getName())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );

        authService.confirmTwoFactorSetup(
                user.getId(),
                request.getCode()
        );

        return ResponseEntity.ok().build();
    }

    @PostMapping("/2fa/disable")
    @Operation(summary = "Disable 2FA")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "2FA disabled"),
        @ApiResponse(responseCode = "400", description = "2FA not enabled")
    })
    public ResponseEntity<Void> disableTwoFactor(
            Principal principal) {

        User user = userRepository.findByUsername(principal.getName())
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found")
                );

        authService.disableTwoFactor(user.getId());

        return ResponseEntity.ok().build();
    }

    @PostMapping("/change-password")
    @Operation(
        summary = "Change password",
        description = "Change the password of the currently authenticated user"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Password changed successfully"
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid password request"
        ),
        @ApiResponse(
            responseCode = "401",
            description = "Authentication required"
        )
    })
    public ResponseEntity<Void> changePassword(
            Principal principal,
            @Valid @RequestBody ChangePasswordRequest request) {

        authService.changePassword(
                principal.getName(),
                request
        );

        return ResponseEntity.ok().build();
    }
}