import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyContext } from "@/lib/server-fns";

export function useMyContext() {
  const fn = useServerFn(getMyContext);
  return useQuery({ queryKey: ["my-context"], queryFn: () => fn(), staleTime: 20_000 });
}