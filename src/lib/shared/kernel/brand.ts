// El símbolo solo existe para el sistema de tipos: no hay valor en tiempo de ejecución,
// así un ObjectiveId sigue siendo un string plano en el JSON y en IndexedDB.
declare const brand: unique symbol;

export type Brand<T, B extends string> = T & { readonly [brand]: B };
