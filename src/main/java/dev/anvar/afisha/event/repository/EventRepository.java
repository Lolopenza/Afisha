package dev.anvar.afisha.event.repository;

import dev.anvar.afisha.event.entity.AfishaEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface EventRepository extends JpaRepository<AfishaEvent, UUID>, JpaSpecificationExecutor<AfishaEvent> {
}
