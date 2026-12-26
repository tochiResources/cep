/**
 * Local extensions to `types-for-adobe` for members the package omits but the
 * host scripts rely on. Interfaces merge with the global AE classes.
 */
declare global {
    interface ItemCollection {
        /** Legacy alias for the collection length (AE exposes `project.numItems`). */
        readonly numItems: number;
        /** Retrieve an item by 1-based index (legacy `items.item(i)` access). */
        item(index: number): _ItemClasses;
    }
}

export {};
