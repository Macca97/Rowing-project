import {describe, expect, test} from '@jest/globals';
import * as model from "../src/model"
import { AppSyncClient } from "./appsync";

// APPSYNC_GRAPHQL_URL - set via environment variable
// APPSYNC_REALTIME_URL - set via environment variable

const appSyncEndpoint = new URL(process.env.APPSYNC_GRAPHQL_URL || "https://localhost/graphql");
const appSyncRealTimeEndpoint = new URL(process.env.APPSYNC_REALTIME_URL || "wss://localhost/graphql/realtime");
appSyncRealTimeEndpoint.protocol = "wss";


const appSyncClient = new AppSyncClient({
    graphQlUrl: appSyncEndpoint.href,
    realtimeUrl: appSyncRealTimeEndpoint.href,
    apiRegion: "ap-southeast-2",
  });

function generateRandomString(length: number): string {
const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
let result = '';
for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length));
}
return result;
}

function getRandomInt(min: number, max: number): number {
min = Math.ceil(min);
max = Math.floor(max);
return Math.floor(Math.random() * (max - min + 1)) + min;
}
  

async function upsertRowingResult(result: model.RowingResultInput) {
    const response = await appSyncClient.post<{
      rowingResult: model.RowingResult;
    }>({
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

describe("upsertRowing", () => {
    test("upsert rowing result", async () => {
        const result = await upsertRowingResult({
          workoutId: generateRandomString(10),
          playerId: "01JVPDVBH99QYFGXCRVSXXAJQW",
          // distance: getRandomInt(1, 100),
          distance: 500,
          time: "0:30",
          strokeRate: 20,
          power: 100,
          pace: "0:30",
          calories: 100,
          formScore: 100,
          timestamp: new Date().toISOString(),
        });
        console.log('Success:', result);
    });
  
    // // select rowing result by player id by using direct dynamodb query
    // test("select rowing result by player id by using direct dynamodb query", async () => {
    //   const result = await getRowingResultByPlayerId("01JVKEXH4B2CFXB1BRG66CPHAP");
    //   console.log(result.data!.rowingResult);
    // });
  
    // test("Update Rowing Leaderboard", async () => {
    //   console.log('testwtessf', process.env.APPSYNC_GRAPHQL_URL);
    //   const result = await postRowingLeaderboardUpdatedToAppSync();
    //   // console.log(result)
    // });
  });