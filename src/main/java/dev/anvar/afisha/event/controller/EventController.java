package dev.anvar.afisha.event.controller;

import dev.anvar.afisha.event.dto.CreateEventRequest;
import dev.anvar.afisha.event.dto.EventFilter;
import dev.anvar.afisha.event.dto.EventResponse;
import dev.anvar.afisha.common.dto.PageResponse;
import dev.anvar.afisha.event.dto.UpdateEventRequest;
import dev.anvar.afisha.event.service.EventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    @PostMapping
    public ResponseEntity<EventResponse> create(@Valid @RequestBody CreateEventRequest createEventRequest){
        EventResponse created = eventService.createEvent(createEventRequest);

        URI location = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();

        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/{id}")
    public EventResponse getById(@PathVariable UUID id) {
        return eventService.getEvent(id);
    }

    @GetMapping
    public PageResponse<EventResponse> getAll(@Valid EventFilter filter){
        return eventService.getEventPage(filter, filter.toPageable());
    }

    @PatchMapping("/{id}")
    public ResponseEntity<EventResponse> update(@PathVariable UUID id, @Valid @RequestBody UpdateEventRequest request){
        EventResponse response = eventService.updateEvent(id, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteById(@PathVariable UUID id){
        eventService.deleteEvent(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/publish")
    public EventResponse publishEvent(@PathVariable UUID id){
        return eventService.publishEvent(id);
    }

    @PostMapping("/{id}/cancel")
    public EventResponse cancelEvent(@PathVariable UUID id){
        return eventService.cancelEvent(id);
    }

}
