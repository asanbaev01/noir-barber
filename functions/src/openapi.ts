import { z } from 'zod';
import {
  profileUpdateSchema,
  registerRequestSchema,
  barberInputSchema,
  blockedTimeInputSchema,
  categoryInputSchema,
  createAppointmentSchema,
  reviewInputSchema,
  reviewModerationSchema,
  staffAccountSchema,
  statusChangeSchema,
  workingHoursInputSchema,
  galleryInputSchema,
  serviceInputSchema,
  settingsInputSchema,
} from '@noir/shared/schemas';

/**
 * OpenAPI 3.1 description served at /api/docs. Request bodies are generated from the same Zod schemas the
 * server validates with, so documentation and validation cannot drift. A unit test checks that every
 * Express route is documented here and vice versa.
 */
type Op = {
  summary: string;
  tags: string[];
  parameters?: unknown[];
  requestBody?: unknown;
  responses: Record<string, unknown>;
  security?: unknown[];
};

const json = (schema: unknown) => ({ content: { 'application/json': { schema } } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const ok = (schema: unknown, description = 'OK') => ({ description, ...json(schema) });
const err = (description: string) => ({ description, ...json(ref('Error')) });
const paged = (item: string) => ({
  type: 'object',
  required: ['data', 'meta'],
  properties: { data: { type: 'array', items: ref(item) }, meta: ref('PageMeta') },
});
const q = (name: string, description: string, schema: unknown = { type: 'string' }, required = false) => ({
  name,
  in: 'query',
  required,
  description,
  schema,
});
const pageParams = [
  q('page', 'Page number (1-based)', { type: 'integer', minimum: 1 }),
  q('limit', 'Page size', { type: 'integer', minimum: 1 }),
];
const idPath = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const admin = [{ bearerAuth: [] }];
/** Any signed-in user (same Bearer scheme). */
const signedIn = admin;
const adminErrors = { '401': err('Missing, invalid or revoked ID token'), '403': err('Caller is not an admin') };

function crud(name: string, label: string, schemaName: string): Record<string, Record<string, Op>> {
  const tags = ['Admin'];
  return {
    [`/api/admin/${name}`]: {
      get: {
        summary: `List all ${label} (including inactive)`,
        tags,
        security: admin,
        parameters: pageParams,
        responses: { '200': ok({ type: 'object' }), ...adminErrors },
      },
      post: {
        summary: `Create a ${label.replace(/s$/, '')}`,
        tags,
        security: admin,
        requestBody: { required: true, ...json(ref(schemaName)) },
        responses: {
          '201': ok({ type: 'object' }, 'Created'),
          '400': err('Validation or reference error'),
          '409': err('Slug already used'),
          ...adminErrors,
        },
      },
    },
    [`/api/admin/${name}/{id}`]: {
      get: {
        summary: `Get one ${label.replace(/s$/, '')}`,
        tags,
        security: admin,
        parameters: [idPath],
        responses: { '200': ok({ type: 'object' }), '404': err('Not found'), ...adminErrors },
      },
      put: {
        summary: `Replace the editable fields`,
        tags,
        security: admin,
        parameters: [idPath],
        requestBody: { required: true, ...json(ref(schemaName)) },
        responses: {
          '200': ok({ type: 'object' }),
          '400': err('Validation error'),
          '404': err('Not found'),
          '409': err('Slug already used'),
          ...adminErrors,
        },
      },
      delete: {
        summary: `Delete (refused while still referenced)`,
        tags,
        security: admin,
        parameters: [idPath],
        responses: { '204': { description: 'Deleted' }, '404': err('Not found'), '409': err('Still referenced'), ...adminErrors },
      },
    },
  };
}

const localized = {
  type: 'object',
  required: ['ky', 'ru', 'en'],
  properties: { ky: { type: 'string' }, ru: { type: 'string' }, en: { type: 'string' } },
};

export function openApiDocument(version: string) {
  const tags = { public: ['Public'], system: ['System'] };
  return {
    openapi: '3.1.0',
    info: {
      title: 'NOIR — Premium Barber Club API',
      version,
      description:
        'Public catalogue and admin API. Lists return { data, meta }; errors return { error: { code, message, details? } }.',
    },
    servers: [{ url: '/' }],
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'Firebase ID token' } },
      schemas: {
        Error: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: { code: { type: 'string' }, message: { type: 'string' }, details: {} },
            },
          },
        },
        PageMeta: {
          type: 'object',
          required: ['page', 'limit', 'total', 'pages'],
          properties: {
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            pages: { type: 'integer' },
          },
        },
        LocalizedText: localized,
        Category: {
          type: 'object',
          required: ['id', 'slug', 'name', 'order'],
          properties: { id: { type: 'string' }, slug: { type: 'string' }, name: localized, order: { type: 'integer' } },
        },
        Service: { type: 'object', description: 'ServiceDTO (shared/src/contracts.ts)' },
        Barber: { type: 'object', description: 'BarberDTO (shared/src/contracts.ts)' },
        GalleryItem: { type: 'object', description: 'GalleryItemDTO (shared/src/contracts.ts)' },
        Review: { type: 'object', description: 'ReviewDTO (shared/src/contracts.ts)' },
        ReviewSummary: { type: 'object', description: 'ReviewSummaryDTO (shared/src/contracts.ts)' },
        PublicSettings: { type: 'object', description: 'PublicSettingsDTO (shared/src/contracts.ts)' },
        AvailableSlots: { type: 'object', description: 'AvailableSlotsDTO (shared/src/contracts.ts)' },
        CategoryInput: z.toJSONSchema(categoryInputSchema, { io: 'input' }),
        ServiceInput: z.toJSONSchema(serviceInputSchema, { io: 'input' }),
        BarberInput: z.toJSONSchema(barberInputSchema, { io: 'input' }),
        GalleryInput: z.toJSONSchema(galleryInputSchema, { io: 'input' }),
        SettingsInput: z.toJSONSchema(settingsInputSchema, { io: 'input', unrepresentable: 'any' }),
        CreateAppointment: z.toJSONSchema(createAppointmentSchema, { io: 'input', unrepresentable: 'any' }),
        StatusChange: z.toJSONSchema(statusChangeSchema, { io: 'input' }),
        ReviewInput: z.toJSONSchema(reviewInputSchema, { io: 'input' }),
        ReviewModeration: z.toJSONSchema(reviewModerationSchema, { io: 'input' }),
        WorkingHoursInput: z.toJSONSchema(workingHoursInputSchema, { io: 'input', unrepresentable: 'any' }),
        BlockedTimeInput: z.toJSONSchema(blockedTimeInputSchema, { io: 'input', unrepresentable: 'any' }),
        StaffAccountInput: z.toJSONSchema(staffAccountSchema, { io: 'input' }),
        Appointment: { type: 'object', description: 'AppointmentDTO (shared/src/contracts.ts)' },
        RegisterInput: z.toJSONSchema(registerRequestSchema, { io: 'input', unrepresentable: 'any' }),
        ProfileUpdate: z.toJSONSchema(profileUpdateSchema, { io: 'input', unrepresentable: 'any' }),
        AuthUser: {
          type: 'object',
          required: ['id', 'name', 'email', 'phone', 'role', 'barberId'],
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: ['string', 'null'] },
            role: { enum: ['customer', 'barber', 'admin'] },
            barberId: { type: ['string', 'null'] },
          },
        },
      },
    },
    paths: {
      '/api/health': {
        get: {
          summary: 'Liveness and Firestore connectivity',
          tags: tags.system,
          responses: { '200': ok({ type: 'object' }), '503': ok({ type: 'object' }, 'Firestore unreachable') },
        },
      },
      '/api/categories': {
        get: {
          summary: 'Active categories, ordered',
          tags: tags.public,
          responses: { '200': ok({ type: 'array', items: ref('Category') }) },
        },
      },
      '/api/services': {
        get: {
          summary: 'Active services',
          tags: tags.public,
          parameters: [...pageParams, q('category', 'Category slug'), q('featured', 'Only featured', { type: 'boolean' })],
          responses: { '200': ok(paged('Service')), '400': err('Invalid query') },
        },
      },
      '/api/barbers': {
        get: { summary: 'Active barbers', tags: tags.public, parameters: pageParams, responses: { '200': ok(paged('Barber')) } },
      },
      '/api/barbers/{slug}': {
        get: {
          summary: 'One active barber',
          tags: tags.public,
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { '200': ok(ref('Barber')), '404': err('Not found') },
        },
      },
      '/api/gallery': {
        get: {
          summary: 'Published gallery items',
          tags: tags.public,
          parameters: [...pageParams, q('barber', 'Barber slug')],
          responses: { '200': ok(paged('GalleryItem')) },
        },
      },
      '/api/reviews': {
        get: {
          summary: 'Approved reviews, newest first',
          tags: tags.public,
          parameters: [...pageParams, q('barber', 'Barber slug')],
          responses: { '200': ok(paged('Review')) },
        },
      },
      '/api/reviews/summary': {
        get: {
          summary: 'Average and distribution of approved reviews',
          tags: tags.public,
          parameters: [q('barber', 'Barber slug')],
          responses: { '200': ok(ref('ReviewSummary')) },
        },
      },
      '/api/settings/public': {
        get: {
          summary: 'Public business settings',
          tags: tags.public,
          responses: { '200': ok(ref('PublicSettings')), '404': err('Not configured yet') },
        },
      },
      '/api/appointments/available-slots': {
        get: {
          summary: 'Time slots for a service, barber (or "any") and day',
          tags: tags.public,
          parameters: [
            q('barberId', 'Barber id, or "any"', { type: 'string' }, true),
            q('serviceId', 'Service id', { type: 'string' }, true),
            q('date', 'Business day YYYY-MM-DD', { type: 'string', format: 'date' }, true),
          ],
          responses: {
            '200': ok(ref('AvailableSlots')),
            '400': err('Invalid query or barber/service mismatch'),
            '404': err('Unknown service, barber or settings'),
          },
        },
      },
      '/api/auth/register': {
        post: {
          summary: 'Create a customer account (then sign in with the Firebase Auth SDK)',
          tags: ['Account'],
          requestBody: { required: true, ...json(ref('RegisterInput')) },
          responses: {
            '201': ok({ type: 'object', properties: { user: ref('AuthUser') } }, 'Created'),
            '400': err('Validation error'),
            '409': err('Email already registered'),
            '429': err('Too many attempts'),
          },
        },
      },
      '/api/me': {
        get: {
          summary: 'The signed-in user',
          tags: ['Account'],
          security: signedIn,
          responses: { '200': ok(ref('AuthUser')), '401': err('Not signed in') },
        },
        patch: {
          summary: 'Update own name and phone',
          tags: ['Account'],
          security: signedIn,
          requestBody: { required: true, ...json(ref('ProfileUpdate')) },
          responses: { '200': ok(ref('AuthUser')), '400': err('Validation error'), '401': err('Not signed in') },
        },
      },
      ...extraPaths(),
      ...crud('categories', 'categories', 'CategoryInput'),
      ...crud('services', 'services', 'ServiceInput'),
      ...crud('barbers', 'barbers', 'BarberInput'),
      ...crud('gallery', 'gallery items', 'GalleryInput'),
      '/api/admin/settings': {
        get: {
          summary: 'Business settings',
          tags: ['Admin'],
          security: admin,
          responses: { '200': ok(ref('PublicSettings')), '404': err('Not configured yet'), ...adminErrors },
        },
        put: {
          summary: 'Replace business settings',
          tags: ['Admin'],
          security: admin,
          requestBody: { required: true, ...json(ref('SettingsInput')) },
          responses: { '200': ok(ref('PublicSettings')), '400': err('Validation error'), ...adminErrors },
        },
      },
    },
  };
}

