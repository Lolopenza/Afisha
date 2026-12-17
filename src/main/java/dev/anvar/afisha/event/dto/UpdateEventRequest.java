package dev.anvar.afisha.event.dto;

import dev.anvar.afisha.event.enumeration.EventCategory;
import dev.anvar.afisha.common.validation.NullOrNotBlank;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public record UpdateEventRequest(
        @NullOrNotBlank
        @Size(min = 3, max = 150)
        String title,

        @Size(max = 2000)
        String description,

        EventCategory category,

        @NullOrNotBlank
        @Size(max = 100)
        String city,

        @NullOrNotBlank
        @Size(max = 150)
        String venueName,

        @Future
        Instant startsAt,

        @Min(15) @Max(720)
        Integer durationMinutes,

        @DecimalMin("0.00") @Digits(integer = 8, fraction = 2)
        BigDecimal price,

        @Min(1) @Max(100000)
        Integer capacity
) {

    public UpdateEventRequest {
        title = trim(title);
        description = trim(description);
        city = trim(city);
        venueName = trim(venueName);
    }

    private static String trim(String value) {
        return value != null ? value.trim() : null;
    }
}
