# Wearwise Mobile

The React Native mobile application for **Wearwise**, an AI-powered
personal styling assistant. Wearwise helps users create outfit
recommendations from their existing wardrobe, taking occasion, preferred
style, personal preferences, and optional date/location context into
account.

## Overview

The mobile app is the user-facing client for the Wearwise backend API.
It provides the main flows for:

-   Signing up, signing in, and managing an authenticated session.
-   Viewing and managing wardrobe items.
-   Adding wardrobe items with photos.
-   Requesting AI-generated outfit recommendations.
-   Viewing outfit details, styling explanations, and fragrance
    suggestions.
-   Managing profile information and a preferred location.

The app is being developed Android-first, using Expo and React Native.

## Technology

  Area                     Technology
  ------------------------ ---------------------------------
  Mobile framework         React Native
  Expo tooling             Expo
  Navigation and routing   Expo Router
  Secure token storage     Expo SecureStore
  Backend                  Wearwise Rails API
  Authentication           JWT bearer-token authentication
  Primary platform         Android

The exact package versions are defined in `package.json` and the
lockfile.

## Architecture

The mobile app communicates with the Rails backend through JSON API
requests.

``` text
                  Wearwise Mobile
                 React Native / Expo
                         |
             +-----------+-----------+
             |                       |
             v                       v
       Expo Router              UI Screens
       Navigation          (Home / Wardrobe /
                            Profile / Auth)
             |                       |
             +-----------+-----------+
                         |
                         v
                  API / Data Layer
                         |
             +-----------+-----------+
             |                       |
             v                       v
       JWT Session              Request /
       Secure Storage           Response Handling
             |                       |
             +-----------+-----------+
                         |
                         | HTTPS + JSON
                         v
                 Wearwise Rails API
                         |
              +----------+----------+
              |                     |
              v                     v
        Wardrobe APIs        Recommendation APIs
```

### Main application areas

-   **Authentication:** signup, login, password recovery, session
    restoration, and logout.
-   **Home:** entry point for outfit recommendations and the primary
    styling experience.
-   **Wardrobe:** list wardrobe items and add new items, including
    photos.
-   **Profile:** view and update user details and preferred location.
-   **Recommendations:** submit styling requests and display the outfits
    and fragrance information returned by the backend.

## Getting started

### Prerequisites

Install the following:

-   Node.js version compatible with the project's Expo SDK
-   npm (or the package manager used by the repository)
-   Expo tooling
-   Android Studio and an Android emulator, or an Android device
-   Git

For physical-device development, install Expo Go if the project is
compatible with the installed Expo SDK. Otherwise, use an appropriate
development build.

### Setup

Clone the repository:

``` bash
git clone <mobile-repository-url>
cd <mobile-repository-directory>
```

Install dependencies:

``` bash
npm install
```

Start the Expo development server:

``` bash
npx expo start
```

Follow the terminal instructions to open the app in an emulator or on a
connected device.

If the project uses a development build, start it with the command
appropriate to the configured Expo workflow.

## Backend connection

The mobile app requires the Wearwise Rails API to be running and
reachable from the device.

Configure the API base URL using the environment-variable convention
already present in the project. Do not hard-code environment-specific
URLs in application components.

Typical local-development addresses differ by target:

  Target                                 Example API base URL
  -------------------------------------- ---------------------------------
  Android emulator                       `http://10.0.2.2:3000`
  Physical Android device                `http://<computer-lan-ip>:3000`
  Local development with `adb reverse`   `http://127.0.0.1:3000`
  Production                             The deployed HTTPS API URL

For a physical Android device on the same network, the Rails server may
need to bind to `0.0.0.0`. Alternatively, configure ADB port forwarding:

``` bash
adb reverse tcp:3000 tcp:3000
```

Use the actual port and API URL configured by the backend.

## Authentication and session handling

The app authenticates against the Rails API using JWTs.

-   The access token is stored using Expo SecureStore.
-   Authenticated API requests send the token as a bearer token.
-   The app restores the session when it starts.
-   Protected screens should only be accessible when the user has a
    valid authenticated session.
-   Logging out clears the locally stored authentication token and
    returns the user to the unauthenticated flow.

Example request header:

``` http
Authorization: Bearer <access-token>
```

Never store authentication tokens in ordinary unencrypted application
storage or commit credentials to source control.

## Key user flows

### Wardrobe management

Users can browse their wardrobe and add items with relevant details and
an image. The mobile app sends the item data to the backend, which owns
persistence and image attachment handling.

Current wardrobe categories include:

-   Shirt
-   T-shirt
-   Pant
-   Shoes
-   Sandals
-   Perfume

The backend remains the source of truth for item IDs, categories, and
active/inactive state.

### Outfit recommendations

Users can request recommendations by providing details such as:

-   Occasion
-   Preferred style
-   Optional styling preferences
-   Optional planned date and time
-   Optional location
-   Wardrobe items to exclude

The app sends the request to the backend. AI orchestration, wardrobe
validation, and external provider communication are handled server-side.

The response can include outfit item IDs, reasons, styling tips, and
fragrance recommendation details. The app should use returned wardrobe
IDs to display the corresponding saved items rather than attempting to
reconstruct or independently generate recommendations.

### Location and planned outfits

The app can provide a current location when the user grants the required
permission. A saved preferred location can be used as a fallback by the
backend.

Location permission should be requested only when needed. A transient
GPS location should not silently overwrite the user's saved preferred
location.

When a user plans an outfit for a future date and time, the app sends
the planned time and available location context to the backend.
Weather-provider integration and weather-aware recommendation logic
belong to the backend.

## Development conventions

-   Follow the existing Expo Router route and layout structure.
-   Keep screens focused on presentation and user interaction.
-   Reuse the project's existing API client, hooks, and shared
    components.
-   Keep API communication separate from screen presentation.
-   Store authentication tokens securely with Expo SecureStore.
-   Keep backend business logic and AI-provider calls out of the mobile
    app.
-   Handle loading, empty, validation, authentication, and network-error
    states.
-   Keep platform-specific behavior explicit where Android and iOS
    differ.

## Running checks

Use the scripts defined in `package.json`. Common Expo checks include:

``` bash
npx expo-doctor
npx tsc --noEmit
```

Run these only if the corresponding tooling and TypeScript configuration
are present in the repository.

## Build and release

Use the Expo build workflow configured for the project. For Android,
this may use an Expo development build during development and an EAS
production build for distribution.

Before creating a production build:

-   Confirm the production API base URL.
-   Verify Android application ID and app configuration.
-   Check authentication and password-recovery flows.
-   Verify image upload and display behavior.
-   Test recommendation requests and response rendering.
-   Test location permission and fallback behavior.
-   Confirm release credentials and signing configuration.

Do not include production secrets in the mobile bundle. Any value
bundled into a client application should be treated as publicly
accessible.

## Related repository

The Rails API backend is maintained separately. It owns authentication,
persistence, wardrobe processing, AI orchestration, recommendation
history, and integrations with external services.

## License

Add the project's license information here.