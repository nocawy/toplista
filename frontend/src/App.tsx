import "./App.css";
import React, { useRef } from "react";
import SongList, { SongListHandle } from "./components/SongList";
import useSongs from "./hooks/useSongs";
import { useRankings } from "./hooks/useRankings";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { useRanking } from "./contexts/RankingContext";
import Footer from "./components/Footer";
import EmbeddedPlayerPanel from "./components/EmbeddedPlayer/EmbeddedPlayerPanel";
import { useAutoScrollToSong } from "./hooks/useAutoScrollToSong";
import { useMediaSession } from "./hooks/useMediaSession";
import { usePlaybackQueue } from "./hooks/usePlaybackQueue";

function AppContent() {
  const { isLoggedIn } = useAuth();
  const { songs, setSongs, songsSlug, isLoading, error, refreshSongs } = useSongs();
  const { currentSlug } = useRanking();
  const {
    rankings,
    refreshRankings,
    isRankingVideoHidden,
    setRankingHideVideo,
    isSavingHideVideo,
  } = useRankings(isLoggedIn);
  const songListRef = useRef<SongListHandle>(null);
  const {
    queueMode,
    queuedSongIds,
    queueSlug,
    currentDisplaySong,
    playbackPositionLabel,
    startRandomQueue,
    clearQueue,
    playSong,
    playNext,
    playPrevious,
    canGoNext,
    canGoPrevious,
  } = usePlaybackQueue(songs, songsSlug);

  // The playing song can only be focused (and its queue highlighted in the
  // tabs) in the ranking the queue belongs to.
  const isQueueRankingVisible = currentSlug === queueSlug;
  const playingSlug = currentDisplaySong ? queueSlug : null;
  const isCurrentRankingLoaded = songsSlug === currentSlug;
  const visibleSongs = isCurrentRankingLoaded ? songs : [];

  const currentRanking = rankings.find((ranking) => ranking.slug === currentSlug) ?? null;
  const playingRanking = playingSlug
    ? rankings.find((ranking) => ranking.slug === playingSlug) ?? null
    : null;
  const isCurrentHidden = isRankingVideoHidden(currentSlug);
  const isPlayingHidden = playingSlug !== null && isRankingVideoHidden(playingSlug);
  // Keep video hidden whenever either the viewed tab or the playing ranking
  // has video hiding active, so switching tabs never exposes a hidden queue.
  const isVideoHidden = isCurrentHidden || isPlayingHidden;
  const hideVideoTargetRanking = isCurrentHidden
    ? currentRanking
    : isPlayingHidden
      ? playingRanking
      : currentRanking;
  const targetRankingName = hideVideoTargetRanking?.name ?? currentSlug;
  const sessionSuffix = isLoggedIn ? "" : " (this session)";
  const hideVideoTooltip = isVideoHidden
    ? `Show video for ${targetRankingName}${sessionSuffix}`
    : `Hide video for ${targetRankingName}${sessionSuffix}`;
  const canToggleHideVideo =
    hideVideoTargetRanking !== null && !isSavingHideVideo(hideVideoTargetRanking.id);

  const handleToggleHideVideo = () => {
    if (!hideVideoTargetRanking) return;
    void setRankingHideVideo(hideVideoTargetRanking, !isVideoHidden);
  };

  useMediaSession({
    currentSong: currentDisplaySong,
    hideArtwork: isVideoHidden,
    canGoNext,
    canGoPrevious,
    onNext: playNext,
    onPrevious: playPrevious,
  });
  useAutoScrollToSong(currentDisplaySong?.id);

  const focusPlayingSong = () => {
    if (currentDisplaySong) {
      songListRef.current?.scrollToSong(currentDisplaySong.id);
    }
  };

  return (
    <>
      <EmbeddedPlayerPanel
        currentSong={currentDisplaySong}
        songs={visibleSongs}
        rankings={rankings}
        refreshSongs={refreshSongs}
        onRankingsChanged={refreshRankings}
        queueMode={queueMode}
        playbackPositionLabel={playbackPositionLabel}
        onEnded={playNext}
        onNext={playNext}
        onPrevious={playPrevious}
        onFocusPlayingSong={focusPlayingSong}
        onPlayRandom={startRandomQueue}
        onClearQueue={clearQueue}
        canGoNext={canGoNext}
        canGoPrevious={canGoPrevious}
        canFocusPlayingSong={currentDisplaySong !== null && isQueueRankingVisible}
        playingSlug={playingSlug}
        isVideoHidden={isVideoHidden}
        hideVideoTooltip={hideVideoTooltip}
        canToggleHideVideo={canToggleHideVideo}
        onToggleHideVideo={handleToggleHideVideo}
      />
      <SongList
        ref={songListRef}
        songs={visibleSongs}
        setSongs={setSongs}
        rankingSlug={currentSlug}
        refreshSongs={refreshSongs}
        isLoading={isLoading || !isCurrentRankingLoaded}
        error={error}
        queueMode={queueMode}
        queuedSongIds={queuedSongIds}
        currentSongId={currentDisplaySong?.id ?? null}
        onPlaySong={playSong}
      />
    </>
  );
}

function App() {
  return (
    <div className="App">
      <AuthProvider>
        <AppContent />
      </AuthProvider>
      <Footer />
    </div>
  );
}

export default App;
