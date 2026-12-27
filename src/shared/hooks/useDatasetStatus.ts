import { useEffect, useState } from 'react';
import { useAppState } from '@/app/store/appState';
import { getDatasetStatus, type DatasetStatus } from '@/services/calculation/examAnalysis';
import { listExams } from '@/services/db/repositories/exams';
import { listImportBatches } from '@/services/db/repositories/importBatches';
import { listQuestions } from '@/services/db/repositories/questions';

export function useDatasetStatus(): DatasetStatus | null {
  const version = useAppState((state) => state.datasetVersion);
  const [status, setStatus] = useState<DatasetStatus | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([listExams(), listQuestions(), listImportBatches()]).then(
      ([exams, questions, batches]) => {
        if (active) setStatus(getDatasetStatus(exams, questions, batches));
      },
    );
    return () => {
      active = false;
    };
  }, [version]);

  return status;
}
