import * as api from "./graphql";
import useSWR from "swr";
import { useCallback, useEffect, useRef, useState } from "react";
import * as model from "../model";
import * as graphql from "./graphql";

export function useSubscriptionErrorHandler(
  subscriptionName: string,
  reconnect: () => void
) {
  let timeout = useRef<ReturnType<typeof setTimeout>>(null);
  const handler = useCallback(
    (err: Record<string, any>) => {
      console.info("Handling subscription error:", err);
      const errorMessage =
        err.message ?? err.error?.errors?.[0]?.message ?? `${err}`;
      const isConnectionClosedError = errorMessage
        ?.toLowerCase()
        .includes("connection closed");
      const isTimeoutError = [
        "timeout disconnect",
        "subscription timeout",
      ].some((msg) => errorMessage?.toLowerCase().includes(msg));
      const resolution = isConnectionClosedError
        ? () => window.location.reload()
        : reconnect;
      timeout.current = setTimeout(
        resolution,
        isTimeoutError ? 0 : isConnectionClosedError ? 5000 : 10000
      );
    },
    [subscriptionName, reconnect]
  );
  const cleanUp = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current);
  }, []);
  return [handler, cleanUp] as const;
}

export function debounce<T extends (...args: any[]) => void>(
  func: T,
  timeout = 300
) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => func(...args), timeout);
  };
}

export async function openFullscreen(elem: HTMLElement) {
  try {
    if (elem.requestFullscreen) {
      await elem.requestFullscreen({ navigationUI: "hide" });
    } else if ((elem as any).webkitRequestFullscreen) {
      /* Safari */
      await (elem as any).webkitRequestFullscreen();
    } else if ((elem as any).msRequestFullscreen) {
      /* IE11 */
      await (elem as any).msRequestFullscreen();
    }
  } catch (err) {
    console.error(err);
  }
}

export function shotInKphAndSignificantDigitsOnly<T extends model.Shot>(
  shot: T
): T {
  return {
    ...shot,
    speed: Number(shot.speed.toFixed(1)) * 3.6,
  };
}

export function useEnsuredLiveConnection(
  interval = 60 * 1000,
  threshold = 5 * 1000
) {
  const [pingSent, setPingSent] = useState<Date>();
  const [pongReceived, setPongReceived] = useState<Date>();
  const [pongMissing, setPongMissing] = useState(false);
  useEffect(() => {
    const i = setInterval(() => {
      console.log("Sending ping");
      graphql
        .ping()
        .catch((err) => {
          console.error("Error sending ping:", err);
        })
        .finally(() => setPingSent(new Date()));
    }, interval);
    return () => clearInterval(i);
  }, [interval]);
  useEffect(() => {
    if (pingSent && (!pongReceived || pingSent > pongReceived)) {
      const i = setTimeout(() => setPongMissing(true), threshold);
      return () => clearTimeout(i);
    }
  }, [pingSent, pongReceived, threshold]);
  useEffect(() => {
    if (pongMissing) {
      console.error("Did not receive pong");
      window.location.reload();
    }
  }, [pongMissing]);
  const [pongErrorHandler, pongErrorCleanUp] = useSubscriptionErrorHandler(
    "ping-pong",
    useCallback(() => { }, [])
  );
  useEffect(() => {
    const subscription = graphql.getPongObservable().subscribe((result) => {
      console.log("Received pong:", result);
      const pong = result.value.data?.pong;
      if (pong) setPongReceived(new Date());
    }, pongErrorHandler);
    return () => {
      subscription.unsubscribe();
      pongErrorCleanUp();
    };
  }, [pongErrorCleanUp, pongErrorHandler]);
}

type LeaderboardEntryWithRank = model.LeaderboardEntry & { rank: number };

