// Simplified AppSyncClient for the frontend
// Based on the implementation in __tests__/appsync.ts

import { SignatureV4 } from "@aws-sdk/signature-v4";
import { Sha256 } from "@aws-crypto/sha256-js";

export class AppSyncClient {
  constructor(props) {
    this.graphqlUri = new URL(props.graphQlUrl);
    this.region = props.apiRegion ?? this.graphqlUri.hostname.split(".")[2];
    this.realtimeUri = new URL(props.realtimeUrl);
  }

  async post(props) {
    try {
      // In the frontend, we can use regular fetch with Amplify Auth credentials
      // instead of the SignatureV4 used in the test version
      const response = await fetch(this.graphqlUri.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          query: props.query,
          variables: props.variables ?? {},
        }),
      });

      const result = await response.json();
      
      // Check for GraphQL errors
      if (result.errors && result.errors.length) {
        throw new Error(result.errors[0].message);
      }
      
      return result;
    } catch (error) {
      console.error('AppSync request failed:', error);
      throw error;
    }
  }
}