import { getStorageItem } from "../utils/appStorage";

export const getCurrentRankingSlug = (): string => {
  return getStorageItem("currentRankingSlug") || "main";
};

export interface Ranking {
  id: number;
  name: string;
  slug: string;
  hide_video?: boolean;
  created_on: string;
}


