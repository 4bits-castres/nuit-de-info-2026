declare global {
  namespace Express {
    interface Request {
      /** Données validées et transformées par le middleware `validate`. */
      validated?: Partial<Record<"body" | "query" | "params", unknown>>;
    }
  }
}

export {};
