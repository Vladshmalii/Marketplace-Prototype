import { redirect } from "next/navigation";
import { requireRolePage } from "@/components/lib/session";

export default async function BuyerHomePage() {
  await requireRolePage("BUYER");
  redirect("/buyer/profile");
}
