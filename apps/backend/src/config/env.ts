import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce
    .number()
    .int("PORT doit être un entier")
    .min(1, "PORT doit être supérieur ou égal à 1")
    .max(65535, "PORT ne peut pas dépasser 65535")
    .default(3000),
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL est requis")
    .refine(
      (value) => /^postgres(ql)?:\/\//.test(value),
      "DATABASE_URL doit être une URL PostgreSQL (postgres:// ou postgresql://)",
    ),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Valide les variables d'environnement et échoue immédiatement au démarrage
 * si la configuration est invalide (fail fast).
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Configuration invalide : ${details}`);
  }

  return result.data;
}
