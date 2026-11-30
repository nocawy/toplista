import { useCallback, useEffect, useRef, useState } from "react";
import apiClient from "../api/apiClient";
import type { Ranking } from "../api/utilRanking";
import { useRanking } from "../contexts/RankingContext";

export function useRankings(isLoggedIn: boolean) {
  const { currentSlug, setCurrentSlug } = useRanking();
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [localHideVideoOverrides, setLocalHideVideoOverrides] = useState<Record<string, boolean>>({});
  const [savingRankingIds, setSavingRankingIds] = useState<Record<number, boolean>>({});
  const savingRankingIdsRef = useRef<Set<number>>(new Set());

  const loadRankings = useCallback(async () => {
    try {
      const resp = await apiClient.get<Ranking[]>("rankings/");
      setRankings(resp.data);
    } catch (error) {
      console.error("Error loading rankings:", error);
    }
  }, []);

  useEffect(() => {
    void loadRankings();
  }, [loadRankings]);

  useEffect(() => {
    if (rankings.length > 0 && !rankings.some((ranking) => ranking.slug === currentSlug)) {
      setCurrentSlug(rankings[0].slug);
    }
  }, [currentSlug, rankings, setCurrentSlug]);

  useEffect(() => {
    if (isLoggedIn) {
      setLocalHideVideoOverrides({});
    }
  }, [isLoggedIn]);

  const isRankingVideoHidden = useCallback(
    (slug: string | null): boolean => {
      if (!slug) return false;
      if (!isLoggedIn && Object.prototype.hasOwnProperty.call(localHideVideoOverrides, slug)) {
        return localHideVideoOverrides[slug];
      }
      const ranking = rankings.find((item) => item.slug === slug);
      return Boolean(ranking?.hide_video);
    },
    [isLoggedIn, localHideVideoOverrides, rankings]
  );

  const setRankingHideVideo = useCallback(
    async (ranking: Ranking, hideVideo: boolean) => {
      if (!isLoggedIn) {
        setLocalHideVideoOverrides((prev) => ({
          ...prev,
          [ranking.slug]: hideVideo,
        }));
        return;
      }

      if (savingRankingIdsRef.current.has(ranking.id)) {
        return;
      }

      const previousValue = Boolean(ranking.hide_video);
      savingRankingIdsRef.current.add(ranking.id);
      setSavingRankingIds((prev) => ({ ...prev, [ranking.id]: true }));
      setRankings((prev) =>
        prev.map((item) =>
          item.id === ranking.id ? { ...item, hide_video: hideVideo } : item
        )
      );

      try {
        const resp = await apiClient.patch<Ranking>(`rankings/${ranking.id}/`, {
          hide_video: hideVideo,
        });
        const updated = resp.data;
        setRankings((prev) =>
          prev.map((item) =>
            item.id === ranking.id
              ? { ...item, ...updated, hide_video: Boolean(updated?.hide_video ?? hideVideo) }
              : item
          )
        );
      } catch (error) {
        console.error("Error updating ranking video visibility:", error);
        setRankings((prev) =>
          prev.map((item) =>
            item.id === ranking.id ? { ...item, hide_video: previousValue } : item
          )
        );
      } finally {
        savingRankingIdsRef.current.delete(ranking.id);
        setSavingRankingIds((prev) => {
          const next = { ...prev };
          delete next[ranking.id];
          return next;
        });
      }
    },
    [isLoggedIn]
  );

  return {
    rankings,
    refreshRankings: loadRankings,
    isRankingVideoHidden,
    setRankingHideVideo,
    isSavingHideVideo: (rankingId: number | undefined) =>
      rankingId !== undefined && Boolean(savingRankingIds[rankingId]),
  };
}
