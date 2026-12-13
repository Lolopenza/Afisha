package dev.anvar.afisha.exceptions;

import dev.anvar.afisha.exceptions.domain.Violation;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.TypeMismatchException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.core.exc.InputCoercionException;
import tools.jackson.databind.exc.MismatchedInputException;
import tools.jackson.databind.exc.UnrecognizedPropertyException;

import java.math.BigDecimal;
import java.net.URI;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ProblemDetail handleBusinessException(BusinessException e) {
        log.warn("Бизнес-ошибка [{}]: {}", e.getErrorCode(), e.getMessage());

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(e.getHttpStatus(), e.getMessage());
        problemDetail.setTitle("Business logic exception");
        problemDetail.setProperty("errorCode", e.getErrorCode());
        problemDetail.setProperty("timestamp", Instant.now());

        if (!e.getViolations().isEmpty()) {
            problemDetail.setProperty("violations", e.getViolations());
        }

        return problemDetail;
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleUnexpectedException(Exception e) {
        log.error("Непредвиденная ошибка сервера", e);

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal server error. Contact the support."
        );
        problemDetail.setTitle("System error");
        problemDetail.setProperty("errorCode", "INTERNAL_ERROR");
        problemDetail.setProperty("timestamp", Instant.now());

        return problemDetail;
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ProblemDetail handleOptimisticLock(
            ObjectOptimisticLockingFailureException ex,
            HttpServletRequest request
    ) {
        log.warn("Optimistic lock conflict for entity {} with id {}",
                ex.getPersistentClassName(), ex.getIdentifier());

        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                HttpStatus.CONFLICT,
                "Resource was modified by another request. Please refresh and try again."
        );
        problem.setTitle("Conflict");
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("errorCode", "CONCURRENT_MODIFICATION");
        problem.setProperty("timestamp", Instant.now());

        return problem;
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        var bindingResult = ex.getBindingResult();

        List<Violation> violations = bindingResult.getFieldErrors().stream()
                .map(error -> {
                    String code = "typeMismatch".equals(error.getCode())
                            ? "INVALID_FORMAT"
                            : (error.getCode() != null ? error.getCode() : "INVALID");
                    return new Violation(
                            error.getField(),
                            code,
                            resolveValidationMessage(error, bindingResult.getFieldType(error.getField()))
                    );
                })
                .toList();

        log.warn("Validation failed for {}: {}", request.getDescription(false), violations);

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(
                HttpStatus.BAD_REQUEST,
                "Validation failed for one or more fields"
        );
        problemDetail.setProperty("errorCode", "VALIDATION_ERROR");
        problemDetail.setProperty("timestamp", Instant.now());
        problemDetail.setProperty("violations", violations);

        return ResponseEntity.status(status).headers(headers).body(problemDetail);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException ex,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        String detail = "Malformed JSON request";
        List<Violation> violations = List.of();

        if (ex.getCause() instanceof UnrecognizedPropertyException upe) {
            String field = upe.getPropertyName();
            detail = "Unknown field '" + field + "'";
            violations = List.of(new Violation(field, "UNKNOWN_FIELD", "Field is not allowed"));
        } else if (ex.getCause() instanceof JacksonException je) {
            String field = extractFieldPath(je);
            Class<?> targetType = resolveTargetType(je);
            String message = resolveTargetTypeMessage(targetType);

            if (!field.isEmpty()) {
                detail = "Invalid value for field '" + field + "'";
                violations = List.of(new Violation(field, "INVALID_FORMAT", message));
            }
        }

        log.warn("Unreadable request body for {}: {} ({})", request.getDescription(false), detail, violations);

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
        problemDetail.setProperty("errorCode", "MALFORMED_REQUEST");
        problemDetail.setProperty("timestamp", Instant.now());
        if (!violations.isEmpty()) {
            problemDetail.setProperty("violations", violations);
        }

        return ResponseEntity.status(status).headers(headers).body(problemDetail);
    }

    @Override
    protected ResponseEntity<Object> handleTypeMismatch(
            TypeMismatchException ex,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request
    ) {
        String paramName = (ex instanceof MethodArgumentTypeMismatchException mEx)
                ? mEx.getName()
                : ex.getPropertyName();

        Class<?> requiredType = ex.getRequiredType();
        String detail = (requiredType == UUID.class)
                ? "Invalid UUID format for parameter '" + paramName + "'"
                : "Invalid format for parameter '" + paramName + "'";

        log.warn("Type mismatch for {} (parameter '{}'): {}", request.getDescription(false), paramName, detail);

        ProblemDetail problemDetail = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, detail);
        problemDetail.setProperty("errorCode", "INVALID_PARAMETER");
        problemDetail.setProperty("timestamp", Instant.now());

        return ResponseEntity.status(status).headers(headers).body(problemDetail);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex,
            Object body,
            HttpHeaders headers,
            HttpStatusCode statusCode,
            WebRequest request
    ) {
        ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, statusCode, request);

        if (response != null && response.getBody() instanceof ProblemDetail problemDetail) {
            String errorCode = resolveSpringErrorCode(ex, statusCode);
            if (problemDetail.getProperties() == null || !problemDetail.getProperties().containsKey("errorCode")) {
                problemDetail.setProperty("errorCode", errorCode);
            }
            problemDetail.setProperty("timestamp", Instant.now());

            if (statusCode.is5xxServerError()) {
                problemDetail.setTitle("System error");
                problemDetail.setDetail("Internal server error. Contact the support.");
            }

            if (statusCode.is4xxClientError()) {
                log.warn("Request error [{}] for {}: {}", errorCode, request.getDescription(false), problemDetail.getDetail());
            }
        }

        if (statusCode.is5xxServerError()) {
            log.error("Request error [{}] for {}", resolveSpringErrorCode(ex, statusCode), request.getDescription(false), ex);
        }

        return response;
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleDataIntegrityViolation(
            DataIntegrityViolationException ex,
            HttpServletRequest request
    ) {
        if (isConstraintViolation(ex, "uq_afisha_event_active")) {
            log.warn("Duplicate event conflict on {}", request.getRequestURI());

            ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                    HttpStatus.CONFLICT,
                    "Active event with the same city, venue, and start time already exists"
            );
            problem.setTitle("Conflict");
            problem.setInstance(URI.create(request.getRequestURI()));
            problem.setProperty("errorCode", "EVENT_ALREADY_EXISTS");
            problem.setProperty("timestamp", Instant.now());
            return problem;
        }

        // Все остальные ошибки БД (CHECK, NOT NULL) — это 500
        return handleUnexpectedException(ex);
    }

    private boolean isConstraintViolation(DataIntegrityViolationException ex, String constraintName) {
        Throwable cause = ex.getCause();
        while (cause != null) {
            if (cause instanceof org.hibernate.exception.ConstraintViolationException cve) {
                return constraintName.equalsIgnoreCase(cve.getConstraintName());
            }
            cause = cause.getCause();
        }
        return false;
    }

    private String extractFieldPath(JacksonException je) {
        return je.getPath().stream()
                .map(ref -> ref.getPropertyName() != null ? ref.getPropertyName() : "[" + ref.getIndex() + "]")
                .collect(Collectors.joining("."));
    }

    private Class<?> resolveTargetType(JacksonException je) {
        if (je instanceof MismatchedInputException mie) {
            return mie.getTargetType();
        }
        if (je instanceof InputCoercionException ice) {
            return ice.getTargetType();
        }
        return null;
    }

    private String resolveValidationMessage(FieldError error, Class<?> targetType) {
        if ("typeMismatch".equals(error.getCode())) {
            return resolveTargetTypeMessage(targetType);
        }
        return error.getDefaultMessage() != null ? error.getDefaultMessage() : "Invalid value";
    }

    private String resolveTargetTypeMessage(Class<?> targetType) {
        if (targetType == null) {
            return "Invalid parameter format";
        }
        if (targetType.isEnum()) {
            String allowed = Arrays.stream(targetType.getEnumConstants())
                    .map(Object::toString)
                    .collect(Collectors.joining(", "));
            return "Must be one of: " + allowed;
        }
        if (targetType == Instant.class) {
            return "Must be a valid ISO-8601 date-time (e.g. 2026-12-25T19:00:00Z)";
        }
        if (targetType == Integer.class || targetType == int.class || targetType == Long.class || targetType == long.class
                || targetType == Short.class || targetType == short.class) {
            return "Must be a valid integer";
        }
        if (targetType == BigDecimal.class || targetType == Double.class || targetType == double.class) {
            return "Must be a valid number";
        }
        if (targetType == UUID.class) {
            return "Must be a valid UUID";
        }
        if (targetType == String.class) {
            return "Must be a valid string";
        }
        return "Invalid parameter format";
    }

    private String resolveSpringErrorCode(Exception ex, HttpStatusCode statusCode) {
        if (ex instanceof HttpMessageNotReadableException) {
            return "MALFORMED_REQUEST";
        }
        if (ex instanceof TypeMismatchException) {
            return "INVALID_PARAMETER";
        }
        if(statusCode.is5xxServerError()){
            return "INTERNAL_ERROR";
        }
        return "HTTP_" + statusCode.value();
    }
}