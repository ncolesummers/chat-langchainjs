import { describe, it, expect } from "@jest/globals";
import { WEAVIATE_DOCS_INDEX_NAME } from "../constants.js";

describe("constants", () => {
  describe("WEAVIATE_DOCS_INDEX_NAME", () => {
    it("should be defined", () => {
      expect(WEAVIATE_DOCS_INDEX_NAME).toBeDefined();
    });

    it("should be a non-empty string", () => {
      expect(typeof WEAVIATE_DOCS_INDEX_NAME).toBe("string");
      expect(WEAVIATE_DOCS_INDEX_NAME.length).toBeGreaterThan(0);
    });

    it("should have the expected value", () => {
      expect(WEAVIATE_DOCS_INDEX_NAME).toBe("LangChain_agent_docs");
    });
  });
});
