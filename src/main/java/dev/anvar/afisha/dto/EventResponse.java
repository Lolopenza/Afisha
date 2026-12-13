package dev.anvar.afisha.dto;

import dev.anvar.afisha.entity.AfishaEvent;
import dev.anvar.afisha.enumeration.EventCategory;
import dev.anvar.afisha.enumeration.EventStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record EventResponse(
        UUID id,
        String title,
        String description,
        EventCategory category,
        String city,
        String venueName,
        Instant startsAt,
        Short durationMinutes,
        BigDecimal price,
        Integer capacity,
        EventStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public static EventResponse from(AfishaEvent event) {
        return new EventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getCategory(),
                event.getCity(),
                event.getVenueName(),
                event.getStartsAt(),
                event.getDurationMinutes(),
                event.getPrice(),
                event.getCapacity(),
                event.getStatus(),
                event.getCreatedAt(),
                event.getUpdatedAt()
        );
    }
}
