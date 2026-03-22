export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  AWSDateTime: { input: string; output: string; }
};

export type ActivePlayer = {
  __typename?: 'ActivePlayer';
  player?: Maybe<Player>;
  status: ActivePlayerStatus;
};

export enum ActivePlayerStatus {
  Notplaying = 'NOTPLAYING',
  Playing = 'PLAYING'
}

export type Challenge = {
  __typename?: 'Challenge';
  senderId?: Maybe<Scalars['ID']['output']>;
  squares: Array<Scalars['Int']['output']>;
};

export type GameTotals = {
  __typename?: 'GameTotals';
  nrOfPlayers: Scalars['Int']['output'];
  nrOfPlayersOnLeaderboard: Scalars['Int']['output'];
  nrOfShots: Scalars['Int']['output'];
};

export type LeaderboardEntry = {
  __typename?: 'LeaderboardEntry';
  player: Player;
  shot: Shot;
};

export type Mutation = {
  __typename?: 'Mutation';
  activePlayer?: Maybe<ActivePlayer>;
  addWorkoutResult: WorkoutResult;
  challenge: Challenge;
  leaderboardUpdated: PaginatedLeaderboard;
  ping: Pong;
  player: Player;
  rowingLeaderboardUpdated: PaginatedRowingLeaderboard;
  rowingResult: RowingResult;
  rowingWorkout?: Maybe<RowingWorkout>;
  rowingWorkouts: PaginatedRowingWorkouts;
  selfRegistration: Player;
  shot: Shot;
  updateWorkoutResult: WorkoutResult;
};


export type MutationActivePlayerArgs = {
  id?: InputMaybe<Scalars['String']['input']>;
  status: ActivePlayerStatus;
};


export type MutationAddWorkoutResultArgs = {
  result: WorkoutResultInput;
};


export type MutationChallengeArgs = {
  senderId?: InputMaybe<Scalars['ID']['input']>;
  squares: Array<Scalars['Int']['input']>;
};


export type MutationPingArgs = {
  senderId: Scalars['String']['input'];
};


export type MutationPlayerArgs = {
  player: PlayerInput;
};


export type MutationRowingResultArgs = {
  result: RowingResultInput;
};


export type MutationRowingWorkoutArgs = {
  workoutId: Scalars['String']['input'];
};


export type MutationRowingWorkoutsArgs = {
  nextPageToken?: InputMaybe<Scalars['String']['input']>;
};


export type MutationSelfRegistrationArgs = {
  player: PlayerSelfRegistrationInput;
};


export type MutationShotArgs = {
  shot: ShotInput;
};


export type MutationUpdateWorkoutResultArgs = {
  id: Scalars['ID']['input'];
  result: WorkoutResultInput;
};

export type PaginatedLeaderboard = {
  __typename?: 'PaginatedLeaderboard';
  entries: Array<LeaderboardEntry>;
  gameTotals: GameTotals;
  nextPageToken?: Maybe<Scalars['String']['output']>;
};

export type PaginatedPlayerList = {
  __typename?: 'PaginatedPlayerList';
  nextPageToken?: Maybe<Scalars['String']['output']>;
  players: Array<Player>;
};

export type PaginatedRowingLeaderboard = {
  __typename?: 'PaginatedRowingLeaderboard';
  entries: Array<RowingLeaderboardEntry>;
  nextPageToken?: Maybe<Scalars['String']['output']>;
  rowingGameTotals: RowingGameTotals;
};

export type PaginatedRowingWorkouts = {
  __typename?: 'PaginatedRowingWorkouts';
  nextPageToken?: Maybe<Scalars['String']['output']>;
  workouts: Array<RowingWorkout>;
};

export type Player = {
  __typename?: 'Player';
  becameActiveAt?: Maybe<Scalars['AWSDateTime']['output']>;
  company?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['AWSDateTime']['output'];
  email?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  jobTitle?: Maybe<Scalars['String']['output']>;
  nickName: Scalars['String']['output'];
  nrOfShotsTaken?: Maybe<Scalars['Int']['output']>;
  totalScore?: Maybe<Scalars['Int']['output']>;
  updatedAt: Scalars['AWSDateTime']['output'];
};

export type PlayerInput = {
  company?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  jobTitle?: InputMaybe<Scalars['String']['input']>;
  nickName?: InputMaybe<Scalars['String']['input']>;
  nrOfShotsTaken?: InputMaybe<Scalars['Int']['input']>;
  totalScore?: InputMaybe<Scalars['Int']['input']>;
};

