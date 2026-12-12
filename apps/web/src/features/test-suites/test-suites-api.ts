import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateTestSuiteInput,
  TestSuiteContract,
  UpdateTestSuiteInput,
} from '@qa/shared';
import { apiRequest } from '@/lib/api';

export type TestSuite = TestSuiteContract;

const testSuiteKeys = {
  all: ['test-suites'] as const,
};

export function useTestSuites() {
  return useQuery({
    queryKey: testSuiteKeys.all,
    queryFn: () => apiRequest<TestSuite[]>('/test-suites'),
  });
}

export function useCreateTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTestSuiteInput) =>
      apiRequest<TestSuite>('/test-suites', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testSuiteKeys.all });
    },
  });
}

export function useUpdateTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTestSuiteInput }) =>
      apiRequest<TestSuite>(`/test-suites/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testSuiteKeys.all });
    },
  });
}

export function useDeleteTestSuite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/test-suites/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: testSuiteKeys.all });
    },
  });
}
