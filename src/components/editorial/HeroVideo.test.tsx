import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HeroVideo as HeroVideoSources } from "@/lib/cms/modules";
import { HeroVideo } from "./HeroVideo";

const sources: HeroVideoSources = {
  desktop: { mp4: "/media/hero/walk.mp4" },
  mobile: { mp4: "/media/hero/walk-mobile.mp4" },
  poster: { webp: "/media/hero/p.webp", jpg: "/media/hero/p.jpg", width: 1280, height: 720 },
  backdrop: "#edeceb",
};

let reducedMotion = false;
let play: () => Promise<void> = () => Promise.resolve();

beforeEach(() => {
  reducedMotion = false;
  play = () => Promise.resolve();
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("reduce") ? reducedMotion : true,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
  // Run "when idle" work straight away.
  vi.stubGlobal("requestIdleCallback", (run: () => void) => {
    run();
    return 1;
  });
  vi.stubGlobal("cancelIdleCallback", () => {});
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe() {
        this.callback(
          [{ intersectionRatio: 1 } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      disconnect() {}
    },
  );
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => play());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const still = (container: HTMLElement) =>
  container.querySelector<HTMLImageElement>('img[src="/media/hero/texora-hero-endframe.jpg"]');

describe("HeroVideo", () => {
  it("plays the video when motion is welcome", async () => {
    const { container } = render(<HeroVideo sources={sources} />);
    await act(async () => {});
    expect(container.querySelector("video")).not.toBeNull();
    expect(still(container)).toBeNull();
  });

  it("shows the closing frame instead of the video for reduced motion", async () => {
    reducedMotion = true;
    const { container } = render(<HeroVideo sources={sources} />);
    await act(async () => {});
    const image = still(container);
    expect(image).not.toBeNull();
    expect(image).toHaveAttribute("alt", "");
    expect(
      container.querySelector('source[srcset="/media/hero/texora-hero-endframe.webp"]'),
    ).not.toBeNull();
    expect(container.querySelector("video")).toBeNull();
    // It fades in once the image has loaded.
    expect(image).toHaveClass("opacity-0");
    fireEvent.load(image as HTMLImageElement);
    expect(image).toHaveClass("opacity-100");
  });

  it("falls back to the closing frame when the video fails to load", async () => {
    const { container } = render(<HeroVideo sources={sources} />);
    await act(async () => {});
    const source = container.querySelector('source[type="video/mp4"]');
    expect(source).not.toBeNull();
    fireEvent.error(source as HTMLSourceElement);
    expect(still(container)).not.toBeNull();
    expect(container.querySelector("video")).toBeNull();
  });

  it("falls back to the closing frame when autoplay is blocked", async () => {
    play = () => Promise.reject(new DOMException("blocked", "NotAllowedError"));
    const { container } = render(<HeroVideo sources={sources} />);
    await act(async () => {});
    expect(still(container)).not.toBeNull();
  });

  it("keeps the video when a play attempt is merely interrupted", async () => {
    play = () => Promise.reject(new DOMException("interrupted", "AbortError"));
    const { container } = render(<HeroVideo sources={sources} />);
    await act(async () => {});
    expect(container.querySelector("video")).not.toBeNull();
  });

  it("uses a hero's own fallback still when it has one", async () => {
    reducedMotion = true;
    const { container } = render(
      <HeroVideo
        sources={{
          ...sources,
          fallback: { webp: "/media/hero/own.webp", jpg: "/media/hero/own.jpg" },
        }}
      />,
    );
    await act(async () => {});
    expect(container.querySelector('img[src="/media/hero/own.jpg"]')).not.toBeNull();
  });
});
