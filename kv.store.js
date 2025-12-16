const fs = require("fs").promises;
const path = require("path");

class KeyValueStore {
  constructor(filePath = "./data.json") {
    this.filePath = filePath;
    this.cache = new Map();
    this.isDirty = false;
  }

  /**
   * Initialize the store by loading existing data
   */
  async init() {
    try {
      const data = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(data);
      this.cache = new Map(Object.entries(parsed));
    } catch (error) {
      if (error.code === "ENOENT") {
        // File doesn't exist, start fresh
        this.cache = new Map();
      } else {
        throw error;
      }
    }
  }

  /**
   * Set a key-value pair (in-memory, call save() to persist)
   */
  set(key, value) {
    this.cache.set(key, value);
    this.isDirty = true;
  }

  /**
   * Get a value by key
   */
  get(key) {
    return this.cache.get(key);
  }

  /**
   * Check if key exists
   */
  has(key) {
    return this.cache.has(key);
  }

  /**
   * Delete a key
   */
  delete(key) {
    const result = this.cache.delete(key);
    if (result) this.isDirty = true;
    return result;
  }

  /**
   * Get all keys
   */
  keys() {
    return Array.from(this.cache.keys());
  }

  /**
   * Get all entries
   */
  entries() {
    return Object.fromEntries(this.cache);
  }

  /**
   * Save to disk
   */
  async save() {
    if (!this.isDirty) return;

    const data = JSON.stringify(Object.fromEntries(this.cache), null, 2);
    await fs.writeFile(this.filePath, data, "utf8");
    this.isDirty = false;
    console.log("Data saved!");
  }

  /**
   * Clear all data
   */
  clear() {
    this.cache.clear();
    this.isDirty = true;
  }

  /**
   * Get the size of the store
   */
  size() {
    return this.cache.size;
  }
}

// Example usage
async function example() {
  const store = new KeyValueStore("./mydata.json");

  // Initialize (load existing data if any)
  await store.init();

  // Set values
  store.set("user:1", { name: "Alice", age: 30 });
  store.set("user:2", { name: "Bob", age: 25 });
  store.set("counter", 42);

  // Get values
  console.log("Get user:1:", store.get("user:1"));
  console.log("Get counter:", store.get("counter"));

  // Check existence
  console.log("Has user:1?", store.has("user:1"));

  // Save to disk
  await store.save();
  console.log("Data saved!");

  // Later... load and append more
  const store2 = new KeyValueStore("./mydata.json");
  await store2.init();
  store2.set("user:3", { name: "Charlie", age: 35 });
  await store2.save();

  console.log("All keys:", store2.keys());
  console.log("Store size:", store2.size());
}

// Uncomment to run example
// example().catch(console.error);

module.exports = KeyValueStore;
