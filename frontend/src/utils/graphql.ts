import { API, GraphQLQuery, GraphQLSubscription } from "@aws-amplify/api";
import * as model from "../model"

const SENDER_ID = btoa(Math.random().toString());

export async function register(player: model.PlayerSelfRegistrationInput) {
  return API.graphql<GraphQLQuery<{ selfRegistration: model.Player }>>({
    query: `mutation selfRegistration($player: PlayerSelfRegistrationInput!) {
              selfRegistration(player: $player) {
                id
                nickName
                nrOfShotsTaken
                totalScore
                createdAt
                updatedAt
              }
            }`,
    variables: {
      player,
    },
  })
    .catch((err: { errors: { message: string }[] }) => {
      throw new Error(err.errors[0].message);
    })
    .then((res) => res.data!.selfRegistration);
}

export async function playerExists(playerId: String) {
  return API.graphql<GraphQLQuery<{ playerExists: boolean }>>({
    query: `query playerExists($playerId: String!) {
              playerExists(playerId: $playerId)
            }`,
    variables: {
      playerId,
    },
  })
    .catch((err: { errors: { message: string }[] }) => {
      throw new Error(err.errors[0].message);
    })
    .then((res) => res.data!.playerExists);
}

export function ping() {
  return API.graphql<GraphQLQuery<{ ping: string }>>({
    query: `mutation Ping($senderId: String!) {
      ping(senderId: $senderId) {
        senderId
      }
    }`,
    variables: { senderId: SENDER_ID },
  });
}

export function getPongObservable() {
  return API.graphql<GraphQLSubscription<{ pong: model.Pong }>>({
    query: `subscription Pong($senderId: String!) {
        pong(senderId: $senderId) {
          senderId
        }
      }`,
    variables: { senderId: SENDER_ID },
  });
}

export function getLeaderboardObservable() {
  return API.graphql<
    GraphQLSubscription<{ leaderboardUpdated: model.PaginatedLeaderboard }>
  >({
    query: `subscription MySubscription {
      leaderboardUpdated {
        nextPageToken
        gameTotals {
          nrOfShots
          nrOfPlayersOnLeaderboard
          nrOfPlayers
        }
        entries {
          shot {
            speed
            createdAt
          }
          player {
            id
            nickName
            totalScore
          }
        }
      }
    }`,
  });
}

export function getRowingLeaderboardObservable() {
  return API.graphql<
    GraphQLSubscription<{ rowingLeaderboardUpdated: model.PaginatedRowingLeaderboard }>
  >({
    query: `subscription RowingLeaderboardSubscription {
      rowingLeaderboardUpdated {
        nextPageToken
        entries {
          rowingResult {
            distance
            time
            strokeRate
            power
            pace
            calories
            timestamp
          }
          player {
            id
            nickName
          }
        }
      }
    }`,
  });
}

export async function fetchRowingWorkouts(nextPageToken?: string) {
  const res = await API.graphql<
    GraphQLQuery<{ rowingWorkouts: { workouts: model.RowingWorkout[] } }>
  >({
    query: `query RowingWorkouts($nextPageToken: String) {
            rowingWorkouts(nextPageToken: $nextPageToken) {
              workouts {
                id
                workoutId
                distanceGoal
                time
                distance
                strokeRate
                power
                pace
                calories
                workoutStatus
                createdAt
                updatedAt
                playerId
                results {
                  id
                  workoutId
                  timestamp
                  distance
                  strokeRate
                  power
                  pace
                  calories
                  createdAt
                  updatedAt
                }
              }
            } 
          }`,
    variables: {
      nextPageToken,
    },
  });
  return res.data!.rowingWorkouts;
}


export async function fetchWorkoutResults(workoutId: string) {
  const res = await API.graphql<
    GraphQLQuery<{ workoutResults: model.WorkoutResult[] }>
  >({
    query: `query WorkoutResults($workoutId: String!) {
            workoutResults(workoutId: $workoutId) {
              id
              workoutId
              timestamp
              distance
              strokeRate
              power
              pace
              calories
              createdAt
              updatedAt
            }
          }`,
    variables: {
      workoutId,
    },
  });
  return res.data!.workoutResults;
}

