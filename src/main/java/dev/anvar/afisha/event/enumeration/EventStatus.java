package dev.anvar.afisha.event.enumeration;


import java.util.Set;

public enum EventStatus {
    DRAFT {
        @Override
        public boolean canTransitionTo(EventStatus target) {
            return target == PUBLISHED || target == CANCELLED;
        }

        @Override
        public boolean canEditField(String field) {
            return true;
        }
    },
    PUBLISHED {
        private static final Set<String> EDITABLE = Set.of("description", "price", "capacity");

        @Override
        public boolean canTransitionTo(EventStatus target) {
            return target == CANCELLED;
        }

        @Override
        public boolean canEditField(String field) {
            return EDITABLE.contains(field);
        }
    },
    CANCELLED {
        @Override
        public boolean canTransitionTo(EventStatus target) {
            return false;
        }

        @Override
        public boolean canEditField(String field) {
            return false;
        }
    };

    public abstract boolean canTransitionTo(EventStatus target);
    public abstract boolean canEditField(String field);

    public boolean canBeDeleted() {
        return this == DRAFT;
    }

    public boolean isEditable() {
        return this != CANCELLED;
    }
}