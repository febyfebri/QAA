import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTestRunInput,
  TestRunContract,
  TestRunListQuery,
  UpdateTestRunInput,
} from '@qa/shared';
import { apiRequest } from '@/lib/api';

export type TestRun = TestRunContract;

const testRunKeys = {
  all: ['test-runs'] as const,
};

function toSearchParams(query: TestRunListQuery): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });
  const search = params.toString();
  return search ? `?${search}` : '';
}

export function useTestRuns(query: TestRunListQuery = {}) {
  return useQuery({
    queryKey: [...testRunKeys.all, query],
    queryFn: () => apiRequest<TestRun[]>(`/test-runs${toSearchParams(query)}`),
    refetchInterval: 10_000,
  });
}

export function useTestRun(id: string | undefined) {
  return useQuery({
    queryKey: [...testRunKeys.all, 'detail', id],
    queryFn: () => apiRequest<TestRun>(`/test-runs/${id}`),
    enabled: Boolean(id),
    refetchInterval: 10_000,
  });
}

export function useCreateTestRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTestRunInput) =>
      apiRequest<TestRun>('/test-runs', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testRunKeys.all });
    },
  });
}

export function useUpdateTestRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTestRunInput }) =>
      apiRequest<TestRun>(`/test-runs/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testRunKeys.all });
    },
  });
}

export function useCancelTestRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<TestRun>(`/test-runs/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testRunKeys.all });
    },
  });
}

export function useDeleteTestRun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/test-runs/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testRunKeys.all });
    },
  });
}
