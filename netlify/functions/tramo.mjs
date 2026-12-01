import serverless from 'serverless-http';
import { createApp } from '../../api/app.mjs';
import { postgres } from '../../api/database.mjs';

let serve;
export async function handler(event, context) {
  if (!serve) {
    if (!process.env.DATABASE_URL)
      return {
        statusCode: 503,
        body: JSON.stringify({ message: 'La base todavía no está configurada.' }),
      };
    serve = serverless(createApp(postgres(process.env.DATABASE_URL), { secure: true, buffered: true }));
  }
  const path = (event.rawPath || event.path).replace(/^\/\.netlify\/functions\/tramo(?=\/|$)/, '/api');
  return serve({ ...event, path, rawPath: path }, context);
}
