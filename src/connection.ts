export const base = "http://127.0.0.1:8000";
export const local =
  import.meta.env.MODE !== "demo" &&
  ["localhost", "127.0.0.1"].includes(location.hostname) &&
  location.protocol === "http:" &&
  /^51\d\d$/.test(location.port);
