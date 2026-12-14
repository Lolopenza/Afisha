import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

// Типы берутся из контракта: поменялся API — фронт перестаёт собираться
export type EventResponse = components['schemas']['EventResponse'];
export type CreateEventRequest = components['schemas']['CreateEventRequest'];
export type UpdateEventRequest = components['schemas']['UpdateEventRequest'];
export type PageResponse = components['schemas']['PageResponseEventResponse'];
export type Problem = components['schemas']['Problem'];
export type EventCategory = NonNullable<EventResponse['category']>;
export type EventStatus = NonNullable<EventResponse['status']>;
export type EventQuery = NonNullable<paths['/api/events']['get']['parameters']['query']>;

export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_BASE ?? '' });

export const CATEGORIES: EventCategory[] = ['CONCERT', 'THEATRE', 'SPORT', 'LECTURE'];
export const STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'CANCELLED'];
