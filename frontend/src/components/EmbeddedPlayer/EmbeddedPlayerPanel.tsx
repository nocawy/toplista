import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCrosshairs,
  faPlay,
  faVideo,
  faVideoSlash,
} from "@fortawesome/free-solid-svg-icons";
import { Song } from "../Song";
import EmbeddedYouTubePlayer, {
  type EmbeddedYouTubePlayerHandle,
  type PlayerControlState,
} from "./EmbeddedYouTubePlayer";
import VideoCoverOverlay from "./VideoCoverOverlay";
import LyricsPanel from "./LyricsPanel";
import PlayRandom from "../ActionBar/PlayRandom";
import ImportComponent from "../ActionBar/Import";
import ExportComponent from "../ActionBar/Export";
import LoginForm from "../ActionBar/LoginForm";
import RankingSwitcher from "../ActionBar/RankingSwitcher";
import { useAuth } from "../../contexts/AuthContext";
import type { Ranking } from "../../api/utilRanking";
import type { QueueMode } from "../../hooks/usePlaybackQueue";
import "../ActionBar/ActionBar.css";
import "./EmbeddedPlayerPanel.css";

interface EmbeddedPlayerPanelProps {
  currentSong: Song | null;
  songs: Song[];
  rankings: Ranking[];
  refreshSongs: () => Promise<Song[] | null>;
  onRankingsChanged: () => Promise<void>;
  queueMode: QueueMode;
  playbackPositionLabel: string | null;
  onEnded: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onFocusPlayingSong: () => void;
  onPlayRandom: (selectedSongs: Song[]) => void;
  onClearQueue: () => void;
  canGoNext: boolean;
  canGoPrevious: boolean;
  canFocusPlayingSong: boolean;
  playingSlug: string | null;
  isVideoHidden: boolean;
  hideVideoTooltip: string;
  canToggleHideVideo: boolean;
  onToggleHideVideo: () => void;
  onPlayingChange?: (isPlaying: boolean) => void;
}

export interface EmbeddedPlayerPanelHandle {
  play: () => void;
  pause: () => void;
}

interface PlaybackState {
  videoId: string | null;
  currentTime: number;
  duration: number | null;
}

const EmbeddedPlayerPanel = forwardRef<
  EmbeddedPlayerPanelHandle,
  EmbeddedPlayerPanelProps
