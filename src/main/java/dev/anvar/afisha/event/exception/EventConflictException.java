package dev.anvar.afisha.event.exception;

import dev.anvar.afisha.event.enumeration.EventStatus;
import dev.anvar.afisha.common.exception.BusinessException;
import dev.anvar.afisha.common.exception.Violation;
import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

public class EventConflictException extends BusinessException {

    private EventConflictException(String errorCode, String message) {
        super(HttpStatus.CONFLICT, errorCode, message);
    }

    private EventConflictException(String errorCode, String message, List<Violation> violations) {
        super(HttpStatus.CONFLICT, errorCode, message, violations);
    }

    public static EventConflictException cannotModifyCancelled(UUID id) {
        return new EventConflictException(
                "EVENT_CANCELLED",
                "Event with id " + id + " is CANCELLED and cannot be modified"
        );
    }

    public static EventConflictException forbiddenFieldsInPublished(UUID id, List<String> forbiddenFields) {
        List<Violation> violations = forbiddenFields.stream()
                .map(field -> new Violation(
                        field,
                        "FIELD_MODIFICATION_FORBIDDEN",
                        "Field '" + field + "' cannot be modified when event is in PUBLISHED status"
                ))
                .toList();

        return new EventConflictException(
                "PUBLISHED_EVENT_MODIFICATION_FORBIDDEN",
                "Cannot modify restricted fields (" + String.join(", ", forbiddenFields) + ") for PUBLISHED event with id: " + id,
                violations
        );
    }

    public static EventConflictException cannotDeleteNonDraft(UUID id, EventStatus currentStatus) {
        return new EventConflictException(
                "EVENT_DELETION_FORBIDDEN",
                "Event with id " + id + " cannot be deleted in status " + currentStatus + ". Only DRAFT events can be deleted"
        );
    }

    public static EventConflictException invalidStatusTransition(UUID id, EventStatus currentStatus, EventStatus targetStatus) {
        return new EventConflictException(
                "INVALID_STATUS_TRANSITION",
                "Cannot transition event with id " + id + " from " + currentStatus + " to " + targetStatus
        );
    }

    public static EventConflictException eventAlreadyStarted(UUID id, Instant startsAt) {
        return new EventConflictException(
                "EVENT_ALREADY_STARTED",
                "Cannot publish event with id " + id + " because its start time (" + startsAt + ") is in the past"
        );
    }
}
