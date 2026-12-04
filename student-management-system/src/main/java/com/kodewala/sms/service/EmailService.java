package com.kodewala.sms.service;

import com.kodewala.sms.config.EmailConfig;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.ConnectException;

@Service
@Slf4j
public class EmailService {

    private final EmailConfig emailConfig;
    private JavaMailSender mailSender;

    @Autowired(required = false)
    public void setMailSender(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public EmailService(EmailConfig emailConfig) {
        this.emailConfig = emailConfig;
    }

    @Async
    public void sendOtpEmail(String to, String username, String otpCode, String purpose) {
        if (mailSender == null) {
            log.warn("Mail sender not configured (dev mode). OTP for {} ({}) would be sent to {}: {}", purpose, otpCode, to, otpCode);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(emailConfig.getFrom());
            helper.setTo(to);
            helper.setSubject(getSubject(purpose));
            helper.setText(getHtmlContent(username, otpCode, purpose), true);

            mailSender.send(message);
            log.info("OTP email sent to: {} for purpose: {}", to, purpose);
        } catch (MessagingException e) {
            log.warn("Failed to send OTP email to {} (mail server unavailable): {}", to, e.getMessage());
            log.info("DEV MODE - OTP for {} ({}) sent to {}: {}", purpose, otpCode, to, otpCode);
        } catch (Exception e) {
            if (e.getCause() instanceof ConnectException) {
                log.warn("Mail server connection refused (dev mode). OTP for {} ({}) would be sent to {}: {}", purpose, otpCode, to, otpCode);
            } else {
                log.error("Unexpected error sending OTP email to: {}", to, e);
            }
        }
    }

    @Async
    public void sendTwoFactorSetupEmail(String to, String username, String secret, String qrCodeBase64) {
        if (mailSender == null) {
            log.warn("Mail sender not configured (dev mode). 2FA setup for {}: secret={}", username, secret);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(emailConfig.getFrom());
            helper.setTo(to);
            helper.setSubject("Two-Factor Authentication Setup - Student Management System");
            helper.setText(getTwoFactorSetupHtml(username, secret, qrCodeBase64), true);

            mailSender.send(message);
            log.info("2FA setup email sent to: {}", to);
        } catch (MessagingException e) {
            log.warn("Failed to send 2FA setup email to {} (mail server unavailable): {}", to, e.getMessage());
            log.info("DEV MODE - 2FA setup for {}: secret={}, qrCode available", username, secret);
        } catch (Exception e) {
            if (e.getCause() instanceof ConnectException) {
                log.warn("Mail server connection refused (dev mode). 2FA setup for {}: secret={}", username, secret);
            } else {
                log.error("Unexpected error sending 2FA setup email to: {}", to, e);
            }
        }
    }

    private String getSubject(String purpose) {
        return switch (purpose) {
            case "PASSWORD_RESET" -> "Password Reset OTP - Student Management System";
            case "EMAIL_VERIFICATION" -> "Email Verification OTP - Student Management System";
            case "LOGIN_VERIFICATION" -> "Login Verification OTP - Student Management System";
            default -> "One-Time Password - Student Management System";
        };
    }

    private String getHtmlContent(String username, String otpCode, String purpose) {
        String purposeText = switch (purpose) {
            case "PASSWORD_RESET" -> "reset your password";
            case "EMAIL_VERIFICATION" -> "verify your email address";
            case "LOGIN_VERIFICATION" -> "complete your login";
            default -> "verify your identity";
        };

        return """
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
                    .container { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; }
                    .header { text-align: center; margin-bottom: 24px; }
                    .logo { width: 64px; height: 64px; background: #2563eb; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 18px; margin-bottom: 16px; }
                    .otp-code { background: #f1f5f9; border: 2px solid #2563eb; border-radius: 8px; padding: 16px; text-align: center; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #1e293b; margin: 24px 0; font-family: 'Courier New', monospace; }
                    .footer { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; text-align: center; }
                    .warning { background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 12px; color: #92400e; font-size: 14px; margin: 16px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <div class="logo">SMS</div>
                        <h1 style="margin: 0; color: #0f172a;">Student Management System</h1>
                    </div>
                    <p>Hello <strong>%s</strong>,</p>
                    <p>Use the following One-Time Password (OTP) to %s:</p>
                    <div class="otp-code">%s</div>
                    <div class="warning">
                        <strong>⚠ Security Notice:</strong> This OTP is valid for 10 minutes. Do not share this code with anyone. Our team will never ask for your OTP.
                    </div>
                    <p>If you didn't request this, please ignore this email or contact support if you have concerns.</p>
                    <div class="footer">
                        <p>Student Management System<br>This is an automated message, please do not reply.</p>
                    </div>
                </div>
            </body>
            </html>
            """.formatted(username, purposeText, otpCode);
    }

    private String getTwoFactorSetupHtml(String username, String secret, String qrCodeBase64) {
        return """
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
                    .container { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 32px; }
                    .header { text-align: center; margin-bottom: 24px; }
                    .logo { width: 64px; height: 64px; background: #16a34a; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 18px; margin-bottom: 16px; }
                    .qr-code { text-align: center; margin: 24px 0; }
                    .qr-code img { border: 1px solid #e2e8f0; border-radius: 8px; }
                    .secret { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; font-family: 'Courier New', monospace; font-size: 14px; word-break: break-all; color: #1e293b; margin: 16px 0; }
                    .footer { margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px; text-align: center; }
                    .warning { background: #fef3c7; border: 1px solid #fcd34d; border-radius: 8px; padding: 12px; color: #92400e; font-size: 14px; margin: 16px 0; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <div class="logo">2FA</div>
                        <h1 style="margin: 0; color: #0f172a;">Two-Factor Authentication Setup</h1>
                    </div>
                    <p>Hello <strong>%s</strong>,</p>
                    <p>You have enabled Two-Factor Authentication (2FA). Scan the QR code below with your authenticator app (Google Authenticator, Authy, Microsoft Authenticator, etc.):</p>
                    <div class="qr-code">
                        <img src="data:image/png;base64,%s" alt="2FA QR Code" width="200" height="200">
                    </div>
                    <p><strong>Secret Key (manual entry):</strong></p>
                    <div class="secret">%s</div>
                    <div class="warning">
                        <strong>⚠ Important:</strong> Save this secret key in a secure place. You'll need it if you lose access to your authenticator app.
                    </div>
                    <div class="footer">
                        <p>Student Management System<br>This is an automated message, please do not reply.</p>
                    </div>
                </div>
            </body>
            </html>
            """.formatted(username, qrCodeBase64, secret);
    }
}