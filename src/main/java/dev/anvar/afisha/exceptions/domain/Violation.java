package dev.anvar.afisha.exceptions.domain;

public record Violation(
        String field,
        String code,
        String message
) {
}
