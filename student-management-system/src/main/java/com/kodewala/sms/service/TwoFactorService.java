package com.kodewala.sms.service;

import java.io.ByteArrayOutputStream;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.apache.commons.codec.binary.Base32;
import org.springframework.stereotype.Service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;

import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class TwoFactorService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int SECRET_BITS = 160; // 20 bytes = 160 bits
    private static final String ISSUER = "Student Management System";
    private static final int TOTP_DIGITS = 6;
    private static final int TOTP_PERIOD = 30;

    public String generateSecret() {
        byte[] buffer = new byte[SECRET_BITS / 8];
        RANDOM.nextBytes(buffer);
        Base32 base32 = new Base32();
        return base32.encodeToString(buffer).toUpperCase();
    }

    public String generateQrCode(String username, String secret) {
        try {
            String otpAuthUrl = String.format(
                    "otpauth://totp/%s:%s?secret=%s&issuer=%s&algorithm=SHA1&digits=6&period=30",
                    ISSUER.replace(" ", "%20"),
                    username.replace(" ", "%20"),
                    secret,
                    ISSUER.replace(" ", "%20")
            );

            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(otpAuthUrl, BarcodeFormat.QR_CODE, 300, 300);

            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            MatrixToImageWriter.writeToStream(bitMatrix, "PNG", outputStream);

            return Base64.getEncoder().encodeToString(outputStream.toByteArray());
        } catch (Exception e) {
            log.error("Failed to generate QR code", e);
            throw new RuntimeException("Failed to generate QR code", e);
        }
    }

    public boolean verifyCode(String secret, String code) {
        if (secret == null || secret.isBlank()
                || code == null
                || !code.matches("\\d{6}")) {
            return false;
        }

        long currentWindow =
                System.currentTimeMillis() / 1000 / TOTP_PERIOD;

        for (long offset = -1; offset <= 1; offset++) {
            String expectedCode =
                    generateTotp(secret, currentWindow + offset);

            if (expectedCode != null && expectedCode.equals(code)) {
                return true;
            }
        }

        return false;
    }

    private String generateTotp(String secret, long timeWindow) {
        try {
            Base32 base32 = new Base32();
            byte[] secretBytes = base32.decode(secret.toUpperCase());

            byte[] timeBytes = new byte[8];

            for (int i = 7; i >= 0; i--) {
                timeBytes[i] = (byte) (timeWindow & 0xFF);
                timeWindow >>= 8;
            }

            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA1"));

            byte[] hash = mac.doFinal(timeBytes);

            int offset = hash[hash.length - 1] & 0x0F;

            int binary =
                    ((hash[offset] & 0x7F) << 24)
                    | ((hash[offset + 1] & 0xFF) << 16)
                    | ((hash[offset + 2] & 0xFF) << 8)
                    | (hash[offset + 3] & 0xFF);

            int otp = binary % 1_000_000;

            return String.format("%06d", otp);

        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            log.error("Failed to generate TOTP", e);
            return null;
        }
    }
}