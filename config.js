const CONFIG = {
  SUPABASE_URL: "https://xnilcfsqdfqpsynlfkpm.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_mlptC8ESm1vBSXSER8xv2g__b0pqDzA",
  GOOGLE_MAPS_API_KEY: "AIzaSyCrcVamP3DxptZoHmvbBQGz5pn-TaAM2Iw",
};

// Make the existing centralized configuration available as a browser global.
// This bridges classic <script> loading: top-level const CONFIG is lexical,
// but this project uses window.CONFIG in several client modules.
if (typeof window !== "undefined") {
  window.CONFIG = CONFIG;
}
