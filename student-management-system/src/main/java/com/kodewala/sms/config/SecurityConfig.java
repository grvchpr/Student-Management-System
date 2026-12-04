package com.kodewala.sms.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

import com.kodewala.sms.security.JwtAccessDeniedHandler;
import com.kodewala.sms.security.JwtAuthenticationEntryPoint;
import com.kodewala.sms.security.JwtAuthenticationFilter;

import lombok.RequiredArgsConstructor;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;

    private final JwtAccessDeniedHandler jwtAccessDeniedHandler;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration)
            throws Exception {

        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http)
            throws Exception {

        http

            // JWT-based API -> CSRF disabled
            .csrf(csrf -> csrf.disable())

            // Use the CorsConfigurationSource from CorsConfig
            .cors(cors -> {})

            // Stateless JWT authentication
            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            // Security headers
            .headers(headers -> headers

                // Prevent MIME-type sniffing
                .contentTypeOptions(
                    contentTypeOptions -> {}
                )

                // Prevent clickjacking
                .frameOptions(
                    frameOptions ->
                        frameOptions.deny()
                )

                // Control Referer information
                .referrerPolicy(
                    referrerPolicy ->
                        referrerPolicy
                            .policy(
                                org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy
                                    .STRICT_ORIGIN_WHEN_CROSS_ORIGIN
                            )
                )

                // Restrict browser features
                .permissionsPolicyHeader(
                	    permissionsPolicy ->
                	        permissionsPolicy.policy(
                	            "camera=(), " +
                	            "microphone=(), " +
                	            "geolocation=(), " +
                	            "payment=()"
                	        )
                	)

                // HSTS for HTTPS deployments
                .httpStrictTransportSecurity(
                    hsts -> hsts
                        .includeSubDomains(true)
                        .preload(false)
                        .maxAgeInSeconds(31536000)
                )

                // Content Security Policy
                .contentSecurityPolicy(csp -> csp
                    .policyDirectives(
                        "default-src 'self'; " +
                        "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
                        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                        "font-src 'self' https://fonts.gstatic.com; " +
                        "img-src 'self' data: https:; " +
                        "connect-src 'self'; " +
                        "frame-ancestors 'none'; " +
                        "base-uri 'self'; " +
                        "form-action 'self'; " +
                        "object-src 'none'"
                    )
                )
            )

            .authorizeHttpRequests(auth -> auth

                .requestMatchers(
                    "/swagger-ui/**",
                    "/swagger-ui.html",
                    "/api-docs/**",
                    "/actuator/health",
                    "/api/v1/auth/login",
                    "/api/v1/auth/login/2fa",
                    "/api/v1/auth/register",
                    "/api/v1/auth/forgot-password",
                    "/api/v1/auth/verify-otp",
                    "/api/v1/auth/reset-password"
                ).permitAll()

                .anyRequest().authenticated()
            )

            .exceptionHandling(exception -> exception

                .authenticationEntryPoint(
                    jwtAuthenticationEntryPoint
                )

                .accessDeniedHandler(
                    jwtAccessDeniedHandler
                )
            )

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public RateLimitingFilter rateLimitingFilter() {
        return new RateLimitingFilter();
    }

    public static class RateLimitingFilter extends OncePerRequestFilter {

        private final Map<String, SimpleBucket> buckets = new ConcurrentHashMap<>();

        private SimpleBucket createNewBucket() {
            return new SimpleBucket(100, Duration.ofMinutes(1));
        }

        @Override
        protected void doFilterInternal(
                HttpServletRequest request,
                HttpServletResponse response,
                FilterChain filterChain)
                throws ServletException, IOException {

            String ip = getClientIp(request);
            String key = ip + ":" + request.getRequestURI();

            SimpleBucket bucket = buckets.computeIfAbsent(key, k -> createNewBucket());

            if (bucket.tryConsume()) {
                filterChain.doFilter(request, response);
            } else {
                response.setStatus(429);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"Too Many Requests\",\"message\":\"Rate limit exceeded. Please try again later.\"}");
            }
        }

        private String getClientIp(HttpServletRequest request) {
            String xForwardedFor = request.getHeader("X-Forwarded-For");
            if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
                return xForwardedFor.split(",")[0].trim();
            }
            String xRealIp = request.getHeader("X-Real-IP");
            if (xRealIp != null && !xRealIp.isEmpty()) {
                return xRealIp;
            }
            return request.getRemoteAddr();
        }

        private static class SimpleBucket {
            private final int maxTokens;
            private final Duration refillInterval;
            private int tokens;
            private long lastRefill;

            SimpleBucket(int maxTokens, Duration refillInterval) {
                this.maxTokens = maxTokens;
                this.refillInterval = refillInterval;
                this.tokens = maxTokens;
                this.lastRefill = System.currentTimeMillis();
            }

            synchronized boolean tryConsume() {
                refill();
                if (tokens > 0) {
                    tokens--;
                    return true;
                }
                return false;
            }

            private void refill() {
                long now = System.currentTimeMillis();
                long elapsed = now - lastRefill;
                if (elapsed >= refillInterval.toMillis()) {
                    tokens = maxTokens;
                    lastRefill = now;
                }
            }
        }
    }
}