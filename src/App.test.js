import { render, screen } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }));
});

test("shows the app title", () => {
  render(<App />);
  expect(screen.getByText(/Boiler Fantasy League/i)).toBeInTheDocument();
});
