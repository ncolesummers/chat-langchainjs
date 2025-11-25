// Jest setup file that runs after the test framework is installed
// This file is used for any global test setup/teardown and custom matchers

// Increase timeout for async operations involving external services
jest.setTimeout(30000);

// Global mock for console.error to suppress expected errors during testing
const originalConsoleError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    // Suppress known expected errors during tests
    const message = args.join(' ');
    if (
      message.includes('Warning:') ||
      message.includes('Expected error')
    ) {
      return;
    }
    originalConsoleError.apply(console, args);
  };
});

afterAll(() => {
  console.error = originalConsoleError;
});

// Clean up any pending timers or handles after each test
afterEach(() => {
  jest.clearAllMocks();
});
