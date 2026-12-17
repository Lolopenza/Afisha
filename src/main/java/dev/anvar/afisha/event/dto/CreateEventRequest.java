package dev.anvar.afisha.event.dto;

import dev.anvar.afisha.event.entity.AfishaEvent;
import dev.anvar.afisha.event.enumeration.EventCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public record CreateEventRequest(
        @NotBlank @Size(min = 3, max = 150)
        String title,

        @Size(max = 2000)
        String description,

        @NotNull
        EventCategory category,

        @NotBlank @Size(max = 100)
        String city,

        @NotBlank @Size(max = 150)
        String venueName,

        @NotNull @Future
        Instant startsAt,

        @Min(15) @Max(720)
        Integer durationMinutes,

        @DecimalMin("0.00") @Digits(integer = 8, fraction = 2)
        BigDecimal price,

        @Min(1) @Max(100000)
        Integer capacity
) {
    public CreateEventRequest {
        title = trim(title);
        description = trim(description);
        city = trim(city);
        venueName = trim(venueName);
    }

    private static String trim(String value) {
        return value != null ? value.trim() : null;
    }

    public AfishaEvent toEntity(){
        AfishaEvent event = new AfishaEvent();
        event.setTitle(title);
        event.setDescription(description == null || description.isEmpty() ? null : description);
        event.setCategory(category);
        event.setCity(city);
        event.setVenueName(venueName);
        event.setStartsAt(startsAt);
        event.setDurationMinutes(durationMinutes != null ? durationMinutes.shortValue() : null);
        event.setPrice(price);
        event.setCapacity(capacity);
        return event;
    }
}
