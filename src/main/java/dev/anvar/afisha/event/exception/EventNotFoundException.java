package dev.anvar.afisha.event.exception;

import dev.anvar.afisha.common.exception.BusinessException;
import org.springframework.http.HttpStatus;

import java.util.UUID;

public class EventNotFoundException extends BusinessException {
    public EventNotFoundException(UUID id) {
        super(HttpStatus.NOT_FOUND, "EVENT_NOT_FOUND", "Event not found with id: " + id);
    }
}
