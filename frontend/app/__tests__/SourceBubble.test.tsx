import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SourceBubble, Source } from "../components/SourceBubble";
import { ChakraProvider } from "@chakra-ui/react";

// Mock sendFeedback
jest.mock("../utils/sendFeedback", () => ({
  sendFeedback: jest.fn().mockResolvedValue({ feedbackId: "test-id" }),
}));

// Mock window.open
const mockWindowOpen = jest.fn();
Object.defineProperty(window, "open", {
  value: mockWindowOpen,
  writable: true,
});

// Wrapper for Chakra UI
const ChakraWrapper = ({ children }: { children: React.ReactNode }) => (
  <ChakraProvider>{children}</ChakraProvider>
);

describe("SourceBubble", () => {
  const mockSource: Source = {
    url: "https://docs.langchain.com/introduction",
    title: "LangChain Introduction",
  };

  const defaultProps = {
    source: mockSource,
    highlighted: false,
    onMouseEnter: jest.fn(),
    onMouseLeave: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the source title", () => {
    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    expect(screen.getByText("LangChain Introduction")).toBeInTheDocument();
  });

  it("renders as a link with correct href", () => {
    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", mockSource.url);
  });

  it("opens link in new tab", () => {
    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("calls onMouseEnter when hovered", () => {
    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    const card = screen.getByText("LangChain Introduction").closest("div");
    if (card) {
      fireEvent.mouseEnter(card);
      expect(defaultProps.onMouseEnter).toHaveBeenCalled();
    }
  });

  it("calls onMouseLeave when mouse leaves", () => {
    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    const card = screen.getByText("LangChain Introduction").closest("div");
    if (card) {
      fireEvent.mouseLeave(card);
      expect(defaultProps.onMouseLeave).toHaveBeenCalled();
    }
  });

  it("opens URL in new window on click", async () => {
    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    const card = screen.getByText("LangChain Introduction").closest("div");

    if (card) {
      fireEvent.click(card);
      await waitFor(() => {
        expect(mockWindowOpen).toHaveBeenCalledWith(mockSource.url, "_blank");
      });
    }
  });

  it("sends feedback when clicked with runId", async () => {
    const { sendFeedback } = require("../utils/sendFeedback");

    render(<SourceBubble {...defaultProps} runId="run-123" />, {
      wrapper: ChakraWrapper,
    });
    const card = screen.getByText("LangChain Introduction").closest("div");

    if (card) {
      fireEvent.click(card);
      await waitFor(() => {
        expect(sendFeedback).toHaveBeenCalledWith({
          key: "user_click",
          runId: "run-123",
          value: mockSource.url,
          isExplicit: false,
        });
      });
    }
  });

  it("does not send feedback when clicked without runId", async () => {
    const { sendFeedback } = require("../utils/sendFeedback");

    render(<SourceBubble {...defaultProps} />, { wrapper: ChakraWrapper });
    const card = screen.getByText("LangChain Introduction").closest("div");

    if (card) {
      fireEvent.click(card);
      await waitFor(() => {
        expect(mockWindowOpen).toHaveBeenCalled();
      });
      expect(sendFeedback).not.toHaveBeenCalled();
    }
  });

  it("displays different source titles", () => {
    const newSource: Source = {
      url: "https://example.com/new",
      title: "New Document Title",
    };

    render(<SourceBubble {...defaultProps} source={newSource} />, {
      wrapper: ChakraWrapper,
    });
    expect(screen.getByText("New Document Title")).toBeInTheDocument();
  });
});
