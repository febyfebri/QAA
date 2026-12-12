import { useMutation } from '@tanstack/react-query';
import type { CreateTestCaseDraftInput, TestCaseDraft } from '@qa/shared';
import { apiRequest } from '@/lib/api';

export function useCreateTestCaseDraft() {
  return useMutation({
    mutationFn: (input: CreateTestCaseDraftInput) =>
      apiRequest<TestCaseDraft>('/ai/test-case-drafts', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  });
}
