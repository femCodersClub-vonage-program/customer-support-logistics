import { Inject, Injectable } from '@nestjs/common';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';

import { DATABASE } from '../database/database.constants.js';
import { incidents, orders } from '../database/schema/index.js';

import { toOrder } from './orders.mapper.js';

import type { Database } from '../database/database.constants.js';
import type { ListOrdersResponse } from '@csl/contracts';

@Injectable()
export class OrdersService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async listForCustomer(customerId: string): Promise<ListOrdersResponse> {
    const openIncident = this.db
      .select({ id: incidents.id })
      .from(incidents)
      .where(and(eq(incidents.orderId, orders.id), isNull(incidents.closedAt)))
      .orderBy(desc(incidents.createdAt), desc(incidents.id))
      .limit(1);

    const rows = await this.db
      .select({
        order: orders,
        incidentId: sql<string | null>`(${openIncident})`,
      })
      .from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt), desc(orders.id));

    return {
      items: rows.map((row) => ({
        ...toOrder(row.order),
        incidentId: row.incidentId,
      })),
    };
  }
}
