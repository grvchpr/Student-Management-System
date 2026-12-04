package com.kodewala.sms.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kodewala.sms.dto.ChangePasswordRequest;
import com.kodewala.sms.dto.ForgotPasswordRequest;
import com.kodewala.sms.dto.ResetPasswordRequest;
import com.kodewala.sms.dto.TwoFactorSetupResponse;
import com.kodewala.sms.dto.VerifyTwoFactorRequest;
import com.kodewala.sms.entity.Otp;
import com.kodewala.sms.entity.User;
import com.kodewala.sms.exception.AccountPendingException;
import com.kodewala.sms.exception.AccountRejectedException;
import com.kodewala.sms.repository.UserRepository;
import com.kodewala.sms.security.JwtService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpService otpService;
    private final TwoFactorService twoFactorService;

    public String authenticateAndGenerateToken(
            String username,
            String password) {

        User user = userRepository
                .findByUsername(username.trim())
                .orElse(null);

        if (user != null) {

            if ("PENDING".equalsIgnoreCase(user.getStatus())) {
                throw new AccountPendingException(
                        "Your account is pending administrator approval."
                );
            }

            if ("REJECTED".equalsIgnoreCase(user.getStatus())) {
                throw new AccountRejectedException(
                        "Your account registration was rejected."
                );
            }
        }

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                username.trim(),
                                password
                        )
                );

        return jwtService.generateToken(
                authentication.getPrincipal()
                        instanceof org.springframework.security.core.userdetails.UserDetails userDetails
                        ? userDetails
                        : (org.springframework.security.core.userdetails.UserDetails)
                                authentication.getPrincipal()
        );
    }

    @Transactional
    public void changePassword(
            String username,
            ChangePasswordRequest request) {

        User user = userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User account not found"
                        )
                );

        if (!passwordEncoder.matches(
                request.getCurrentPassword(),
                user.getPassword())) {

            throw new IllegalArgumentException(
                    "Current password is incorrect"
            );
        }

        if (!request.getNewPassword()
                .equals(request.getConfirmPassword())) {

            throw new IllegalArgumentException(
                    "New password and confirm password do not match"
            );
        }

        if (passwordEncoder.matches(
                request.getNewPassword(),
                user.getPassword())) {

            throw new IllegalArgumentException(
                    "New password must be different from current password"
            );
        }

        user.setPassword(
                passwordEncoder.encode(
                        request.getNewPassword()
                )
        );

        userRepository.save(user);
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        String usernameOrEmail = request.getUsernameOrEmail().trim();

        User user = userRepository.findByUsername(usernameOrEmail)
                .orElseGet(() -> userRepository.findByEmail(usernameOrEmail)
                        .orElse(null));

        // Always return success to prevent user enumeration
        if (user == null) {
            return;
        }

        if ("PENDING".equalsIgnoreCase(user.getStatus()) ||
                "REJECTED".equalsIgnoreCase(user.getStatus())) {
            return;
        }

        otpService.sendOtp(user.getId(), Otp.OtpType.PASSWORD_RESET);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        User user = userRepository.findByUsername(request.getUsername().trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid username"));

        boolean verified = otpService.verifyOtp(user.getId(), Otp.OtpType.PASSWORD_RESET, request.getOtpCode());

        if (!verified) {
            throw new IllegalArgumentException("Invalid or expired OTP code");
        }

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("New password and confirm password do not match");
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new IllegalArgumentException("New password must be different from current password");
        }

        otpService.resetPassword(user.getId(), request.getNewPassword());
    }

    @Transactional
    public TwoFactorSetupResponse setupTwoFactor(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.isTwoFactorEnabled()) {
            throw new IllegalStateException("2FA is already enabled");
        }

        String secret = user.getTwoFactorSecret();

        if (secret == null || secret.isBlank()) {
            secret = twoFactorService.generateSecret();

            user.setTwoFactorSecret(secret);
            userRepository.save(user);
        }

        String qrCode =
                twoFactorService.generateQrCode(
                        user.getUsername(),
                        secret
                );

        return TwoFactorSetupResponse.builder()
                .secret(secret)
                .qrCodeBase64(qrCode)
                .manualEntryKey(
                        secret.replaceAll("(.{4})", "$1 ").trim()
                )
                .build();
    }

    @Transactional
    public void confirmTwoFactorSetup(Long userId, String code) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        String secret = user.getTwoFactorSecret();
        if (secret == null) {
            throw new IllegalStateException("2FA setup not initiated");
        }

        boolean verified = twoFactorService.verifyCode(secret, code);
        if (!verified) {
            throw new IllegalArgumentException("Invalid 2FA code");
        }

        user.setTwoFactorEnabled(true);
        userRepository.save(user);
    }

    @Transactional
    public void disableTwoFactor(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (!user.isTwoFactorEnabled()) {
            throw new IllegalStateException("2FA is not enabled");
        }

        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        userRepository.save(user);
    }

    public boolean verifyTwoFactor(VerifyTwoFactorRequest request) {
        User user = userRepository.findByUsername(request.getUsername().trim())
                .orElseThrow(() -> new IllegalArgumentException("Invalid username"));

        if (!user.isTwoFactorEnabled()) {
            return false;
        }

        return otpService.verifyTwoFactorCode(user.getId(), request.getCode());
    }

    public String authenticateWithTwoFactor(String username, String password, String twoFactorCode) {
        String token = authenticateAndGenerateToken(username, password);

        // Verify 2FA code
        if (!verifyTwoFactor(new VerifyTwoFactorRequest(username, twoFactorCode))) {
            throw new IllegalArgumentException("Invalid 2FA code");
        }

        return token;
    }
}