// Web checkout via WebView works on all platforms (Expo Go, dev builds, production).
// The native react-native-razorpay SDK is intentionally NOT used here because it
// requires a custom native build and fails with "cannot read property open of null"
// in Expo Go / managed workflow.

export const isRazorpayAvailable = true;
