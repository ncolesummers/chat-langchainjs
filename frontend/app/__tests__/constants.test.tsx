describe("constants", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("uses localhost when VERCEL_URL is not set", () => {
    delete process.env.VERCEL_URL;

    // Re-import to get fresh module
    jest.isolateModules(() => {
      const { apiBaseUrl } = require("../utils/constants");
      expect(apiBaseUrl).toBe("http://localhost:3000/api");
    });
  });

  it("uses VERCEL_URL when set", () => {
    process.env.VERCEL_URL = "my-app.vercel.app";

    jest.isolateModules(() => {
      const { apiBaseUrl } = require("../utils/constants");
      expect(apiBaseUrl).toBe("https://my-app.vercel.app/api");
    });
  });

  it("constructs proper API base URL format", () => {
    delete process.env.VERCEL_URL;

    jest.isolateModules(() => {
      const { apiBaseUrl } = require("../utils/constants");
      expect(apiBaseUrl).toMatch(/\/api$/);
    });
  });
});