export type PlayerSelfRegistrationInput = {
  company?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  jobTitle?: InputMaybe<Scalars['String']['input']>;
  nickName: Scalars['String']['input'];
};

export type Pong = {
  __typename?: 'Pong';
  senderId: Scalars['String']['output'];
};

export type Position = {
  __typename?: 'Position';
  x?: Maybe<Scalars['Float']['output']>;
  y?: Maybe<Scalars['Float']['output']>;
  z?: Maybe<Scalars['Float']['output']>;
};

export type PositionInput = {
  x?: InputMaybe<Scalars['Float']['input']>;
  y?: InputMaybe<Scalars['Float']['input']>;
  z?: InputMaybe<Scalars['Float']['input']>;
};

export type Query = {
  __typename?: 'Query';
  activePlayer?: Maybe<Player>;
  challenge?: Maybe<Array<Scalars['Int']['output']>>;
  leaderboard: PaginatedLeaderboard;
  playerExists: Scalars['Boolean']['output'];
  players: PaginatedPlayerList;
  rowingLeaderboard: PaginatedRowingLeaderboard;
  rowingResult: Array<RowingResult>;
  rowingWorkout?: Maybe<RowingWorkout>;
  rowingWorkouts: PaginatedRowingWorkouts;
  shots: Array<Shot>;
  workoutResults: Array<WorkoutResult>;
};


export type QueryLeaderboardArgs = {
  nextPageToken?: InputMaybe<Scalars['String']['input']>;
};


export type QueryPlayerExistsArgs = {
  playerId: Scalars['String']['input'];
};


export type QueryPlayersArgs = {
  nextPageToken?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRowingLeaderboardArgs = {
  nextPageToken?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRowingResultArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  playerId?: InputMaybe<Scalars['String']['input']>;
};


export type QueryRowingWorkoutArgs = {
  workoutId: Scalars['String']['input'];
};


export type QueryRowingWorkoutsArgs = {
  nextPageToken?: InputMaybe<Scalars['String']['input']>;
};


export type QueryShotsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  playerId?: InputMaybe<Scalars['String']['input']>;
};


export type QueryWorkoutResultsArgs = {
  workoutId: Scalars['String']['input'];
};

export type RowingGameTotals = {
  __typename?: 'RowingGameTotals';
  nrOfPlayers: Scalars['Int']['output'];
  nrOfPlayersOnRowingLeaderboard: Scalars['Int']['output'];
  nrOfRowingResults: Scalars['Int']['output'];
};

export type RowingLeaderboardEntry = {
  __typename?: 'RowingLeaderboardEntry';
  player: Player;
  rowingResult: RowingResult;
};

export type RowingResult = {
  __typename?: 'RowingResult';
  calories: Scalars['Int']['output'];
  createdAt: Scalars['AWSDateTime']['output'];
  distance: Scalars['Float']['output'];
  formScore?: Maybe<Scalars['Int']['output']>;
  id: Scalars['ID']['output'];
  pace: Scalars['String']['output'];
  playerId: Scalars['String']['output'];
  power: Scalars['Int']['output'];
  strokeRate: Scalars['Int']['output'];
  time: Scalars['String']['output'];
  timestamp: Scalars['AWSDateTime']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  workoutId: Scalars['String']['output'];
};

export type RowingResultInput = {
  calories: Scalars['Int']['input'];
  distance: Scalars['Float']['input'];
  formScore?: InputMaybe<Scalars['Int']['input']>;
  id?: InputMaybe<Scalars['ID']['input']>;
  pace: Scalars['String']['input'];
  playerId: Scalars['String']['input'];
  power: Scalars['Int']['input'];
  strokeRate: Scalars['Int']['input'];
  time: Scalars['String']['input'];
  timestamp: Scalars['AWSDateTime']['input'];
  workoutId: Scalars['String']['input'];
};

export type RowingWorkout = {
  __typename?: 'RowingWorkout';
  calories: Scalars['String']['output'];
  createdAt: Scalars['AWSDateTime']['output'];
  distance: Scalars['String']['output'];
  distanceGoal: Scalars['Float']['output'];
  formScore?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  pace: Scalars['String']['output'];
  playerId?: Maybe<Scalars['String']['output']>;
  power: Scalars['String']['output'];
  results?: Maybe<Array<Maybe<WorkoutResult>>>;
  strokeRate: Scalars['String']['output'];
  time: Scalars['String']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  workoutId: Scalars['String']['output'];
  workoutStatus: Scalars['String']['output'];
};

