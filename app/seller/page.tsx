import { redirect } from "next/navigation";
import { requireRolePage } from "@/components/lib/session";

export default async function SellerHomePage() {
  await requireRolePage("SELLER");
  redirect("/seller/assets");
}
