import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPause,
  faPlay,
  faVolumeHigh,
  faVolumeXmark,
} from "@fortawesome/free-solid-svg-icons";
import "./VideoCoverOverlay.css";

interface VideoCoverOverlayProps {
  hasSong: boolean;
  isPlaying: boolean;
  isMuted: boolean;
  currentTimeSeconds: number;
  durationSeconds: number | null;
  onTogglePlayPause: () => void;
  onSeek: (seconds: number) => void;
  onToggleMute: () => void;
}

export function formatPlaybackTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return "--:--";
  }
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  const paddedSeconds = String(remainingSeconds).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${paddedSeconds}`;
  }
  return `${minutes}:${paddedSeconds}`;
}

const VideoCoverOverlay: React.FC<VideoCoverOverlayProps> = ({
  hasSong,
  isPlaying,
  isMuted,
  currentTimeSeconds,
  durationSeconds,
  onTogglePlayPause,
  onSeek,
  onToggleMute,
}) => {
  const [scrubSeconds, setScrubSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (!hasSong) {
      setScrubSeconds(null);
    }
  }, [hasSong]);
  const hasDuration = durationSeconds !== null && durationSeconds > 0;
  const maxDuration = hasDuration ? durationSeconds : 0;
  const safeCurrentTime = Number.isFinite(currentTimeSeconds)
    ? Math.max(0, hasDuration ? Math.min(currentTimeSeconds, maxDuration) : currentTimeSeconds)
    : 0;
  const displayedTime = scrubSeconds !== null ? scrubSeconds : safeCurrentTime;
  const progressPercent = hasDuration ? Math.min(100, (displayedTime / maxDuration) * 100) : 0;

  return (
    <div className="video-cover-overlay" data-testid="video-cover-overlay">
      <svg
        className="video-cover-art"
        viewBox="0 0 440 200"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="video-cover-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f3354" />
            <stop offset="55%" stopColor="#355a8a" />
            <stop offset="100%" stopColor="#5884b0" />
          </linearGradient>
          <radialGradient id="video-cover-moon-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <mask id="video-cover-moon-mask">
            <rect width="440" height="200" fill="white" />
            <circle cx="72" cy="41" r="15" fill="black" />
          </mask>
        </defs>

        <rect width="440" height="200" fill="url(#video-cover-sky)" />

        {/* Soft moon with glow */}
        <circle cx="64" cy="46" r="36" fill="url(#video-cover-moon-glow)" />
        <circle
          cx="64"
          cy="46"
          r="18"
          fill="#fde68a"
          mask="url(#video-cover-moon-mask)"
        />

        {/* Quiet stars */}
        <circle cx="122" cy="28" r="2" fill="#fef3c7" opacity="0.85" />
        <circle cx="218" cy="24" r="1.8" fill="#fef3c7" opacity="0.75" />
        <circle cx="294" cy="32" r="2.2" fill="#fef3c7" opacity="0.85" />
        <circle cx="388" cy="26" r="1.8" fill="#fef3c7" opacity="0.7" />
        <circle cx="408" cy="74" r="2" fill="#fef3c7" opacity="0.65" />
        <circle cx="40" cy="96" r="1.6" fill="#fef3c7" opacity="0.6" />
        <path
          d="M174 22 L176 28 L182 30 L176 32 L174 38 L172 32 L166 30 L172 28 Z"
          fill="#fef3c7"
          opacity="0.8"
        />
        <path
          d="M342 74 L343.5 78.5 L348 80 L343.5 81.5 L342 86 L340.5 81.5 L336 80 L340.5 78.5 Z"
          fill="#fef3c7"
          opacity="0.7"
        />

        {/* Soft clouds */}
        <g fill="#ffffff" opacity="0.2">
          <circle cx="136" cy="70" r="13" />
          <circle cx="152" cy="64" r="16" />
          <circle cx="170" cy="70" r="13" />
          <rect x="136" y="69" width="34" height="14" rx="7" />
        </g>
        <g fill="#ffffff" opacity="0.18">
          <circle cx="332" cy="52" r="12" />
          <circle cx="348" cy="46" r="15" />
          <circle cx="364" cy="52" r="11" />
          <rect x="332" y="51" width="32" height="12" rx="6" />
        </g>

        {/* Simple floating musical notes */}
        <g fill="#fde68a" opacity="0.65">
          <ellipse cx="246" cy="84" rx="5.5" ry="4" transform="rotate(-18 246 84)" />
          <ellipse cx="268" cy="79" rx="5.5" ry="4" transform="rotate(-18 268 79)" />
          <rect x="250" y="54" width="2.4" height="29" rx="1" />
          <rect x="272" y="49" width="2.4" height="29" rx="1" />
          <polygon points="250,54 274.4,49 274.4,54.5 250,59.5" />
        </g>
        <g fill="#bae6fd" opacity="0.6">
          <ellipse cx="300" cy="94" rx="4.5" ry="3.3" transform="rotate(-18 300 94)" />
          <rect x="303.2" y="70" width="2.2" height="23" rx="1" />
          <path d="M304.5 70 C311 71 313 76 310 81 C310 77 308 75 304.5 74.5 Z" />
        </g>

        {/* Calm layered hills creating a clean dark backdrop behind controls */}
        <path
          d="M0 144 Q112 110 226 135 T440 126 L440 200 L0 200 Z"
          fill="#2b5962"
        />
        <path
          d="M0 158 Q140 132 280 152 T440 144 L440 200 L0 200 Z"
          fill="#1d3d46"
        />
      </svg>

      {hasSong ? (
        <>
          <div
            className="video-cover-surface"
            data-testid="video-cover-surface"
            onClick={onTogglePlayPause}
          />
          <div className="video-cover-controls" role="group" aria-label="Audio controls">
          <button
            type="button"
            className="video-cover-btn"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? "Pause" : "Play"}
            title={isPlaying ? "Pause" : "Play"}
          >
            <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
          </button>

          <span className="video-cover-time" aria-label="Elapsed time">
            {formatPlaybackTime(displayedTime)}
          </span>

          <input
            type="range"
            className="video-cover-seek"
            min={0}
            max={maxDuration}
            step={1}
            value={displayedTime}
            disabled={!hasDuration}
            aria-label="Seek audio"
            style={{
              background: `linear-gradient(to right, #4caf50 ${progressPercent}%, rgba(255, 255, 255, 0.28) ${progressPercent}%)`,
            }}
            onPointerDown={() => setScrubSeconds(displayedTime)}
            onPointerUp={() => setScrubSeconds(null)}
            onPointerCancel={() => setScrubSeconds(null)}
            onMouseUp={() => setScrubSeconds(null)}
            onTouchEnd={() => setScrubSeconds(null)}
            onBlur={() => setScrubSeconds(null)}
            onChange={(event) => {
              const nextSeconds = Number(event.target.value);
              if (scrubSeconds !== null) {
                setScrubSeconds(nextSeconds);
              }
              onSeek(nextSeconds);
            }}
          />

          <span className="video-cover-time" aria-label="Duration">
            {formatPlaybackTime(durationSeconds)}
          </span>

          <button
            type="button"
            className="video-cover-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute" : "Mute"}
            title={isMuted ? "Unmute" : "Mute"}
          >
            <FontAwesomeIcon icon={isMuted ? faVolumeXmark : faVolumeHigh} />
          </button>
        </div>
        </>
      ) : (
        <div className="video-cover-idle" aria-hidden="true">
          <FontAwesomeIcon icon={faPlay} />
        </div>
      )}
    </div>
  );
};

export default VideoCoverOverlay;
