CREATE TABLE afisha_event (
    id uuid PRIMARY KEY,
    title varchar(150) NOT NULL,
    description varchar(2000),
    category varchar(20) NOT NULL,
    city varchar(100) NOT NULL,
    venue_name varchar(150) NOT NULL,
    starts_at timestamptz NOT NULL,
    duration_minutes smallint,
    price decimal(10, 2),
    capacity int,
    status varchar(20) NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL,

    CONSTRAINT chk_afisha_event_title_len
        CHECK (CHAR_LENGTH(TRIM(title)) BETWEEN 3 AND 150),
    CONSTRAINT chk_afisha_event_city_len 
        CHECK (CHAR_LENGTH(TRIM(city)) BETWEEN 1 AND 100),
    CONSTRAINT chk_afisha_event_venue_len 
        CHECK (CHAR_LENGTH(TRIM(venue_name)) BETWEEN 1 AND 150),

    CONSTRAINT chk_afisha_event_duration
        CHECK (duration_minutes BETWEEN 15 AND 720),
    CONSTRAINT chk_afisha_event_price 
        CHECK (price >= 0),
    CONSTRAINT chk_afisha_event_capacity 
        CHECK (capacity BETWEEN 1 AND 100000)
);