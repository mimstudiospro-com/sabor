import { Component, type ReactNode } from "react";

/** Last-resort boundary: a render throw (e.g. a null field from the
 * database) shows a reload prompt instead of a blank white page. */
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.error(error);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ padding: "4rem 1rem", textAlign: "center", fontFamily: "system-ui" }}>
        <p>Something went wrong loading this page.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{ marginTop: "1rem", padding: "0.5rem 1.25rem", cursor: "pointer" }}
        >
          Reload
        </button>
      </div>
    );
  }
}
