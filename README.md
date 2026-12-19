# wardrobe-app

## Release process

- Every pull request runs typecheck, lint, format check and tests with coverage in GitHub Actions
  (`.github/workflows/ci.yml`). A failure blocks merging.
- Pushing a version tag (for example `v1.0.0`) starts an EAS Build for iOS and Android
  (`.github/workflows/eas-build.yml`). It needs an `EXPO_TOKEN` repository secret.
- A preview build can be started by hand with `npx eas-cli build --platform all --profile preview`.
- **Store submission is manual.** Nothing is submitted automatically. Download the finished build
  from EAS and upload it to App Store Connect and the Google Play Console yourself.