export type RowingWorkoutInput = {
  calories: Scalars['String']['input'];
  distance: Scalars['String']['input'];
  distanceGoal: Scalars['Float']['input'];
  pace: Scalars['String']['input'];
  playerId?: InputMaybe<Scalars['String']['input']>;
  power: Scalars['String']['input'];
  strokeRate: Scalars['String']['input'];
  time: Scalars['String']['input'];
  workoutId: Scalars['String']['input'];
  workoutStatus: Scalars['String']['input'];
};

export type Shot = {
  __typename?: 'Shot';
  challenge?: Maybe<Array<Scalars['Int']['output']>>;
  challengeResult?: Maybe<Array<Scalars['Int']['output']>>;
  createdAt: Scalars['AWSDateTime']['output'];
  distanceToGoal?: Maybe<Scalars['Float']['output']>;
  goal?: Maybe<Scalars['Boolean']['output']>;
  hitPosition?: Maybe<Position>;
  id: Scalars['ID']['output'];
  liveRank?: Maybe<Scalars['Int']['output']>;
  playerId?: Maybe<Scalars['String']['output']>;
  score?: Maybe<Scalars['Int']['output']>;
  shotPosition?: Maybe<Position>;
  speed: Scalars['Float']['output'];
  trajectory?: Maybe<Array<Position>>;
  updatedAt: Scalars['AWSDateTime']['output'];
};

export type ShotInput = {
  challenge?: InputMaybe<Array<Scalars['Int']['input']>>;
  challengeResult?: InputMaybe<Array<Scalars['Int']['input']>>;
  distanceToGoal?: InputMaybe<Scalars['Float']['input']>;
  goal?: InputMaybe<Scalars['Boolean']['input']>;
  hitPosition?: InputMaybe<PositionInput>;
  id?: InputMaybe<Scalars['ID']['input']>;
  liveRank?: InputMaybe<Scalars['Int']['input']>;
  playerId?: InputMaybe<Scalars['String']['input']>;
  score?: InputMaybe<Scalars['Int']['input']>;
  shotPosition?: InputMaybe<PositionInput>;
  speed?: InputMaybe<Scalars['Float']['input']>;
  trajectory?: InputMaybe<Array<PositionInput>>;
};

export type Subscription = {
  __typename?: 'Subscription';
  activePlayer?: Maybe<ActivePlayer>;
  challenge?: Maybe<Challenge>;
  leaderboardUpdated?: Maybe<PaginatedLeaderboard>;
  player?: Maybe<Player>;
  pong?: Maybe<Pong>;
  rowingLeaderboardUpdated?: Maybe<PaginatedRowingLeaderboard>;
  rowingResult?: Maybe<RowingResult>;
  selfRegistration?: Maybe<Player>;
  shot?: Maybe<Shot>;
};


export type SubscriptionPongArgs = {
  senderId: Scalars['String']['input'];
};


export type SubscriptionRowingResultArgs = {
  playerId?: InputMaybe<Scalars['String']['input']>;
};


export type SubscriptionShotArgs = {
  playerId?: InputMaybe<Scalars['String']['input']>;
};

export type WorkoutResult = {
  __typename?: 'WorkoutResult';
  calories?: Maybe<Scalars['Int']['output']>;
  createdAt: Scalars['AWSDateTime']['output'];
  distance?: Maybe<Scalars['Float']['output']>;
  id: Scalars['ID']['output'];
  pace?: Maybe<Scalars['Float']['output']>;
  power?: Maybe<Scalars['Float']['output']>;
  strokeRate?: Maybe<Scalars['Float']['output']>;
  timestamp: Scalars['AWSDateTime']['output'];
  updatedAt: Scalars['AWSDateTime']['output'];
  workoutId: Scalars['String']['output'];
};

export type WorkoutResultInput = {
  calories?: InputMaybe<Scalars['Int']['input']>;
  distance?: InputMaybe<Scalars['Float']['input']>;
  pace?: InputMaybe<Scalars['Float']['input']>;
  power?: InputMaybe<Scalars['Float']['input']>;
  strokeRate?: InputMaybe<Scalars['Float']['input']>;
  timestamp: Scalars['AWSDateTime']['input'];
  workoutId: Scalars['String']['input'];
};
