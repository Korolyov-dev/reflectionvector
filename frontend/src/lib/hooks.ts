import { useQuery } from "@tanstack/react-query";
import { apiGet, type BandMember, type Concert, type MediaItem, type NewsPost, type Release, type SiteSettings } from "./api";

export function useSiteSettings() {
  return useQuery({ queryKey: ["site", "settings"], queryFn: () => apiGet<SiteSettings>("/site/settings") });
}
export function useConcerts() {
  return useQuery({ queryKey: ["site", "concerts"], queryFn: () => apiGet<Concert[]>("/site/concerts") });
}
export function useReleases() {
  return useQuery({ queryKey: ["site", "releases"], queryFn: () => apiGet<Release[]>("/site/releases") });
}
export function useNews() {
  return useQuery({ queryKey: ["site", "news"], queryFn: () => apiGet<NewsPost[]>("/site/news") });
}
export function useMedia() {
  return useQuery({ queryKey: ["site", "media"], queryFn: () => apiGet<MediaItem[]>("/site/media") });
}
export function useBand() {
  return useQuery({ queryKey: ["site", "band"], queryFn: () => apiGet<BandMember[]>("/site/band") });
}
