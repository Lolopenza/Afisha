package dev.anvar.afisha.dto;

import dev.anvar.afisha.enumeration.EventCategory;
import dev.anvar.afisha.enumeration.EventStatus;
import dev.anvar.afisha.validator.annotation.ValidDateRange;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.Instant;

@ValidDateRange
public record EventFilter(
        String city,
        EventCategory category,
        EventStatus status,
        Instant from,
        Instant to,
        @Min(0) Integer page,
        @Min(1) @Max(50) Integer size
) {
    public Pageable toPageable() {
        int resolvedPage = (page != null) ? page : 0;
        int resolvedSize = (size != null) ? size : 20;
        Sort sort = Sort.by(
                Sort.Order.asc("startsAt"),
                Sort.Order.asc("id")
        );
        return PageRequest.of(resolvedPage, resolvedSize, sort);
    }
}
