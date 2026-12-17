package dev.anvar.afisha.event.service;

import dev.anvar.afisha.event.dto.CreateEventRequest;
import dev.anvar.afisha.event.dto.EventFilter;
import dev.anvar.afisha.event.dto.EventResponse;
import dev.anvar.afisha.common.dto.PageResponse;
import dev.anvar.afisha.event.dto.UpdateEventRequest;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface EventService {

    EventResponse createEvent(CreateEventRequest createEventRequest);

    EventResponse getEvent(UUID id);

    PageResponse<EventResponse> getEventPage(EventFilter filter, Pageable pageable);

    EventResponse updateEvent(UUID id ,UpdateEventRequest updateEventRequest);

    void deleteEvent(UUID id);

    EventResponse publishEvent(UUID id);

    EventResponse cancelEvent(UUID id);
}
