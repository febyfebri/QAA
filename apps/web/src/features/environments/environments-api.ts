import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';

export const BROWSERS = ['Chromium', 'Firefox', 'WebKit'] as const;
export type Browser = (typeof BROWSERS)[number];

export const DEVICES = ['Desktop 1440', 'Tablet 768', 'Mobile 375'] as const;
export type Device = (typeof DEVICES)[number];

export type VariableType = 'plain' | 'secret';
export type ConnectionStatus = 'Online' | 'Degraded' | 'Offline';

export interface EnvironmentVariable {
  id: string;
  key: string;
  value: string;
  type: VariableType;
  scope: string;
}

export interface EnvironmentCredential {
  id: string;
  role: string;
  username: string;
  password: string;
  lastUsed: string | null;
}

export interface Environment {
  id: string;
  name: string;
  url: string;
  description: string;
  tag: string;
  stepTimeout: number;
  navTimeout: number;
  retries: number;
  browsers: Browser[];
  devices: Device[];
  headless: boolean;
  setupHook: string;
  teardownHook: string;
  lastStatus: ConnectionStatus | null;
  lastStatusText: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
  variables: EnvironmentVariable[];
  credentials: EnvironmentCredential[];
}

export interface EnvironmentVariableInput {
  key: string;
  value: string;
  type: VariableType;
  scope?: string;
}

export interface EnvironmentCredentialInput {
  id?: string;
  role: string;
  username: string;
  password: string;
}

export interface EnvironmentInput {
  name: string;
  url: string;
  description?: string;
  tag?: string;
  stepTimeout?: number;
  navTimeout?: number;
  retries?: number;
  browsers?: Browser[];
  devices?: Device[];
  headless?: boolean;
  setupHook?: string;
  teardownHook?: string;
  variables?: EnvironmentVariableInput[];
  credentials?: EnvironmentCredentialInput[];
}

export interface EnvironmentConnection {
  status: ConnectionStatus;
  statusText: string;
  latencyMs: number | null;
  checkedAt: string;
}

export interface RevealedVariable {
  id: string;
  key: string;
  value: string;
}

const environmentKeys = {
  all: ['environments'] as const,
};

export function useEnvironments() {
  return useQuery({
    queryKey: environmentKeys.all,
    queryFn: () => apiRequest<Environment[]>('/environments'),
  });
}

export function useCreateEnvironment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: EnvironmentInput) =>
      apiRequest<Environment>('/environments', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: environmentKeys.all });
    },
  });
}

export function useUpdateEnvironment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: EnvironmentInput }) =>
      apiRequest<Environment>(`/environments/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: environmentKeys.all });
    },
  });
}

export function useDeleteEnvironment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/environments/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: environmentKeys.all });
    },
  });
}

export function useTestConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<EnvironmentConnection>(`/environments/${id}/test-connection`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: environmentKeys.all });
    },
  });
}

export function useRevealVariable() {
  return useMutation({
    mutationFn: ({
      environmentId,
      variableId,
    }: {
      environmentId: string;
      variableId: string;
    }) =>
      apiRequest<RevealedVariable>(
        `/environments/${environmentId}/variables/${variableId}/reveal`,
      ),
  });
}
