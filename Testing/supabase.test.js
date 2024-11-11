const supabase = require("../config/supabase.config");

describe("Supabase Connection", () => {
  test("should connect to the database and retrieve data", async () => {
    const { data, error } = await supabase.from("Trip").select("*").limit(1);

    if (error) {
      throw new Error(`Connection failed: ${error.message}`);
    } else {
      expect(data).toBeDefined();
      expect(data.length).toBeGreaterThanOrEqual(0);
    }
  });
});