>(function EmbeddedPlayerPanel(
  {
    currentSong,
    songs,
    rankings,
    refreshSongs,
    onRankingsChanged,
    queueMode,
    playbackPositionLabel,
    onEnded,
    onNext,
    onPrevious,
    onFocusPlayingSong,
    onPlayRandom,
    onClearQueue,
    canGoNext,
    canGoPrevious,
    canFocusPlayingSong,
    playingSlug,
    isVideoHidden,
    hideVideoTooltip,
    canToggleHideVideo,
    onToggleHideVideo,
    onPlayingChange,
  },
  ref
) {
  const { isLoggedIn } = useAuth();
  const showQueueCounter = queueMode === "random";
  const currentVideoId = currentSong?.s_yt_id ?? null;
  const playerRef = useRef<EmbeddedYouTubePlayerHandle | null>(null);
  const [playback, setPlayback] = useState<PlaybackState>({
    videoId: null,
    currentTime: 0,
    duration: null,
  });
  const [controlState, setControlState] = useState<PlayerControlState>({
    isPlaying: false,
    isMuted: false,
  });
  const currentPlayback =
    playback.videoId === currentVideoId
      ? playback
      : { videoId: currentVideoId, currentTime: 0, duration: null };
  const isPlaying = currentSong !== null && controlState.isPlaying;

  const handleControlStateChange = (nextState: PlayerControlState) => {
    setControlState(nextState);
    onPlayingChange?.(nextState.isPlaying);
  };

  useImperativeHandle(ref, () => ({
    play: () => {
      playerRef.current?.play();
    },
    pause: () => {
      playerRef.current?.pause();
    },
  }));

  const handleTogglePlayPause = () => {
    if (isPlaying) {
      playerRef.current?.pause();
    } else {
      playerRef.current?.play();
    }
  };

  const handleSeek = (seconds: number) => {
    playerRef.current?.seekTo(seconds);
  };

  const handleToggleMute = () => {
    playerRef.current?.setMuted(!controlState.isMuted);
  };

  return (
    <header className="App-header player-header">
      <div className="player-side">
        <h1>Osobisty Top Wszech Czasów</h1>
        <div className="player-side-utils">
          <LoginForm />
          {isLoggedIn && <ImportComponent refreshSongs={refreshSongs} />}
          <ExportComponent songs={songs} />
        </div>
        <RankingSwitcher
          rankings={rankings}
          onRankingsChanged={onRankingsChanged}
          playingSlug={playingSlug}
        />
      </div>
      <LyricsPanel
        song={currentSong}
        currentTimeSeconds={currentPlayback.currentTime}
        durationSeconds={currentPlayback.duration}
        canEditLyrics={isLoggedIn}
      />
      <div className="player-queue-controls" aria-label="Playback controls">
        <div
          className={`player-queue-position${
            showQueueCounter
              ? playbackPositionLabel
                ? ""
                : " player-queue-position-placeholder"
              : " player-queue-position-hidden"
          }`}
          aria-live="polite"
        >
          {showQueueCounter ? (playbackPositionLabel ?? "-") : "-"}
        </div>
        <button
          type="button"
          className="player-nav-button"
          onClick={onPrevious}
          disabled={!canGoPrevious}
        >
          previous
        </button>
        <button
          type="button"
          className="player-nav-button"
          onClick={onNext}
          disabled={!canGoNext}
        >
          next
        </button>
        <div className="player-utility-buttons">
          <button
            type="button"
            className="player-nav-button player-focus-song"
            onClick={onFocusPlayingSong}
            disabled={!canFocusPlayingSong}
            title="Scroll to playing song"
            aria-label="Scroll to playing song in ranking"
          >
            <FontAwesomeIcon icon={faCrosshairs} />
          </button>
          <button
            type="button"
            className={`player-nav-button player-hide-video${isVideoHidden ? " is-active" : ""}`}
            onClick={onToggleHideVideo}
            disabled={!canToggleHideVideo}
            aria-pressed={isVideoHidden}
            title={hideVideoTooltip}
            aria-label={hideVideoTooltip}
          >
            <FontAwesomeIcon icon={isVideoHidden ? faVideoSlash : faVideo} />
          </button>
        </div>
        <PlayRandom
          songs={songs}
          queueMode={queueMode}
          onPlayRandom={onPlayRandom}
          onClearQueue={onClearQueue}
        />
      </div>
      <div className={`player-video${isVideoHidden ? " is-video-hidden" : ""}`}>
        <div className="player-video-stage" aria-hidden={isVideoHidden || undefined}>
          {currentSong ? (
            <EmbeddedYouTubePlayer
              ref={playerRef}
              videoId={currentSong.s_yt_id}
              trackKey={currentSong.id}
              canGoPrevious={canGoPrevious}
              canGoNext={canGoNext}
              onEnded={onEnded}
              onNext={onNext}
              onPrevious={onPrevious}
              onControlStateChange={handleControlStateChange}
              onPlaybackProgress={({ videoId, currentTime: time, duration: videoDuration }) => {
                if (videoId !== currentSong.s_yt_id) return;
                setPlayback({
                  videoId,
                  currentTime: time,
                  duration: videoDuration > 0 ? videoDuration : null,
                });
              }}
            />
          ) : (
            <div className="player-video-placeholder" aria-hidden="true">
              <FontAwesomeIcon icon={faPlay} />
            </div>
          )}
        </div>
        {isVideoHidden && (
          <VideoCoverOverlay
            hasSong={currentSong !== null}
            isPlaying={isPlaying}
            isMuted={controlState.isMuted}
            currentTimeSeconds={currentPlayback.currentTime}
            durationSeconds={currentPlayback.duration}
            onTogglePlayPause={handleTogglePlayPause}
            onSeek={handleSeek}
            onToggleMute={handleToggleMute}
          />
        )}
      </div>
    </header>
  );
});

export default EmbeddedPlayerPanel;
