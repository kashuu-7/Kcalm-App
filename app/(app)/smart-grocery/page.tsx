import { redirect } from "next/navigation";

// Smart Grocery ab My Kitchen ke "Shopping list" tab mein hai.
// Purane links (jaise recipe se "grocery par jao") yahan aa kar wahin pahunch jate hain.
export default function SmartGroceryRedirect() {
  redirect("/my-kitchen?tab=shopping");
}
