'use client';

import { UNASSIGNED_AGENT } from '@csl/contracts';
import { INCIDENT_STATUSES, INCIDENT_TYPES } from '@csl/shared-types';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { ASSIGNEE_ME, firstParam } from '../lib/inbox-query';

import styles from './InboxFilters.module.css';

import type { SearchParams } from '../lib/inbox-query';
import type { IncidentStatusCounts } from '@csl/contracts';
import type { IncidentStatus } from '@csl/shared-types';

export function InboxFilters({
  params,
  status,
  counts,
}: Readonly<{
  params: SearchParams;
  status: readonly IncidentStatus[];
  counts: IncidentStatusCounts;
}>) {
  const t = useTranslations('inbox');
  const tStatus = useTranslations('incident.status');
  const tType = useTranslations('incident.type');
  const sort = firstParam(params.sort);
  const dropdownRef = useRef<HTMLDetailsElement>(null);
  const triggerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleOutsidePointerDown(event: PointerEvent) {
      const dropdown = dropdownRef.current;

      if (dropdown?.open && event.target instanceof Node && !dropdown.contains(event.target)) {
        dropdown.open = false;
      }
    }

    function handleEscape(event: KeyboardEvent) {
      const dropdown = dropdownRef.current;

      if (event.key === 'Escape' && dropdown?.open) {
        dropdown.open = false;
        triggerRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <form method="get" action="/inbox" className={styles.form}>
      <input type="hidden" name="status" value="" />
      {sort !== undefined && <input type="hidden" name="sort" value={sort} />}

      <div className={styles.group}>
        <span>{t('filters.status')}</span>
        <details ref={dropdownRef} className={styles.dropdown}>
          <summary ref={triggerRef} className={styles.summary}>
            {status.length > 0
              ? status.map((value) => tStatus(value)).join(', ')
              : t('filters.any')}
          </summary>
          <div className={styles.panel}>
            {INCIDENT_STATUSES.map((value) => (
              <label key={value} className={styles.option}>
                <input
                  type="checkbox"
                  name="status"
                  value={value}
                  defaultChecked={status.includes(value)}
                />
                {t('filters.statusWithCount', { status: tStatus(value), count: counts[value] })}
              </label>
            ))}
          </div>
        </details>
      </div>

      <label className={styles.field}>
        {t('filters.type')}
        <select name="type" defaultValue={firstParam(params.type) ?? ''}>
          <option value="">{t('filters.any')}</option>
          {INCIDENT_TYPES.map((value) => (
            <option key={value} value={value}>
              {tType(value)}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.field}>
        {t('filters.assignee')}
        <select name="agentId" defaultValue={firstParam(params.agentId) ?? ''}>
          <option value="">{t('filters.any')}</option>
          <option value={ASSIGNEE_ME}>{t('filters.assigneeMe')}</option>
          <option value={UNASSIGNED_AGENT}>{t('unassigned')}</option>
        </select>
      </label>

      <label className={styles.field}>
        {t('filters.from')}
        <input type="date" name="createdFrom" defaultValue={firstParam(params.createdFrom)} />
      </label>

      <label className={styles.field}>
        {t('filters.to')}
        <input type="date" name="createdTo" defaultValue={firstParam(params.createdTo)} />
      </label>

      <label className={styles.field}>
        {t('filters.search')}
        <input
          type="search"
          name="q"
          placeholder={t('filters.searchHint')}
          defaultValue={firstParam(params.q)}
        />
      </label>

      <button type="submit" className={styles.button}>
        {t('filters.apply')}
      </button>
    </form>
  );
}