export async function upsertRowingResult(result: model.RowingResultInput) {
  const response = await API.graphql<
    GraphQLQuery<{
    rowingResult: model.RowingResult}>
  >({
    query: `mutation updateRowingResult($result: RowingResultInput!) {
      rowingResult(result: $result) {
        id
        workoutId
        playerId
        distance
        time
        strokeRate
        power
        pace
        calories
        formScore
        timestamp
      }
    }`,
    variables: {
      result,
    },
  });
  return response.data!.rowingResult;
}


export async function addWorkoutResult(result: model.WorkoutResultInput) {
  const res = await API.graphql<
    GraphQLQuery<{ addWorkoutResult: model.WorkoutResult }>
  >({
    query: `mutation AddWorkoutResult($result: WorkoutResultInput!) {
            addWorkoutResult(result: $result) {
              id
              workoutId
              timestamp
              distance
              strokeRate
              power
              pace
              calories
              createdAt
              updatedAt
            }
          }`,
    variables: {
      result,
    },
  });
  return res.data!.addWorkoutResult;
}

export async function updateWorkoutResult(id: string, result: model.WorkoutResultInput) {
  const res = await API.graphql<
    GraphQLQuery<{ updateWorkoutResult: model.WorkoutResult }>
  >({
    query: `mutation UpdateWorkoutResult($id: ID!, $result: WorkoutResultInput!) {
            updateWorkoutResult(id: $id, result: $result) {
              id
              workoutId
              timestamp
              distance
              strokeRate
              power
              pace
              calories
              createdAt
              updatedAt
            }
          }`,
    variables: {
      id,
      result,
    },
  });
  return res.data!.updateWorkoutResult;
}

export function getWorkoutResultObservable(workoutId?: string) {
  return API.graphql<GraphQLSubscription<{ workoutResult: model.WorkoutResult }>>({
    query: `subscription WorkoutResultSubscription($workoutId: String) {
      workoutResult(workoutId: $workoutId) {
        id
        workoutId
        timestamp
        distance
        strokeRate
        power
        pace
        calories
        createdAt
        updatedAt
      }
    }`,
    variables: { workoutId },
  });
}

export async function fetchRowingLeaderboard(nextPageToken?: string) {
  const res = await API.graphql<
    GraphQLQuery<{ rowingLeaderboard: model.PaginatedRowingLeaderboard }>
  >({
    query: `query RowingLeaderboard($nextPageToken: String) {
            rowingLeaderboard(nextPageToken: $nextPageToken) {
              nextPageToken
              entries {
                rowingResult {
                  distance
                  time
                  strokeRate
                  power
                  pace
                  calories
                  timestamp
                  formScore
                }
                player {
                  id
                  nickName
                }
              }
            } 
          }`,
    variables: {
      nextPageToken,
    },
  });
  return res.data!.rowingLeaderboard;
}

export async function fetchRowingResult(playerId?: string) {
  const res = await API.graphql<GraphQLQuery<{ rowingResult: model.RowingResult[] }>>({
    query: `query RowingResult($playerId: String) {
            rowingResult(playerId: $playerId) {
              id
              workoutId
              playerId
              distance
              time
              strokeRate
              power
              pace
              calories
              formScore
              timestamp
              createdAt
              updatedAt
            }
          }`,
    variables: {
      playerId,
    },
  });
  return res.data!.rowingResult;
}

export function getRowingResultObservable(playerId?: string) {
  return API.graphql<GraphQLSubscription<{ rowingResult: model.RowingResult }>>({
    query: `subscription RowingResultSubscription($playerId: String) {
      rowingResult(playerId: $playerId) {
        id
        workoutId
        playerId
        distance
        time
        strokeRate
        power
        pace
        calories
        formScore
        timestamp
        createdAt
        updatedAt
      }
    }`,
    variables: { playerId },
  });
}

export async function fetchAllPlayers(nextPageToken?: string) {
  return API.graphql<GraphQLQuery<{ players: model.PaginatedPlayerList }>>({
    query: `query fetchAllPlayers($nextPageToken: String) {
              players(nextPageToken: $nextPageToken) {
                nextPageToken
                players {
                  id
                  email
                  nickName
                  company
                  jobTitle
                  createdAt
                  updatedAt
                }
              }
            }`,
    variables: {
      nextPageToken,
    },
  }).then((res) => res.data!.players);
}