export function leaderboardEntriesWithRanking(
  entries: model.LeaderboardEntry[]
): (model.LeaderboardEntry & { rank: number })[] {
  let prev: LeaderboardEntryWithRank | undefined = undefined;
  let rank = 1;
  for (const entry of entries as LeaderboardEntryWithRank[]) {
    entry.shot = shotInKphAndSignificantDigitsOnly(entry.shot);
    if (prev && prev.shot.speed.toFixed(1) === entry.shot.speed.toFixed(1)) {
      entry.rank = prev.rank;
    } else {
      entry.rank = rank;
    }
    rank++;
    prev = entry;
  }
  return entries as LeaderboardEntryWithRank[];
}

export const usePlayerShots = (playerId?: string) => {
  /** Track connection status of AppSync subscriptions */
  const [reconnectCount, setReconnectCount] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reconnect = useCallback(
    debounce(() => setReconnectCount((state) => state + 1)),
    []
  );

  const { data: shots, mutate } = useSWR(playerId, () =>
    api
      .fetchShots(playerId)
      .then((shots) =>
        shots.map((shot) => shotInKphAndSignificantDigitsOnly(shot))
      )
  );
  /**
   * At component load: subscribe to shots
   */
  const [leaderboardErrorHandler, leaderboardErrorCleanup] =
    useSubscriptionErrorHandler("shotsForPlayer", reconnect);
  useEffect(() => {
    if (!playerId) return;
    const subscription = api
      .getShotsObservable(playerId)
      .subscribe((result) => {
        console.log("Received shot:", result);
        const shot = result.value.data?.shot;
        if (shot) {
          const update = {
            ...shotInKphAndSignificantDigitsOnly(shot),
            live: true,
          };
          mutate(
            (shots) => {
              if (!shots) return [update];
              const index = shots.findIndex((s) => s.id === update.id);
              if (index === -1) return shots.concat([update]);
              return shots
                .slice(0, index)
                .concat([update])
                .concat(shots.slice(index + 1));
            },
            { revalidate: false }
          );
        }
      }, leaderboardErrorHandler);
    return () => {
      subscription.unsubscribe();
      leaderboardErrorCleanup();
    };
  }, [
    reconnectCount,
    leaderboardErrorHandler,
    leaderboardErrorCleanup,
    playerId,
  ]);
  return {
    shots,
  };
};

export const usePlayerRowingResult = (playerId?: string) => {
  /** Track connection status of AppSync subscriptions */
  const [reconnectCount, setReconnectCount] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reconnect = useCallback(
    debounce(() => setReconnectCount((state) => state + 1)),
    []
  );
  
  console.log('usePlayerRowingResult playerId', playerId);

  const { data: rowingResults, mutate } = useSWR(playerId ? `rowingResult_${playerId}` : null, () =>
    api.fetchRowingResult(playerId)
  );

  /**
   * At component load: subscribe to rowing results
   */
  const [rowingResultErrorHandler, rowingResultErrorCleanup] =
    useSubscriptionErrorHandler("rowingResultForPlayer", reconnect);
  
  useEffect(() => {
    if (!playerId) return;
    const subscription = api
      .getRowingResultObservable(playerId)
      .subscribe((result) => {
        console.log("Received rowing result:", result);
        const rowingResult = result.value.data?.rowingResult;
        if (rowingResult) {
          const update = {
            ...rowingResult,
            live: true,
          };
          mutate(
            (results) => {
              if (!results) return [update];
              const index = results.findIndex((r) => r.id === update.id);
              if (index === -1) return results.concat([update]);
              return results
                .slice(0, index)
                .concat([update])
                .concat(results.slice(index + 1));
            },
            { revalidate: false }
          );
        }
      }, rowingResultErrorHandler);
    
    return () => {
      subscription.unsubscribe();
      rowingResultErrorCleanup();
    };
  }, [
    reconnectCount,
    rowingResultErrorHandler,
    rowingResultErrorCleanup,
    playerId,
    mutate
  ]);
  
  return {
    rowingResults,
  };
};
