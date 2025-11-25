import { sendFeedback } from "../utils/sendFeedback";

// Mock uuid
jest.mock("uuid", () => ({
  v4: jest.fn(() => "mock-uuid-1234"),
}));

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe("sendFeedback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockResolvedValue({
      json: jest.fn().mockResolvedValue({ code: 200, result: "success" }),
    });
  });

  it("sends POST request when no feedbackId provided", async () => {
    await sendFeedback({
      key: "user_score",
      runId: "run-123",
      score: 1,
      isExplicit: true,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/feedback"),
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
    );
  });

  it("sends PATCH request when feedbackId provided", async () => {
    await sendFeedback({
      key: "user_score",
      runId: "run-123",
      score: 1,
      feedbackId: "existing-feedback-id",
      isExplicit: true,
    });

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/feedback"),
      expect.objectContaining({
        method: "PATCH",
      })
    );
  });

  it("includes all provided parameters in request body", async () => {
    await sendFeedback({
      key: "user_score",
      runId: "run-123",
      score: 1,
      value: "test-value",
      comment: "test-comment",
      isExplicit: true,
    });

    const callArgs = mockFetch.mock.calls[0];
    const body = JSON.parse(callArgs[1].body);

    expect(body).toEqual({
      key: "user_score",
      run_id: "run-123",
      score: 1,
      value: "test-value",
      comment: "test-comment",
      feedback_id: "mock-uuid-1234",
      source_info: {
        is_explicit: true,
      },
    });
  });

  it("uses generated uuid when feedbackId not provided", async () => {
    const result = await sendFeedback({
      key: "user_score",
      runId: "run-123",
      isExplicit: true,
    });

    expect(result.feedbackId).toBe("mock-uuid-1234");
  });

  it("uses provided feedbackId when given", async () => {
    const result = await sendFeedback({
      key: "user_score",
      runId: "run-123",
      feedbackId: "custom-feedback-id",
      isExplicit: true,
    });

    expect(result.feedbackId).toBe("custom-feedback-id");
  });

  it("returns response with feedbackId", async () => {
    mockFetch.mockResolvedValue({
      json: jest.fn().mockResolvedValue({ code: 200, result: "success" }),
    });

    const result = await sendFeedback({
      key: "user_click",
      runId: "run-456",
      value: "clicked-url",
      isExplicit: false,
    });

    expect(result).toEqual({
      code: 200,
      result: "success",
      feedbackId: "mock-uuid-1234",
    });
  });

  it("sets is_explicit to false for implicit feedback", async () => {
    await sendFeedback({
      key: "user_click",
      runId: "run-123",
      isExplicit: false,
    });

    const callArgs = mockFetch.mock.calls[0];
    const body = JSON.parse(callArgs[1].body);

    expect(body.source_info.is_explicit).toBe(false);
  });

  it("handles optional parameters correctly", async () => {
    await sendFeedback({
      key: "user_score",
      runId: "run-123",
      isExplicit: true,
    });

    const callArgs = mockFetch.mock.calls[0];
    const body = JSON.parse(callArgs[1].body);

    // Should include key, run_id, feedback_id, source_info
    // But score, value, comment should be undefined (not in body)
    expect(body.key).toBe("user_score");
    expect(body.run_id).toBe("run-123");
    expect(body.score).toBeUndefined();
    expect(body.value).toBeUndefined();
    expect(body.comment).toBeUndefined();
  });
});
