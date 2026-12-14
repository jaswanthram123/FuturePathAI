// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { schema, sample, money } from "./data";
import { Field, Brand } from "./ui";
it("rejects an untitled decision", () =>
  expect(schema.safeParse(sample(-1)).success).toBe(false));
it("formats Indian amounts", () => expect(money(150000)).toBe("₹1,50,000"));
it("links home", () =>
  expect(
    render(<Brand />)
      .getByRole("link")
      .getAttribute("href"),
  ).toBe("/"));
it("changes weights", () => {
  const set = vi.fn();
  const { getByRole } = render(
    <Field obj={{ weight: 3 }} k="weight" type="range" set={set} />,
  );
  fireEvent.change(getByRole("slider"), { target: { value: 70 } });
  expect(set).toHaveBeenCalledWith({ weight: 70 });
});
