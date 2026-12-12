import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTestCaseInput,
  TestCaseContract,
  TestCaseListQuery,
  UpdateTestCaseInput,
} from '@qa/shared';
import { apiRequest } from '@/lib/api';

export type TestCase = TestCaseContract;

const testCaseKeys = {
  all: ['test-cases'] as const,
};

function toSearchParams(query: TestCaseListQuery): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  });
  const search = params.toString();
  return search ? `?${search}` : '';
}

export function useTestCases(query: TestCaseListQuery = {}) {
  return useQuery({
    queryKey: [...testCaseKeys.all, query],
    queryFn: () => apiRequest<TestCase[]>(`/test-cases${toSearchParams(query)}`),
  });
}

export function useTestCase(id: string | undefined) {
  return useQuery({
    queryKey: [...testCaseKeys.all, 'detail', id],
    queryFn: () => apiRequest<TestCase>(`/test-cases/${id}`),
    enabled: Boolean(id),
  });
}

export function useCreateTestCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTestCaseInput) =>
      apiRequest<TestCase>('/test-cases', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testCaseKeys.all });
    },
  });
}

export function useUpdateTestCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTestCaseInput }) =>
      apiRequest<TestCase>(`/test-cases/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testCaseKeys.all });
    },
  });
}

export function useDeleteTestCase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/test-cases/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testCaseKeys.all });
    },
  });
}
