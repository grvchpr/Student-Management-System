package com.kodewala.sms.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kodewala.sms.entity.Otp;
import com.kodewala.sms.entity.User;
import com.kodewala.sms.repository.OtpRepository;
import com.kodewala.sms.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private final OtpRepository otpRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final TwoFactorService twoFactorService;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int OTP_LENGTH = 6;
    private static final int MAX_ATTEMPTS = 3;
    private static final int OTP_EXPIRY_MINUTES = 10;

    @Transactional
    public void sendOtp(Long userId, Otp.OtpType type) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Invalidate existing unverified OTPs of same type
        otpRepository.invalidateUserOtps(userId, type);

        // Generate new OTP
        String code = generateOtpCode();
        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES);

        Otp otp = Otp.builder()
                .userId(userId)
                .code(code)
                .type(type)
                .expiresAt(expiresAt)
                .build();

        otpRepository.save(otp);

        // Send email
        String purpose = switch (type) {
            case PASSWORD_RESET -> "PASSWORD_RESET";
            case EMAIL_VERIFICATION -> "EMAIL_VERIFICATION";
            case LOGIN_VERIFICATION -> "LOGIN_VERIFICATION";
            default -> "VERIFICATION";
        };

        emailService.sendOtpEmail(
        	    user.getEmail(),
        	    user.getUsername(),
        	    code,
        	    purpose
        	);
        log.info("OTP sent to user: {} for type: {}", user.getUsername(), type);
    }

    @Transactional
    public boolean verifyOtp(Long userId, Otp.OtpType type, String code) {
        Optional<Otp> otpOpt = otpRepository.findTopByUserIdAndTypeAndCodeAndVerifiedAtIsNullOrderByCreatedAtDesc(
                userId, type, code);

        if (otpOpt.isEmpty()) {
            log.warn("Invalid OTP attempt for user: {} type: {}", userId, type);
            return false;
        }

        Otp otp = otpOpt.get();

        if (otp.isExpired()) {
            log.warn("Expired OTP attempt for user: {} type: {}", userId, type);
            return false;
        }

        if (otp.getAttempts() >= MAX_ATTEMPTS) {
            log.warn("Max attempts exceeded for user: {} type: {}", userId, type);
            return false;
        }

        otp.incrementAttempts();
        otpRepository.save(otp);

        if (!otp.getCode().equals(code)) {
            return false;
        }

        otp.markVerified();
        otpRepository.save(otp);

        log.info("OTP verified successfully for user: {} type: {}", userId, type);
        return true;
    }

    @Transactional
    public void resetPassword(Long userId, String newPassword) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        // Invalidate all password reset OTPs
        otpRepository.invalidateUserOtps(userId, Otp.OtpType.PASSWORD_RESET);

        log.info("Password reset for user: {}", user.getUsername());
    }

    @Transactional
    public void enableTwoFactor(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.isTwoFactorEnabled()) {
            throw new RuntimeException("2FA is already enabled");
        }

        String secret = twoFactorService.generateSecret();
        user.setTwoFactorSecret(secret);
        user.setTwoFactorEnabled(true);
        userRepository.save(user);

        // Generate QR code and send email
        String qrCode = twoFactorService.generateQrCode(user.getUsername(), secret);
        emailService.sendTwoFactorSetupEmail(user.getUsername(), user.getUsername(), secret, qrCode);

        log.info("2FA enabled for user: {}", user.getUsername());
    }

    @Transactional
    public void disableTwoFactor(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!user.isTwoFactorEnabled()) {
            throw new RuntimeException("2FA is not enabled");
        }

        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        userRepository.save(user);

        log.info("2FA disabled for user: {}", user.getUsername());
    }

    public boolean verifyTwoFactorCode(Long userId, String code) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!user.isTwoFactorEnabled() || user.getTwoFactorSecret() == null) {
            return false;
        }

        return twoFactorService.verifyCode(user.getTwoFactorSecret(), code);
    }

    public String getTwoFactorSetupInfo(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.isTwoFactorEnabled()) {
            throw new RuntimeException("2FA is already enabled");
        }

        String secret = twoFactorService.generateSecret();
        String qrCode = twoFactorService.generateQrCode(user.getUsername(), secret);

        // Store secret temporarily (in real app, use Redis or session)
        return String.format("{\"secret\":\"%s\",\"qrCode\":\"%s\"}", secret, qrCode);
    }

    private String generateOtpCode() {
        StringBuilder otp = new StringBuilder(OTP_LENGTH);
        for (int i = 0; i < OTP_LENGTH; i++) {
            otp.append(RANDOM.nextInt(10));
        }
        return otp.toString();
    }

    @Transactional
    public void cleanupExpiredOtps() {
        int deleted = otpRepository.deleteExpiredOtps(LocalDateTime.now());
        if (deleted > 0) {
            log.info("Cleaned up {} expired OTPs", deleted);
        }
        
    }
    
    @Transactional(readOnly = true)
    public boolean validateOtp(
            Long userId,
            Otp.OtpType type,
            String code) {

        String cleanCode = code == null ? "" : code.trim();

        return otpRepository
                .findByUserIdAndTypeAndVerifiedAtIsNull(userId, type)
                .stream()
                .filter(otp -> !otp.isExpired())
                .filter(otp -> otp.getAttempts() < MAX_ATTEMPTS)
                .anyMatch(otp -> otp.getCode().equals(cleanCode));
    }
}