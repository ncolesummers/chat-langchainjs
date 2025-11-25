import { jest, describe, it, expect, beforeEach } from "@jest/globals";
import { index } from "../_index.js";
import type { RecordManagerInterface } from "@langchain/community/indexes/base";
import type { DocumentInterface } from "@langchain/core/documents";
import type { VectorStore } from "@langchain/core/vectorstores";
import type { BaseDocumentLoader } from "langchain/document_loaders/base";

// Mock the langchain/indexes module
jest.mock("langchain/indexes", () => ({
  _HashedDocument: {
    fromDocument: jest.fn((doc: DocumentInterface) => ({
      pageContent: doc.pageContent,
      metadata: doc.metadata,
      uid: `uid-${doc.pageContent.substring(0, 10)}`,
      toDocument: () => doc,
    })),
  },
  _batch: jest.fn(function* <T>(batchSize: number, items: T[]) {
    for (let i = 0; i < items.length; i += batchSize) {
      yield items.slice(i, i + batchSize);
    }
  }),
  _deduplicateInOrder: jest.fn((docs: unknown[]) => docs),
  _getSourceIdAssigner: jest.fn((sourceIdKey: string | ((doc: DocumentInterface) => string)) => {
    return (doc: { metadata: Record<string, unknown> }) => {
      if (typeof sourceIdKey === "function") {
        return sourceIdKey(doc as DocumentInterface);
      }
      return doc.metadata[sourceIdKey] as string | null;
    };
  }),
}));

// Helper to create mock documents
const createMockDocument = (
  content: string,
  source: string
): DocumentInterface => ({
  pageContent: content,
  metadata: { source },
});

// Helper to create mock record manager
const createMockRecordManager = (
  overrides: Partial<RecordManagerInterface> = {}
): RecordManagerInterface =>
  ({
    getTime: jest.fn<() => Promise<number>>().mockResolvedValue(Date.now()),
    exists: jest.fn<(keys: string[]) => Promise<boolean[]>>().mockResolvedValue([]),
    update: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    listKeys: jest.fn<() => Promise<string[]>>().mockResolvedValue([]),
    deleteKeys: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    ...overrides,
  }) as unknown as RecordManagerInterface;

// Helper to create mock vector store
const createMockVectorStore = (
  overrides: Partial<VectorStore> = {}
): VectorStore =>
  ({
    addDocuments: jest.fn<() => Promise<string[]>>().mockResolvedValue([]),
    delete: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    ...overrides,
  }) as unknown as VectorStore;

// Helper to create mock document loader
const createMockDocLoader = (docs: DocumentInterface[]): BaseDocumentLoader =>
  ({
    load: jest.fn<() => Promise<DocumentInterface[]>>().mockResolvedValue(docs),
  }) as unknown as BaseDocumentLoader;

