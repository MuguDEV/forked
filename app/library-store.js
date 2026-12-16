// Keep progress and the small-library path in localStorage. Once the package
// collection grows, store individual books and their backups in IndexedDB.
const libraryDatabaseMarker = "indexeddb-v1";
const libraryChangeKey = libraryKey + ".changed";
const largeLibraryThreshold = 750_000;
let libraryGeneration = null;
let databasePromise;

function openLibraryDatabase() {
  if (!databasePromise)
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("forked-books", 1);
      request.onupgradeneeded = () => {
        for (const store of ["books", "meta", "backups"])
          request.result.createObjectStore(store);
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          databasePromise = null;
        };
        resolve(db);
      };
      request.onblocked = () =>
        reject(
          Error("Close other Forked tabs and reload to open the library."),
        );
    }).catch((error) => {
      databasePromise = null;
      throw error;
    });
  return databasePromise;
}

async function readLibraryDatabase() {
  const db = await openLibraryDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(["books", "meta"]);
    const books = transaction.objectStore("books").getAll();
    const state = transaction.objectStore("meta").get("library");
    transaction.oncomplete = () => {
      if (!state.result) {
        reject(Error("The installed library could not be loaded."));
        return;
      }
      libraryGeneration = state.result.generation;
      const byId = new Map(books.result.map((book) => [book.id, book]));
      resolve(state.result.order.map((id) => byId.get(id)).filter(Boolean));
    };
    transaction.onerror = transaction.onabort = () =>
      reject(
        transaction.error || Error("Could not read the library database."),
      );
  });
}

async function writeLibraryDatabase(copy, changed, backups, originalSnapshot) {
  const db = await openLibraryDatabase();
  const migrating = originalSnapshot !== libraryDatabaseMarker;
  const generation = crypto.getRandomValues(new Uint32Array(4)).join("-");
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(
      ["books", "meta", "backups"],
      "readwrite",
    );
    const meta = transaction.objectStore("meta");
    const state = meta.get("library");
    let failure;
    transaction.oncomplete = resolve;
    transaction.onerror = transaction.onabort = () =>
      reject(
        failure || transaction.error || Error("Could not save the library."),
      );
    state.onsuccess = () => {
      try {
        ensure(
          localStorage.getItem(libraryKey) === originalSnapshot &&
            (migrating || state.result?.generation === libraryGeneration),
          "Library changed in another tab. Reload before importing.",
        );
        const books = transaction.objectStore("books");
        if (migrating) {
          books.clear();
          for (const book of copy) books.put(book, book.id);
        } else books.put(changed, changed.id);
        const store = transaction.objectStore("backups");
        if (migrating) store.clear();
        for (const [id, value] of backups) store.add(value, id);
        meta.put({ generation, order: copy.map((book) => book.id) }, "library");
      } catch (error) {
        failure = error;
        transaction.abort();
      }
    };
  });
  if (migrating) {
    ensure(
      localStorage.getItem(libraryKey) === originalSnapshot,
      "Library changed in another tab. Reload before importing.",
    );
    localStorage.setItem(libraryKey, libraryDatabaseMarker);
  }
  libraryGeneration = generation;
  try {
    localStorage.setItem(libraryChangeKey, generation);
  } catch {}
}
