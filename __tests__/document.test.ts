import { describe, expect, it } from "vitest";
import { createClient } from "@/lib/supabase";

describe("documents", () => {
  it("creates a document and reads it back with the correct title and owner_id", async () => {
    const supabase = createClient();
    const testTitle = `Automated Test Doc ${Date.now()}`;
    const testOwnerId = "user1";
    let createdId: string | null = null;

    try {
      const { data: created, error: insertError } = await supabase
        .from("documents")
        .insert({
          title: testTitle,
          content: {
            type: "doc",
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Hello from Vitest" }],
              },
            ],
          },
          owner_id: testOwnerId,
        })
        .select("id, title, owner_id")
        .single();

      expect(insertError).toBeNull();
      expect(created).not.toBeNull();
      expect(created?.title).toBe(testTitle);
      expect(created?.owner_id).toBe(testOwnerId);

      createdId = created!.id;

      const { data: fetched, error: fetchError } = await supabase
        .from("documents")
        .select("id, title, owner_id")
        .eq("id", createdId)
        .single();

      expect(fetchError).toBeNull();
      expect(fetched?.id).toBe(createdId);
      expect(fetched?.title).toBe(testTitle);
      expect(fetched?.owner_id).toBe(testOwnerId);
    } finally {
      if (createdId) {
        await supabase.from("documents").delete().eq("id", createdId);
      }
    }
  });
});
