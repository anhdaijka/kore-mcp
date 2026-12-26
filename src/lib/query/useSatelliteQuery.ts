import { useQuery } from "@tanstack/react-query";
import type { ConnectorStatus, SatelliteAdapter } from "../connectors/types";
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

  const source = query.data?.source ?? "mock";
  const status: ConnectorStatus = query.data?.status ?? source;

  return {
    data: query.data?.data ?? null,
    source,
    status,
    asOf: query.data?.asOf ?? null,
    warning: query.data?.warning,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}
