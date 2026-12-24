import { Server } from "@hocuspocus/server";
import { resolveCollabSecret } from "@hello-agent/shared/collab-token";
import { authenticateConnection } from "./authenticate";
import { loadStudioEnv } from "./env";

loadStudioEnv();

const port = Number(process.env.COLLAB_PORT ?? 1234);
const secret = resolveCollabSecret(process.env);

const server = Server.configure({
  port,
  address: "0.0.0.0",
  async onAuthenticate({ token, documentName, instance }) {
    return authenticateConnection({
      token,
      documentName,
      secret,
      activeDocument: instance.documents.get(documentName),
    });
  },
  async onConnect({ documentName }) {
    console.log(`[collab] connect: ${documentName}`);
  },
});

server.listen();
console.log(`[collab] Hocuspocus listening on ws://0.0.0.0:${port}`);
