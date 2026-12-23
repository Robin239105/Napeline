import { and, asc } from "drizzle-orm";
import { db } from "@/db";
import { customers } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { clientMatches, notRemoved } from "../_lib/queries";

export async function GET(request: Request) {
  if (!(await currentUser())) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (q.length < 2) return Response.json({ clients: [] });
  const clients = db
    .select({ id: customers.id, name: customers.name, email: customers.email, phone: customers.phone })
    .from(customers)
    .where(and(notRemoved, clientMatches(q)))
    .orderBy(asc(customers.name))
    .limit(8)
    .all();
  return Response.json({ clients });
}