/** Booking, account, barber and admin-operation endpoints (Phases 6–10). */
function extraPaths(): Record<string, Record<string, Op>> {
  const P = (name: string, d = 'Path parameter') => ({
    name,
    in: 'path',
    required: true,
    description: d,
    schema: { type: 'string' },
  });
  const body = (schema: string) => ({ required: true, ...json(ref(schema)) });
  const range = [
    q('from', 'First business day', { type: 'string', format: 'date' }, true),
    q('to', 'Last business day', { type: 'string', format: 'date' }, true),
  ];
  const auth401 = { '401': err('Not signed in') };
  const staff = { ...auth401, '403': err('Wrong role') };
  const o = (
    tag: string,
    summary: string,
    extra: Partial<Op> = {},
    responses: Record<string, unknown> = { '200': ok({ type: 'object' }) },
  ): Op => ({
    summary,
    tags: [tag],
    security: signedIn,
    ...extra,
    responses: { ...responses, ...(tag === 'Account' || tag === 'Booking' ? auth401 : staff) },
  });
  return {
    '/api/appointments': {
      post: o(
        'Booking',
        'Book an appointment (slot locks in a transaction; 409 SLOT_TAKEN on a race)',
        { requestBody: body('CreateAppointment') },
        {
          '201': ok({ type: 'object', properties: { appointment: ref('Appointment') } }, 'Created'),
          '400': err('Invalid slot or input'),
          '409': err('SLOT_TAKEN or TOO_MANY_BOOKINGS'),
        },
      ),
    },
    '/api/me/appointments': {
      get: o('Account', 'Own appointments', { parameters: [...pageParams, q('scope', 'upcoming | history')] }),
    },
    '/api/me/appointments/{id}': {
      get: o(
        'Account',
        'One own appointment',
        { parameters: [P('id')] },
        { '200': ok(ref('Appointment')), '404': err('Not found') },
      ),
    },
    '/api/me/appointments/{id}/cancel': {
      post: o(
        'Account',
        'Cancel own booking (outside the cancellation window)',
        { parameters: [P('id')] },
        { '200': ok(ref('Appointment')), '409': err('CANCELLATION_WINDOW or INVALID_TRANSITION') },
      ),
    },
    '/api/me/appointments/{id}/review': {
      post: o(
        'Account',
        'Review a completed visit (moderated)',
        { parameters: [P('id')], requestBody: body('ReviewInput') },
        { '201': ok({ type: 'object' }, 'Created'), '409': err('Not completed or already reviewed') },
      ),
    },
    '/api/me/reviews': { get: o('Account', 'Own reviews and their moderation status') },
    '/api/me/favorites': { get: o('Account', 'Favourite barbers') },
    '/api/me/favorites/{barberId}': {
      put: o('Account', 'Add a favourite barber', { parameters: [P('barberId')] }, { '204': { description: 'Added' } }),
      delete: o('Account', 'Remove a favourite barber', { parameters: [P('barberId')] }, { '204': { description: 'Removed' } }),
    },
    '/api/me/notifications': { get: o('Account', 'Latest in-app notifications') },
    '/api/me/notifications/read': { post: o('Account', 'Mark all notifications read', {}, { '204': { description: 'Done' } }) },

    '/api/barber/profile': { get: o('Barber', 'Own barber profile') },
    '/api/barber/appointments': {
      get: o('Barber', 'Own appointments in a date range (with customer contact)', { parameters: range }),
    },
    '/api/barber/appointments/{id}/status': {
      post: o(
        'Barber',
        'Confirm, complete, mark no-show or cancel an own appointment',
        { parameters: [P('id')], requestBody: body('StatusChange') },
        { '200': ok(ref('Appointment')), '409': err('Invalid transition') },
      ),
    },
    '/api/barber/working-hours': {
      get: o('Barber', 'Own weekly working hours'),
      put: o('Barber', 'Replace own weekly working hours', { requestBody: body('WorkingHoursInput') }),
    },
    '/api/barber/blocked-times': {
      get: o('Barber', 'Own blocked time'),
      post: o(
        'Barber',
        'Block time (refused if it overlaps bookings)',
        { requestBody: body('BlockedTimeInput') },
        { '201': ok({ type: 'object' }, 'Created'), '409': err('BOOKING_CONFLICT') },
      ),
    },
    '/api/barber/blocked-times/{id}': {
      delete: o('Barber', 'Remove own blocked time', { parameters: [P('id')] }, { '204': { description: 'Deleted' } }),
    },
    '/api/barber/stats': { get: o('Barber', 'Own statistics for a date range', { parameters: range }) },
    '/api/barber/customers': { get: o('Barber', 'Customers of this chair (name and phone only)') },

    '/api/admin/appointments': {
      get: o('Admin', 'All appointments in a date range', {
        parameters: [...range, q('barberId', 'Filter by barber'), q('status', 'Filter by status')],
      }),
    },
    '/api/admin/appointments/{id}': { get: o('Admin', 'One appointment', { parameters: [P('id')] }) },
    '/api/admin/appointments/{id}/status': {
      post: o('Admin', 'Change status (any valid transition)', { parameters: [P('id')], requestBody: body('StatusChange') }),
    },
    '/api/admin/customers': {
      get: o('Admin', 'Customers with visit counts', { parameters: [...pageParams, q('search', 'Name, email or phone')] }),
    },
    '/api/admin/customers/{id}/disabled': {
      post: o('Admin', 'Disable or enable a customer account', { parameters: [P('id')] }, { '204': { description: 'Done' } }),
    },
    '/api/admin/barbers/{id}/account': {
      post: o(
        'Admin',
        'Create the staff account of a barber (returns a one-time setup link)',
        { parameters: [P('id')], requestBody: body('StaffAccountInput') },
        { '201': ok({ type: 'object' }, 'Created'), '409': err('Account exists or email taken') },
      ),
    },
    '/api/admin/barbers/{id}/working-hours': {
      get: o('Admin', 'Working hours of a barber', { parameters: [P('id')] }),
      put: o('Admin', 'Replace working hours of a barber', { parameters: [P('id')], requestBody: body('WorkingHoursInput') }),
    },
    '/api/admin/barbers/{id}/blocked-times': {
      get: o('Admin', 'Blocked time of a barber', { parameters: [P('id')] }),
      post: o(
        'Admin',
        'Block time for a barber',
        { parameters: [P('id')], requestBody: body('BlockedTimeInput') },
        { '201': ok({ type: 'object' }, 'Created'), '409': err('BOOKING_CONFLICT') },
      ),
    },
    '/api/admin/barbers/{id}/blocked-times/{blockedId}': {
      delete: o('Admin', 'Remove blocked time', { parameters: [P('id'), P('blockedId')] }, { '204': { description: 'Deleted' } }),
    },
    '/api/admin/barbers/{id}/stats': { get: o('Admin', 'Statistics of a barber', { parameters: [P('id'), ...range] }) },
    '/api/admin/reviews': {
      get: o('Admin', 'Reviews by moderation status', {
        parameters: [...pageParams, q('status', 'pending | approved | rejected')],
      }),
    },
    '/api/admin/reviews/{id}': {
      patch: o('Admin', 'Approve or reject a review (recomputes the barber rating)', {
        parameters: [P('id')],
        requestBody: body('ReviewModeration'),
      }),
    },
    '/api/admin/notifications': {
      get: o('Admin', 'Notification delivery log and channel status', { parameters: [...pageParams, q('status', 'Job status')] }),
    },
    '/api/admin/notifications/{id}/retry': {
      post: o('Admin', 'Retry a failed or skipped delivery', { parameters: [P('id')] }, { '204': { description: 'Queued' } }),
    },
    '/api/admin/notifications/tick': { post: o('Admin', 'Run reminders and retries now') },
    '/api/admin/settings/private': {
      get: o('Admin', 'Private settings (Telegram chat ids)'),
      put: o('Admin', 'Replace private settings'),
    },
    '/api/admin/analytics': { get: o('Admin', 'Revenue and appointment analytics for a date range', { parameters: range }) },
  };
}
