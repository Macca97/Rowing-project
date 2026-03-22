if (typeof global === "undefined") window.global = window; // needed for Amplify
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { Amplify } from "@aws-amplify/core";
// import { usePasswordless } from "amazon-cognito-passwordless-auth/react";
import { Passwordless } from "amazon-cognito-passwordless-auth";
import {
  PasswordlessContextProvider,
  Fido2Toast,
  Passwordless as PasswordlessComponent,
} from "amazon-cognito-passwordless-auth/react";
import "amazon-cognito-passwordless-auth/passwordless.css";


const container = document.getElementById('root');
const root = createRoot(container);

const FIDO2_RP_ID =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1"
    ? undefined
    : import.meta.env.VITE_RP_ID;

const config = Amplify.configure({
  Auth: {
    region: import.meta.env.VITE_COGNITO_REGION,
    userPoolId: import.meta.env.VITE_USER_POOL_ID,
    identityPoolId: import.meta.env.VITE_IDENTITY_POOL_ID,
    userPoolWebClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID,
    mandatorySignIn: false,
  },
  aws_appsync_graphqlEndpoint: import.meta.env.VITE_APPSYNC_ENDPOINT,
  aws_appsync_region: import.meta.env.VITE_APPSYNC_REGION,
  aws_appsync_authenticationType: "AWS_IAM",
});
Passwordless.configureFromAmplify(config).with({
  debug: console.debug,
  fido2: {
    rp: {
      id: FIDO2_RP_ID,
    },
    authenticatorSelection: {
      userVerification: "required",
    },
    baseUrl: import.meta.env.VITE_FIDO2_BASE_URL,
  },
});


root.render(
  <PasswordlessContextProvider enableLocalUserCache={true}>
      <PasswordlessComponent
        brand={{
          // backgroundImageUrl,
          customerName: "AWS Sports Challenge",
          // customerLogoUrl
        }}
      >
        
      <React.StrictMode>
        <App />
      </React.StrictMode>
      </PasswordlessComponent>
      <Fido2Toast />
    </PasswordlessContextProvider>
);