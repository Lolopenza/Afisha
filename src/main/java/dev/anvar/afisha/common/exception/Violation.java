package dev.anvar.afisha.common.exception;

public record Violation(
        String field,
        String code,
        String message
) {
}
