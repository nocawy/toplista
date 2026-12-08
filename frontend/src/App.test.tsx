import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";
import apiClient from "./api/apiClient";
import { RankingProvider } from "./contexts/RankingContext";
import { setStorageItem } from "./utils/appStorage";

jest.mock("./api/apiClient", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    patch: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;
const mockedPatch = apiClient.patch as jest.MockedFunction<typeof apiClient.patch>;

const sampleRankings = [
  { id: 1, name: "Main", slug: "main", hide_video: false, created_on: "" },
  { id: 2, name: "Oli", slug: "oli", hide_video: true, created_on: "" },
];

const oliSongs = [
  {
    id: 101,
    s_yt_id: "abcdefghijk",
    s_artist: "Kids Band",
    s_title: "Happy Song",
    s_album: null,
    s_released: 2024,
    s_discovered: "2025",
    s_comment: null,
    s_last_updated: "",
    s_created_on: "",
    r_rank: 1,
  },
];

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  localStorage.clear();
  mockedGet.mockReset();
  mockedPatch.mockReset();
  mockedGet.mockResolvedValue({
    data: sampleRankings,
  } as never);
  fetchMock = jest.spyOn(global, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    if (url.includes("list=oli")) {
      return { ok: true, json: async () => oliSongs } as Response;
    }
    return { ok: true, json: async () => [] } as Response;
  });
});

afterEach(() => {
  fetchMock.mockRestore();
});

test("renders the application heading", async () => {
  render(
    <RankingProvider>
      <App />
    </RankingProvider>
  );

  expect(screen.getByRole("heading", { name: /osobisty top wszech czasów/i })).toBeInTheDocument();
  expect(await screen.findByRole("tab", { name: "Main" })).toBeInTheDocument();
  expect(apiClient.get).toHaveBeenCalledWith("rankings/");
});

test("hides video automatically for rankings with hide_video enabled and keeps it covered while browsing other rankings", async () => {
  const originalMediaSessionDescriptor = Object.getOwnPropertyDescriptor(
    navigator,
    "mediaSession"
  );
  const originalMediaMetadata = (global as unknown as { MediaMetadata?: unknown }).MediaMetadata;
  const fakeMediaSession = {
    metadata: null as { title: string; artist: string; artwork: unknown[] } | null,
    setActionHandler: jest.fn(),
  };
  class FakeMediaMetadata {
    title: string;
    artist: string;
    artwork: unknown[];
    constructor(init: { title?: string; artist?: string; artwork?: unknown[] }) {
      this.title = init.title ?? "";
      this.artist = init.artist ?? "";
      this.artwork = init.artwork ?? [];
    }
  }
  Object.defineProperty(navigator, "mediaSession", {
    configurable: true,
    value: fakeMediaSession,
  });
  (global as unknown as { MediaMetadata: unknown }).MediaMetadata = FakeMediaMetadata;

  const { unmount } = render(
    <RankingProvider>
      <App />
    </RankingProvider>
  );

  try {
    const oliTab = await screen.findByRole("tab", { name: "Oli" });
    expect(screen.queryByTestId("video-cover-overlay")).not.toBeInTheDocument();

    fireEvent.click(oliTab);
    expect(await screen.findByTestId("video-cover-overlay")).toBeInTheDocument();

    const playButton = await screen.findByRole("button", { name: "Play Happy Song" });
    fireEvent.click(playButton);

    await waitFor(() => {
      expect(fakeMediaSession.metadata?.title).toBe("Happy Song");
      expect(fakeMediaSession.metadata?.artwork).toEqual([]);
    });

    // Switching back to Main while Oli is still playing keeps the video hidden.
    fireEvent.click(screen.getByRole("tab", { name: "Main" }));
    expect(screen.getByTestId("video-cover-overlay")).toBeInTheDocument();

    // Toggling off from Main while Oli is playing targets Oli and shows artwork again.
    expect(
      screen.getByRole("button", { name: "Show video for Oli (this session)" })
    ).toBeInTheDocument();
  } finally {
    unmount();
    if (originalMediaSessionDescriptor) {
      Object.defineProperty(navigator, "mediaSession", originalMediaSessionDescriptor);
    } else {
      delete (navigator as unknown as { mediaSession?: unknown }).mediaSession;
    }
    if (originalMediaMetadata === undefined) {
      delete (global as unknown as { MediaMetadata?: unknown }).MediaMetadata;
    } else {
      (global as unknown as { MediaMetadata?: unknown }).MediaMetadata = originalMediaMetadata;
    }
  }
});

