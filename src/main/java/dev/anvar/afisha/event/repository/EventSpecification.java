package dev.anvar.afisha.event.repository;

import dev.anvar.afisha.event.dto.EventFilter;
import dev.anvar.afisha.event.entity.AfishaEvent;
import dev.anvar.afisha.event.enumeration.EventStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;


public final class EventSpecification {

    private EventSpecification() {
    }

    public static Specification<AfishaEvent> withFilter(EventFilter filter) {
        return (root, query, cb) -> {
            if(filter == null){
                return cb.conjunction();
            }
            List<Predicate> predicates = new ArrayList<>();
            if (filter.city() != null && !filter.city().isBlank()) {
                predicates.add(cb.equal(
                        cb.lower(root.get("city")),
                        filter.city().trim().toLowerCase()
                ));
            }

            if (filter.category() != null) {
                predicates.add(cb.equal(root.get("category"), filter.category()));
            }

            if (filter.status() != null) {
                predicates.add(cb.equal(root.get("status"), filter.status()));
            } else {
                predicates.add(cb.notEqual(root.get("status"), EventStatus.DRAFT));
            }

            if (filter.from() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startsAt"), filter.from()));
            }

            if (filter.to() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("startsAt"), filter.to()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
