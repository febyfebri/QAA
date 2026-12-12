import type {
  ApiTestCaseStep,
  TestCasePriority,
  TestCaseType,
  UiTestCaseStep,
} from '../test-cases/test-case';

export interface TestCaseCodeDraft {
  entry: string;
  files: { path: string; content: string }[];
}

export interface TestCaseDraft {
  name: string;
  description: string;
  type: TestCaseType;
  priority: TestCasePriority;
  steps: UiTestCaseStep[];
  apiSteps: ApiTestCaseStep[];
  code: TestCaseCodeDraft | null;
  notes: string;
}

export interface CreateTestCaseDraftInput {
  prompt: string;
  type?: TestCaseType;
  context?: string;
}
