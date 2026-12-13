package dev.anvar.afisha.exceptions;

import dev.anvar.afisha.exceptions.domain.Violation;
import lombok.Getter;
import org.springframework.http.HttpStatus;

import java.util.List;

@Getter
public abstract class BusinessException extends RuntimeException {

    private final HttpStatus httpStatus;
    private final String errorCode;
    private final List<Violation> violations;

    public BusinessException(HttpStatus httpStatus, String errorCode, String message) {
        super(message);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
        this.violations = List.of();
    }

    public BusinessException(HttpStatus httpStatus, String errorCode, String message, List<Violation> violations) {
        super(message);
        this.httpStatus = httpStatus;
        this.errorCode = errorCode;
        this.violations = (violations == null) ? List.of() : List.copyOf(violations);
    }

}
