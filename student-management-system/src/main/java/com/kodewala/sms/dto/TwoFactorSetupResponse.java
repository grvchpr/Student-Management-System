package com.kodewala.sms.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TwoFactorSetupResponse {

    private String secret;
    private String qrCodeBase64;
    private String manualEntryKey;
}