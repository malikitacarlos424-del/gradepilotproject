import { createClient } from "@/lib/supabase/server";
export async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  return { supabase, user };
}
// Turns database errors (e.g. the weight trigger) into short messages for the user.
export function friendly(message: string) {
  if (message.includes("weights for this course")) return message.replace(/^.*?(Assessment weights)/, "$1");
  if (message.includes("duplicate key")) return "That already exists";
  return "Something went wrong. Please try again.";
}
