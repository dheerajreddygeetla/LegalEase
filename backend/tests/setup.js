// Global test setup for unit tests
import { beforeAll, afterAll, vi } from 'vitest';

// Mock environment variables for tests
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-testing-purposes-only-32chars';
process.env.MONGODB_URI = 'mongodb://localhost:27017/legalease_test';
process.env.GEMINI_API_KEY = '';
process.env.GOOGLE_CLIENT_ID = '';
process.env.CORS_ORIGINS = 'http://localhost:5173';
process.env.PORT = '5001';

// Mock console methods to reduce noise in tests
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;

beforeAll(() => {
  console.log = vi.fn();
  console.warn = vi.fn();
  console.error = vi.fn();
});

afterAll(() => {
  console.log = originalConsoleLog;
  console.warn = originalConsoleWarn;
  console.error = originalConsoleError;
});

// Mock Google Generative AI to avoid API calls in tests
vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: vi.fn().mockImplementation(() => ({
    getGenerativeModel: vi.fn().mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: { text: () => 'Mocked AI response for testing' },
      }),
    }),
  })),
}));

// Mock Hugging Face Transformers for RAG tests
vi.mock('@huggingface/transformers', () => ({
  pipeline: vi.fn().mockResolvedValue({
    __call__: vi.fn().mockResolvedValue({
      data: new Float32Array(384).fill(0.1),
    }),
  }),
  AutoTokenizer: {
    from_pretrained: vi.fn().mockResolvedValue({
      __call__: vi.fn().mockResolvedValue({
        input_ids: [[1, 2, 3, 4, 5]],
        attention_mask: [[1, 1, 1, 1, 1]],
      }),
    }),
  },
}));