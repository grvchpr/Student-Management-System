package com.kodewala.sms.repository;

import com.kodewala.sms.entity.Otp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OtpRepository extends JpaRepository<Otp, Long> {

    Optional<Otp> findTopByUserIdAndTypeAndCodeAndVerifiedAtIsNullOrderByCreatedAtDesc(
            Long userId, Otp.OtpType type, String code);

    List<Otp> findByUserIdAndTypeAndVerifiedAtIsNull(Long userId, Otp.OtpType type);

    @Modifying
    @Transactional
    @Query("DELETE FROM Otp o WHERE o.expiresAt < :now")
    int deleteExpiredOtps(@Param("now") LocalDateTime now);

    @Modifying
    @Transactional
    @Query("DELETE FROM Otp o WHERE o.userId = :userId AND o.type = :type AND o.verifiedAt IS NULL")
    int invalidateUserOtps(@Param("userId") Long userId, @Param("type") Otp.OtpType type);

    boolean existsByUserIdAndTypeAndVerifiedAtIsNullAndExpiresAtAfter(Long userId, Otp.OtpType type, LocalDateTime now);
}