import { ORDER_STATUSES } from '@csl/shared-types';
import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './common.js';

import type { Order } from '@csl/shared-types';

export const orderStatusSchema = z.enum(ORDER_STATUSES).meta({ id: 'OrderStatus' });

export const orderSchema = z
  .object({
    id: uuidSchema,
    customerId: uuidSchema,
    routeId: uuidSchema.nullable(),
    address: z.string(),
    status: orderStatusSchema,
    createdAt: isoDateTimeSchema,
  })
  .meta({ id: 'Order' }) satisfies z.ZodType<Order>;

export const orderListItemSchema = orderSchema
  .extend({
    incidentId: uuidSchema.nullable(),
  })
  .meta({ id: 'OrderListItem' });

export const listOrdersResponseSchema = z
  .object({ items: z.array(orderListItemSchema) })
  .meta({ id: 'ListOrdersResponse' });

export type ListOrdersResponse = z.infer<typeof listOrdersResponseSchema>;
