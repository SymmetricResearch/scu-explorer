import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock the global fetch if not available in test environment
if (!global.fetch) {
  global.fetch = vi.fn();
}