describe("index function", () => {
  let mockRecordManager: RecordManagerInterface;
  let mockVectorStore: VectorStore;
  let mockDocs: DocumentInterface[];

  beforeEach(() => {
    jest.clearAllMocks();
    mockDocs = [
      createMockDocument("Document 1 content", "source1"),
      createMockDocument("Document 2 content", "source2"),
    ];
    mockRecordManager = createMockRecordManager();
    mockVectorStore = createMockVectorStore();
  });

  describe("basic indexing", () => {
    it("should index documents from an array", async () => {
      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
      });

      expect(result.numAdded).toBe(2);
      expect(result.numSkipped).toBe(0);
      expect(result.numDeleted).toBe(0);
      expect(mockVectorStore.addDocuments).toHaveBeenCalled();
      expect(mockRecordManager.update).toHaveBeenCalled();
    });

    it("should index documents from a loader", async () => {
      const mockLoader = createMockDocLoader(mockDocs);

      const result = await index({
        docsSource: mockLoader,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
      });

      expect(mockLoader.load).toHaveBeenCalled();
      expect(result.numAdded).toBe(2);
    });

    it("should skip documents that already exist", async () => {
      mockRecordManager = createMockRecordManager({
        exists: jest
          .fn<(keys: string[]) => Promise<boolean[]>>()
          .mockResolvedValue([true, true]),
      });

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
      });

      expect(result.numAdded).toBe(0);
      expect(result.numSkipped).toBe(2);
    });

    it("should handle mixed existing and new documents", async () => {
      mockRecordManager = createMockRecordManager({
        exists: jest
          .fn<(keys: string[]) => Promise<boolean[]>>()
          .mockResolvedValue([true, false]),
      });

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
      });

      expect(result.numAdded).toBe(1);
      expect(result.numSkipped).toBe(1);
    });
  });

  describe("forceUpdate option", () => {
    it("should re-index existing documents when forceUpdate is true", async () => {
      mockRecordManager = createMockRecordManager({
        exists: jest
          .fn<(keys: string[]) => Promise<boolean[]>>()
          .mockResolvedValue([true, true]),
      });

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
        forceUpdate: true,
      });

      expect(result.numAdded).toBe(2);
      expect(result.numSkipped).toBe(0);
    });
  });

  describe("incremental cleanup mode", () => {
    it("should throw error if sourceIdKey is not provided", async () => {
      await expect(
        index({
          docsSource: mockDocs,
          recordManager: mockRecordManager,
          vectorStore: mockVectorStore,
          cleanup: "incremental",
          sourceIdKey: "",
        })
      ).rejects.toThrow(
        "Source id key is required when cleanup mode is incremental."
      );
    });

    it("should delete outdated documents in incremental mode", async () => {
      mockRecordManager = createMockRecordManager({
        listKeys: jest
          .fn<() => Promise<string[]>>()
          .mockResolvedValue(["old-uid-1", "old-uid-2"]),
      });

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
        cleanup: "incremental",
      });

      expect(result.numDeleted).toBe(2);
      expect(mockVectorStore.delete).toHaveBeenCalledWith({
        ids: ["old-uid-1", "old-uid-2"],
      });
      expect(mockRecordManager.deleteKeys).toHaveBeenCalledWith([
        "old-uid-1",
        "old-uid-2",
      ]);
    });

    it("should throw error if document has no source id in incremental mode", async () => {
      const docsWithoutSource = [
        { pageContent: "content", metadata: {} },
      ] as DocumentInterface[];

      await expect(
        index({
          docsSource: docsWithoutSource,
          recordManager: mockRecordManager,
          vectorStore: mockVectorStore,
          sourceIdKey: "source",
          cleanup: "incremental",
        })
      ).rejects.toThrow("Source ids are required when cleanup mode is incremental");
    });
  });

  describe("full cleanup mode", () => {
    it("should delete all outdated documents in full mode", async () => {
      let callCount = 0;
      mockRecordManager = createMockRecordManager({
        listKeys: jest.fn<() => Promise<string[]>>().mockImplementation(async () => {
          callCount += 1;
          if (callCount === 1) {
            return ["old-uid-1", "old-uid-2"];
          }
          return [];
        }),
      });

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
        cleanup: "full",
      });

      expect(result.numDeleted).toBe(2);
      expect(mockVectorStore.delete).toHaveBeenCalledWith({
        ids: ["old-uid-1", "old-uid-2"],
      });
    });

    it("should handle multiple batches in full cleanup mode", async () => {
      let callCount = 0;
      mockRecordManager = createMockRecordManager({
        listKeys: jest.fn<() => Promise<string[]>>().mockImplementation(async () => {
          callCount += 1;
          if (callCount === 1) return ["uid-1", "uid-2"];
          if (callCount === 2) return ["uid-3"];
          return [];
        }),
      });

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
        cleanup: "full",
        cleanupBatchSize: 2,
      });

      expect(result.numDeleted).toBe(3);
    });
  });

  describe("batch processing", () => {
    it("should respect batchSize option", async () => {
      const manyDocs = Array.from({ length: 250 }, (_, i) =>
        createMockDocument(`Document ${i}`, `source${i}`)
      );

      await index({
        docsSource: manyDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
        batchSize: 50,
      });

      // With 250 docs and batch size of 50, we expect 5 batches
      expect(mockVectorStore.addDocuments).toHaveBeenCalledTimes(5);
    });
  });

  describe("error handling", () => {
    it("should throw error when document loader fails", async () => {
      const failingLoader = {
        load: jest.fn().mockRejectedValue(new Error("Load failed")),
      } as unknown as BaseDocumentLoader;

      await expect(
        index({
          docsSource: failingLoader,
          recordManager: mockRecordManager,
          vectorStore: mockVectorStore,
          sourceIdKey: "source",
        })
      ).rejects.toThrow("Error loading documents from source");
    });

    it("should handle empty document array", async () => {
      const result = await index({
        docsSource: [],
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: "source",
      });

      expect(result.numAdded).toBe(0);
      expect(result.numSkipped).toBe(0);
      expect(result.numDeleted).toBe(0);
    });
  });

  describe("sourceIdKey function", () => {
    it("should support function as sourceIdKey", async () => {
      const sourceIdFn = (doc: DocumentInterface) =>
        `custom-${doc.metadata.source}`;

      const result = await index({
        docsSource: mockDocs,
        recordManager: mockRecordManager,
        vectorStore: mockVectorStore,
        sourceIdKey: sourceIdFn,
      });

      expect(result.numAdded).toBe(2);
    });
  });
});
