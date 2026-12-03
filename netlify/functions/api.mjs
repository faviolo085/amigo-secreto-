import { getStore } from "@netlify/blobs";
import { createHandler } from "../../api-core.mjs";

export default async (req, context) => createHandler(getStore("secret-friend-draws"))(req, context);