test("persists video visibility toggle on the ranking when logged in", async () => {
  setStorageItem("accessToken", "token");
  setStorageItem("username", "editor");
  mockedPatch.mockResolvedValue({
    data: { ...sampleRankings[0], hide_video: true },
  } as never);

  render(
    <RankingProvider>
      <App />
    </RankingProvider>
  );

  await screen.findByRole("tab", { name: "Main" });
  const toggleButton = screen.getByRole("button", { name: "Hide video for Main" });
  fireEvent.click(toggleButton);

  expect(await screen.findByTestId("video-cover-overlay")).toBeInTheDocument();
  expect(mockedPatch).toHaveBeenCalledWith("rankings/1/", { hide_video: true });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Show video for Main" })).not.toBeDisabled()
  );
});

test("toggles video visibility for the current session without calling the API when logged out", async () => {
  render(
    <RankingProvider>
      <App />
    </RankingProvider>
  );

  await screen.findByRole("tab", { name: "Main" });
  const toggleButton = screen.getByRole("button", {
    name: "Hide video for Main (this session)",
  });
  fireEvent.click(toggleButton);

  expect(screen.getByTestId("video-cover-overlay")).toBeInTheDocument();
  expect(mockedPatch).not.toHaveBeenCalled();
});

test("toggles pause and resume from the ranking row button and the overlay surface", async () => {
  const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };
  const playVideo = jest.fn();
  const pauseVideo = jest.fn();
  const loadVideoById = jest.fn();
  let state = PlayerState.PLAYING;

  function FakeYTPlayer(
    this: Record<string, unknown>,
    _element: HTMLElement,
    options: {
      videoId: string;
      events?: {
        onReady?: (event: { target: Record<string, unknown> }) => void;
      };
    }
  ) {
    playVideo.mockImplementation(() => {
      state = PlayerState.PLAYING;
    });
    pauseVideo.mockImplementation(() => {
      state = PlayerState.PAUSED;
    });
    const instance: Record<string, unknown> = {
      loadVideoById,
      playVideo,
      pauseVideo,
      destroy: jest.fn(),
      getCurrentTime: () => 45,
      getDuration: () => 180,
      getPlayerState: () => state,
      getVideoData: () => ({ video_id: options.videoId }),
      isMuted: () => false,
    };
    Object.assign(this, instance);
    options.events?.onReady?.({ target: this });
  }

  (window as unknown as { YT?: unknown }).YT = {
    Player: FakeYTPlayer,
    PlayerState,
  };

  const { unmount } = render(
    <RankingProvider>
      <App />
    </RankingProvider>
  );

  try {
    fireEvent.click(await screen.findByRole("tab", { name: "Oli" }));
    fireEvent.click(await screen.findByRole("button", { name: "Play Happy Song" }));

    await screen.findByRole("button", { name: "Pause" });
    expect(screen.getByRole("button", { name: "Pause Happy Song" })).toBeInTheDocument();
    expect(playVideo).toHaveBeenCalledTimes(1);

    // Clicking the active row button again pauses playback and switches back to Play.
    fireEvent.click(screen.getByRole("button", { name: "Pause Happy Song" }));
    expect(pauseVideo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Play Happy Song" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();

    // Clicking the same row button resumes without reloading the video.
    fireEvent.click(screen.getByRole("button", { name: "Play Happy Song" }));
    expect(playVideo).toHaveBeenCalledTimes(2);
    expect(loadVideoById).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Pause Happy Song" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();

    // Pausing via the overlay button updates the row icon too, and row Play resumes it.
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(pauseVideo).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Play Happy Song" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Play Happy Song" }));
    expect(playVideo).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("button", { name: "Pause Happy Song" })).toBeInTheDocument();

    // Clicking the overlay picture surface pauses and resumes like YouTube.
    fireEvent.click(screen.getByTestId("video-cover-surface"));
    expect(pauseVideo).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play Happy Song" })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("video-cover-surface"));
    expect(playVideo).toHaveBeenCalledTimes(4);
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause Happy Song" })).toBeInTheDocument();
  } finally {
    unmount();
    delete (window as unknown as { YT?: unknown }).YT;
  }
});
