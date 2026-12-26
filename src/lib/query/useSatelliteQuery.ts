import { useQuery } from "@tanstack/react-query";
import type { SatelliteAdapter } from "../connectors/types";
import { useConnectorMode } from "../../kernel/useConnectorMode";

export function useSatelliteQuery<T>(
  adapter: SatelliteAdapter<T>,
  connectorId: string,
) {
  const mode = useConnectorMode((s) => s.getMode(connectorId));
  const endpoint = useConnectorMode((s) => s.getEndpoint(connectorId));

  const query = useQuery({
    queryKey: ["satellite", adapter.id, mode, endpoint],
    queryFn: () => adapter.fetch(mode, endpoint),
  });

  return {
    data: query.data?.data ?? null,
    source: query.data?.source ?? "mock",
    warning: query.data?.warning,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
