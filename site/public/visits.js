// Records visits to the live site with cookies and session recordings. Text typed into fields is hidden.
if (location.hostname === "lawha.aliturki.com") {
  const proxy = "https://e.aliturki.com";
  const script = document.createElement("script");
  script.src = `${proxy}/static/1/array.js`;
  script.async = true;
  script.crossOrigin = "anonymous";
  script.onload = () =>
    window.posthog.init("phc_vXeXD7uovimoWNfxzsdteaYtoooPSHKJg3tmqdeRDNcN", {
      api_host: proxy,
      ui_host: "https://us.posthog.com",
      defaults: "2026-08-30",
      cross_subdomain_cookie: false,
      session_recording: {
        maskAllInputs: true,
        // The browser lists a person's own photo among the page's downloads, by an address that only works in that tab.
        maskCapturedNetworkRequestFn: (request) => (request.name.startsWith("blob:") ? null : request),
      },
      disable_surveys: true,
      capture_performance: { web_vitals: true },
      capture_exceptions: true,
      capture_dead_clicks: true,
      capture_heatmaps: true,
      loaded: (posthog) => {
        posthog.register({ site: "lawha" });
        window.dispatchEvent(new Event("visits:ready"));
      },
    });
  document.head.append(script);
}
