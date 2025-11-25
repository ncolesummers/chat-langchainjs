import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmptyState } from "../components/EmptyState";
import { ChakraProvider } from "@chakra-ui/react";

// Wrapper for Chakra UI
const ChakraWrapper = ({ children }: { children: React.ReactNode }) => (
  <ChakraProvider>{children}</ChakraProvider>
);

describe("EmptyState", () => {
  const mockOnChoice = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders all four question cards", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    expect(
      screen.getByText(
        "How do I use a RecursiveUrlLoader to load content from a page?"
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText("What does RunnablePassthrough.assign() do?")
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "What are some ways of doing retrieval augmented generation?"
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText("How do I run a model locally on my laptop with Ollama?")
    ).toBeInTheDocument();
  });

  it("calls onChoice when first card is clicked", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    const card = screen.getByText(
      "How do I use a RecursiveUrlLoader to load content from a page?"
    );
    fireEvent.mouseUp(card);

    expect(mockOnChoice).toHaveBeenCalledWith(
      "How do I use a RecursiveUrlLoader to load content from a page?"
    );
  });

  it("calls onChoice when second card is clicked", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    const card = screen.getByText(
      "What does RunnablePassthrough.assign() do?"
    );
    fireEvent.mouseUp(card);

    expect(mockOnChoice).toHaveBeenCalledWith(
      "What does RunnablePassthrough.assign() do?"
    );
  });

  it("calls onChoice when third card is clicked", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    const card = screen.getByText(
      "What are some ways of doing retrieval augmented generation?"
    );
    fireEvent.mouseUp(card);

    expect(mockOnChoice).toHaveBeenCalledWith(
      "What are some ways of doing retrieval augmented generation?"
    );
  });

  it("calls onChoice when fourth card is clicked", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    const card = screen.getByText(
      "How do I run a model locally on my laptop with Ollama?"
    );
    fireEvent.mouseUp(card);

    expect(mockOnChoice).toHaveBeenCalledWith(
      "How do I run a model locally on my laptop with Ollama?"
    );
  });

  it("passes the clicked text to onChoice callback", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    // Click each card and verify the text is passed
    const questions = [
      "How do I use a RecursiveUrlLoader to load content from a page?",
      "What does RunnablePassthrough.assign() do?",
      "What are some ways of doing retrieval augmented generation?",
      "How do I run a model locally on my laptop with Ollama?",
    ];

    questions.forEach((question) => {
      mockOnChoice.mockClear();
      const card = screen.getByText(question);
      fireEvent.mouseUp(card);
      expect(mockOnChoice).toHaveBeenCalledWith(question);
    });
  });

  it("only calls onChoice once per click", () => {
    render(<EmptyState onChoice={mockOnChoice} />, { wrapper: ChakraWrapper });

    const card = screen.getByText(
      "How do I use a RecursiveUrlLoader to load content from a page?"
    );
    fireEvent.mouseUp(card);

    expect(mockOnChoice).toHaveBeenCalledTimes(1);
  });
});
