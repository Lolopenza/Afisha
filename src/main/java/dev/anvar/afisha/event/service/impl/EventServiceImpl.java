package dev.anvar.afisha.event.service.impl;

import dev.anvar.afisha.event.dto.CreateEventRequest;
import dev.anvar.afisha.event.dto.EventFilter;
import dev.anvar.afisha.event.dto.EventResponse;
import dev.anvar.afisha.common.dto.PageResponse;
import dev.anvar.afisha.event.dto.UpdateEventRequest;
import dev.anvar.afisha.event.entity.AfishaEvent;
import dev.anvar.afisha.event.enumeration.EventStatus;
import dev.anvar.afisha.event.exception.EventConflictException;
import dev.anvar.afisha.event.exception.EventNotFoundException;
import dev.anvar.afisha.event.repository.EventRepository;
import dev.anvar.afisha.event.repository.EventSpecification;
import dev.anvar.afisha.event.service.EventService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;

@Slf4j
@Service
@RequiredArgsConstructor
public class EventServiceImpl implements EventService {

    private final EventRepository eventRepository;

    @Override
    @Transactional
    public EventResponse createEvent(CreateEventRequest createEventRequest) {
        AfishaEvent event = createEventRequest.toEntity();
        AfishaEvent savedEvent = eventRepository.saveAndFlush(event);
        log.info("Created event with id: {}, status: {}", savedEvent.getId(), savedEvent.getStatus());
        return EventResponse.from(savedEvent);
    }

    @Override
    @Transactional(readOnly = true)
    public EventResponse getEvent(UUID id){
        AfishaEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new EventNotFoundException(id));
        return EventResponse.from(event);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<EventResponse> getEventPage(EventFilter filter, Pageable pageable){
        Page<EventResponse> page = eventRepository
                .findAll(EventSpecification.withFilter(filter), pageable)
                .map(EventResponse::from);
        return PageResponse.from(page);
    }

    @Override
    @Transactional
    public EventResponse updateEvent(UUID id, UpdateEventRequest request) {
        AfishaEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new EventNotFoundException(id));

        if (!event.getStatus().isEditable()) {
            throw EventConflictException.cannotModifyCancelled(id);
        }

        validateEditableFields(id, event.getStatus(), request);

        applyIfPresent(request.title(), event::setTitle);
        applyIfPresent(request.description(), v -> event.setDescription(v.isEmpty() ? null : v));
        applyIfPresent(request.category(), event::setCategory);
        applyIfPresent(request.city(), event::setCity);
        applyIfPresent(request.venueName(), event::setVenueName);
        applyIfPresent(request.startsAt(), event::setStartsAt);
        applyIfPresent(request.durationMinutes(), v -> event.setDurationMinutes(v.shortValue()));
        applyIfPresent(request.price(), event::setPrice);
        applyIfPresent(request.capacity(), event::setCapacity);

        eventRepository.saveAndFlush(event);
        log.info("Updated event with id: {}, status: {}", event.getId(), event.getStatus());
        return EventResponse.from(event);
    }

    @Override
    @Transactional
    public void deleteEvent(UUID id) {
        AfishaEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new EventNotFoundException(id));

        if (!event.getStatus().canBeDeleted()) {
            throw EventConflictException.cannotDeleteNonDraft(id, event.getStatus());
        }

        eventRepository.delete(event);
        log.info("Deleted draft event with id: {}", id);
    }

    @Override
    @Transactional
    public EventResponse publishEvent(UUID id){
        AfishaEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new EventNotFoundException(id));

        if(event.getStartsAt().isBefore(Instant.now())){
            throw EventConflictException.eventAlreadyStarted(id, event.getStartsAt());
        }

        event.transitionTo(EventStatus.PUBLISHED);
        AfishaEvent saved = eventRepository.saveAndFlush(event);
        log.info("Event published with id: {}", id);
        return EventResponse.from(saved);
    }

    @Override
    @Transactional
    public EventResponse cancelEvent(UUID id){
        AfishaEvent event = eventRepository.findById(id)
                .orElseThrow(() -> new EventNotFoundException(id));

        event.transitionTo(EventStatus.CANCELLED);
        AfishaEvent saved = eventRepository.saveAndFlush(event);
        log.info("Event cancelled with id: {}", id);
        return EventResponse.from(saved);
    }

    private void validateEditableFields(UUID id, EventStatus status, UpdateEventRequest request) {
        List<String> forbiddenFields = new ArrayList<>();

        if (request.title() != null && !status.canEditField("title")) forbiddenFields.add("title");
        if (request.description() != null && !status.canEditField("description")) forbiddenFields.add("description");
        if (request.category() != null && !status.canEditField("category")) forbiddenFields.add("category");
        if (request.city() != null && !status.canEditField("city")) forbiddenFields.add("city");
        if (request.venueName() != null && !status.canEditField("venueName")) forbiddenFields.add("venueName");
        if (request.startsAt() != null && !status.canEditField("startsAt")) forbiddenFields.add("startsAt");
        if (request.durationMinutes() != null && !status.canEditField("durationMinutes")) forbiddenFields.add("durationMinutes");
        if (request.price() != null && !status.canEditField("price")) forbiddenFields.add("price");
        if (request.capacity() != null && !status.canEditField("capacity")) forbiddenFields.add("capacity");

        if (!forbiddenFields.isEmpty()) {
            throw EventConflictException.forbiddenFieldsInPublished(id, forbiddenFields);
        }
    }


    private <T> void applyIfPresent(T value, Consumer<T> setter){
        if(value != null){
            setter.accept(value);
        }
    }

}
