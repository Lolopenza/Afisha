package dev.anvar.afisha.event.validator;

import dev.anvar.afisha.event.dto.EventFilter;
import dev.anvar.afisha.event.validator.annotation.ValidDateRange;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;


public class DateRangeValidator implements ConstraintValidator<ValidDateRange, EventFilter> {

    @Override
    public boolean isValid(EventFilter filter, ConstraintValidatorContext context){
        if (filter == null || filter.from() == null || filter.to() == null) {
            return true;
        }

        if (!filter.from().isAfter(filter.to())) {
            return true;
        }

        context.disableDefaultConstraintViolation();
        context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
                .addPropertyNode("from")
                .addConstraintViolation();

        return false;
    }
}
