CREATE UNIQUE INDEX uq_afisha_event_active
    ON afisha_event (LOWER(city), LOWER(venue_name), starts_at)
    WHERE status <> 'CANCELLED';


