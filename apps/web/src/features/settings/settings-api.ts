import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';

export interface AiSetting {
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  apiKeyHint: string | null;
  source: 'database' | 'environment';
  updatedAt: string | null;
}

export interface UpdateAiSettingInput {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
  clearApiKey?: boolean;
}

const settingsKeys = {
  ai: ['settings', 'ai'] as const,
};

export function useAiSetting() {
  return useQuery({
    queryKey: settingsKeys.ai,
    queryFn: () => apiRequest<AiSetting>('/settings/ai'),
  });
}

export function useUpdateAiSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateAiSettingInput) =>
      apiRequest<AiSetting>('/settings/ai', {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: settingsKeys.ai });
    },
  });
}
