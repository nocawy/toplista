import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import VideoCoverOverlay, { formatPlaybackTime } from "./VideoCoverOverlay";

test("formats playback times for minutes and hours", () => {
  expect(formatPlaybackTime(null)).toBe("--:--");
  expect(formatPlaybackTime(0)).toBe("0:00");
  expect(formatPlaybackTime(65)).toBe("1:05");
  expect(formatPlaybackTime(3661)).toBe("1:01:01");
});

test("hides audio controls when no song is playing", () => {
  const onTogglePlayPause = jest.fn();
  render(
    <VideoCoverOverlay
      hasSong={false}
      isPlaying={false}
      isMuted={false}
      currentTimeSeconds={0}
      durationSeconds={null}
      onTogglePlayPause={onTogglePlayPause}
      onSeek={jest.fn()}
      onToggleMute={jest.fn()}
    />
  );

  expect(screen.getByTestId("video-cover-overlay")).toBeInTheDocument();
  expect(screen.queryByTestId("video-cover-surface")).not.toBeInTheDocument();
  expect(screen.queryByRole("group", { name: /audio controls/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByTestId("video-cover-overlay"));
  expect(onTogglePlayPause).not.toHaveBeenCalled();
});

test("controls playback, seeking, and mute from the overlay", () => {
  const onTogglePlayPause = jest.fn();
  const onSeek = jest.fn();
  const onToggleMute = jest.fn();

  const { rerender } = render(
    <VideoCoverOverlay
      hasSong
      isPlaying
      isMuted={false}
      currentTimeSeconds={42}
      durationSeconds={185}
      onTogglePlayPause={onTogglePlayPause}
      onSeek={onSeek}
      onToggleMute={onToggleMute}
    />
  );

  expect(screen.getByText("0:42")).toBeInTheDocument();
  expect(screen.getByText("3:05")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  expect(onTogglePlayPause).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByTestId("video-cover-surface"));
  expect(onTogglePlayPause).toHaveBeenCalledTimes(2);

  fireEvent.change(screen.getByRole("slider", { name: /seek audio/i }), {
    target: { value: "90" },
  });
  expect(onSeek).toHaveBeenCalledWith(90);
  expect(onTogglePlayPause).toHaveBeenCalledTimes(2);

  fireEvent.click(screen.getByRole("button", { name: "Mute" }));
  expect(onToggleMute).toHaveBeenCalledTimes(1);
  expect(onTogglePlayPause).toHaveBeenCalledTimes(2);

  rerender(
    <VideoCoverOverlay
      hasSong
      isPlaying={false}
      isMuted
      currentTimeSeconds={90}
      durationSeconds={185}
      onTogglePlayPause={onTogglePlayPause}
      onSeek={onSeek}
      onToggleMute={onToggleMute}
    />
  );

  expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Unmute" })).toBeInTheDocument();

  fireEvent.click(screen.getByTestId("video-cover-surface"));
  expect(onTogglePlayPause).toHaveBeenCalledTimes(3);
});
