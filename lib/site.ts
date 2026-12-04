export const siteUrl = () =>
  typeof window !== "undefined" && window.location.hostname === "localhost" ? window.location.origin : "https://abodeng.online";
