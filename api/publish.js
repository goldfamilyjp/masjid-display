// Vercel serverless: password-only publish. Reuses Netlify logic.
const { handler } = require("../netlify/functions/publish.js");
module.exports = async (req, res) => {
  let body = "";
  if (req.method === "POST") {
    body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
  }
  const out = await handler({ httpMethod: req.method, body });
  Object.entries(out.headers || {}).forEach(([k, v]) => res.setHeader(k, v));
  res.status(out.statusCode).send(out.body || "");
};
