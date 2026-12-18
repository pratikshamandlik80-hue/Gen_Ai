import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyProfile } from "@/lib/server/profile-fns";

export function useMyProfile() {
  const fetchProfile = useServerFn(getMyProfile);
  return useQuery({
    queryKey: ["my-profile"],
    queryFn: () => fetchProfile(),
    staleTime: 10000,
  });
}

export function useMyTier() {
  const { data } = useMyProfile();
  return data?.membership?.tier ?? "free";
}