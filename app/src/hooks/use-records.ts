import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { subscribeToRecordChanges } from '@/database/events';
import { queryRecords } from '@/database/repository';
import type { HealthRecord, RecordQuery } from '@/domain/models';

export function useRecords(query: RecordQuery = {}) {
  const db = useSQLiteContext();
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [refreshedAt, setRefreshedAt] = useState(0);
  const queryKey = JSON.stringify(query);
  const stableQuery = useMemo<RecordQuery>(() => JSON.parse(queryKey), [queryKey]);

  const refresh = useCallback(async () => {
    try {
      setError(undefined);
      setRecords(await queryRecords(db, stableQuery));
      setRefreshedAt(Date.now());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Records could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [db, stableQuery]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => subscribeToRecordChanges(() => void refresh()), [refresh]);
  return { records, loading, error, refreshedAt, refresh };
}
