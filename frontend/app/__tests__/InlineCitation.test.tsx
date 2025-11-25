import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { InlineCitation } from "../components/InlineCitation";

describe("InlineCitation", () => {
  const mockSource = {
    url: "https://example.com/doc",
    title: "Example Document",
  };

  const defaultProps = {
    source: mockSource,
    sourceNumber: 1,
    highlighted: false,
    onMouseEnter: jest.fn(),
    onMouseLeave: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the source number", () => {
    render(<InlineCitation {...defaultProps} />);
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("renders as a link to the source URL", () => {
    render(<InlineCitation {...defaultProps} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", mockSource.url);
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("calls onMouseEnter when hovered", () => {
    render(<InlineCitation {...defaultProps} />);
    const link = screen.getByRole("link");
    fireEvent.mouseEnter(link);
    expect(defaultProps.onMouseEnter).toHaveBeenCalledTimes(1);
  });

  it("calls onMouseLeave when mouse leaves", () => {
    render(<InlineCitation {...defaultProps} />);
    const link = screen.getByRole("link");
    fireEvent.mouseLeave(link);
    expect(defaultProps.onMouseLeave).toHaveBeenCalledTimes(1);
  });

  it("has default background when not highlighted", () => {
    render(<InlineCitation {...defaultProps} highlighted={false} />);
    const link = screen.getByRole("link");
    expect(link).toHaveClass("bg-[rgb(78,78,81)]");
  });

  it("has highlighted background when highlighted", () => {
    render(<InlineCitation {...defaultProps} highlighted={true} />);
    const link = screen.getByRole("link");
    expect(link).toHaveClass("bg-[rgb(58,58,61)]");
  });

  it("displays different source numbers correctly", () => {
    const { rerender } = render(
      <InlineCitation {...defaultProps} sourceNumber={5} />
    );
    expect(screen.getByText("5")).toBeInTheDocument();

    rerender(<InlineCitation {...defaultProps} sourceNumber={10} />);
    expect(screen.getByText("10")).toBeInTheDocument();
  });
});
